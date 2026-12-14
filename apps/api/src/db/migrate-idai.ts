// Dedicated migration: switch master vaccine schedule from Kemenkes KMK 1098/2024 to IDAI.
// Destructive (resets vaccination records) and not idempotent — run once against the intended database.
import postgres from "postgres";
import { loadEnv } from "../env";

const sql = postgres(loadEnv().DATABASE_URL, { max: 1 });
const migration0009 = await Bun.file(
  new URL("./migrations/0009_idai_schedule.sql", import.meta.url),
).text();

await sql.begin(async (tx) => {
  await tx.unsafe(migration0009);
});
await sql.end();
console.log("IDAI schedule migration (0009) applied successfully.");
