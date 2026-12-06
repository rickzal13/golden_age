import postgres from "postgres";
import { loadEnv } from "../env";

const sql = postgres(loadEnv().DATABASE_URL, { max: 1 });
const migration0007 = await Bun.file(
  new URL("./migrations/0007_nutrition.sql", import.meta.url),
).text();

await sql.begin(async (tx) => {
  await tx.unsafe(migration0007);
});
await sql.end();
console.log("Nutrition migration (0007) applied successfully.");
