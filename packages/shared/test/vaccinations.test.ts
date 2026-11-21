import { describe, expect, it } from "bun:test";
import { doseState, dueDate, vaccinationInput, vaccinationProgress } from "../src/vaccinations";
describe("vaccinations", () => {
  it("clamps calendar months and leap years", () => {
    expect(dueDate("2024-01-31", 1)).toBe("2024-02-29");
    expect(dueDate("2023-01-31", 1)).toBe("2023-02-28");
    expect(dueDate("2024-02-29", 12)).toBe("2025-02-28");
  });
  it("distinguishes unrecorded doses without inferring missing vaccination", () => {
    expect(doseState(null, "2026-01-01", "2026-01-01").overdue).toBe(false);
    expect(doseState(null, "2026-01-01", "2026-01-02").overdue).toBe(true);
    expect(doseState("2026-01-01", "2026-01-01", "2026-01-02")).toEqual({
      status: "completed",
      overdue: false,
    });
  });
  it("calculates recording progress", () => {
    expect(vaccinationProgress([]).progressPercent).toBe(0);
    expect(
      vaccinationProgress([{ administeredDate: "2026-01-01" }, { administeredDate: null }])
        .progressPercent,
    ).toBe(50);
  });
  it("rejects impossible dates and accepts cancellation", () => {
    expect(vaccinationInput.safeParse({ administeredDate: "2026-02-30" }).success).toBe(false);
    expect(vaccinationInput.safeParse({ administeredDate: null }).success).toBe(true);
  });
});
