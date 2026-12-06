import {
  BREAST_SIDE_LABELS,
  type BreastSide,
  type CreateNutritionLogInput,
  FEEDING_TYPE_LABELS,
  FOOD_GROUP_LABELS,
  type FeedingType,
  type FoodGroup,
  type FoodTexture,
  MEAL_SLOT_LABELS,
  type MealPortion,
  type MealSlot,
  type NutritionLogItem,
  PORTION_LABELS,
  TEXTURE_LABELS,
  breastSides,
  feedingTypes,
  foodGroups,
  foodTextures,
  mealPortions,
  mealSlots,
} from "@golden-age/shared";
import { useEffect, useState } from "react";
import { Button, Input } from "./VaccinationPrimitives";

interface NutritionLogFormProps {
  logDate: string;
  minDate?: string;
  maxDate: string;
  initial?: NutritionLogItem | null;
  busy: boolean;
  submitLabel: string;
  onCancel?: () => void;
  onSubmit: (input: CreateNutritionLogInput) => void;
}

function nowJakartaTime(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

export function NutritionLogForm({
  logDate,
  minDate,
  maxDate,
  initial,
  busy,
  submitLabel,
  onCancel,
  onSubmit,
}: NutritionLogFormProps) {
  const [date, setDate] = useState(initial?.logDate ?? logDate);
  const [loggedAt, setLoggedAt] = useState(initial?.loggedAt ?? nowJakartaTime());
  const [feedingType, setFeedingType] = useState<FeedingType>(initial?.feedingType ?? "solid");
  const [mealSlot, setMealSlot] = useState<MealSlot>(initial?.mealSlot ?? "breakfast");
  const [foodName, setFoodName] = useState(initial?.foodName ?? "");
  const [texture, setTexture] = useState<FoodTexture>(initial?.texture ?? "mashed");
  const [portion, setPortion] = useState<MealPortion>(initial?.portion ?? "finished");
  const [selectedGroups, setSelectedGroups] = useState<FoodGroup[]>(initial?.foodGroups ?? []);
  const [volumeMl, setVolumeMl] = useState(initial?.volumeMl ? String(initial.volumeMl) : "");
  const [durationMinutes, setDurationMinutes] = useState(
    initial?.durationMinutes ? String(initial.durationMinutes) : "",
  );
  const [breastSide, setBreastSide] = useState<BreastSide>(initial?.breastSide ?? "both");
  const [hasReaction, setHasReaction] = useState(initial?.hasReaction ?? false);
  const [reactionNotes, setReactionNotes] = useState(initial?.reactionNotes ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");

  useEffect(() => {
    if (!initial) {
      setDate(logDate);
    }
  }, [logDate, initial]);

  function toggleGroup(group: FoodGroup) {
    setSelectedGroups((prev) =>
      prev.includes(group) ? prev.filter((item) => item !== group) : [...prev, group],
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          logDate: date,
          loggedAt,
          feedingType,
          mealSlot: feedingType === "solid" ? mealSlot : null,
          foodName: foodName.trim() || null,
          texture: feedingType === "solid" ? texture : null,
          portion: feedingType === "solid" ? portion : null,
          foodGroups: feedingType === "solid" ? selectedGroups : [],
          volumeMl:
            feedingType !== "solid" && volumeMl.trim() ? Number.parseInt(volumeMl, 10) : null,
          durationMinutes:
            feedingType === "breastmilk" && durationMinutes.trim()
              ? Number.parseInt(durationMinutes, 10)
              : null,
          breastSide: feedingType === "breastmilk" ? breastSide : null,
          hasReaction,
          reactionNotes: hasReaction ? reactionNotes.trim() || null : null,
          notes: notes.trim() || null,
        });
      }}
    >
      <div className="flex flex-wrap gap-2">
        {feedingTypes.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setFeedingType(type)}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              feedingType === type
                ? "border-teal-600 bg-teal-600 text-white"
                : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
            }`}
          >
            {FEEDING_TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id={initial ? "edit-nutrition-date" : "nutrition-date"}
          label="Tanggal"
          type="date"
          required
          min={minDate}
          max={maxDate}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <Input
          id={initial ? "edit-nutrition-time" : "nutrition-time"}
          label="Jam"
          type="time"
          required
          value={loggedAt}
          onChange={(e) => setLoggedAt(e.target.value)}
        />
      </div>

      {feedingType === "solid" && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-2 text-sm font-medium text-gray-700">
              <span>Waktu makan</span>
              <select
                value={mealSlot}
                onChange={(e) => setMealSlot(e.target.value as MealSlot)}
                className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none"
              >
                {mealSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {MEAL_SLOT_LABELS[slot]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-2 text-sm font-medium text-gray-700">
              <span>Tekstur</span>
              <select
                value={texture}
                onChange={(e) => setTexture(e.target.value as FoodTexture)}
                className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none"
              >
                {foodTextures.map((tex) => (
                  <option key={tex} value={tex}>
                    {TEXTURE_LABELS[tex]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-2 text-sm font-medium text-gray-700">
              <span>Porsi dimakan</span>
              <select
                value={portion}
                onChange={(e) => setPortion(e.target.value as MealPortion)}
                className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none"
              >
                {mealPortions.map((p) => (
                  <option key={p} value={p}>
                    {PORTION_LABELS[p]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <Input
            id={initial ? "edit-nutrition-food" : "nutrition-food"}
            label="Menu makanan"
            maxLength={255}
            placeholder="Contoh: Bubur hati ayam + bayam + wortel"
            value={foodName}
            onChange={(e) => setFoodName(e.target.value)}
          />

          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700">Kelompok gizi (opsional)</p>
            <div className="flex flex-wrap gap-2">
              {foodGroups.map((group) => {
                const active = selectedGroups.includes(group);
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => toggleGroup(group)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {active ? "✓ " : ""}
                    {FOOD_GROUP_LABELS[group]}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {feedingType === "breastmilk" && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            id={initial ? "edit-nutrition-duration" : "nutrition-duration"}
            label="Durasi (menit)"
            type="number"
            min={1}
            max={240}
            placeholder="15"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
          />
          <Input
            id={initial ? "edit-nutrition-asip-volume" : "nutrition-asip-volume"}
            label="Volume ASIP (ml, opsional)"
            type="number"
            min={0}
            max={2000}
            placeholder="90"
            value={volumeMl}
            onChange={(e) => setVolumeMl(e.target.value)}
          />
          <label className="block space-y-2 text-sm font-medium text-gray-700">
            <span>Sisi menyusu</span>
            <select
              value={breastSide}
              onChange={(e) => setBreastSide(e.target.value as BreastSide)}
              className="block w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            >
              {breastSides.map((side) => (
                <option key={side} value={side}>
                  {BREAST_SIDE_LABELS[side]}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {feedingType === "formula" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id={initial ? "edit-nutrition-volume" : "nutrition-volume"}
            label="Volume (ml)"
            type="number"
            min={1}
            max={2000}
            required
            placeholder="120"
            value={volumeMl}
            onChange={(e) => setVolumeMl(e.target.value)}
          />
          <Input
            id={initial ? "edit-nutrition-brand" : "nutrition-brand"}
            label="Keterangan / merek (opsional)"
            maxLength={255}
            placeholder="Contoh: Susu formula lanjutan"
            value={foodName}
            onChange={(e) => setFoodName(e.target.value)}
          />
        </div>
      )}

      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-2">
        <label className="flex items-center gap-2 text-xs font-semibold text-amber-900">
          <input
            type="checkbox"
            checked={hasReaction}
            onChange={(e) => setHasReaction(e.target.checked)}
            className="h-4 w-4 rounded accent-amber-600"
          />
          Tandai adanya reaksi / dugaan alergi makanan
        </label>
        {hasReaction && (
          <Input
            id={initial ? "edit-nutrition-reaction" : "nutrition-reaction"}
            label="Detail reaksi"
            maxLength={500}
            placeholder="Contoh: Bintik merah di pipi setelah makan telur"
            value={reactionNotes}
            onChange={(e) => setReactionNotes(e.target.value)}
          />
        )}
      </div>

      <Input
        id={initial ? "edit-nutrition-notes" : "nutrition-notes"}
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
