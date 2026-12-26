import { Lock } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Modal } from "./Modal";

interface ParentGateModalProps {
  title?: string;
  description?: string;
  isId?: boolean;
  onUnlock: () => void;
  onClose: () => void;
}

export function ParentGateModal({
  title,
  description,
  isId = false,
  onUnlock,
  onClose,
}: ParentGateModalProps) {
  const challenge = useMemo(() => {
    const a = 4 + Math.floor(Math.random() * 5);
    const b = 3 + Math.floor(Math.random() * 5);
    return { a, b, answer: a + b };
  }, []);

  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(value.trim()) === challenge.answer) {
      setError("");
      onUnlock();
      return;
    }
    setError(isId ? "Jawaban belum tepat, coba lagi." : "Incorrect answer, please try again.");
  };

  return (
    <Modal
      title={title ?? (isId ? "Gerbang Orang Tua" : "Parent Gate")}
      description={
        description ??
        (isId
          ? "Jawab pertanyaan singkat ini untuk melanjutkan."
          : "Solve this quick question to continue.")
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-center gap-3 rounded-2xl bg-surface-warm py-5 text-2xl font-bold tabular-nums text-teal-800">
          <Lock className="h-5 w-5 text-teal-600" aria-hidden="true" />
          <span>
            {challenge.a} + {challenge.b} = ?
          </span>
        </div>
        <Input
          id="parent-gate-answer"
          label={isId ? "Jawaban" : "Answer"}
          type="number"
          inputMode="numeric"
          required
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError("");
          }}
          error={error}
        />
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="outline" onClick={onClose}>
            {isId ? "Batal" : "Cancel"}
          </Button>
          <Button type="submit">{isId ? "Lanjutkan" : "Unlock"}</Button>
        </div>
      </form>
    </Modal>
  );
}
