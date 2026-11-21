// Dedicated additive migration: historical Drizzle metadata is gitignored and its local journal stops at 0001.
import postgres from "postgres";
import { loadEnv } from "../env";
const sql = postgres(loadEnv().DATABASE_URL, { max: 1 });
const migration = await Bun.file(
  new URL("./migrations/0003_vaccinations.sql", import.meta.url),
).text();
await sql.begin(async (tx) => {
  await tx.unsafe(migration);
});
await sql.end();
console.log("Vaccination migration applied");
