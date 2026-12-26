import { describe, expect, it } from "bun:test";
import {
  normalizeSuperAdminEmails,
  requestAiAccessInput,
  updateAiAccessInput,
} from "../src/ai-access";

describe("ai-access shared helpers & schemas", () => {
  it("normalizes comma-separated SUPER_ADMIN_EMAILS", () => {
    const set = normalizeSuperAdminEmails(" Admin@Example.com , boss@golden.app ,, ");
    expect(set.has("admin@example.com")).toBe(true);
    expect(set.has("boss@golden.app")).toBe(true);
    expect(set.size).toBe(2);
    expect(normalizeSuperAdminEmails(undefined).size).toBe(0);
  });

  it("validates requestAiAccessInput and updateAiAccessInput", () => {
    expect(
      requestAiAccessInput.safeParse({ feature: "play_ai", requestNote: "Mau coba AI cerita" })
        .success,
    ).toBe(true);
    expect(requestAiAccessInput.safeParse({ feature: "unknown_ai" }).success).toBe(false);

    expect(
      updateAiAccessInput.safeParse({ status: "approved", adminNote: "Oke" }).success,
    ).toBe(true);
    expect(updateAiAccessInput.safeParse({ status: "pending" }).success).toBe(false);
    expect(updateAiAccessInput.safeParse({ status: "revoked" }).success).toBe(true);
  });
});
