import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";

const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export interface GoogleProfile {
  providerAccountId: string;
  email: string;
  emailVerified: boolean;
  fullName: string;
  avatarUrl: string | null;
}

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  appUrl: string;
  apiUrl: string;
  redirectUri: string;
  isSecureCookie: boolean;
}

export function getGoogleOAuthConfig(
  env: NodeJS.ProcessEnv = process.env,
  fallbackOrigin?: string,
): GoogleOAuthConfig {
  const cleanFallback = fallbackOrigin?.replace(/\/+$/, "");
  const isVercel = Boolean(env.VERCEL);
  const appUrl = (
    env.APP_URL?.trim() ||
    (isVercel ? cleanFallback : undefined) ||
    "http://localhost:5173"
  ).replace(/\/+$/, "");
  const apiUrl = (
    env.API_URL?.trim() ||
    (isVercel ? cleanFallback : undefined) ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");
  return {
    clientId: env.GOOGLE_CLIENT_ID?.trim() || "",
    clientSecret: env.GOOGLE_CLIENT_SECRET?.trim() || "",
    appUrl,
    apiUrl,
    redirectUri: `${apiUrl}/api/v1/auth/google/callback`,
    isSecureCookie: apiUrl.startsWith("https://"),
  };
}

export function createPkcePair(): {
  state: string;
  codeVerifier: string;
  codeChallenge: string;
} {
  const state = randomBytes(24).toString("base64url");
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  return { state, codeVerifier, codeChallenge };
}

export function safeStateEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function buildGoogleAuthUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export async function exchangeGoogleCode(params: {
  code: string;
  codeVerifier: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  fetchImpl?: typeof fetch;
}): Promise<GoogleProfile> {
  const fetchFn = params.fetchImpl ?? fetch;

  const tokenRes = await fetchFn("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: params.code,
      client_id: params.clientId,
      client_secret: params.clientSecret,
      redirect_uri: params.redirectUri,
      grant_type: "authorization_code",
      code_verifier: params.codeVerifier,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error("google_token_exchange_failed");
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error("google_access_token_missing");
  }

  const userRes = await fetchFn("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!userRes.ok) {
    throw new Error("google_userinfo_failed");
  }

  const info = (await userRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };

  if (!info.sub || !info.email) {
    throw new Error("google_profile_incomplete");
  }

  if (info.email_verified !== true) {
    throw new Error("google_email_unverified");
  }

  const fallbackName = info.email.split("@")[0] || "Parent";

  return {
    providerAccountId: info.sub,
    email: info.email.trim().toLowerCase(),
    emailVerified: true,
    fullName: info.name?.trim() || fallbackName,
    avatarUrl: info.picture || null,
  };
}

export function getAllowedGoogleClientIds(env: NodeJS.ProcessEnv = process.env): string[] {
  const ids = new Set<string>();
  const webId = env.GOOGLE_CLIENT_ID?.trim();
  if (webId) ids.add(webId);
  const mobileIds = env.GOOGLE_MOBILE_CLIENT_IDS?.split(",") ?? [];
  for (const id of mobileIds) {
    const clean = id.trim();
    if (clean) ids.add(clean);
  }
  return [...ids];
}

export async function verifyGoogleIdToken(
  idToken: string,
  allowedClientIds: string[],
  jwks: Parameters<typeof jwtVerify>[1] = GOOGLE_JWKS,
): Promise<GoogleProfile> {
  if (!allowedClientIds.length) {
    throw new Error("google_not_configured");
  }

  const { payload } = await jwtVerify(idToken, jwks, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: allowedClientIds,
  });

  const sub = typeof payload.sub === "string" ? payload.sub : "";
  const email = typeof payload.email === "string" ? payload.email : "";
  if (!sub || !email) {
    throw new Error("google_profile_incomplete");
  }

  if (payload.email_verified !== true) {
    throw new Error("google_email_unverified");
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const picture = typeof payload.picture === "string" ? payload.picture : null;
  const fallbackName = email.split("@")[0] || "Parent";

  return {
    providerAccountId: sub,
    email: email.trim().toLowerCase(),
    emailVerified: true,
    fullName: name || fallbackName,
    avatarUrl: picture,
  };
}
