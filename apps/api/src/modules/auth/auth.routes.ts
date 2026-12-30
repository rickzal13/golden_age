import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { AppError, UnauthorizedError, ValidationError } from "../../lib/errors";
import { getPublicKeyPem } from "../../lib/jwt";
import { requireAuth } from "../../middleware/auth";
import { authLoginSchema, authRegisterSchema, googleMobileSchema } from "./auth.schema";
import { getProfile, login, loginWithGoogle, logout, refresh, register } from "./auth.service";
import {
  type GoogleProfile,
  buildGoogleAuthUrl,
  createPkcePair,
  exchangeGoogleCode,
  getAllowedGoogleClientIds,
  getGoogleOAuthConfig,
  safeStateEquals,
  verifyGoogleIdToken,
} from "./google-oauth";
import { verifyTurnstileToken } from "./turnstile";

function isMobileClient(req: { header: (name: string) => string | undefined }): boolean {
  return req.header("x-client-type")?.toLowerCase() === "mobile";
}

const OAUTH_STATE_COOKIE = "ga_oauth_state";
const REFRESH_COOKIE = "refreshToken";
const REFRESH_MAX_AGE = 30 * 24 * 60 * 60;

function getRequestOrigin(req: { header: (name: string) => string | undefined; url: string }) {
  const proto = req.header("x-forwarded-proto");
  const host = req.header("x-forwarded-host") || req.header("host");
  if (proto && host) return `${proto}://${host}`;
  try {
    return new URL(req.url).origin;
  } catch {
    return undefined;
  }
}

export const authRoutes = new Hono()
  .get("/public-key", (c) => {
    const pem = getPublicKeyPem();
    const der = pem
      .replace("-----BEGIN PUBLIC KEY-----", "")
      .replace("-----END PUBLIC KEY-----", "")
      .replace(/\s/g, "");
    return c.json({ data: { publicKey: der } });
  })

  .post("/register", zValidator("json", authRegisterSchema), async (c) => {
    const input = c.req.valid("json");
    const remoteIp =
      c.req.header("cf-connecting-ip") ||
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim();
    await verifyTurnstileToken(input.captchaToken, { remoteIp });
    const result = await register(input);
    return c.json({ data: result }, 201);
  })

  .post("/login", zValidator("json", authLoginSchema), async (c) => {
    const input = c.req.valid("json");
    const result = await login(input);
    const mobile = isMobileClient(c.req);

    if (mobile) {
      return c.json({
        data: {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          user: result.user,
        },
      });
    }

    const { isSecureCookie } = getGoogleOAuthConfig(process.env, getRequestOrigin(c.req));

    setCookie(c, REFRESH_COOKIE, result.refreshToken, {
      httpOnly: true,
      secure: isSecureCookie,
      sameSite: "Lax",
      path: "/api/v1/auth",
      maxAge: REFRESH_MAX_AGE,
    });

    return c.json({
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  })

  .post("/google/mobile", zValidator("json", googleMobileSchema), async (c) => {
    const { idToken } = c.req.valid("json");
    const allowedIds = getAllowedGoogleClientIds(process.env);
    if (!allowedIds.length) {
      throw new AppError("Google Sign-In is not configured on the server", 503, "GOOGLE_NOT_CONFIGURED");
    }

    let profile: GoogleProfile;
    try {
      profile = await verifyGoogleIdToken(idToken, allowedIds);
    } catch (err) {
      const reason = err instanceof Error ? err.message : "google_auth_failed";
      if (reason === "google_email_unverified") {
        throw new UnauthorizedError("Google email is not verified");
      }
      throw new UnauthorizedError("Invalid Google ID token");
    }

    const result = await loginWithGoogle(profile);
    return c.json({
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: result.user,
      },
    });
  })

  .get("/google", (c) => {
    const config = getGoogleOAuthConfig(process.env, getRequestOrigin(c.req));
    if (!config.clientId || !config.clientSecret) {
      return c.redirect(`${config.appUrl}/login?error=google_not_configured`, 302);
    }

    const { state, codeVerifier, codeChallenge } = createPkcePair();
    const payload = Buffer.from(JSON.stringify({ state, codeVerifier }), "utf8").toString(
      "base64url",
    );

    setCookie(c, OAUTH_STATE_COOKIE, payload, {
      httpOnly: true,
      secure: config.isSecureCookie,
      sameSite: "Lax",
      path: "/api/v1/auth",
      maxAge: 600,
    });

    const authUrl = buildGoogleAuthUrl({
      clientId: config.clientId,
      redirectUri: config.redirectUri,
      state,
      codeChallenge,
    });

    return c.redirect(authUrl, 302);
  })

  .get("/google/callback", async (c) => {
    const config = getGoogleOAuthConfig(process.env, getRequestOrigin(c.req));
    const rawCookie = getCookie(c, OAUTH_STATE_COOKIE);

    deleteCookie(c, OAUTH_STATE_COOKIE, {
      path: "/api/v1/auth",
      secure: config.isSecureCookie,
      sameSite: "Lax",
    });

    if (c.req.query("error")) {
      return c.redirect(`${config.appUrl}/login?error=google_cancelled`, 302);
    }

    const code = c.req.query("code");
    const state = c.req.query("state");

    if (!code || !state || !rawCookie) {
      return c.redirect(`${config.appUrl}/login?error=google_invalid_state`, 302);
    }

    let stored: { state?: string; codeVerifier?: string } = {};
    try {
      stored = JSON.parse(Buffer.from(rawCookie, "base64url").toString("utf8"));
    } catch {
      return c.redirect(`${config.appUrl}/login?error=google_invalid_state`, 302);
    }

    if (
      !stored.state ||
      !stored.codeVerifier ||
      !safeStateEquals(state, stored.state)
    ) {
      return c.redirect(`${config.appUrl}/login?error=google_invalid_state`, 302);
    }

    try {
      const profile = await exchangeGoogleCode({
        code,
        codeVerifier: stored.codeVerifier,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        redirectUri: config.redirectUri,
      });

      const result = await loginWithGoogle(profile);

      setCookie(c, REFRESH_COOKIE, result.refreshToken, {
        httpOnly: true,
        secure: config.isSecureCookie,
        sameSite: "Lax",
        path: "/api/v1/auth",
        maxAge: REFRESH_MAX_AGE,
      });

      return c.redirect(`${config.appUrl}/auth/callback`, 302);
    } catch (err) {
      const reason = err instanceof Error ? err.message : "google_auth_failed";
      const safeError =
        reason === "google_email_unverified" ? "google_email_unverified" : "google_auth_failed";
      return c.redirect(`${config.appUrl}/login?error=${safeError}`, 302);
    }
  })

  .post("/refresh", async (c) => {
    const cookieToken = getCookie(c, REFRESH_COOKIE);
    const mobile = isMobileClient(c.req);
    const { isSecureCookie } = getGoogleOAuthConfig(process.env, getRequestOrigin(c.req));

    if (!cookieToken || mobile) {
      const body = await c.req.json().catch(() => ({}));
      const bodyToken =
        typeof body?.refreshToken === "string" && body.refreshToken ? body.refreshToken : cookieToken;
      if (!bodyToken) throw new ValidationError("Refresh token is required");

      const result = await refresh(bodyToken);
      return c.json({
        data: {
          accessToken: result.accessToken,
          ...(result.refreshToken ? { refreshToken: result.refreshToken } : {}),
        },
      });
    }

    const result = await refresh(cookieToken);

    if (result.refreshToken) {
      setCookie(c, REFRESH_COOKIE, result.refreshToken, {
        httpOnly: true,
        secure: isSecureCookie,
        sameSite: "Lax",
        path: "/api/v1/auth",
        maxAge: REFRESH_MAX_AGE,
      });
    }

    return c.json({ data: { accessToken: result.accessToken } });
  })

  .post("/logout", async (c) => {
    const cookieToken = getCookie(c, REFRESH_COOKIE);
    const body = await c.req.json().catch(() => ({}));
    const token =
      cookieToken || (typeof body?.refreshToken === "string" ? body.refreshToken : undefined);
    const { isSecureCookie } = getGoogleOAuthConfig(process.env, getRequestOrigin(c.req));

    if (token) {
      await logout(token);
    }

    deleteCookie(c, REFRESH_COOKIE, {
      path: "/api/v1/auth",
      secure: isSecureCookie,
      sameSite: "Lax",
    });

    return c.json({ data: { message: "Logged out" } });
  })

  .get("/me", requireAuth, async (c) => {
    const user = c.get("user");
    const profile = await getProfile(user.sub);
    return c.json({ data: profile });
  });
