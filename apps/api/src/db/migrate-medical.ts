import postgres from "postgres";
import { loadEnv } from "../env";

const sql = postgres(loadEnv().DATABASE_URL, { max: 1 });
const migration0008 = await Bun.file(
  new URL("./migrations/0008_medical_history.sql", import.meta.url),
).text();

await sql.begin(async (tx) => {
  await tx.unsafe(migration0008);
});
await sql.end();
console.log("Medical history migration (0008) applied successfully.");
