import postgres from "postgres";
import { loadEnv } from "../env";

const sql = postgres(loadEnv().DATABASE_URL, { max: 1 });

const migrations = [
  "0010_notifications",
  "0011_telegram_selected_child",
  "0012_telegram_multi_binding",
];

await sql.begin(async (tx) => {
  for (const name of migrations) {
    const content = await Bun.file(new URL(`./migrations/${name}.sql`, import.meta.url)).text();
    await tx.unsafe(content);
  }
});
await sql.end();
console.log("Notifications migration (0010 + 0011 + 0012) applied successfully.");
