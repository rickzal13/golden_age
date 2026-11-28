import {
  type AefiInput,
  type AefiRecord,
  type AefiSeverity,
  type AefiSymptom,
  aefiSeverity,
  aefiSymptoms,
} from "@golden-age/shared";
import { useState } from "react";
import { Modal } from "./Modal";
import { Button } from "./VaccinationPrimitives";

const SYMPTOM_LABELS: Record<AefiSymptom, string> = {
  fever: "Demam",
  swelling_redness: "Bengkak / kemerahan",
  excessive_crying: "Menangis berlebihan",
  vomiting_diarrhea: "Muntah / diare",
  skin_rash: "Ruam kulit",
  drowsiness: "Mengantuk / lemas",
  other: "Lainnya",
};

const SEVERITY_LABELS: Record<AefiSeverity, string> = {
  mild: "Ringan",
  moderate: "Sedang",
  severe: "Berat",
};

interface AefiModalProps {
  vaccineName: string;
  doseNumber: number;
  existing?: AefiRecord | null;
  busy: boolean;
  onSave: (input: AefiInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}

export function AefiModal({
  vaccineName,
  doseNumber,
  existing,
  busy,
  onSave,
  onDelete,
  onClose,
}: AefiModalProps) {
  const [symptoms, setSymptoms] = useState<AefiSymptom[]>(existing?.symptoms ?? []);
  const [temperature, setTemperature] = useState(existing?.temperatureCelsius?.toString() ?? "");
  const [severity, setSeverity] = useState<AefiSeverity>(existing?.severity ?? "mild");
  const [onsetHours, setOnsetHours] = useState(existing?.onsetHours?.toString() ?? "");
  const [careGiven, setCareGiven] = useState(existing?.careGiven ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [error, setError] = useState("");

  const tempNum = temperature ? Number(temperature) : null;
  const isRedFlag = (tempNum !== null && tempNum > 39) || severity === "severe";

  function toggleSymptom(s: AefiSymptom) {
    setSymptoms((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (symptoms.length === 0) {
      setError("Pilih minimal satu gejala.");
      return;
    }
    if (tempNum !== null && (tempNum < 35 || tempNum > 43)) {
      setError("Suhu harus antara 35°C dan 43°C.");
      return;
    }
    setError("");
    const input: AefiInput = {
      symptoms,
      temperatureCelsius: tempNum,
      severity,
      onsetHours: onsetHours ? Number.parseInt(onsetHours, 10) : null,
      careGiven: careGiven || null,
      notes: notes || null,
    };
    onSave(input);
  }

  return (
    <Modal
      title={`Reaksi KIPI — ${vaccineName} dosis ${doseNumber}`}
      description="Catat reaksi pasca-imunisasi (KIPI/AEFI) yang dialami anak."
      busy={busy}
      onClose={onClose}
    >
      <form className="space-y-6" onSubmit={handleSubmit}>
        {/* Red Flag Alert */}
        {isRedFlag && (
          <div className="rounded-xl border border-red-300 bg-red-50 p-4">
            <p className="text-sm font-semibold text-red-800">⚠️ Tanda bahaya terdeteksi</p>
            <p className="mt-1 text-xs text-red-700">
              {tempNum !== null && tempNum > 39 ? `Suhu tinggi (${tempNum}°C). ` : ""}
              {severity === "severe" ? "Tingkat keparahan berat. " : ""}
              Segera konsultasikan dengan tenaga kesehatan.
            </p>
          </div>
        )}

        {/* Symptoms Checklist */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-gray-700">Gejala yang dialami</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {aefiSymptoms.map((s) => (
              <label
                key={s}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors ${
                  symptoms.includes(s)
                    ? "border-teal-500 bg-teal-50 text-teal-800"
                    : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                }`}
              >
                <input
                  type="checkbox"
                  checked={symptoms.includes(s)}
                  onChange={() => toggleSymptom(s)}
                  className="sr-only"
                />
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded border text-xs ${
                    symptoms.includes(s)
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-gray-300 bg-white"
                  }`}
                >
                  {symptoms.includes(s) && "✓"}
                </span>
                {SYMPTOM_LABELS[s]}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Temperature */}
        <label className="block space-y-2 text-sm font-medium text-gray-700">
          <span>Suhu tubuh (°C, opsional)</span>
          <input
            type="number"
            step="0.1"
            min="35"
            max="43"
            value={temperature}
            onChange={(e) => setTemperature(e.target.value)}
            placeholder="mis. 38.5"
            className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </label>

        {/* Severity */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-gray-700">Tingkat keparahan</legend>
          <div className="flex gap-2">
            {aefiSeverity.map((s) => (
              <label
                key={s}
                className={`flex-1 cursor-pointer rounded-xl border px-4 py-3 text-center text-sm font-medium transition-colors ${
                  severity === s
                    ? s === "severe"
                      ? "border-red-500 bg-red-50 text-red-800"
                      : s === "moderate"
                        ? "border-amber-500 bg-amber-50 text-amber-800"
                        : "border-teal-500 bg-teal-50 text-teal-800"
                    : "border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100"
                }`}
              >
                <input
                  type="radio"
                  name="severity"
                  value={s}
                  checked={severity === s}
                  onChange={() => setSeverity(s)}
                  className="sr-only"
                />
                {SEVERITY_LABELS[s]}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Onset Hours */}
        <label className="block space-y-2 text-sm font-medium text-gray-700">
          <span>Muncul setelah (jam, opsional)</span>
          <input
            type="number"
            min="0"
            max="720"
            value={onsetHours}
            onChange={(e) => setOnsetHours(e.target.value)}
            placeholder="mis. 6"
            className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </label>

        {/* Care Given */}
        <label className="block space-y-2 text-sm font-medium text-gray-700">
          <span>Penanganan yang diberikan (opsional)</span>
          <textarea
            value={careGiven}
            onChange={(e) => setCareGiven(e.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="mis. Kompres hangat, obat penurun panas"
            className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </label>

        {/* Notes */}
        <label className="block space-y-2 text-sm font-medium text-gray-700">
          <span>Catatan tambahan (opsional)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="Catatan lain mengenai reaksi"
            className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-4">
          <div>
            {existing && onDelete && (
              <button
                type="button"
                disabled={busy}
                onClick={onDelete}
                className="text-sm font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
              >
                Hapus catatan KIPI
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
