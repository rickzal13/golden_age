import { calculateAgeMonths } from "@golden-age/shared";
import { useSelectedChild } from "../layout/ChildContext";
export function ChildSelector({ onChange }: { onChange?: (id: string) => void }) {
  const state = useSelectedChild();
  return (
    <div className="rounded-xl bg-teal-50 p-4">
      <label htmlFor="selected-child" className="block text-sm font-medium text-teal-900">
        Selected child
      </label>
      {state.selected && (
        <div className="mt-4 flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-teal-100 font-semibold text-teal-800">
            {state.selected.photoUrl ? (
              <img src={state.selected.photoUrl} alt="" className="h-12 w-12 object-cover" />
            ) : (
              state.selected.name.slice(0, 1)
            )}
          </span>
          <span className="text-sm text-teal-800">
            {Math.max(0, Math.floor(calculateAgeMonths(new Date(state.selected.dateOfBirth))))}{" "}
            months old
          </span>
        </div>
      )}
      <select
        id="selected-child"
        className="mt-2 w-full rounded-xl border border-teal-200 bg-white p-2 text-gray-900"
        value={state.selected?.id ?? ""}
        disabled={state.loading || !state.children.length}
        onChange={(e) => {
          state.select(e.target.value);
          onChange?.(e.target.value);
        }}
      >
        {!state.children.length && (
          <option value="">{state.loading ? "Loading children…" : "No child selected"}</option>
        )}
        {state.children.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} · born {c.dateOfBirth}
          </option>
        ))}
      </select>
      {state.error && (
        <button type="button" onClick={() => void state.retry()} className="mt-2 text-teal-700">
          Unable to load children. Retry
        </button>
      )}
    </div>
  );
}
