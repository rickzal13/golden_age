import type { ChildMilestoneItem, UpdateMilestoneInput } from "@golden-age/shared";
import { useState } from "react";
import { Modal } from "./Modal";
import { Button } from "./VaccinationPrimitives";

interface MilestoneNoteModalProps {
  milestone: ChildMilestoneItem;
  busy: boolean;
  onSave: (input: UpdateMilestoneInput) => void;
  onClose: () => void;
}

export function MilestoneNoteModal({ milestone, busy, onSave, onClose }: MilestoneNoteModalProps) {
  const [achieved, setAchieved] = useState(milestone.achieved);
  const [achievedDate, setAchievedDate] = useState(
    milestone.achievedDate ??
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date()),
  );
  const [notes, setNotes] = useState(milestone.notes ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      achieved,
      achievedDate: achieved ? achievedDate || null : null,
      notes: notes.trim() || null,
    });
  };

  return (
    <Modal
      title={milestone.title}
      description={milestone.description}
      busy={busy}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Achievement Checkbox */}
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 transition-colors hover:bg-gray-100">
          <input
            type="checkbox"
            checked={achieved}
            onChange={(e) => setAchieved(e.target.checked)}
            className="h-5 w-5 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
          />
          <div>
            <p className="text-sm font-semibold text-gray-900">
              {achieved ? "Sudah Tercapai" : "Belum Tercapai"}
            </p>
            <p className="text-xs text-gray-500">
              Centang jika anak sudah mampu melakukan kemampuan ini
            </p>
          </div>
        </label>

        {/* Date Input if Achieved */}
        {achieved && (
          <label className="block space-y-2 text-sm font-medium text-gray-700">
            <span>Tanggal tercapai</span>
            <input
              type="date"
              value={achievedDate}
              onChange={(e) => setAchievedDate(e.target.value)}
              className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
            />
          </label>
        )}

        {/* Notes Input */}
        <label className="block space-y-2 text-sm font-medium text-gray-700">
          <span>Catatan perkembangan (opsional)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Contoh: Mulai bisa saat diajak bermain bersama kakek di teras rumah..."
            className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </label>

        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
          <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Menyimpan…" : "Simpan Detail"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
