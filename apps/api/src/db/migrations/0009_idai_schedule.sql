-- Switch master vaccine schedule from Kemenkes KMK 1098/2024 to IDAI (Jadwal Imunisasi Anak 2024).
-- Destructive: resets existing vaccination records (AEFI records cascade via FK).
DELETE FROM vaccination_records;

DELETE FROM vaccine_schedules WHERE version = 'ID-KMK1098-2024-v1';

INSERT INTO vaccine_schedules (code, country_code, version, vaccine_name, dose_number, age_months, source) VALUES
  ('ID-IDAI-2024-v1:Hepatitis B:1', 'ID', 'ID-IDAI-2024-v1', 'Hepatitis B', 1, 0, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:BCG:1', 'ID', 'ID-IDAI-2024-v1', 'BCG', 1, 1, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:b-OPV:1', 'ID', 'ID-IDAI-2024-v1', 'b-OPV', 1, 1, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:b-OPV:2', 'ID', 'ID-IDAI-2024-v1', 'b-OPV', 2, 2, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:b-OPV:3', 'ID', 'ID-IDAI-2024-v1', 'b-OPV', 3, 3, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:b-OPV:4', 'ID', 'ID-IDAI-2024-v1', 'b-OPV', 4, 4, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:IPV:1', 'ID', 'ID-IDAI-2024-v1', 'IPV', 1, 4, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:DPT-HB-Hib:1', 'ID', 'ID-IDAI-2024-v1', 'DPT-HB-Hib', 1, 2, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:DPT-HB-Hib:2', 'ID', 'ID-IDAI-2024-v1', 'DPT-HB-Hib', 2, 3, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:DPT-HB-Hib:3', 'ID', 'ID-IDAI-2024-v1', 'DPT-HB-Hib', 3, 4, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:DPT-HB-Hib:4', 'ID', 'ID-IDAI-2024-v1', 'DPT-HB-Hib', 4, 18, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:PCV:1', 'ID', 'ID-IDAI-2024-v1', 'PCV', 1, 2, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:PCV:2', 'ID', 'ID-IDAI-2024-v1', 'PCV', 2, 3, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:PCV:3', 'ID', 'ID-IDAI-2024-v1', 'PCV', 3, 12, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:Rotavirus:1', 'ID', 'ID-IDAI-2024-v1', 'Rotavirus', 1, 2, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:Rotavirus:2', 'ID', 'ID-IDAI-2024-v1', 'Rotavirus', 2, 3, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:Rotavirus:3', 'ID', 'ID-IDAI-2024-v1', 'Rotavirus', 3, 4, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:Influenza:1', 'ID', 'ID-IDAI-2024-v1', 'Influenza', 1, 6, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:Influenza:2', 'ID', 'ID-IDAI-2024-v1', 'Influenza', 2, 7, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:MR/MMR:1', 'ID', 'ID-IDAI-2024-v1', 'MR/MMR', 1, 9, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:MMR:1', 'ID', 'ID-IDAI-2024-v1', 'MMR', 1, 15, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:JE:1', 'ID', 'ID-IDAI-2024-v1', 'JE', 1, 9, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:Varicella:1', 'ID', 'ID-IDAI-2024-v1', 'Varicella', 1, 12, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:Varicella:2', 'ID', 'ID-IDAI-2024-v1', 'Varicella', 2, 18, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:Hepatitis A:1', 'ID', 'ID-IDAI-2024-v1', 'Hepatitis A', 1, 12, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak'),
  ('ID-IDAI-2024-v1:Hepatitis A:2', 'ID', 'ID-IDAI-2024-v1', 'Hepatitis A', 2, 18, 'https://www.idai.or.id/article/klinik/imunisasi/jadwal-imunisasi-anak');

-- Backfill: create vaccination records for all active Indonesian children.
INSERT INTO vaccination_records (child_id, vaccine_schedule_id, created_by)
SELECT c.id, s.id, c.parent_id
FROM children c
CROSS JOIN vaccine_schedules s
WHERE c.status = 'active'
  AND c.country_code = 'ID'
  AND s.version = 'ID-IDAI-2024-v1'
ON CONFLICT (child_id, vaccine_schedule_id) DO NOTHING;
