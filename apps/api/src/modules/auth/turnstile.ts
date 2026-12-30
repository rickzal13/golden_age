import { ValidationError } from "../../lib/errors";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

interface TurnstileVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
}

export async function verifyTurnstileToken(
  token: string | undefined,
  options: {
    secretKey?: string;
    remoteIp?: string;
    fetchFn?: typeof fetch;
  } = {},
): Promise<{ ok: boolean; skipped: boolean }> {
  const secretKey = options.secretKey ?? process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    return { ok: true, skipped: true };
  }

  if (!token || !token.trim()) {
    throw new ValidationError("Please complete the CAPTCHA verification");
  }

  const form = new URLSearchParams();
  form.set("secret", secretKey);
  form.set("response", token.trim());
  if (options.remoteIp) {
    form.set("remoteip", options.remoteIp);
  }

  const fetchImpl = options.fetchFn ?? fetch;
  let data: TurnstileVerifyResponse;
  try {
    const res = await fetchImpl(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    if (!res.ok) {
      throw new ValidationError("CAPTCHA verification service unavailable. Please try again.");
    }
    data = (await res.json()) as TurnstileVerifyResponse;
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    throw new ValidationError("CAPTCHA verification failed. Please try again.");
  }

  if (!data.success) {
    throw new ValidationError("CAPTCHA verification failed. Please try again.");
  }

  return { ok: true, skipped: false };
}
