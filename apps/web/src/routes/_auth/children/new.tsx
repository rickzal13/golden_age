import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Modal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";
import { createChildApi } from "../../../features/children/api";

export default function AddChildPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [birthWeightG, setBirthWeightG] = useState("");
  const [birthLengthCm, setBirthLengthCm] = useState("");
  const [birthBloodType, setBirthBloodType] = useState("");
  const [birthNotes, setBirthNotes] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await createChildApi({
        name,
        dateOfBirth,
        gender,
        birthWeightG: birthWeightG ? Number(birthWeightG) : null,
        birthLengthCm: birthLengthCm ? Number(birthLengthCm) : null,
        birthBloodType: birthBloodType || null,
        birthNotes: birthNotes || null,
      });
      showToast(`${name} added successfully.`, "success");
      navigate("/children");
    } catch (err) {
      const body = (
        err as { response?: { status: number; body?: { error?: { message?: string } } } }
      )?.response;
      const msg = body?.body?.error?.message || "Failed to create child profile";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
      <h1 className="text-2xl font-bold text-ink">Add Child</h1>

      <Modal
        title="Add child"
        description="Create your child's profile to start tracking growth and care."
        busy={loading}
        onClose={() => navigate("/children")}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <fieldset className="space-y-4">
            <legend className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Basic Information
            </legend>
            <Input
              id="name"
              label="Full Name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="gender" className="block text-sm font-medium text-ink">
                  Gender
                </label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as "male" | "female")}
                  className="block w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
                >
                  <option value="male">Boy</option>
                  <option value="female">Girl</option>
                </select>
              </div>
              <Input
                id="dob"
                label="Date of Birth"
                type="date"
                required
                max={new Date().toISOString().split("T")[0]}
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>
          </fieldset>

          <fieldset className="space-y-4 border-t border-line pt-4">
            <legend className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Optional Birth Details
            </legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                id="weight"
                label="Birth Weight (g)"
                type="number"
                min={500}
                max={8000}
                value={birthWeightG}
                onChange={(e) => setBirthWeightG(e.target.value)}
                placeholder="e.g. 3200"
              />
              <Input
                id="length"
                label="Birth Length (cm)"
                type="number"
                min={20}
                max={70}
                step={0.1}
                value={birthLengthCm}
                onChange={(e) => setBirthLengthCm(e.target.value)}
                placeholder="e.g. 50"
              />
              <Input
                id="bloodType"
                label="Blood Type"
                type="text"
                maxLength={5}
                value={birthBloodType}
                onChange={(e) => setBirthBloodType(e.target.value)}
                placeholder="e.g. O+"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="notes" className="block text-sm font-medium text-ink">
                Birth Notes
              </label>
              <textarea
                id="notes"
                rows={3}
                maxLength={1000}
                value={birthNotes}
                onChange={(e) => setBirthNotes(e.target.value)}
                className="block w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-subtle focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
                placeholder="Any notes about the birth..."
              />
            </div>
          </fieldset>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="outline" onClick={() => navigate("/children")}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              {loading ? "Creating..." : "Create Profile"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
