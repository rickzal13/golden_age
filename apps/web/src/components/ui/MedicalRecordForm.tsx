import {
  ALLERGY_STATUS_LABELS,
  type AllergyStatus,
  type CreateMedicalRecordInput,
  MEDICAL_SEVERITY_LABELS,
  MEDICAL_TYPE_LABELS,
  type MedicalRecordItem,
  type MedicalRecordType,
  type MedicalSeverity,
  allergyStatuses,
  medicalRecordTypes,
  medicalSeverities,
} from "@golden-age/shared";
import { useState } from "react";
import { Button, Input } from "./VaccinationPrimitives";

interface MedicalRecordFormProps {
  defaultDate: string;
  minDate?: string;
  maxDate: string;
  initial?: MedicalRecordItem | null;
  busy: boolean;
  submitLabel: string;
  onCancel?: () => void;
  onSubmit: (input: CreateMedicalRecordInput) => void;
}

export function MedicalRecordForm({
  defaultDate,
  minDate,
  maxDate,
  initial,
  busy,
  submitLabel,
  onCancel,
  onSubmit,
}: MedicalRecordFormProps) {
  const [recordType, setRecordType] = useState<MedicalRecordType>(initial?.recordType ?? "illness");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [recordDate, setRecordDate] = useState(initial?.recordDate ?? defaultDate);
  const [endDate, setEndDate] = useState(initial?.endDate ?? "");
  const [severity, setSeverity] = useState<MedicalSeverity>(initial?.severity ?? "mild");
  const [allergyStatus, setAllergyStatus] = useState<AllergyStatus>(
    initial?.allergyStatus ?? "active",
  );
  const [symptoms, setSymptoms] = useState(initial?.symptoms ?? "");
  const [diagnosis, setDiagnosis] = useState(initial?.diagnosis ?? "");
  const [treatment, setTreatment] = useState(initial?.treatment ?? "");
  const [doctorName, setDoctorName] = useState(initial?.doctorName ?? "");
  const [facilityName, setFacilityName] = useState(initial?.facilityName ?? "");
  const [followUpDate, setFollowUpDate] = useState(initial?.followUpDate ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          recordType,
          title: title.trim(),
          recordDate,
          endDate: endDate || null,
          severity,
          allergyStatus: recordType === "allergy" ? allergyStatus : null,
          symptoms: symptoms.trim() || null,
          diagnosis: diagnosis.trim() || null,
          treatment: treatment.trim() || null,
          doctorName: doctorName.trim() || null,
          facilityName: facilityName.trim() || null,
          followUpDate: followUpDate || null,
          notes: notes.trim() || null,
        });
      }}
    >
      <div className="flex flex-wrap gap-2">
        {medicalRecordTypes.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setRecordType(type)}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              recordType === type
                ? "border-teal-600 bg-teal-600 text-white"
                : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
            }`}
          >
            {MEDICAL_TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      <Input
        id={initial ? "edit-medical-title" : "medical-title"}
        label="Judul / Keluhan / Nama Alergi atau Obat"
        required
        maxLength={255}
        placeholder="Contoh: Demam & batuk, Kontrol Sp.A, atau Alergi telur"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id={initial ? "edit-medical-date" : "medical-date"}
          label="Tanggal mulai / kejadian"
          type="date"
          required
          min={minDate}
          max={maxDate}
          value={recordDate}
          onChange={(e) => setRecordDate(e.target.value)}
        />
        <Input
          id={initial ? "edit-medical-end-date" : "medical-end-date"}
          label="Tanggal selesai / sembuh (opsional)"
          type="date"
          min={recordDate || minDate}
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2 text-sm font-medium text-gray-700">
          <span>Tingkat keparahan</span>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as MedicalSeverity)}
            className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none"
          >
            {medicalSeverities.map((sev) => (
              <option key={sev} value={sev}>
                {MEDICAL_SEVERITY_LABELS[sev]}
              </option>
            ))}
          </select>
        </label>

        {recordType === "allergy" ? (
          <label className="block space-y-2 text-sm font-medium text-gray-700">
            <span>Status alergi</span>
            <select
              value={allergyStatus}
              onChange={(e) => setAllergyStatus(e.target.value as AllergyStatus)}
              className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            >
              {allergyStatuses.map((status) => (
                <option key={status} value={status}>
                  {ALLERGY_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <Input
            id={initial ? "edit-medical-followup" : "medical-followup"}
            label="Jadwal kontrol ulang (opsional)"
            type="date"
            min={recordDate || minDate}
            value={followUpDate}
            onChange={(e) => setFollowUpDate(e.target.value)}
          />
        )}
      </div>

      <Input
        id={initial ? "edit-medical-symptoms" : "medical-symptoms"}
        label="Gejala yang dialami (opsional)"
        maxLength={1000}
        placeholder="Contoh: Suhu 38.5°C, nafsu makan turun"
        value={symptoms}
        onChange={(e) => setSymptoms(e.target.value)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id={initial ? "edit-medical-diagnosis" : "medical-diagnosis"}
          label="Diagnosis dokter (opsional)"
          maxLength={255}
          placeholder="Contoh: ISPA ringan"
          value={diagnosis}
          onChange={(e) => setDiagnosis(e.target.value)}
        />
        <Input
          id={initial ? "edit-medical-treatment" : "medical-treatment"}
          label="Obat / dosis / tindakan (opsional)"
          maxLength={1000}
          placeholder="Contoh: Paracetamol 3x1, banyak minum"
          value={treatment}
          onChange={(e) => setTreatment(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id={initial ? "edit-medical-doctor" : "medical-doctor"}
          label="Nama dokter (opsional)"
          maxLength={255}
          placeholder="Contoh: dr. Ratna, Sp.A"
          value={doctorName}
          onChange={(e) => setDoctorName(e.target.value)}
        />
        <Input
          id={initial ? "edit-medical-facility" : "medical-facility"}
          label="Klinik / Rumah Sakit (opsional)"
          maxLength={255}
          placeholder="Contoh: RSIA Harapan / Puskesmas"
          value={facilityName}
          onChange={(e) => setFacilityName(e.target.value)}
        />
      </div>

      <Input
        id={initial ? "edit-medical-notes" : "medical-notes"}
        label="Catatan tambahan (opsional)"
        maxLength={1000}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
        {onCancel && (
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>
            Batal
          </Button>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? "Menyimpan…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
