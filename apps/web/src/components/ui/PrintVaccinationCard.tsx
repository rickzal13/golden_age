import type { NationalVaccinationStatus, VaccinationDose } from "@golden-age/shared";
import { Button } from "./VaccinationPrimitives";

interface PrintVaccinationCardProps {
  childName: string;
  dateOfBirth: string;
  doses: VaccinationDose[];
  nationalStatus: NationalVaccinationStatus;
  onClose: () => void;
}

/** Group doses into vaccine rows for the matrix table */
function buildVaccineMatrix(doses: VaccinationDose[]) {
  const map = new Map<string, { maxDose: number; doses: Map<number, VaccinationDose> }>();
  for (const d of doses) {
    if (!map.has(d.vaccineName)) {
      map.set(d.vaccineName, { maxDose: 0, doses: new Map() });
    }
    const entry = map.get(d.vaccineName);
    if (!entry) continue;
    entry.doses.set(d.doseNumber, d);
    if (d.doseNumber > entry.maxDose) entry.maxDose = d.doseNumber;
  }
  return map;
}

export function PrintVaccinationCard({
  childName,
  dateOfBirth,
  doses,
  nationalStatus,
  onClose,
}: PrintVaccinationCardProps) {
  const matrix = buildVaccineMatrix(doses);
  const maxCols = Math.max(...[...matrix.values()].map((v) => v.maxDose), 1);

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-white print:static print:z-auto">
      {/* Print-only styles */}
      <style>{`
        @media print {
          nav, aside, header:not(.print-header),
          .no-print, [data-no-print] {
            display: none !important;
          }
          body {
            margin: 0;
            padding: 0;
            font-size: 10pt;
          }
          .print-card {
            break-inside: avoid;
          }
        }
      `}</style>

      {/* Action bar — hidden in print */}
      <div
        className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4 no-print"
        data-no-print
      >
        <h2 className="text-lg font-semibold text-gray-900">Kartu Imunisasi Digital</h2>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          <Button onClick={() => window.print()}>🖨️ Cetak</Button>
        </div>
      </div>

      {/* Card Content */}
      <div className="print-card mx-auto max-w-4xl p-8">
        {/* Header — Buku KIA style */}
        <div className="mb-8 rounded-xl border-2 border-teal-600 p-6 text-center print:rounded-none print:border">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">
            Kartu Imunisasi Anak
          </p>
          <h1 className="mt-2 text-2xl font-bold text-gray-900 print:text-xl">{childName}</h1>
          <p className="mt-1 text-sm text-gray-600">Tanggal lahir: {dateOfBirth}</p>
          <div className="mt-4 flex justify-center gap-4">
            <span
              className={`rounded-full px-4 py-1 text-xs font-semibold ${
                nationalStatus.primaryCompleted
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              Dasar:{" "}
              {nationalStatus.primaryCompleted
                ? "Lengkap ✓"
                : `${nationalStatus.primaryCompletedCount}/${nationalStatus.primaryTotalCount}`}
            </span>
            <span
              className={`rounded-full px-4 py-1 text-xs font-semibold ${
                nationalStatus.boosterCompleted
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              Booster:{" "}
              {nationalStatus.boosterCompleted
                ? "Lengkap ✓"
                : `${nationalStatus.boosterCompletedCount}/${nationalStatus.boosterTotalCount}`}
            </span>
          </div>
        </div>

        {/* Vaccine Matrix Table */}
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-teal-50">
              <th className="border border-gray-300 px-3 py-2 text-left font-semibold text-gray-700">
                Vaksin
              </th>
              {Array.from({ length: maxCols }, (_, i) => (
                <th
                  key={`col-${i + 1}`}
                  className="border border-gray-300 px-3 py-2 text-center font-semibold text-gray-700"
                >
                  Dosis {i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...matrix.entries()].map(([name, { maxDose, doses: doseMap }]) => (
              <tr key={name} className="hover:bg-gray-50">
                <td className="border border-gray-300 px-3 py-2 font-medium text-gray-900">
                  {name}
                </td>
                {Array.from({ length: maxCols }, (_, i) => {
                  const dose = doseMap.get(i + 1);
                  const cellKey = `${name}-d${i + 1}`;
                  if (i + 1 > maxDose) {
                    return (
                      <td
                        key={cellKey}
                        className="border border-gray-300 bg-gray-100 px-3 py-2 text-center text-gray-400"
                      >
                        —
                      </td>
                    );
                  }
                  if (!dose) {
                    return (
                      <td
                        key={cellKey}
                        className="border border-gray-300 px-3 py-2 text-center text-gray-400"
                      >
                        —
                      </td>
                    );
                  }
                  return (
                    <td
                      key={cellKey}
                      className={`border border-gray-300 px-3 py-2 text-center ${
                        dose.administeredDate
                          ? "bg-emerald-50 text-emerald-800"
                          : dose.overdue
                            ? "bg-red-50 text-red-700"
                            : "text-gray-500"
                      }`}
                    >
                      {dose.administeredDate ? (
                        <div>
                          <p className="text-xs font-semibold">✓</p>
                          <p className="text-xs">{dose.administeredDate}</p>
                          {dose.location && (
                            <p className="text-xs text-gray-500">{dose.location}</p>
                          )}
                          {dose.aefi && <p className="mt-1 text-xs text-amber-600">KIPI ⚠</p>}
                        </div>
                      ) : dose.overdue ? (
                        <span className="text-xs">Lewat jadwal</span>
                      ) : (
                        <span className="text-xs">Jadwal: {dose.dueDate}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Footer */}
        <div className="mt-8 border-t border-gray-200 pt-4 text-center text-xs text-gray-500">
          <p>Catatan ini dibuat oleh orang tua/wali melalui aplikasi Golden Age.</p>
          <p>
            Bukan pengganti buku KIA resmi. Konsultasikan dengan tenaga kesehatan untuk verifikasi.
          </p>
          <p className="mt-2 text-gray-400">
            Dicetak:{" "}
            {new Date().toLocaleDateString("id-ID", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
      </div>
    </div>
  );
}
