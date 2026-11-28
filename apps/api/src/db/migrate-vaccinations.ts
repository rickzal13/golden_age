// Dedicated additive migration: historical Drizzle metadata is gitignored and its local journal stops at 0001.
import postgres from "postgres";
import { loadEnv } from "../env";
const sql = postgres(loadEnv().DATABASE_URL, { max: 1 });
const migration0003 = await Bun.file(
  new URL("./migrations/0003_vaccinations.sql", import.meta.url),
).text();
const migration0004 = await Bun.file(
  new URL("./migrations/0004_vaccination_aefi.sql", import.meta.url),
).text();
await sql.begin(async (tx) => {
  await tx.unsafe(migration0003);
  await tx.unsafe(migration0004);
});
await sql.end();
console.log("Vaccination & AEFI migrations applied");
