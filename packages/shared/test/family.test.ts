import { describe, expect, it } from "bun:test";
import { inviteFamilyMemberInput } from "../src/family";

describe("family sharing schemas", () => {
  it("normalizes email to lowercase and trims relation label", () => {
    const parsed = inviteFamilyMemberInput.safeParse({
      email: "  Wife@Example.COM ",
      relationLabel: "  Ibu  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("wife@example.com");
      expect(parsed.data.relationLabel).toBe("Ibu");
    }
  });

  it("rejects invalid emails and unexpected fields", () => {
    expect(inviteFamilyMemberInput.safeParse({ email: "not-an-email" }).success).toBe(false);
    expect(
      inviteFamilyMemberInput.safeParse({ email: "a@b.com", role: "admin" }).success,
    ).toBe(false);
  });
});
