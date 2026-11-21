import { eq } from "drizzle-orm";
import { loadEnv } from "../../env";
import { createDb } from "../../lib/db";
import { children, vaccineSchedules } from "../../lib/db/schema";
import {
  generateVaccinations,
  scheduleVersion,
} from "../../modules/vaccinations/vaccinations.service";
const db = createDb(loadEnv());
const definitions: [string, number[]][] = [
  ["Hepatitis B-0", [0]],
  ["BCG", [1]],
  ["b-OPV", [1, 2, 3, 4]],
  ["DPT-HB-Hib", [2, 3, 4, 18]],
  ["PCV", [2, 3, 12]],
  ["RV", [2, 3, 4]],
  ["IPV", [4, 9]],
  ["Campak Rubela (MR)", [9, 18]],
];
await db.transaction(async (tx) => {
  for (const [name, ages] of definitions) {
    await tx
      .insert(vaccineSchedules)
      .values(
        ages.map((age, i) => ({
          code: `${scheduleVersion}:${name}:${i + 1}`,
          countryCode: "ID",
          version: scheduleVersion,
          vaccineName: name,
          doseNumber: i + 1,
          ageMonths: age,
          source: "https://jdih.kemkes.go.id/storage/documents/pdfs/2024kepmenkes1098.pdf",
        })),
      )
      .onConflictDoNothing();
  }
});
if (process.argv.includes("--backfill")) {
  const rows = await db.select().from(children).where(eq(children.status, "active"));
  for (const child of rows) await db.transaction((tx) => generateVaccinations(tx, child));
}
console.log("Vaccination seed/backfill complete");
process.exit(0);
