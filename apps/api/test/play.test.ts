import { describe, expect, it } from "bun:test";
import { buildSafetyPrompt } from "../src/modules/play/play.service";

describe("play service helpers", () => {
  it("enforces strict choking-hazard safety instructions for children under 36 months", () => {
    const promptUnder3 = buildSafetyPrompt(18, ["language", "fine_motor"]);
    expect(promptUnder3).toContain("under 36 months");
    expect(promptUnder3).toContain("choking hazards");
    expect(promptUnder3).toContain("language, fine_motor");

    const promptOver3 = buildSafetyPrompt(48, ["gross_motor"]);
    expect(promptOver3).not.toContain("under 36 months");
    expect(promptOver3).toContain("gross_motor");
  });
});
