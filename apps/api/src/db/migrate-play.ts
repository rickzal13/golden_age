import postgres from "postgres";
import { loadEnv } from "../env";
import { PLAY_ACTIVITY_SEEDS } from "./seeds/play-activities";

const sql = postgres(loadEnv().DATABASE_URL, { max: 1 });
const migration0014 = await Bun.file(
  new URL("./migrations/0014_play_and_learn.sql", import.meta.url),
).text();

await sql.begin(async (tx) => {
  await tx.unsafe(migration0014);

  for (const item of PLAY_ACTIVITY_SEEDS) {
    await tx.unsafe(
      `INSERT INTO public.play_activities (
        code, age_range, domain,
        title_id, title_en, summary_id, summary_en,
        steps_id, steps_en, materials_id, materials_en,
        why_it_matters_id, why_it_matters_en,
        duration_minutes, milestone_codes, mode
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6, $7,
        $8::jsonb, $9::jsonb, $10, $11,
        $12, $13,
        $14, $15::jsonb, $16
      )
      ON CONFLICT (code) DO UPDATE SET
        age_range = EXCLUDED.age_range,
        domain = EXCLUDED.domain,
        title_id = EXCLUDED.title_id,
        title_en = EXCLUDED.title_en,
        summary_id = EXCLUDED.summary_id,
        summary_en = EXCLUDED.summary_en,
        steps_id = EXCLUDED.steps_id,
        steps_en = EXCLUDED.steps_en,
        materials_id = EXCLUDED.materials_id,
        materials_en = EXCLUDED.materials_en,
        why_it_matters_id = EXCLUDED.why_it_matters_id,
        why_it_matters_en = EXCLUDED.why_it_matters_en,
        duration_minutes = EXCLUDED.duration_minutes,
        milestone_codes = EXCLUDED.milestone_codes,
        mode = EXCLUDED.mode`,
      [
        item.code,
        item.ageRange,
        item.domain,
        item.titleId,
        item.titleEn,
        item.summaryId,
        item.summaryEn,
        JSON.stringify(item.stepsId),
        JSON.stringify(item.stepsEn),
        item.materialsId,
        item.materialsEn,
        item.whyItMattersId,
        item.whyItMattersEn,
        item.durationMinutes,
        JSON.stringify(item.milestoneCodes),
        item.mode,
      ],
    );
  }
});

await sql.end();
console.log(
  `Play & Learn migration (0014) and ${PLAY_ACTIVITY_SEEDS.length} bilingual seeds applied successfully.`,
);
