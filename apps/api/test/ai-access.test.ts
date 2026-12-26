import { describe, expect, it } from "bun:test";
import { isSuperAdminEmail } from "../src/modules/ai-access/ai-access.service";

describe("isSuperAdminEmail", () => {
  it("matches case-insensitively against SUPER_ADMIN_EMAILS", () => {
    const prev = process.env.SUPER_ADMIN_EMAILS;
    try {
      process.env.SUPER_ADMIN_EMAILS = " Owner@GoldenAge.app , second@example.com ";
      expect(isSuperAdminEmail("owner@goldenage.app")).toBe(true);
      expect(isSuperAdminEmail("SECOND@example.com")).toBe(true);
      expect(isSuperAdminEmail("parent@example.com")).toBe(false);
      expect(isSuperAdminEmail("")).toBe(false);
    } finally {
      if (prev === undefined) {
        delete process.env.SUPER_ADMIN_EMAILS;
      } else {
        process.env.SUPER_ADMIN_EMAILS = prev;
      }
    }
  });
});
