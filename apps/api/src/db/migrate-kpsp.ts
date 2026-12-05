import postgres from "postgres";
import { loadEnv } from "../env";

const sql = postgres(loadEnv().DATABASE_URL, { max: 1 });
const migration0006 = await Bun.file(new URL("./migrations/0006_kpsp.sql", import.meta.url)).text();

await sql.begin(async (tx) => {
  await tx.unsafe(migration0006);
});
await sql.end();
console.log("KPSP migration (0006) applied successfully.");
