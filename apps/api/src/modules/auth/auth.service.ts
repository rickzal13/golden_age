import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { oauthAccounts, refreshTokens, users } from "../../lib/db/schema";
import { decryptCredential } from "../../lib/decryption";
import { ConflictError, NotFoundError, UnauthorizedError, ValidationError } from "../../lib/errors";
import { generateToken, hashPassword, hashToken, verifyPassword } from "../../lib/hash";
import { signAccessToken } from "../../lib/jwt";
import type { AuthLoginInput, AuthRegisterInput } from "./auth.schema";
import type { GoogleProfile } from "./google-oauth";

function decryptAndValidate(encrypted: string, minLength: number): string {
  let plaintext: string;
  try {
    plaintext = decryptCredential(encrypted);
  } catch {
    throw new UnauthorizedError("Invalid credentials");
  }

  if (plaintext.length < minLength) {
    throw new UnauthorizedError("Invalid credentials");
  }

  return plaintext;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password must be at least 8 characters";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter";
  }
  if (!/\d/.test(password)) {
    return "Password must include at least one number";
  }
  return null;
}

export async function register(input: AuthRegisterInput) {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, normalizedEmail), isNull(users.deletedAt)))
    .limit(1);

  if (existing.length > 0) {
    throw new ConflictError("Email already registered");
  }

  let password: string;
  try {
    password = decryptCredential(input.credential);
  } catch {
    throw new ValidationError("Invalid password credential");
  }

  const strengthError = validatePasswordStrength(password);
  if (strengthError) {
    throw new ValidationError(strengthError);
  }

  const passwordHash = await hashPassword(password);

  const [user] = await db
    .insert(users)
    .values({
      email: normalizedEmail,
      passwordHash,
      fullName: input.fullName.trim(),
      role: "parent",
      languagePreference: input.languagePreference,
      countryCode: input.countryCode,
    })
    .returning({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
      createdAt: users.createdAt,
    });

  if (!user) throw new Error("Failed to create user");

  return { user };
}

export async function login(input: AuthLoginInput) {
  const db = getDb();

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      passwordHash: users.passwordHash,
      fullName: users.fullName,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(and(eq(users.email, input.email), isNull(users.deletedAt)))
    .limit(1);

  if (!user || !user.passwordHash) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const password = decryptAndValidate(input.credential, 1);

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const accessToken = await signAccessToken({
    sub: user.id,
    role: user.role,
    email: user.email,
  });

  const refreshToken = generateToken();
  const tokenHash = hashToken(refreshToken);

  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      createdAt: user.createdAt,
    },
  };
}

export const ROTATION_GRACE_MS = 30_000;

export function isWithinRotationGrace(
  token: { revokedAt: Date | null; revokedBy: string | null },
  nowMs = Date.now(),
): boolean {
  if (!token.revokedAt || token.revokedBy !== "rotation") return false;
  const elapsed = nowMs - token.revokedAt.getTime();
  return elapsed >= 0 && elapsed <= ROTATION_GRACE_MS;
}

export async function refresh(refreshTokenValue: string) {
  const db = getDb();
  const tokenHash = hashToken(refreshTokenValue);

  const [token] = await db
    .select({
      id: refreshTokens.id,
      userId: refreshTokens.userId,
      expiresAt: refreshTokens.expiresAt,
      revokedAt: refreshTokens.revokedAt,
      revokedBy: refreshTokens.revokedBy,
    })
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, tokenHash))
    .limit(1);

  if (!token) {
    throw new UnauthorizedError("Invalid refresh token");
  }

  if (token.revokedAt) {
    if (isWithinRotationGrace(token) && new Date() <= token.expiresAt) {
      const [graceUser] = await db
        .select({ id: users.id, email: users.email, role: users.role })
        .from(users)
        .where(and(eq(users.id, token.userId), isNull(users.deletedAt)))
        .limit(1);

      if (!graceUser) throw new UnauthorizedError("User not found");

      const accessToken = await signAccessToken({
        sub: graceUser.id,
        role: graceUser.role,
        email: graceUser.email,
      });

      return { accessToken, refreshToken: null as string | null };
    }

    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date(), revokedBy: "breach_detection" })
      .where(and(eq(refreshTokens.userId, token.userId), isNull(refreshTokens.revokedAt)));
    throw new UnauthorizedError("Token revoked — all sessions terminated");
  }

  if (new Date() > token.expiresAt) {
    throw new UnauthorizedError("Refresh token expired");
  }

  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date(), revokedBy: "rotation" })
    .where(eq(refreshTokens.id, token.id));

  const [user] = await db
    .select({ id: users.id, email: users.email, role: users.role })
    .from(users)
    .where(and(eq(users.id, token.userId), isNull(users.deletedAt)))
    .limit(1);

  if (!user) throw new UnauthorizedError("User not found");

  const accessToken = await signAccessToken({
    sub: user.id,
    role: user.role,
    email: user.email,
  });

  const newRefreshToken = generateToken();
  const newTokenHash = hashToken(newRefreshToken);

  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash: newTokenHash,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });

  return { accessToken, refreshToken: newRefreshToken };
}

export async function logout(refreshTokenValue: string) {
  const db = getDb();
  const tokenHash = hashToken(refreshTokenValue);

  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date(), revokedBy: "user_logout" })
    .where(eq(refreshTokens.tokenHash, tokenHash));
}

export async function loginWithGoogle(profile: GoogleProfile) {
  if (!profile.emailVerified) {
    throw new UnauthorizedError("Google email must be verified");
  }

  const db = getDb();

  // 1. Check existing OAuth binding
  const [linked] = await db
    .select({
      userId: oauthAccounts.userId,
    })
    .from(oauthAccounts)
    .where(
      and(
        eq(oauthAccounts.provider, "google"),
        eq(oauthAccounts.providerAccountId, profile.providerAccountId),
      ),
    )
    .limit(1);

  let userRow:
    | {
        id: string;
        email: string;
        fullName: string;
        role: typeof users.$inferSelect.role;
        avatarUrl: string | null;
        createdAt: Date;
      }
    | undefined;

  if (linked) {
    const [existingById] = await db
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        role: users.role,
        avatarUrl: users.avatarUrl,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(and(eq(users.id, linked.userId), isNull(users.deletedAt)))
      .limit(1);
    userRow = existingById;
  }

  // 2. Auto-link existing email/password account when Google email is verified
  if (!userRow) {
    const [existingByEmail] = await db
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        role: users.role,
        avatarUrl: users.avatarUrl,
        emailVerifiedAt: users.emailVerifiedAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(and(eq(users.email, profile.email), isNull(users.deletedAt)))
      .limit(1);

    if (existingByEmail) {
      await db
        .insert(oauthAccounts)
        .values({
          userId: existingByEmail.id,
          provider: "google",
          providerAccountId: profile.providerAccountId,
          email: profile.email,
        })
        .onConflictDoNothing();

      if (!existingByEmail.emailVerifiedAt || (!existingByEmail.avatarUrl && profile.avatarUrl)) {
        await db
          .update(users)
          .set({
            emailVerifiedAt: existingByEmail.emailVerifiedAt ?? new Date(),
            avatarUrl: existingByEmail.avatarUrl ?? profile.avatarUrl,
            updatedAt: new Date(),
          })
          .where(eq(users.id, existingByEmail.id));
      }

      userRow = {
        id: existingByEmail.id,
        email: existingByEmail.email,
        fullName: existingByEmail.fullName,
        role: existingByEmail.role,
        avatarUrl: existingByEmail.avatarUrl ?? profile.avatarUrl,
        createdAt: existingByEmail.createdAt,
      };
    }
  }

  // 3. Otherwise create a brand-new parent user (passwordHash = null)
  if (!userRow) {
    const [created] = await db
      .insert(users)
      .values({
        email: profile.email,
        passwordHash: null,
        fullName: profile.fullName,
        role: "parent",
        avatarUrl: profile.avatarUrl,
        emailVerifiedAt: new Date(),
        languagePreference: "en",
        countryCode: "ID",
      })
      .returning({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        role: users.role,
        avatarUrl: users.avatarUrl,
        createdAt: users.createdAt,
      });

    if (!created) throw new Error("Failed to create Google user");

    await db.insert(oauthAccounts).values({
      userId: created.id,
      provider: "google",
      providerAccountId: profile.providerAccountId,
      email: profile.email,
    });

    userRow = created;
  }

  const accessToken = await signAccessToken({
    sub: userRow.id,
    role: userRow.role,
    email: userRow.email,
  });

  const refreshToken = generateToken();
  const tokenHash = hashToken(refreshToken);

  await db.insert(refreshTokens).values({
    userId: userRow.id,
    tokenHash,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });

  return {
    accessToken,
    refreshToken,
    user: userRow,
  };
}

export async function getProfile(userId: string) {
  const db = getDb();

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      phone: users.phone,
      fullName: users.fullName,
      role: users.role,
      avatarUrl: users.avatarUrl,
      passwordHash: users.passwordHash,
      languagePreference: users.languagePreference,
      countryCode: users.countryCode,
      timezone: users.timezone,
      notificationPreferences: users.notificationPreferences,
      subscriptionTier: users.subscriptionTier,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)))
    .limit(1);

  if (!user) throw new NotFoundError("User not found");

  const providers = await db
    .select({ provider: oauthAccounts.provider })
    .from(oauthAccounts)
    .where(eq(oauthAccounts.userId, userId));

  const { passwordHash, ...safeUser } = user;

  return {
    ...safeUser,
    hasPassword: Boolean(passwordHash),
    connectedProviders: providers.map((p) => p.provider),
  };
}
