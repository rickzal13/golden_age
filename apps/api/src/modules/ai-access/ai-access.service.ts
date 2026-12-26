import {
  type AdminAiAccessUserRow,
  type AdminReviewStatus,
  type AiAccessStatus,
  type AiFeature,
  type MyAiAccessResponse,
  type RequestAiAccessInput,
  type UserAiFeatureState,
  aiFeatures,
  normalizeSuperAdminEmails,
} from "@golden-age/shared";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { userAiAccess, users } from "../../lib/db/schema";
import { NotFoundError } from "../../lib/errors";

export function isSuperAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  const allowlist = normalizeSuperAdminEmails(process.env.SUPER_ADMIN_EMAILS);
  return allowlist.has(email.trim().toLowerCase());
}

function defaultFeatureState(feature: AiFeature, isSuperAdmin: boolean): UserAiFeatureState {
  return {
    feature,
    status: isSuperAdmin ? "approved" : "none",
    allowed: isSuperAdmin,
    requestNote: null,
    adminNote: null,
    requestedAt: null,
    reviewedAt: null,
  };
}

function mapRow(
  row: typeof userAiAccess.$inferSelect,
  isSuperAdmin: boolean,
): UserAiFeatureState {
  const status = row.status as AiAccessStatus;
  return {
    feature: row.feature as AiFeature,
    status: isSuperAdmin ? "approved" : status,
    allowed: isSuperAdmin || status === "approved",
    requestNote: row.requestNote ?? null,
    adminNote: row.adminNote ?? null,
    requestedAt: row.requestedAt ? row.requestedAt.toISOString() : null,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
  };
}

export async function getUserFeatureAccess(
  userId: string,
  email: string,
  feature: AiFeature,
): Promise<UserAiFeatureState> {
  if (isSuperAdminEmail(email)) {
    return defaultFeatureState(feature, true);
  }
  const [row] = await getDb()
    .select()
    .from(userAiAccess)
    .where(and(eq(userAiAccess.userId, userId), eq(userAiAccess.feature, feature)))
    .limit(1);

  if (!row) return defaultFeatureState(feature, false);
  return mapRow(row, false);
}

export async function getMyAiAccess(userId: string, email: string): Promise<MyAiAccessResponse> {
  const superAdmin = isSuperAdminEmail(email);
  const features: Record<AiFeature, UserAiFeatureState> = {
    play_ai: defaultFeatureState("play_ai", superAdmin),
    telegram_ai: defaultFeatureState("telegram_ai", superAdmin),
  };

  if (superAdmin) {
    return { isSuperAdmin: true, features };
  }

  const rows = await getDb()
    .select()
    .from(userAiAccess)
    .where(eq(userAiAccess.userId, userId));

  for (const row of rows) {
    const f = row.feature as AiFeature;
    if (aiFeatures.includes(f)) {
      features[f] = mapRow(row, false);
    }
  }

  return { isSuperAdmin: false, features };
}

export async function requestAiAccess(
  userId: string,
  email: string,
  input: RequestAiAccessInput,
): Promise<MyAiAccessResponse> {
  if (isSuperAdminEmail(email)) {
    return getMyAiAccess(userId, email);
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(userAiAccess)
    .where(and(eq(userAiAccess.userId, userId), eq(userAiAccess.feature, input.feature)))
    .limit(1);

  // Don't downgrade an already approved user
  if (existing?.status === "approved") {
    return getMyAiAccess(userId, email);
  }

  const now = new Date();
  if (existing) {
    await db
      .update(userAiAccess)
      .set({
        status: "pending",
        requestNote: input.requestNote ?? existing.requestNote,
        requestedAt: now,
        updatedAt: now,
      })
      .where(eq(userAiAccess.id, existing.id));
  } else {
    await db.insert(userAiAccess).values({
      userId,
      feature: input.feature,
      status: "pending",
      requestNote: input.requestNote ?? null,
      requestedAt: now,
      updatedAt: now,
    });
  }

  return getMyAiAccess(userId, email);
}

export async function listUsersAiAccess(options?: {
  status?: "all" | AiAccessStatus;
  q?: string;
}): Promise<AdminAiAccessUserRow[]> {
  const db = getDb();
  const [allUsers, allAccess] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(isNull(users.deletedAt))
      .orderBy(desc(users.createdAt)),
    db.select().from(userAiAccess),
  ]);

  const byUser = new Map<string, Map<AiFeature, typeof userAiAccess.$inferSelect>>();
  for (const row of allAccess) {
    const f = row.feature as AiFeature;
    if (!aiFeatures.includes(f)) continue;
    let map = byUser.get(row.userId);
    if (!map) {
      map = new Map();
      byUser.set(row.userId, map);
    }
    map.set(f, row);
  }

  const query = options?.q?.trim().toLowerCase() ?? "";
  const statusFilter = options?.status ?? "all";

  const rows: AdminAiAccessUserRow[] = allUsers.map((u) => {
    const superAdmin = isSuperAdminEmail(u.email);
    const userMap = byUser.get(u.id);
    const playRow = userMap?.get("play_ai");
    const tgRow = userMap?.get("telegram_ai");

    return {
      userId: u.id,
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      isSuperAdmin: superAdmin,
      createdAt: u.createdAt.toISOString(),
      features: {
        play_ai: playRow ? mapRow(playRow, superAdmin) : defaultFeatureState("play_ai", superAdmin),
        telegram_ai: tgRow
          ? mapRow(tgRow, superAdmin)
          : defaultFeatureState("telegram_ai", superAdmin),
      },
    };
  });

  return rows.filter((row) => {
    if (query) {
      const hay = `${row.fullName} ${row.email}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    if (statusFilter !== "all") {
      const statuses = [row.features.play_ai.status, row.features.telegram_ai.status];
      if (!statuses.includes(statusFilter)) return false;
    }
    return true;
  });
}

export async function reviewAiAccess(
  reviewerId: string,
  targetUserId: string,
  feature: AiFeature,
  status: AdminReviewStatus,
  adminNote?: string,
): Promise<UserAiFeatureState> {
  const db = getDb();
  const [target] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(and(eq(users.id, targetUserId), isNull(users.deletedAt)))
    .limit(1);

  if (!target) {
    throw new NotFoundError("User not found");
  }

  const now = new Date();
  const [existing] = await db
    .select()
    .from(userAiAccess)
    .where(and(eq(userAiAccess.userId, targetUserId), eq(userAiAccess.feature, feature)))
    .limit(1);

  let saved: typeof userAiAccess.$inferSelect;
  if (existing) {
    const [updated] = await db
      .update(userAiAccess)
      .set({
        status,
        adminNote: adminNote ?? existing.adminNote,
        reviewedAt: now,
        reviewedBy: reviewerId,
        updatedAt: now,
      })
      .where(eq(userAiAccess.id, existing.id))
      .returning();
    saved = updated!;
  } else {
    const [inserted] = await db
      .insert(userAiAccess)
      .values({
        userId: targetUserId,
        feature,
        status,
        adminNote: adminNote ?? null,
        reviewedAt: now,
        reviewedBy: reviewerId,
        updatedAt: now,
      })
      .returning();
    saved = inserted!;
  }

  return mapRow(saved, isSuperAdminEmail(target.email));
}
