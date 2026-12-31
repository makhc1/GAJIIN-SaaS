-- =============================================================================
-- Gajiin â€” Seed data realistis untuk demo MVP
-- Workspace demo: 00000000-0000-4000-8000-000000000001
-- Aman dijalankan ulang (menghapus data workspace demo lalu mengisi ulang).
-- =============================================================================

begin;

delete from ai_audit_logs
where proposal_id in (
    select id from ai_proposals where workspace_id = '00000000-0000-4000-8000-000000000001'
);
delete from ai_proposals where workspace_id = '00000000-0000-4000-8000-000000000001';
delete from job_submissions where workspace_id = '00000000-0000-4000-8000-000000000001';
delete from job_rates where workspace_id = '00000000-0000-4000-8000-000000000001';
delete from workers where workspace_id = '00000000-0000-4000-8000-000000000001';

-- 1. Master pekerja
insert into workers (id, workspace_id, name, sector, phone, daily_avg_output, status) values
  ('11111111-1111-4111-8111-111111111101', '00000000-0000-4000-8000-000000000001', 'Ani Lestari',    'Konveksi',      '0812-3456-7890', 120, 'Aktif'),
  ('11111111-1111-4111-8111-111111111102', '00000000-0000-4000-8000-000000000001', 'Rina Kusuma',    'Konveksi',      '0813-1111-2222', 110, 'Aktif'),
  ('11111111-1111-4111-8111-111111111103', '00000000-0000-4000-8000-000000000001', 'Dedi Kurniawan', 'Konveksi',      '0813-5555-6666',  90, 'Aktif'),
  ('11111111-1111-4111-8111-111111111104', '00000000-0000-4000-8000-000000000001', 'Sari Handayani', 'Konveksi',      '0812-2222-3333', 100, 'Aktif'),
  ('11111111-1111-4111-8111-111111111201', '00000000-0000-4000-8000-000000000001', 'Budi Santoso',   'Kurir lokal',   '0813-3333-4444',  70, 'Aktif'),
  ('11111111-1111-4111-8111-111111111202', '00000000-0000-4000-8000-000000000001', 'Tono Wijaya',    'Kurir lokal',   '0812-7777-8888',  65, 'Aktif'),
  ('11111111-1111-4111-8111-111111111301', '00000000-0000-4000-8000-000000000001', 'Maya Anggraini', 'Agensi konten', '0813-9999-0000',   6, 'Aktif'),
  ('11111111-1111-4111-8111-111111111302', '00000000-0000-4000-8000-000000000001', 'Nadia Putri',    'Agensi konten', '0812-4444-5555',   5, 'Aktif');

-- 2. Master jenis job & tarif
insert into job_rates (id, workspace_id, job_name, sector, unit, default_rate, effective_date, is_active) values
  ('22222222-2222-4222-8222-222222222101', '00000000-0000-4000-8000-000000000001', 'Jahit Kemeja Linen',        'Konveksi',      'pcs',      3000, '2026-11-01', true),
  ('22222222-2222-4222-8222-222222222102', '00000000-0000-4000-8000-000000000001', 'Jahit Tunik Katun',         'Konveksi',      'pcs',      4000, '2026-11-01', true),
  ('22222222-2222-4222-8222-222222222103', '00000000-0000-4000-8000-000000000001', 'Obras & Pasang Kancing',    'Konveksi',      'pcs',      2000, '2026-11-01', true),
  ('22222222-2222-4222-8222-222222222201', '00000000-0000-4000-8000-000000000001', 'Edit Video Reels Produk',   'Agensi konten', 'konten',  125000, '2026-11-01', true),
  ('22222222-2222-4222-8222-222222222301', '00000000-0000-4000-8000-000000000001', 'Antar Paket Zona Barat',    'Kurir lokal',   'paket',    4000, '2026-11-01', true);

-- 3. Setoran & hasil kerja Juli–Desember 2026
with days as (
  select d::date as work_date
  from generate_series('2026-07-01'::date, '2026-12-31'::date, '1 day') as d
),
assignments(worker_id, job_rate_id, day_offset, base_qty) as (
  values
    ('11111111-1111-4111-8111-111111111101'::uuid, '22222222-2222-4222-8222-222222222101'::uuid, 1, 70),
    ('11111111-1111-4111-8111-111111111102'::uuid, '22222222-2222-4222-8222-222222222102'::uuid, 2, 80),
    ('11111111-1111-4111-8111-111111111103'::uuid, '22222222-2222-4222-8222-222222222103'::uuid, 3, 60),
    ('11111111-1111-4111-8111-111111111104'::uuid, '22222222-2222-4222-8222-222222222101'::uuid, 4, 55),
    ('11111111-1111-4111-8111-111111111201'::uuid, '22222222-2222-4222-8222-222222222301'::uuid, 5, 40),
    ('11111111-1111-4111-8111-111111111202'::uuid, '22222222-2222-4222-8222-222222222301'::uuid, 6, 35),
    ('11111111-1111-4111-8111-111111111301'::uuid, '22222222-2222-4222-8222-222222222201'::uuid, 1, 4),
    ('11111111-1111-4111-8111-111111111302'::uuid, '22222222-2222-4222-8222-222222222201'::uuid, 4, 3)
),
computed as (
  select
    d.work_date,
    a.worker_id,
    a.job_rate_id,
    a.day_offset,
    a.base_qty,
    case
      when jr.unit = 'konten' then a.base_qty + ((extract(day from d.work_date)::int * (a.day_offset + 1)) % 4)
      else a.base_qty + ((extract(day from d.work_date)::int * (a.day_offset + 1)) % 21)
    end as qty,
    (extract(day from d.work_date)::int + a.day_offset) as day_seed
  from days d
  cross join assignments a
  join job_rates jr on jr.id = a.job_rate_id
  -- hari libur bergiliran per pekerja
  where (extract(day from d.work_date)::int + a.day_offset) % 6 <> 0
)
insert into job_submissions (
  workspace_id, worker_id, job_rate_id, job_name, sector,
  submitted_qty, accepted_qty, unit, applied_rate, status, source, work_date
)
select
  '00000000-0000-4000-8000-000000000001'::uuid,
  c.worker_id,
  c.job_rate_id,
  jr.job_name,
  jr.sector,
  c.qty as submitted_qty,
  case
    when c.day_seed % 13 = 0 then 0
    when c.work_date >= '2026-12-30' and (c.day_seed % 2 = 0) then 0
    else greatest(0, c.qty - ((extract(day from c.work_date)::int * 3 + c.day_offset) % 4))
  end as accepted_qty,
  jr.unit,
  jr.default_rate,
  case
    when c.day_seed % 13 = 0 then 'Ditolak QC'
    when c.work_date >= '2026-12-30' and (c.day_seed % 2 = 0) then 'Dikirim'
    when c.work_date between '2026-12-21' and '2026-12-27' then 'Masuk payroll'
    when c.work_date <= '2026-12-20' then 'Dibayar'
    else 'Diverifikasi'
  end as status,
  'MANUAL',
  c.work_date
from computed c
join job_rates jr on jr.id = c.job_rate_id;

-- 4. Contoh proposal AI yang menunggu keputusan manusia (HITL)
insert into ai_proposals (
  id, workspace_id, raw_prompt, reasoning_trace, proposed_items, anomaly_warning, status
) values (
  '33333333-3333-4333-8333-333333333301',
  '00000000-0000-4000-8000-000000000001',
  'Masukin setoran Rina 950 pcs jahit tunik',
  '[
    {"tool": "ekstrak_entitas()", "status": "done", "detail": "Rina Kusuma · 950 pcs"},
    {"tool": "cek_tarif_pekerja()", "status": "done", "detail": "Tarif aktif: Rp4.000/pcs"},
    {"tool": "deteksi_anomali()", "status": "warn", "detail": "Lonjakan +764% dari rata-rata harian (110 pcs)"}
  ]'::jsonb,
  '[
    {
      "worker_id": "11111111-1111-4111-8111-111111111102",
      "worker_name": "Rina Kusuma",
      "job_name": "Jahit Tunik Katun",
      "job_rate_id": "22222222-2222-4222-8222-222222222102",
      "sector": "Konveksi",
      "qty": 950,
      "unit": "pcs",
      "rate": 4000,
      "subtotal": 3800000
    }
  ]'::jsonb,
  'Terdeteksi lonjakan jumlah (950 pcs vs rata-rata 110 pcs). Wajib tinjau manusia sebelum masuk payroll.',
  'PENDING_APPROVAL'
);

commit;
