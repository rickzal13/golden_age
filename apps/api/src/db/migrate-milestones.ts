import postgres from "postgres";
import { loadEnv } from "../env";

const sql = postgres(loadEnv().DATABASE_URL, { max: 1 });
const migration0005 = await Bun.file(
  new URL("./migrations/0005_milestones.sql", import.meta.url),
).text();

await sql.begin(async (tx) => {
  await tx.unsafe(migration0005);
});
await sql.end();
console.log("Milestones migration (0005) applied successfully.");
