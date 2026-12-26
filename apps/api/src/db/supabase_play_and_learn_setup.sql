-- ============================================================
-- Golden Age — Play & Learn + Custom Family Bank (Supabase Setup)
-- Includes:
--   1. Migration 0014_play_and_learn.sql (3 tables + indexes)
--   2. Migration 0015_custom_play_bank.sql (2 tables + indexes)
--   3. Seed data: 36 bilingual play_activities records (idempotent)
-- Safe to run multiple times in Supabase SQL Editor.
-- ============================================================

BEGIN;

-- ── 1. Play & Learn tables (0014) ──
CREATE TABLE IF NOT EXISTS "public"."play_activities" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "code" varchar(64) NOT NULL,
  "age_range" varchar(16) NOT NULL,
  "domain" varchar(32) NOT NULL,
  "title_id" varchar(200) NOT NULL,
  "title_en" varchar(200) NOT NULL,
  "summary_id" text NOT NULL,
  "summary_en" text NOT NULL,
  "steps_id" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "steps_en" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "materials_id" varchar(255) NOT NULL,
  "materials_en" varchar(255) NOT NULL,
  "why_it_matters_id" text NOT NULL,
  "why_it_matters_en" text NOT NULL,
  "duration_minutes" integer DEFAULT 10 NOT NULL,
  "milestone_codes" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "mode" varchar(20) DEFAULT 'offline' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "play_activities_code_unique" UNIQUE ("code")
);

CREATE INDEX IF NOT EXISTS "play_activities_age_range_idx"
  ON "public"."play_activities" ("age_range");

CREATE TABLE IF NOT EXISTS "public"."play_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "child_id" uuid NOT NULL,
  "activity_id" uuid,
  "custom_title" varchar(200) NOT NULL,
  "domain" varchar(32) NOT NULL,
  "reaction" varchar(20) NOT NULL,
  "notes" text,
  "duration_minutes" integer DEFAULT 10 NOT NULL,
  "played_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "play_logs_child_id_children_id_fk"
    FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade,
  CONSTRAINT "play_logs_activity_id_play_activities_id_fk"
    FOREIGN KEY ("activity_id") REFERENCES "public"."play_activities"("id") ON DELETE set null,
  CONSTRAINT "play_logs_created_by_users_id_fk"
    FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE cascade
);

CREATE INDEX IF NOT EXISTS "play_logs_child_played_at_idx"
  ON "public"."play_logs" ("child_id", "played_at" DESC);

CREATE TABLE IF NOT EXISTS "public"."child_play_preferences" (
  "child_id" uuid PRIMARY KEY NOT NULL,
  "daily_telegram_play" boolean DEFAULT false NOT NULL,
  "screen_time_limit_minutes" integer DEFAULT 10 NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "child_play_preferences_child_id_children_id_fk"
    FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade
);

-- ── 2. Custom Family Content Bank tables (0015) ──
CREATE TABLE IF NOT EXISTS "public"."custom_sound_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "category" varchar(32) NOT NULL,
  "label_id" varchar(80) NOT NULL,
  "label_en" varchar(80) NOT NULL,
  "sound_cue_id" varchar(160) NOT NULL,
  "sound_cue_en" varchar(160) NOT NULL,
  "fun_fact_id" text NOT NULL,
  "fun_fact_en" text NOT NULL,
  "image_url" text,
  "audio_url" text,
  "icon_key" varchar(32) DEFAULT 'music' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "custom_sound_items_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade
);

CREATE INDEX IF NOT EXISTS "custom_sound_items_user_id_idx"
  ON "public"."custom_sound_items" ("user_id");

CREATE TABLE IF NOT EXISTS "public"."custom_stories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "age_label_id" varchar(40) DEFAULT '2–5 Tahun' NOT NULL,
  "age_label_en" varchar(40) DEFAULT '2–5 Years' NOT NULL,
  "domain" varchar(32) DEFAULT 'language' NOT NULL,
  "title_id" varchar(160) NOT NULL,
  "title_en" varchar(160) NOT NULL,
  "summary_id" text NOT NULL,
  "summary_en" text NOT NULL,
  "pages" jsonb NOT NULL,
  "discussion_id" text NOT NULL,
  "discussion_en" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "custom_stories_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade
);

CREATE INDEX IF NOT EXISTS "custom_stories_user_id_idx"
  ON "public"."custom_stories" ("user_id");

-- ── 3. Seed play_activities (36 records) ──
INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:0-3:FM-01', '0-3', 'fine_motor',
  'Ikuti Kartu Kontras', 'Follow the Contrast Card', 'Gerakkan kartu hitam-putih pelan untuk melatih fokus mata bayi.', 'Move a simple high-contrast card slowly to support visual tracking.',
  '"[\"Pegang kartu hitam-putih sekitar 20–25 cm dari wajah bayi.\",\"Geser perlahan ke kiri dan ke kanan.\",\"Berhenti sejenak bila bayi menatap fokus lalu tersenyum.\"]"'::jsonb, '"[\"Hold a black-and-white card 20–25 cm from baby''s face.\",\"Glide it slowly from left to right.\",\"Pause warmly whenever baby locks focus.\"]"'::jsonb, 'Kertas gambar hitam-putih buatan sendiri', 'Simple homemade black-and-white card',
  'Membantu koordinasi mata dan perkembangan penglihatan awal.', 'Supports early eye tracking and visual development.',
  5, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:0-3:GM-01', '0-3', 'gross_motor',
  'Tummy Time Hangat', 'Gentle Tummy Time', 'Latih kekuatan leher dan bahu bayi sambil menatap wajah orang tua.', 'Build neck and shoulder strength while bonding face-to-face.',
  '"[\"Bentangkan selimut tipis di alas rata yang aman.\",\"Tengkurapkan bayi selama 1–2 menit saat ia terjaga dan nyaman.\",\"Berbaring di depannya sambil tersenyum dan berbicara lembut.\"]"'::jsonb, '"[\"Spread a soft blanket on a flat, safe surface.\",\"Place baby on their tummy for 1–2 minutes while awake and calm.\",\"Lie face-to-face, smiling and talking softly.\"]"'::jsonb, 'Selimut tipis, bantal gulung kecil', 'Thin blanket, small rolled towel',
  'Menguatkan otot leher, punggung, dan mempersiapkan kemampuan berguling.', 'Strengthens neck and back muscles to prepare for rolling.',
  5, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:0-3:LG-01', '0-3', 'language',
  'Obrolan Wajah ke Wajah', 'Face-to-Face Cooing Chat', 'Tirukan bunyi lembut bayi seperti bergumam untuk melatih giliran bicara.', 'Echo baby''s soft coos to build early turn-taking language.',
  '"[\"Gendong bayi menghadap wajah Anda.\",\"Tunggu hingga bayi mengeluarkan suara ''aah'' atau ''ooh''.\",\"Tirukan dengan nada hangat lalu beri jeda agar ia membalas.\"]"'::jsonb, '"[\"Hold baby facing you comfortably.\",\"Wait for a soft coo or sound.\",\"Echo it warmly, then pause to let baby respond.\"]"'::jsonb, 'Tanpa alat — cukup suara Anda', 'No props needed — just your voice',
  'Mengajarkan pola percakapan dua arah sejak dini.', 'Teaches the rhythm of back-and-forth conversation.',
  5, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:0-3:SE-01', '0-3', 'social_emotional',
  'Pijat & Nyanyi Pelan', 'Calm Massage & Lullaby', 'Sentuhan lembut di tangan dan kaki disertai senandung menenangkan.', 'Gentle hand and foot strokes paired with soft humming.',
  '"[\"Pastikan tangan hangat dan ruangan nyaman.\",\"Usap lembut telapak kaki dan tangan bayi dengan gerakan memutar pelan.\",\"Bersenandung lembut selama sesi berlangsung.\"]"'::jsonb, '"[\"Warm your hands in a comfortable room.\",\"Gently stroke baby''s hands and feet in slow circles.\",\"Hum a familiar lullaby calmly.\"]"'::jsonb, 'Minyak bayi secukupnya (opsional)', 'Baby oil (optional)',
  'Membangun rasa aman dan kelekatan emosional yang hangat.', 'Builds emotional security and parent-baby attachment.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:12-18:FM-01', '12-18', 'fine_motor',
  'Tumpuk 2–3 Cangkir Plastik', 'Stack 2–3 Plastic Cups', 'Susun menara sederhana lalu jatuhkan bersama untuk melatih kontrol tangan.', 'Stack a small tower of cups and knock it down joyfully.',
  '"[\"Siapkan 3–4 cangkir plastik atau balok besar yang rata.\",\"Contohkan menumpuk dua cangkir secara perlahan.\",\"Ajak anak menaruh cangkir berikutnya dan tertawa saat roboh.\"]"'::jsonb, '"[\"Gather 3–4 lightweight plastic cups or large blocks.\",\"Demonstrate stacking two cups slowly.\",\"Let toddler add the next cup and giggle when it tumbles.\"]"'::jsonb, '3–4 cangkir plastik tahan pecah', '3–4 sturdy plastic cups',
  'Melatih koordinasi presisi mata-tangan dan kesabaran awal.', 'Refines hand-eye precision and early problem-solving.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:12-18:GM-01', '12-18', 'gross_motor',
  'Dorong Keranjang Ringan', 'Push the Laundry Basket', 'Gunakan keranjang pakaian ringan sebagai media melatih jalan dan keseimbangan.', 'Let toddler push a light basket across the room for walking confidence.',
  '"[\"Isi keranjang plastik ringan dengan beberapa boneka agar tidak terlalu cepat meluncur.\",\"Ajak anak mendorongnya melewati jalur lantai yang lapang.\",\"Awasi dan rayakan setiap beberapa langkah.\"]"'::jsonb, '"[\"Add a couple of soft towels inside a light plastic basket.\",\"Invite toddler to push it across a clear floor path.\",\"Stay nearby and celebrate their progress.\"]"'::jsonb, 'Keranjang plastik ringan & handuk', 'Light laundry basket and soft towels',
  'Mengasah keseimbangan berdiri dan rasa percaya diri berjalan.', 'Builds walking balance and spatial confidence.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:12-18:LG-01', '12-18', 'language',
  'Tunjuk Anggota Tubuh', 'Point to Body Parts', 'Ucapkan ''mana hidung?'' atau ''mana telinga?'' sambil menunjuk bersama.', 'Ask playfully ''where is your nose?'' and point together.',
  '"[\"Duduk santai di depan anak.\",\"Tunjuk hidung Anda lalu hidung anak sambil menyebut ''hidung!''.\",\"Lanjutkan dengan mata, telinga, dan perut.\"]"'::jsonb, '"[\"Sit comfortably facing your child.\",\"Point to your nose then theirs, saying ''nose!''.\",\"Try eyes, ears, and tummy next.\"]"'::jsonb, 'Tanpa alat', 'No props needed',
  'Menambah kosakata konkret dan pemahaman instruksi sederhana.', 'Expands receptive vocabulary and body awareness.',
  5, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:12-18:SE-01', '12-18', 'social_emotional',
  'Bantu Masukkan Mainan ke Kotak', 'Clean-Up Basket Helper', 'Jadikan merapikan 2–3 mainan sebagai permainan singkat yang menyenangkan.', 'Turn putting away 2–3 toys into a proud helper game.',
  '"[\"Letakkan kotak mainan terbuka di lantai.\",\"Masukkan satu mainan sambil berkata ''masuk ke rumah ya!''.\",\"Ajak anak memasukkan mainan berikutnya lalu beri pelukan bangga.\"]"'::jsonb, '"[\"Place an open toy box on the floor.\",\"Drop one toy inside saying ''home time, toy!''.\",\"Invite your child to drop the next one and praise warmly.\"]"'::jsonb, 'Kotak mainan & 3 mainan besar', 'Open box and 3 large toys',
  'Membangun rasa mampu, mandiri, dan rutinitas positif.', 'Builds early independence and positive daily habits.',
  8, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:18-24:FM-01', '18-24', 'fine_motor',
  'Coret Bebas Krayon Besar', 'Jumbo Crayon Scribbles', 'Biarkan anak bereksplorasi membuat garis bebas di kertas lebar.', 'Let toddler explore making free lines with safe jumbo crayons.',
  '"[\"Tempelkan kertas lebar di meja atau lantai agar tidak bergeser.\",\"Berikan krayon ukuran besar (aman tidak mudah patah).\",\"Biarkan anak mencoret bebas sambil sebut warna yang dipilih.\"]"'::jsonb, '"[\"Tape a large sheet of paper down so it stays steady.\",\"Offer chunky non-toxic crayons.\",\"Name the colors playfully as your child scribbles.\"]"'::jsonb, 'Kertas besar & krayon jumbo aman', 'Large paper and chunky non-toxic crayons',
  'Menguatkan otot jari dan kreativitas ekspresi awal.', 'Strengthens finger muscles and early creative expression.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:18-24:GM-01', '18-24', 'gross_motor',
  'Tendang & Tangkap Bola Besar', 'Kick & Roll the Big Ball', 'Bermain menendang pelan bola ringan bolak-balik di ruang terbuka aman.', 'Gently kick and roll a soft ball back and forth.',
  '"[\"Pilih area lapang tanpa benda mudah pecah.\",\"Contohkan menendang pelan bola ke arah anak.\",\"Ajak anak menendang balik tanpa terburu-buru.\"]"'::jsonb, '"[\"Clear a safe open floor or yard space.\",\"Kick a soft ball gently toward your child.\",\"Encourage kicking or rolling it back.\"]"'::jsonb, 'Bola karet atau busa ukuran sedang', 'Medium soft foam or rubber ball',
  'Melatih keseimbangan satu kaki dan koordinasi tubuh.', 'Builds single-leg balance and whole-body coordination.',
  12, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:18-24:LG-01', '18-24', 'language',
  'Membaca Buku Gambar 5 Menit', '5-Minute Picture Book Chat', 'Ajak anak menunjuk gambar hewan atau buah dan menirukan bunyinya.', 'Invite toddler to point at animals or fruits and echo sounds.',
  '"[\"Duduk nyaman berdampingan dengan buku bergambar sederhana.\",\"Ajukan pertanyaan ringan: ''mana kucing? suara kucing apa?''\",\"Biarkan anak membalik halaman sendiri.\"]"'::jsonb, '"[\"Snuggle together with a simple board book.\",\"Ask gently: ''where''s the cat? what sound does it make?''\",\"Let your child turn the pages.\"]"'::jsonb, '1 buku bergambar halaman tebal', '1 sturdy picture board book',
  'Mendorong lonjakan kosakata dan kecintaan membaca.', 'Sparks vocabulary growth and early love for books.',
  8, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:18-24:SE-01', '18-24', 'social_emotional',
  'Suapi Boneka Kesayangan', 'Feed the Teddy Pretend Play', 'Permainan pura-pura merawat boneka untuk menumbuhkan empati.', 'Simple pretend-play feeding a plush toy to nurture empathy.',
  '"[\"Siapkan sendok mainan dan mangkuk plastik kosong.\",\"Contohkan menyuapi boneka sambil berkata ''boneka makan ya''.\",\"Ajak anak memberi minum atau memeluk boneka.\"]"'::jsonb, '"[\"Bring a toy spoon, empty bowl, and plush toy.\",\"Pretend to feed the toy saying ''yummy snack!''.\",\"Invite your child to offer a sip or a gentle hug.\"]"'::jsonb, 'Boneka, sendok & mangkuk plastik', 'Plush toy, plastic spoon, and bowl',
  'Menumbuhkan imajinasi simbolik dan empati sosial.', 'Fosters symbolic imagination and caring empathy.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:24-36:FM-01', '24-36', 'fine_motor',
  'Sortir Warna dengan Sendok', 'Color Sorting with a Spoon', 'Pindahkan benda besar berwarna ke mangkuk yang sesuai memakai sendok.', 'Scoop large colored items into matching bowls.',
  '"[\"Siapkan 2–3 mangkuk dengan kertas warna berbeda.\",\"Masukkan balok atau pom-pom besar (aman tidak tertelan) ke wadah utama.\",\"Ajak anak memindahkan menggunakan sendok besar sambil sebut warnanya.\"]"'::jsonb, '"[\"Set out 2–3 bowls labeled with simple color paper.\",\"Place large child-safe blocks or pom-poms in one bowl.\",\"Scoop and sort by color together, naming each color.\"]"'::jsonb, 'Mangkuk plastik, sendok besar, balok besar warna', 'Bowls, large spoon, large colored blocks',
  'Melatih kontrol pergelangan tangan, fokus, dan konsep warna.', 'Refines wrist control, focus, and color matching.',
  15, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:24-36:GM-01', '24-36', 'gross_motor',
  'Lompat di Garis Lakban', 'Jump the Tape Line', 'Tempel garis lurus pendek di lantai lalu ajak anak melompat dua kaki.', 'Place masking tape lines on the floor for playful two-foot hops.',
  '"[\"Buat 3 garis lakban kertas berjarak 25–30 cm.\",\"Contohkan melompat pelan melewati garis dengan dua kaki.\",\"Ubah variasi menjadi berjalan jinjit di sepanjang garis.\"]"'::jsonb, '"[\"Stick 3 masking tape lines about 25–30 cm apart.\",\"Show gentle two-foot jumps over each line.\",\"Try tiptoeing along the line next.\"]"'::jsonb, 'Lakban kertas aman untuk lantai', 'Floor-safe masking tape',
  'Mengasah keseimbangan dinamis dan koordinasi otot kaki.', 'Builds dynamic balance and lower-body strength.',
  12, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:24-36:LG-01', '24-36', 'language',
  'Permainan ''Aku Lihat…''', 'Simple ''I Spy'' at Home', 'Ajak anak mencari benda berdasarkan warna atau fungsi sederhana.', 'Spot everyday household items by color or simple clues.',
  '"[\"Katakan: ''Mama lihat sesuatu berwarna biru… apa ya?''\",\"Bantu dengan petunjuk arah bila anak masih bingung.\",\"Ganti giliran agar anak juga mencoba memberi petunjuk.\"]"'::jsonb, '"[\"Say playfully: ''I spy something yellow in this room!''\",\"Give gentle hints if your child needs a nudge.\",\"Swap turns so they practice describing too.\"]"'::jsonb, 'Tanpa alat — benda rumah tangga', 'Everyday room items',
  'Memperkuat kalimat 2–3 kata, kosakata sifat, dan fokus mendengar.', 'Encourages 2–3 word phrases and attentive listening.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:24-36:SE-01', '24-36', 'social_emotional',
  'Tebak Wajah Perasaan', 'Mirror Feeling Faces', 'Latih ekspresi senang, sedih, kaget, dan tenang sambil bercermin.', 'Practice happy, sad, surprised, and calm faces in a mirror.',
  '"[\"Ajak anak membuat wajah tersenyum lalu sebut ''ini senang''.\",\"Coba ekspresi kaget, mengantuk, lalu tarik napas ''tenang''.\",\"Tanyakan kapan ia biasanya merasa senang.\"]"'::jsonb, '"[\"Make a big smile together and say ''happy!''.\",\"Try surprised, sleepy, then take a calm breath.\",\"Ask what makes your child feel happy today.\"]"'::jsonb, 'Cermin (opsional)', 'Mirror (optional)',
  'Membantu anak mengenali dan mengungkapkan emosi dengan kata.', 'Helps toddlers name and regulate big feelings.',
  8, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:3-6:FM-01', '3-6', 'fine_motor',
  'Raih & Genggam Kain Lembut', 'Grasp the Soft Scarf', 'Latih genggaman kedua tangan menggunakan kain bersih yang ringan.', 'Practice two-handed grasping with a lightweight clean scarf.',
  '"[\"Gantung atau kibaskan kain bersih sedikit di atas dada bayi.\",\"Biarkan bayi mengulurkan tangan dan menggenggamnya.\",\"Tarik perlahan untuk bermain tarik-tarik lembut.\"]"'::jsonb, '"[\"Hold a clean light scarf just above baby''s chest.\",\"Let baby reach out and grasp the fabric.\",\"Play a gentle tug-and-smile game.\"]"'::jsonb, 'Kain katun atau syal ringan bersih', 'Clean lightweight cotton scarf',
  'Menguatkan koordinasi mata-tangan dan refleks menggenggam sadar.', 'Strengthens hand-eye coordination and purposeful grasping.',
  8, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:3-6:GM-01', '3-6', 'gross_motor',
  'Ajak Berguling dengan Mainan', 'Reach & Roll Play', 'Letakkan mainan ringan di samping tubuh agar bayi berlatih memiringkan badan.', 'Place a soft toy to the side to encourage turning and rolling.',
  '"[\"Baringkan bayi telentang di matras aman.\",\"Bunyikan mainan lembut di sisi kanan atau kiri bahunya.\",\"Beri dukungan ringan di pinggul bila ia mencoba berguling.\"]"'::jsonb, '"[\"Lay baby on their back on a safe play mat.\",\"Shake a soft toy slightly to the left or right.\",\"Offer gentle hip support if they try to roll.\"]"'::jsonb, 'Mainan lunak atau kerincingan', 'Soft toy or gentle rattle',
  'Melatih koordinasi otot inti untuk berguling dua arah.', 'Builds core coordination for rolling both ways.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:3-6:LG-01', '3-6', 'language',
  'Sebut Nama Benda di Rumah', 'Name the Room Tour', 'Gendong bayi berkeliling sambil menyebut benda di sekitar dengan jelas.', 'Walk calmly around the room naming everyday objects warmly.',
  '"[\"Ajak bayi mendekati jendela, lampu, atau tanaman aman.\",\"Tunjuk benda dan ucapkan namanya pelan serta berulang.\",\"Amati ekspresi mata bayi dan beri pujian saat ia menoleh.\"]"'::jsonb, '"[\"Bring baby near a window, lamp, or safe plant.\",\"Point and say the word clearly a few times.\",\"Smile warmly whenever baby turns to look.\"]"'::jsonb, 'Tanpa alat — benda di sekitar rumah', 'Everyday household items',
  'Memperkaya paparan kosakata dan pemahaman suara.', 'Builds early listening comprehension and vocabulary exposure.',
  8, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:3-6:SE-01', '3-6', 'social_emotional',
  'Cilukba Wajah Cermin', 'Mirror Peek-a-Boo', 'Bermain cilukba di depan cermin aman untuk memancing tawa dan rasa ingin tahu.', 'Play gentle peek-a-boo with a safe mirror to spark joyful smiles.',
  '"[\"Duduk bersama bayi di depan cermin yang kokoh.\",\"Tutup wajah Anda sebentar dengan tangan lalu buka sambil berkata ''cilukba!''.\",\"Ajak bayi melihat ekspresi senyumnya sendiri.\"]"'::jsonb, '"[\"Sit together safely in front of a sturdy mirror.\",\"Cover your face briefly, then smile and say ''peek-a-boo!''.\",\"Pause so baby enjoys spotting your smile.\"]"'::jsonb, 'Cermin aman yang kokoh', 'Sturdy child-safe mirror',
  'Mendorong ekspresi sosial, tawa, dan pengenalan wajah.', 'Encourages joyful social interaction and facial recognition.',
  5, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:36-48:FM-01', '36-48', 'fine_motor',
  'Meronce Sedotan Besar', 'Thread Large Paper Straws', 'Masukkan potongan sedotan kertas besar ke tali sepatu untuk kalung mainan.', 'String cut paper straws onto a shoelace to make a pattern chain.',
  '"[\"Potong sedotan kertas warna menjadi ukuran 3–4 cm.\",\"Ikat simpul besar di salah satu ujung tali sepatu.\",\"Ajak anak memasukkan sedotan sambil mencoba pola warna sederhana.\"]"'::jsonb, '"[\"Cut thick paper straws into 3–4 cm pieces.\",\"Tie a big stopper knot at one end of a shoelace.\",\"Thread together and try alternating two colors.\"]"'::jsonb, 'Sedotan kertas besar & tali sepatu', 'Thick paper straws and a shoelace',
  'Sangat bagus untuk fokus, koordinasi dua tangan, dan kesiapan menulis.', 'Builds fine finger control, focus, and early patterning.',
  15, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:36-48:GM-01', '36-48', 'gross_motor',
  'Jembatan Bantal Keseimbangan', 'Pillow Balance Path', 'Susun beberapa bantal di lantai sebagai jalur rintangan lembut.', 'Line up firm cushions as a gentle indoor obstacle path.',
  '"[\"Susun 3–4 bantal kokoh berjarak langkah kaki di lantai.\",\"Ajak anak menyeberang perlahan sambil merentangkan tangan.\",\"Tambahkan tantangan ringan seperti berhenti 2 detik di bantal tengah.\"]"'::jsonb, '"[\"Arrange 3–4 flat cushions on a non-slip floor.\",\"Walk slowly across with arms stretched wide like an airplane.\",\"Try pausing 2 seconds on the middle pillow.\"]"'::jsonb, '3–4 bantal datar & karpet aman', '3–4 firm cushions and non-slip rug',
  'Melatih koordinasi tubuh, keseimbangan, dan keberanian motorik.', 'Strengthens balance, posture, and motor planning.',
  15, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:36-48:LG-01', '36-48', 'language',
  'Cerita Sambung 3 Kalimat', '3-Sentence Story Chain', 'Buat cerita lucu bergantian dari 1 tokoh sederhana di rumah.', 'Take turns adding one playful sentence to a tiny homemade story.',
  '"[\"Mulai dengan kalimat: ''Suatu pagi, seekor kelinci menemukan topi merah…''\",\"Tanya anak: ''lalu kelinci pergi ke mana?''\",\"Lanjutkan sampai cerita selesai dan beri tepuk tangan.\"]"'::jsonb, '"[\"Start with: ''One morning, a little bunny found a red hat…''\",\"Ask: ''where did the bunny go next?''\",\"Finish the tale together with a happy ending.\"]"'::jsonb, 'Tanpa alat', 'No props needed',
  'Mengasah imajinasi naratif, kosakata, dan alur cerita.', 'Strengthens storytelling, sequencing, and expressive language.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:36-48:SE-01', '36-48', 'social_emotional',
  'Bermain Peran Dokter & Pasien', 'Pretend Doctor Checkup', 'Perankan pemeriksaan boneka untuk mengurangi rasa takut ke dokter.', 'Role-play checking a teddy''s heartbeat to ease clinic jitters.',
  '"[\"Pakai cangkir kertas atau gulungan tisu sebagai stetoskop pura-pura.\",\"Biarkan anak menjadi dokter yang memeriksa boneka.\",\"Ganti peran agar ia belajar menenangkan pasien dengan kata lembut.\"]"'::jsonb, '"[\"Use a paper cup as a pretend stethoscope.\",\"Let your child play doctor to check a teddy bear.\",\"Take turns practicing kind, reassuring words.\"]"'::jsonb, 'Boneka & gelas kertas', 'Plush toy and paper cup',
  'Menumbuhkan empati dan kesiapan emosional saat periksa ke dokter.', 'Builds empathy and reduces fear of real medical visits.',
  15, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:48-60:FM-01', '48-60', 'fine_motor',
  'Lipat Pesawat atau Perahu Kertas', 'Simple Paper Fold Boat', 'Latih ketelitian melipat sudut kertas dan mengikuti urutan langkah.', 'Practice crisp corner folds and following simple step sequences.',
  '"[\"Ambil selembar kertas bekas warna atau koran.\",\"Tunjukkan cara melipat jadi dua lalu membentuk segitiga pelan-pelan.\",\"Hias hasilnya dengan spidol atau krayon.\"]"'::jsonb, '"[\"Grab a sheet of scrap or colored paper.\",\"Fold in half and make simple triangle corners together.\",\"Decorate your paper boat or plane with crayons.\"]"'::jsonb, 'Kertas bekas & krayon', 'Scrap paper and crayons',
  'Melatih koordinasi jari halus dan kesabaran mengikuti instruksi.', 'Strengthens fine motor precision and multi-step focus.',
  15, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:48-60:GM-01', '48-60', 'gross_motor',
  'Engklek Sederhana di Rumah', 'Mini Indoor Hopscotch', 'Latih lompat satu kaki bergantian dan berhitung hingga 6.', 'Practice alternating one-foot hops while counting softly to 6.',
  '"[\"Tempel 5–6 kotak angka menggunakan lakban kertas di lantai.\",\"Contohkan melompat 1 kaki di kotak tunggal dan 2 kaki di kotak ganda.\",\"Hitung bersama dengan ritme santai.\"]"'::jsonb, '"[\"Tape 5–6 numbered squares lightly on the floor.\",\"Show one-foot and two-foot hops slowly.\",\"Count out loud together cheerfully.\"]"'::jsonb, 'Lakban kertas & spidol', 'Masking tape and marker',
  'Mengasah keseimbangan tingkat lanjut dan pengenalan angka lewat gerak.', 'Boosts balance, agility, and playful number fluency.',
  15, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:48-60:LG-01', '48-60', 'language',
  'Berburu Huruf Awal', 'Beginning Sound Scavenger', 'Temukan 2 benda di rumah yang diawali bunyi huruf pilihan (mis. ''B'').', 'Find 2 safe household items starting with a playful letter sound.',
  '"[\"Ucapkan bunyi ''B… seperti bola dan buku''.\",\"Ajak anak mencari 2 benda lain dengan bunyi awal yang sama.\",\"Rayakan dan ucapkan kedua katanya dengan jelas.\"]"'::jsonb, '"[\"Say a sound playfully: ''B… like ball and book!''\",\"Hunt for 2 more nearby items with the same sound.\",\"Say both words clearly and celebrate together.\"]"'::jsonb, 'Tanpa alat — benda di sekitar rumah', 'Everyday room items',
  'Fondasi literasi awal dan kesadaran bunyi kata sebelum sekolah.', 'Builds phonemic awareness for early reading readiness.',
  12, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:48-60:SE-01', '48-60', 'social_emotional',
  'Misi Kebaikan & Terima Kasih', 'Kindness & Gratitude Jar', 'Ceritakan 1 hal baik hari ini lalu gambar kecil untuk disimpan bersama.', 'Share one kind moment from today and draw a tiny note to keep.',
  '"[\"Duduk santai di sore hari dan tanyakan: ''hal baik apa yang bikin kamu senang hari ini?''\",\"Biarkan anak menggambar simbol kecil di kertas.\",\"Simpan di toples kaca/plastik untuk dibaca ulang akhir minggu.\"]"'::jsonb, '"[\"Sit calmly together and ask: ''what kind thing made you smile today?''\",\"Let your child draw a tiny doodle on a scrap note.\",\"Keep it in a jar to reread together on the weekend.\"]"'::jsonb, 'Toples kosong, kertas kecil, krayon', 'Empty jar, paper slips, crayons',
  'Membangun empati, refleksi diri, dan kesehatan emosional jangka panjang.', 'Nurtures empathy, reflection, and lifelong emotional resilience.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:6-9:FM-01', '6-9', 'fine_motor',
  'Pindah Benda Antar Tangan', 'Hand-to-Hand Block Pass', 'Dorong bayi memindahkan balok lunak dari tangan kanan ke kiri.', 'Encourage passing a chunky safe block between both hands.',
  '"[\"Berikan satu cangkir plastik atau balok besar ke tangan kanan bayi.\",\"Tunjukkan mainan serupa di dekat tangan kirinya.\",\"Amati bayi memindahkan mainan atau memegangnya dengan dua tangan.\"]"'::jsonb, '"[\"Offer one large cup or block to baby''s right hand.\",\"Hold another nearby to invite switching hands.\",\"Celebrate when baby passes or holds both.\"]"'::jsonb, 'Cangkir plastik bersih atau balok kayu besar', 'Clean plastic cups or large soft blocks',
  'Mengasah koordinasi dua sisi otak dan keterampilan jari.', 'Develops bilateral coordination and early dexterity.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:6-9:GM-01', '6-9', 'gross_motor',
  'Duduk & Raih Bola', 'Sit & Reach for the Ball', 'Latih keseimbangan duduk sambil meraih bola kain di depan atau samping.', 'Support sitting balance by reaching for a soft ball ahead.',
  '"[\"Dudukkan bayi di alas empuk dengan bantal di belakangnya.\",\"Gelindingkan bola lunak sedikit di luar jangkauan tangannya.\",\"Beri semangat saat ia condong ke depan untuk meraihnya.\"]"'::jsonb, '"[\"Seat baby safely with cushion support behind.\",\"Roll a soft ball just slightly ahead of reach.\",\"Cheer gently as baby leans to grab it.\"]"'::jsonb, 'Bola kain atau bola plastik besar', 'Soft cloth ball or large plastic ball',
  'Melatih keseimbangan duduk dan persiapan merangkak.', 'Builds trunk balance for independent sitting and crawling.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:6-9:LG-01', '6-9', 'language',
  'Panggil & Balas Ocehan', 'Babble Echo Game', 'Ucapkan suku kata sederhana seperti ''ma-ma'', ''ba-ba'', ''da-da'' secara ceria.', 'Play with simple syllables like ''ma-ma'', ''ba-ba'', and ''da-da''.',
  '"[\"Tatap bayi dari jarak dekat.\",\"Ucapkan suku kata berulang dengan ekspresi bibir jelas.\",\"Tersenyum dan tepuk tangan pelan setiap bayi meniru.\"]"'::jsonb, '"[\"Look warmly at baby up close.\",\"Repeat simple syllables clearly.\",\"Smile and clap softly whenever baby vocalizes back.\"]"'::jsonb, 'Tanpa alat', 'No props needed',
  'Menstimulasi pembentukan bunyi konsonan dan komunikasi awal.', 'Stimulates consonant babbling and early communication.',
  8, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:6-9:SE-01', '6-9', 'social_emotional',
  'Mainan Sembunyi di Bawah Kain', 'Hide the Toy Under Cloth', 'Latih konsep benda tetap ada meski tertutup (*object permanence*).', 'Practice object permanence by hiding a favorite toy under a cloth.',
  '"[\"Tunjukkan mainan kesukaan bayi lalu tutup sebagian dengan kain tipis.\",\"Tanyakan dengan nada ramah: ''mana bolanya?''\",\"Biarkan bayi menarik kain untuk menemukannya.\"]"'::jsonb, '"[\"Show a favorite toy, then cover part of it with a light cloth.\",\"Ask warmly: ''where did it go?''\",\"Let baby lift the cloth to discover it.\"]"'::jsonb, 'Kain tipis & 1 mainan besar favorit', 'Thin cloth and 1 favorite large toy',
  'Menumbuhkan rasa percaya dan pemahaman sebab-akibat awal.', 'Builds object permanence and eases separation feelings.',
  8, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:9-12:FM-01', '9-12', 'fine_motor',
  'Ambil Finger Food / Jepit Jari', 'Pincer Grasp Practice', 'Latih ibu jari dan telunjuk mengambil potongan buah kukus lembut di bawah pengawasan.', 'Practice thumb-and-index grasping with soft age-safe finger foods.',
  '"[\"Siapkan potongan pisang atau wortel kukus lembut ukuran aman.\",\"Letakkan di piring datar di depan bayi saat duduk tegak.\",\"Ajak ia mengambil satu per satu sambil diawasi penuh.\"]"'::jsonb, '"[\"Prepare soft steamed carrot or ripe banana pieces.\",\"Place a few on a clean flat tray while seated upright.\",\"Supervise closely as baby picks them up.\"]"'::jsonb, 'Potongan buah/sayur kukus lembut', 'Soft steamed veggie or ripe fruit pieces',
  'Mengasah *pincer grasp* untuk makan mandiri dan menulis kelak.', 'Develops pincer grasp for self-feeding and future drawing.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:9-12:GM-01', '9-12', 'gross_motor',
  'Rambatan & Raih di Sofa', 'Cruising Along Cushions', 'Taruh mainan aman di atas sofa rendah agar bayi berlatih berdiri & merambat.', 'Place a safe toy on a low sturdy surface to encourage pulling up.',
  '"[\"Pastikan lantai sekitar sofa beralas matras aman.\",\"Letakkan mainan menarik di atas bantal sofa yang stabil.\",\"Dampingi bayi saat ia berpegangan untuk berdiri dan melangkah ke samping.\"]"'::jsonb, '"[\"Ensure soft mat flooring around a sturdy sofa.\",\"Place an engaging toy slightly out of reach on the cushion.\",\"Stay close as baby pulls up and steps sideways.\"]"'::jsonb, 'Sofa rendah stabil & mainan aman', 'Low sturdy sofa and safe toy',
  'Menguatkan otot kaki sebagai bekal langkah pertama.', 'Strengthens leg muscles and balance for first steps.',
  10, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:9-12:LG-01', '9-12', 'language',
  'Lambaikan Tangan & Tepuk', 'Wave Bye-Bye & Clap', 'Hubungkan gerakan tangan sederhana dengan kata pendek yang konsisten.', 'Pair simple gestures with clear everyday words.',
  '"[\"Contohkan melambaikan tangan sambil berkata ''dadah!''.\",\"Nyanyikan lagu pendek sambil bertepuk tangan bersama.\",\"Beri pujian setiap bayi mencoba meniru gerakan.\"]"'::jsonb, '"[\"Wave your hand warmly while saying ''bye-bye!''.\",\"Sing a short rhyme with slow clapping.\",\"Celebrate any attempt to imitate.\"]"'::jsonb, 'Tanpa alat', 'No props needed',
  'Bahasa gestur adalah jembatan penting menuju kata pertama.', 'Gestures bridge understanding to first spoken words.',
  8, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

INSERT INTO "public"."play_activities" (
  "code", "age_range", "domain",
  "title_id", "title_en", "summary_id", "summary_en",
  "steps_id", "steps_en", "materials_id", "materials_en",
  "why_it_matters_id", "why_it_matters_en",
  "duration_minutes", "milestone_codes", "mode"
) VALUES (
  'PL:9-12:SE-01', '9-12', 'social_emotional',
  'Beri & Terima Mainan', 'Give-and-Take Turn Game', 'Latih interaksi bergantian dengan mengatakan ''terima kasih'' dan ''ini untukmu''.', 'Build early sharing and social cues with ''thank you'' and ''for you''.',
  '"[\"Serahkan bola lunak sambil berkata ''ini untukmu''.\",\"Tadahkan tangan terbuka lalu minta ''boleh pinjam?''.\",\"Ucapkan ''terima kasih!'' dengan senyum lebar saat diberikan.\"]"'::jsonb, '"[\"Hand over a soft ball saying ''here you go''.\",\"Hold your palm open and ask ''can I have a turn?''.\",\"Say ''thank you!'' warmly when returned.\"]"'::jsonb, '1 bola atau boneka lunak', '1 soft ball or plush toy',
  'Menumbuhkan pemahaman aturan sosial dan komunikasi timbal balik.', 'Builds early cooperation and joyful turn-taking.',
  8, '"[]"'::jsonb, 'offline'
)
ON CONFLICT ("code") DO UPDATE SET
  "age_range" = EXCLUDED."age_range",
  "domain" = EXCLUDED."domain",
  "title_id" = EXCLUDED."title_id",
  "title_en" = EXCLUDED."title_en",
  "summary_id" = EXCLUDED."summary_id",
  "summary_en" = EXCLUDED."summary_en",
  "steps_id" = EXCLUDED."steps_id",
  "steps_en" = EXCLUDED."steps_en",
  "materials_id" = EXCLUDED."materials_id",
  "materials_en" = EXCLUDED."materials_en",
  "why_it_matters_id" = EXCLUDED."why_it_matters_id",
  "why_it_matters_en" = EXCLUDED."why_it_matters_en",
  "duration_minutes" = EXCLUDED."duration_minutes",
  "milestone_codes" = EXCLUDED."milestone_codes",
  "mode" = EXCLUDED."mode";

COMMIT;
