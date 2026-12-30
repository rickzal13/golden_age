import { describe, expect, it } from "bun:test";
import { registerSchema } from "@golden-age/shared/schemas";
import { validatePasswordStrength } from "../src/modules/auth/auth.service";
import { verifyTurnstileToken } from "../src/modules/auth/turnstile";

describe("signup validation & Cloudflare Turnstile", () => {
  it("normalizes email and rejects invalid signup payloads", () => {
    const valid = registerSchema.parse({
      email: "  Parent.Test@Example.COM ",
      credential: "encrypted-value",
      fullName: "  Bunda Test  ",
      captchaToken: "cf-token-123",
    });
    expect(valid.email).toBe("parent.test@example.com");
    expect(valid.fullName).toBe("Bunda Test");
    expect(valid.captchaToken).toBe("cf-token-123");

    expect(() =>
      registerSchema.parse({
        email: "not-an-email",
        credential: "encrypted-value",
        fullName: "Bunda",
      }),
    ).toThrow();

    expect(() =>
      registerSchema.parse({
        email: "valid@example.com",
        credential: "encrypted-value",
        fullName: "A",
      }),
    ).toThrow();
  });

  it("enforces password strength rules", () => {
    expect(validatePasswordStrength("Ab1")).toContain("8 characters");
    expect(validatePasswordStrength("ALLUPPER123")).toContain("lowercase");
    expect(validatePasswordStrength("alllower123")).toContain("uppercase");
    expect(validatePasswordStrength("NoNumbersHere")).toContain("number");
    expect(validatePasswordStrength("StrongPass1")).toBeNull();
  });

  it("skips Turnstile when secret key is not configured", async () => {
    const result = await verifyTurnstileToken(undefined, { secretKey: "" });
    expect(result).toEqual({ ok: true, skipped: true });
  });

  it("rejects missing token when Turnstile secret key is configured", async () => {
    await expect(verifyTurnstileToken("", { secretKey: "secret-123" })).rejects.toThrow(
      "CAPTCHA",
    );
  });

  it("verifies valid Turnstile token via siteverify", async () => {
    const mockFetch = Object.assign(
      async (url: string | URL | Request, init?: RequestInit) => {
        expect(String(url)).toContain("challenges.cloudflare.com/turnstile/v0/siteverify");
        expect(String(init?.body)).toContain("secret=secret-123");
        expect(String(init?.body)).toContain("response=good-token");
        expect(String(init?.body)).toContain("remoteip=1.2.3.4");
        return Response.json({ success: true });
      },
      { preconnect: () => {} },
    ) as typeof fetch;

    const result = await verifyTurnstileToken("good-token", {
      secretKey: "secret-123",
      remoteIp: "1.2.3.4",
      fetchFn: mockFetch,
    });
    expect(result).toEqual({ ok: true, skipped: false });
  });

  it("rejects invalid Turnstile token from siteverify", async () => {
    const mockFetch = Object.assign(
      async () => Response.json({ success: false, "error-codes": ["invalid-input-response"] }),
      { preconnect: () => {} },
    ) as typeof fetch;

    await expect(
      verifyTurnstileToken("bad-token", {
        secretKey: "secret-123",
        fetchFn: mockFetch,
      }),
    ).rejects.toThrow("CAPTCHA");
  });
});
