-- =============================================================================
-- Gajiin — Bonus, Potongan & Kasbon Ledger
-- Melengkapi perhitungan upah bersih di /payroll, /slip-gaji, dan /pekerja
-- =============================================================================

-- 1. Penyesuaian payroll per pekerja & periode (Bonus / Potongan / Cicilan Kasbon)
create table if not exists payroll_adjustments (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null,
    worker_id uuid not null references workers(id) on delete cascade,
    period_start date not null,
    period_end date not null,
    kind text not null check (kind in ('bonus', 'potongan', 'kasbon')),
    amount numeric(14, 2) not null check (amount > 0),
    notes text,
    created_at timestamptz not null default now(),
    constraint chk_payroll_adjustments_period check (period_end >= period_start)
);

create index if not exists idx_payroll_adjustments_workspace_period
    on payroll_adjustments(workspace_id, period_start, period_end);
create index if not exists idx_payroll_adjustments_worker
    on payroll_adjustments(worker_id);

-- 2. Buku Besar Kasbon (pinjaman & cicilan)
create table if not exists kasbon_entries (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null,
    worker_id uuid not null references workers(id) on delete cascade,
    entry_type text not null check (entry_type in ('pinjaman', 'cicilan')),
    amount numeric(14, 2) not null check (amount > 0),
    adjustment_id uuid unique references payroll_adjustments(id) on delete cascade,
    notes text,
    entry_date date not null default current_date,
    created_at timestamptz not null default now()
);

create index if not exists idx_kasbon_entries_workspace_worker
    on kasbon_entries(workspace_id, worker_id, entry_date desc);

-- 3. RPC atomik: tambah penyesuaian payroll; jika kind='kasbon', validasi sisa kasbon & catat cicilan
create or replace function add_payroll_adjustment(
    p_workspace_id uuid,
    p_worker_id uuid,
    p_period_start date,
    p_period_end date,
    p_kind text,
    p_amount numeric,
    p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_worker_exists boolean;
    v_balance numeric(14, 2);
    v_adj payroll_adjustments%rowtype;
begin
    if p_kind is null or p_kind not in ('bonus', 'potongan', 'kasbon') then
        raise exception 'VALIDATION_ERROR: kind harus bonus, potongan, atau kasbon';
    end if;
    if p_amount is null or p_amount <= 0 then
        raise exception 'VALIDATION_ERROR: nominal harus lebih dari 0';
    end if;
    if p_period_start is null or p_period_end is null or p_period_end < p_period_start then
        raise exception 'VALIDATION_ERROR: periode tidak valid';
    end if;

    select exists(
        select 1 from workers where id = p_worker_id and workspace_id = p_workspace_id
    ) into v_worker_exists;
    if not v_worker_exists then
        raise exception 'NOT_FOUND: Pekerja tidak ditemukan';
    end if;

    if p_kind = 'kasbon' then
        perform id from workers where id = p_worker_id for update;
        select coalesce(sum(case when entry_type = 'pinjaman' then amount else -amount end), 0)
        into v_balance
        from kasbon_entries
        where workspace_id = p_workspace_id and worker_id = p_worker_id;

        if p_amount > v_balance then
            raise exception 'VALIDATION_ERROR: Cicilan kasbon melebihi sisa kasbon pekerja (sisa: Rp%)',
                trim(to_char(v_balance, 'FM999,999,999,990'));
        end if;
    end if;

    insert into payroll_adjustments (
        workspace_id, worker_id, period_start, period_end, kind, amount, notes
    ) values (
        p_workspace_id, p_worker_id, p_period_start, p_period_end, p_kind, p_amount, nullif(btrim(p_notes), '')
    )
    returning * into v_adj;

    if p_kind = 'kasbon' then
        insert into kasbon_entries (
            workspace_id, worker_id, entry_type, amount, adjustment_id, notes, entry_date
        ) values (
            p_workspace_id,
            p_worker_id,
            'cicilan',
            p_amount,
            v_adj.id,
            coalesce(nullif(btrim(p_notes), ''), 'Potong cicilan kasbon payroll'),
            p_period_end
        );
    end if;

    select coalesce(sum(case when entry_type = 'pinjaman' then amount else -amount end), 0)
    into v_balance
    from kasbon_entries
    where workspace_id = p_workspace_id and worker_id = p_worker_id;

    return jsonb_build_object(
        'id', v_adj.id,
        'worker_id', v_adj.worker_id,
        'period_start', v_adj.period_start,
        'period_end', v_adj.period_end,
        'kind', v_adj.kind,
        'amount', v_adj.amount,
        'notes', v_adj.notes,
        'sisa_kasbon', v_balance
    );
end;
$$;

-- 4. Keamanan: aktifkan RLS dan batasi eksekusi RPC ke service_role
alter table payroll_adjustments enable row level security;
alter table kasbon_entries enable row level security;

revoke all on function add_payroll_adjustment(uuid, uuid, date, date, text, numeric, text) from public;
do $$
begin
    if exists (select 1 from pg_roles where rolname = 'anon') then
        revoke all on function add_payroll_adjustment(uuid, uuid, date, date, text, numeric, text) from anon;
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
        revoke all on function add_payroll_adjustment(uuid, uuid, date, date, text, numeric, text) from authenticated;
    end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then
        grant execute on function add_payroll_adjustment(uuid, uuid, date, date, text, numeric, text) to service_role;
    end if;
end
$$;
