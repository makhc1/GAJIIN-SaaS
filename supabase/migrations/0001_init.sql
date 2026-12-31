-- =============================================================================
-- Gajiin — Backend schema (PostgreSQL / Supabase)
-- Mengikuti backend_technical_spec_for_ai_agents.md §2
-- =============================================================================

create extension if not exists pgcrypto;

-- 1. Master Pekerja
create table if not exists workers (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null,
    name text not null,
    sector text not null check (sector in ('Konveksi', 'Agensi konten', 'Kurir lokal')),
    phone text,
    daily_avg_output numeric(10, 2) default 100,
    status text not null default 'Aktif' check (status in ('Aktif', 'Cuti', 'Nonaktif')),
    created_at timestamptz not null default now()
);

-- 2. Master Jenis Job & Tarif
create table if not exists job_rates (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null,
    job_name text not null,
    sector text not null,
    unit text not null,
    default_rate numeric(12, 2) not null,
    effective_date date not null default current_date,
    is_active boolean not null default true
);

-- 3. Transaksi Setoran & Hasil Kerja (Source of Truth Payroll)
create table if not exists job_submissions (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null,
    worker_id uuid not null references workers(id),
    job_rate_id uuid references job_rates(id),
    job_name text not null,
    sector text not null,
    submitted_qty int not null check (submitted_qty > 0),
    accepted_qty int not null check (accepted_qty >= 0),
    unit text not null,
    applied_rate numeric(12, 2) not null,
    total_wage numeric(14, 2) generated always as (accepted_qty * applied_rate) stored,
    status text not null check (status in (
        'Draft', 'Dikirim', 'Diverifikasi', 'Diverifikasi HITL', 'Masuk payroll', 'Dibayar', 'Ditolak QC'
    )),
    source text not null default 'MANUAL' check (source in ('MANUAL', 'AI_HITL')),
    work_date date not null default current_date,
    created_at timestamptz not null default now()
);

create index if not exists idx_job_submissions_work_date on job_submissions(work_date desc);
create index if not exists idx_job_submissions_worker on job_submissions(worker_id);
create index if not exists idx_job_submissions_workspace_date on job_submissions(workspace_id, work_date desc);
create index if not exists idx_job_submissions_status on job_submissions(status);

-- 4. AI Staging Table (Human-in-the-Loop Gate)
create table if not exists ai_proposals (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null,
    raw_prompt text not null,
    reasoning_trace jsonb not null,
    proposed_items jsonb not null,
    anomaly_warning text,
    status text not null default 'PENDING_APPROVAL' check (status in (
        'PENDING_APPROVAL', 'APPROVED', 'EDITED_AND_APPROVED', 'REJECTED'
    )),
    decided_by uuid,
    decided_at timestamptz,
    created_at timestamptz not null default now()
);

create index if not exists idx_ai_proposals_workspace_status on ai_proposals(workspace_id, status);

-- 5. Audit Trail Otorisasi Manusia
create table if not exists ai_audit_logs (
    id uuid primary key default gen_random_uuid(),
    proposal_id uuid not null references ai_proposals(id),
    action text not null check (action in ('APPROVE', 'EDIT_APPROVE', 'REJECT')),
    actor_name text not null,
    before_payload jsonb not null,
    after_payload jsonb,
    notes text,
    created_at timestamptz not null default now()
);

create index if not exists idx_ai_audit_logs_proposal on ai_audit_logs(proposal_id);

-- 6. RPC: Leaderboard laporan upah & output
--    qc_pass_rate = ROUND((SUM(accepted_qty)::numeric / NULLIF(SUM(submitted_qty), 0)) * 100, 1)
create or replace function get_leaderboard(
    p_workspace_id uuid,
    p_sector text default 'all',
    p_sort_by text default 'total_wage',
    p_start_date date default null,
    p_end_date date default null
)
returns table (
    rank bigint,
    worker_id uuid,
    worker_name text,
    sector text,
    total_output numeric,
    unit text,
    qc_pass_rate numeric,
    total_wage numeric
)
language sql
stable
security definer
set search_path = public
as $$
    with agg as (
        select
            w.id as worker_id,
            w.name as worker_name,
            w.sector,
            sum(js.accepted_qty)::numeric as total_output,
            (array_agg(js.unit order by js.work_date desc, js.created_at desc))[1] as unit,
            round(
                sum(js.accepted_qty)::numeric / nullif(sum(js.submitted_qty), 0) * 100,
                1
            ) as qc_pass_rate,
            sum(js.total_wage)::numeric as total_wage
        from job_submissions js
        join workers w on w.id = js.worker_id
        where js.workspace_id = p_workspace_id
          and js.status <> 'Draft'
          and (p_sector is null or p_sector = 'all' or w.sector = p_sector)
          and (p_start_date is null or js.work_date >= p_start_date)
          and (p_end_date is null or js.work_date <= p_end_date)
        group by w.id, w.name, w.sector
    )
    select
        row_number() over (
            order by
                case p_sort_by when 'total_wage' then total_wage end desc nulls last,
                case p_sort_by when 'qc_pass_rate' then qc_pass_rate end desc nulls last,
                case p_sort_by when 'total_output' then total_output end desc nulls last,
                total_wage desc nulls last,
                worker_name asc
        ) as rank,
        worker_id,
        worker_name,
        sector,
        total_output,
        unit,
        qc_pass_rate,
        total_wage
    from agg
    order by rank;
$$;

-- 7. RPC: HITL decision (atomic transaction + idempotency + audit log)
create or replace function decide_ai_proposal(
    p_proposal_id uuid,
    p_workspace_id uuid,
    p_decision text,
    p_actor_name text,
    p_revised_items jsonb default null,
    p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_prop ai_proposals%rowtype;
    v_items jsonb;
    v_revised jsonb;
    v_item jsonb;
    v_new_status text;
    v_action text;
    v_audit_id uuid;
    v_sub_id uuid;
    v_sub_ids uuid[] := '{}';
    v_prev uuid;
    v_qty int;
    v_rate numeric;
    v_subtotal numeric;
    v_matched boolean;
    v_idx int;
    v_i int;
    v_worker_id uuid;
begin
    if p_decision is null or p_decision not in ('APPROVE', 'EDIT_APPROVE', 'REJECT') then
        raise exception 'VALIDATION_ERROR: decision harus APPROVE, EDIT_APPROVE, atau REJECT';
    end if;
    if p_actor_name is null or btrim(p_actor_name) = '' then
        raise exception 'VALIDATION_ERROR: actor_name wajib diisi';
    end if;

    select * into v_prop
    from ai_proposals
    where id = p_proposal_id and workspace_id = p_workspace_id
    for update;

    if not found then
        raise exception 'NOT_FOUND: Proposal tidak ditemukan';
    end if;
    if v_prop.status <> 'PENDING_APPROVAL' then
        raise exception 'ALREADY_DECIDED: Proposal sudah diputuskan sebelumnya (%)', v_prop.status;
    end if;

    -- REJECT: tidak menyentuh job_submissions
    if p_decision = 'REJECT' then
        update ai_proposals
        set status = 'REJECTED', decided_at = now()
        where id = p_proposal_id;

        insert into ai_audit_logs (proposal_id, action, actor_name, before_payload, after_payload, notes)
        values (
            p_proposal_id,
            'REJECT',
            btrim(p_actor_name),
            jsonb_build_object('status', v_prop.status, 'proposed_items', v_prop.proposed_items),
            null,
            p_notes
        )
        returning id into v_audit_id;

        return jsonb_build_object(
            'proposal_id', p_proposal_id,
            'status', 'REJECTED',
            'action', 'REJECT',
            'audit_log_id', v_audit_id,
            'created_submissions', '[]'::jsonb
        );
    end if;

    -- APPROVE / EDIT_APPROVE: mulai dari salinan proposed_items
    v_items := v_prop.proposed_items;

    if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then
        raise exception 'VALIDATION_ERROR: proposed_items pada proposal kosong';
    end if;

    if p_decision = 'EDIT_APPROVE' then
        if p_revised_items is null or jsonb_typeof(p_revised_items) <> 'array' or jsonb_array_length(p_revised_items) = 0 then
            raise exception 'VALIDATION_ERROR: revised_items wajib diisi untuk EDIT_APPROVE';
        end if;

        for v_revised in select value from jsonb_array_elements(p_revised_items) loop
            if v_revised->>'worker_id' is null then
                raise exception 'VALIDATION_ERROR: setiap revised_items wajib memiliki worker_id';
            end if;
            begin
                v_worker_id := (v_revised->>'worker_id')::uuid;
                v_qty := (v_revised->>'qty')::int;
            exception when others then
                raise exception 'VALIDATION_ERROR: worker_id atau qty pada revised_items tidak valid';
            end;
            if v_qty is null or v_qty <= 0 then
                raise exception 'VALIDATION_ERROR: qty pada revised_items harus lebih dari 0';
            end if;

            v_matched := false;
            v_idx := null;

            for v_i in 0 .. jsonb_array_length(v_items) - 1 loop
                if (v_items->v_i->>'worker_id') = v_worker_id::text then
                    if nullif(v_revised->>'job_name', '') is not null
                       and lower(v_items->v_i->>'job_name') <> lower(v_revised->>'job_name') then
                        continue;
                    end if;
                    v_idx := v_i;
                    exit;
                end if;
            end loop;

            if v_idx is null then
                raise exception 'VALIDATION_ERROR: worker_id % tidak ditemukan di proposed_items', v_worker_id;
            end if;

            v_rate := coalesce(nullif(v_revised->>'rate', '')::numeric, (v_items->v_idx->>'rate')::numeric);
            if v_rate is null or v_rate < 0 then
                raise exception 'VALIDATION_ERROR: rate pada revised_items tidak valid';
            end if;
            v_subtotal := v_qty * v_rate;

            v_items := jsonb_set(v_items, array[v_idx::text, 'qty'], to_jsonb(v_qty));
            v_items := jsonb_set(v_items, array[v_idx::text, 'rate'], to_jsonb(v_rate));
            v_items := jsonb_set(v_items, array[v_idx::text, 'subtotal'], to_jsonb(v_subtotal));
        end loop;
    end if;

    v_action := case when p_decision = 'EDIT_APPROVE' then 'EDIT_APPROVE' else 'APPROVE' end;
    v_new_status := case when p_decision = 'EDIT_APPROVE' then 'EDITED_AND_APPROVED' else 'APPROVED' end;

    -- Masukkan tiap item final ke job_submissions (status Diverifikasi HITL, source AI_HITL)
    for v_item in select value from jsonb_array_elements(v_items) loop
        if v_item->>'worker_id' is null or v_item->>'qty' is null then
            raise exception 'VALIDATION_ERROR: item proposal tidak lengkap';
        end if;
        begin
            v_worker_id := (v_item->>'worker_id')::uuid;
            v_qty := (v_item->>'qty')::int;
            v_rate := (v_item->>'rate')::numeric;
        exception when others then
            raise exception 'VALIDATION_ERROR: worker_id, qty, atau rate pada item proposal tidak valid';
        end;
        if v_qty is null or v_qty <= 0 then
            raise exception 'VALIDATION_ERROR: qty pada item proposal harus lebih dari 0';
        end if;
        if v_rate is null or v_rate < 0 then
            raise exception 'VALIDATION_ERROR: rate pada item proposal tidak valid';
        end if;

        insert into job_submissions (
            workspace_id, worker_id, job_rate_id, job_name, sector,
            submitted_qty, accepted_qty, unit, applied_rate,
            status, source, work_date
        ) values (
            p_workspace_id,
            v_worker_id,
            nullif(v_item->>'job_rate_id', '')::uuid,
            v_item->>'job_name',
            coalesce(nullif(v_item->>'sector', ''), 'Konveksi'),
            v_qty,
            v_qty,
            coalesce(nullif(v_item->>'unit', ''), 'pcs'),
            v_rate,
            'Diverifikasi HITL',
            'AI_HITL',
            coalesce(nullif(v_item->>'work_date', '')::date, current_date)
        )
        returning id into v_sub_id;

        v_sub_ids := array_append(v_sub_ids, v_sub_id);
    end loop;

    update ai_proposals
    set status = v_new_status, decided_at = now()
    where id = p_proposal_id;

    insert into ai_audit_logs (proposal_id, action, actor_name, before_payload, after_payload, notes)
    values (
        p_proposal_id,
        v_action,
        btrim(p_actor_name),
        jsonb_build_object('status', v_prop.status, 'proposed_items', v_prop.proposed_items),
        jsonb_build_object(
            'status', v_new_status,
            'approved_items', v_items,
            'created_submission_ids', to_jsonb(v_sub_ids)
        ),
        p_notes
    )
    returning id into v_audit_id;

    return jsonb_build_object(
        'proposal_id', p_proposal_id,
        'status', v_new_status,
        'action', v_action,
        'audit_log_id', v_audit_id,
        'created_submissions', to_jsonb(v_sub_ids)
    );
end;
$$;

-- 8. Keamanan: aktifkan RLS (tanpa policy untuk anon/authenticated) dan batasi RPC ke service_role
alter table workers enable row level security;
alter table job_rates enable row level security;
alter table job_submissions enable row level security;
alter table ai_proposals enable row level security;
alter table ai_audit_logs enable row level security;

revoke all on function get_leaderboard(uuid, text, text, date, date) from public;
revoke all on function decide_ai_proposal(uuid, uuid, text, text, jsonb, text) from public;
do $$
begin
    if exists (select 1 from pg_roles where rolname = 'anon') then
        revoke all on function get_leaderboard(uuid, text, text, date, date) from anon;
        revoke all on function decide_ai_proposal(uuid, uuid, text, text, jsonb, text) from anon;
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
        revoke all on function get_leaderboard(uuid, text, text, date, date) from authenticated;
        revoke all on function decide_ai_proposal(uuid, uuid, text, text, jsonb, text) from authenticated;
    end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then
        grant execute on function get_leaderboard(uuid, text, text, date, date) to service_role;
        grant execute on function decide_ai_proposal(uuid, uuid, text, text, jsonb, text) to service_role;
    end if;
end
$$;
