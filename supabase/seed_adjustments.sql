-- =============================================================================
-- Gajiin — Seed contoh bonus, potongan, & kasbon untuk workspace demo
-- Aman dijalankan ulang (tidak menyentuh workers / job_submissions / ai_proposals).
-- =============================================================================

begin;

delete from kasbon_entries where workspace_id = '00000000-0000-4000-8000-000000000001';
delete from payroll_adjustments where workspace_id = '00000000-0000-4000-8000-000000000001';

-- 1. Pinjaman kasbon awal pekerja
insert into kasbon_entries (id, workspace_id, worker_id, entry_type, amount, notes, entry_date) values
  ('44444444-4444-4444-8444-444444444101', '00000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', 'pinjaman', 300000, 'Kasbon kebutuhan keluarga', '2026-12-10'),
  ('44444444-4444-4444-8444-444444444102', '00000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111201', 'pinjaman', 200000, 'Kasbon servis motor', '2026-12-14'),
  ('44444444-4444-4444-8444-444444444103', '00000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111103', 'pinjaman', 100000, 'Kasbon harian', '2026-12-20');

-- 2. Penyesuaian payroll periode 21-27 Des 2026 (minggu lalu)
select add_payroll_adjustment(
  '00000000-0000-4000-8000-000000000001'::uuid,
  '11111111-1111-4111-8111-111111111101'::uuid,
  '2026-12-21'::date,
  '2026-12-27'::date,
  'kasbon',
  100000,
  'Cicilan kasbon minggu 21-27 Des'
);

-- 3. Penyesuaian payroll periode berjalan 28 Des 2026 - 3 Jan 2027
select add_payroll_adjustment(
  '00000000-0000-4000-8000-000000000001'::uuid,
  '11111111-1111-4111-8111-111111111101'::uuid,
  '2026-12-28'::date,
  '2027-01-03'::date,
  'bonus',
  50000,
  'Bonus target mingguan'
);

select add_payroll_adjustment(
  '00000000-0000-4000-8000-000000000001'::uuid,
  '11111111-1111-4111-8111-111111111101'::uuid,
  '2026-12-28'::date,
  '2027-01-03'::date,
  'kasbon',
  100000,
  'Cicilan kasbon mingguan'
);

select add_payroll_adjustment(
  '00000000-0000-4000-8000-000000000001'::uuid,
  '11111111-1111-4111-8111-111111111102'::uuid,
  '2026-12-28'::date,
  '2027-01-03'::date,
  'bonus',
  150000,
  'Bonus kualitas jahitan'
);

select add_payroll_adjustment(
  '00000000-0000-4000-8000-000000000001'::uuid,
  '11111111-1111-4111-8111-111111111201'::uuid,
  '2026-12-28'::date,
  '2027-01-03'::date,
  'potongan',
  20000,
  'Potongan keterlambatan pengiriman'
);

select add_payroll_adjustment(
  '00000000-0000-4000-8000-000000000001'::uuid,
  '11111111-1111-4111-8111-111111111201'::uuid,
  '2026-12-28'::date,
  '2027-01-03'::date,
  'kasbon',
  50000,
  'Cicilan kasbon mingguan'
);

commit;
