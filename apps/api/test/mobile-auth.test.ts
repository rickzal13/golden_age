import { describe, expect, it } from "bun:test";
import { SignJWT, generateKeyPair } from "jose";
import {
  getAllowedGoogleClientIds,
  verifyGoogleIdToken,
} from "../src/modules/auth/google-oauth";

describe("mobile auth helpers", () => {
  it("merges GOOGLE_CLIENT_ID and GOOGLE_MOBILE_CLIENT_IDS", () => {
    const ids = getAllowedGoogleClientIds({
      GOOGLE_CLIENT_ID: " web-id.apps.googleusercontent.com ",
      GOOGLE_MOBILE_CLIENT_IDS:
        "android-id.apps.googleusercontent.com, ios-id.apps.googleusercontent.com, web-id.apps.googleusercontent.com ",
    });

    expect(ids).toEqual([
      "web-id.apps.googleusercontent.com",
      "android-id.apps.googleusercontent.com",
      "ios-id.apps.googleusercontent.com",
    ]);
  });

  it("verifies a valid Google ID token and rejects wrong audience or unverified email", async () => {
    const { publicKey, privateKey } = await generateKeyPair("RS256");

    const validJwt = await new SignJWT({
      sub: "google-sub-123",
      email: "Mom@Example.com",
      email_verified: true,
      name: "Bunda Shafa",
      picture: "https://example.com/pic.jpg",
    })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer("https://accounts.google.com")
      .setAudience("android-id.apps.googleusercontent.com")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);

    const profile = await verifyGoogleIdToken(
      validJwt,
      ["android-id.apps.googleusercontent.com"],
      publicKey,
    );
    expect(profile.providerAccountId).toBe("google-sub-123");
    expect(profile.email).toBe("mom@example.com");
    expect(profile.fullName).toBe("Bunda Shafa");

    await expect(
      verifyGoogleIdToken(validJwt, ["different-client-id"], publicKey),
    ).rejects.toThrow();

    const unverifiedJwt = await new SignJWT({
      sub: "google-sub-456",
      email: "unverified@example.com",
      email_verified: false,
    })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer("https://accounts.google.com")
      .setAudience("android-id.apps.googleusercontent.com")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);

    await expect(
      verifyGoogleIdToken(unverifiedJwt, ["android-id.apps.googleusercontent.com"], publicKey),
    ).rejects.toThrow("google_email_unverified");
  });
});
