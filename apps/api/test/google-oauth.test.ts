import { describe, expect, it } from "bun:test";
import { createHash } from "node:crypto";
import {
  buildGoogleAuthUrl,
  createPkcePair,
  exchangeGoogleCode,
  getGoogleOAuthConfig,
  safeStateEquals,
} from "../src/modules/auth/google-oauth";

describe("google-oauth helpers", () => {
  it("generates matching PKCE code challenge and state", () => {
    const pair = createPkcePair();
    const expected = createHash("sha256").update(pair.codeVerifier).digest("base64url");
    expect(pair.codeChallenge).toBe(expected);
    expect(pair.state.length).toBeGreaterThan(20);
    expect(safeStateEquals(pair.state, pair.state)).toBe(true);
    expect(safeStateEquals(pair.state, `${pair.state}x`)).toBe(false);
  });

  it("builds Google OAuth URL with PKCE S256 and redirect URI", () => {
    const url = new URL(
      buildGoogleAuthUrl({
        clientId: "client-123",
        redirectUri: "http://localhost:3000/api/v1/auth/google/callback",
        state: "state-abc",
        codeChallenge: "challenge-xyz",
      }),
    );

    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("client_id")).toBe("client-123");
    expect(url.searchParams.get("code_challenge")).toBe("challenge-xyz");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("state")).toBe("state-abc");
    expect(url.searchParams.get("response_type")).toBe("code");
  });

  it("computes secure cookie flag from API_URL", () => {
    const localCfg = getGoogleOAuthConfig({
      APP_URL: "http://localhost:5173/",
      API_URL: "http://localhost:3000/",
      GOOGLE_CLIENT_ID: "id",
      GOOGLE_CLIENT_SECRET: "secret",
    });
    expect(localCfg.isSecureCookie).toBe(false);
    expect(localCfg.redirectUri).toBe("http://localhost:3000/api/v1/auth/google/callback");

    const prodCfg = getGoogleOAuthConfig({
      APP_URL: "https://goldenage.vercel.app/",
      API_URL: "https://goldenage.vercel.app/",
    });
    expect(prodCfg.isSecureCookie).toBe(true);
    expect(prodCfg.redirectUri).toBe("https://goldenage.vercel.app/api/v1/auth/google/callback");

    const vercelFallback = getGoogleOAuthConfig(
      { VERCEL: "1", GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" },
      "https://my-preview.vercel.app/",
    );
    expect(vercelFallback.appUrl).toBe("https://my-preview.vercel.app");
    expect(vercelFallback.apiUrl).toBe("https://my-preview.vercel.app");
    expect(vercelFallback.redirectUri).toBe(
      "https://my-preview.vercel.app/api/v1/auth/google/callback",
    );
    expect(vercelFallback.isSecureCookie).toBe(true);
  });

  it("exchanges authorization code for verified Google profile", async () => {
    const mockFetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("oauth2.googleapis.com/token")) {
        return Response.json({ access_token: "google-access-token" });
      }
      return Response.json({
        sub: "google-sub-1",
        email: "Parent@Example.com",
        email_verified: true,
        name: "Siti Rahma",
        picture: "https://example.com/avatar.png",
      });
    }) as typeof fetch;

    const profile = await exchangeGoogleCode({
      code: "code-123",
      codeVerifier: "verifier-123",
      clientId: "cid",
      clientSecret: "csecret",
      redirectUri: "http://localhost:3000/api/v1/auth/google/callback",
      fetchImpl: mockFetch,
    });

    expect(profile).toEqual({
      providerAccountId: "google-sub-1",
      email: "parent@example.com",
      emailVerified: true,
      fullName: "Siti Rahma",
      avatarUrl: "https://example.com/avatar.png",
    });
  });

  it("rejects Google accounts with unverified email", async () => {
    const mockFetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("oauth2.googleapis.com/token")) {
        return Response.json({ access_token: "google-access-token" });
      }
      return Response.json({
        sub: "google-sub-2",
        email: "unverified@example.com",
        email_verified: false,
        name: "Unverified",
      });
    }) as typeof fetch;

    await expect(
      exchangeGoogleCode({
        code: "code-123",
        codeVerifier: "verifier-123",
        clientId: "cid",
        clientSecret: "csecret",
        redirectUri: "http://localhost:3000/api/v1/auth/google/callback",
        fetchImpl: mockFetch,
      }),
    ).rejects.toThrow("google_email_unverified");
  });
});
