import type {
  FamilyMemberItem,
  FamilyMemberStatus,
  FamilyOverview,
  InviteFamilyMemberInput,
} from "@golden-age/shared";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "../../lib/db";
import { familyMembers, oauthAccounts, users } from "../../lib/db/schema";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../../lib/errors";

async function findActiveMembershipForUser(userId: string) {
  const db = getDb();

  // Fast path: already linked by memberUserId
  const [byId] = await db
    .select()
    .from(familyMembers)
    .where(and(eq(familyMembers.memberUserId, userId), eq(familyMembers.status, "active")))
    .limit(1);
  if (byId) return byId;

  // Lazy auto-link by email is restricted strictly to verified Google OAuth accounts
  // so unverified email/password signups cannot claim an invited family's data.
  const [googleAccount] = await db
    .select({ id: oauthAccounts.id })
    .from(oauthAccounts)
    .where(and(eq(oauthAccounts.userId, userId), eq(oauthAccounts.provider, "google")))
    .limit(1);
  if (!googleAccount) return null;

  const [userRow] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)))
    .limit(1);
  if (!userRow) return null;

  const normalizedEmail = userRow.email.trim().toLowerCase();
  const [byEmail] = await db
    .select()
    .from(familyMembers)
    .where(eq(familyMembers.memberEmail, normalizedEmail))
    .limit(1);

  if (!byEmail) return null;
  if (byEmail.ownerUserId === userId) return null;

  const now = new Date();
  const [linked] = await db
    .update(familyMembers)
    .set({
      memberUserId: userId,
      status: "active",
      joinedAt: byEmail.joinedAt ?? now,
      updatedAt: now,
    })
    .where(eq(familyMembers.id, byEmail.id))
    .returning();

  return linked ?? null;
}

/**
 * Returns all owner user IDs whose children & family bank `userId` can view/edit.
 * Always includes `userId` itself plus the primary owner if `userId` is an active member.
 */
export async function resolveFamilyOwnerIds(userId: string): Promise<string[]> {
  const membership = await findActiveMembershipForUser(userId);
  if (!membership) return [userId];
  return membership.ownerUserId === userId ? [userId] : [membership.ownerUserId, userId];
}

/**
 * Returns the primary owner user ID under which newly created children / bank items are saved.
 */
export async function resolvePrimaryFamilyOwnerId(userId: string): Promise<string> {
  const membership = await findActiveMembershipForUser(userId);
  return membership ? membership.ownerUserId : userId;
}

export async function isChildOwner(childParentId: string, userId: string): Promise<boolean> {
  return childParentId === userId;
}

export async function getFamilyOverview(userId: string): Promise<FamilyOverview> {
  const db = getDb();
  const membership = await findActiveMembershipForUser(userId);

  const [self] = await db
    .select({ id: users.id, email: users.email, fullName: users.fullName })
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)))
    .limit(1);

  if (!self) throw new NotFoundError("User not found");

  if (membership) {
    const [owner] = await db
      .select({ id: users.id, email: users.email, fullName: users.fullName })
      .from(users)
      .where(and(eq(users.id, membership.ownerUserId), isNull(users.deletedAt)))
      .limit(1);

    const rows = await db
      .select({
        id: familyMembers.id,
        memberEmail: familyMembers.memberEmail,
        memberUserId: familyMembers.memberUserId,
        relationLabel: familyMembers.relationLabel,
        status: familyMembers.status,
        invitedAt: familyMembers.invitedAt,
        joinedAt: familyMembers.joinedAt,
        memberFullName: users.fullName,
      })
      .from(familyMembers)
      .leftJoin(users, eq(familyMembers.memberUserId, users.id))
      .where(eq(familyMembers.ownerUserId, membership.ownerUserId))
      .orderBy(desc(familyMembers.createdAt));

    return {
      role: "member",
      owner: owner
        ? { userId: owner.id, email: owner.email, fullName: owner.fullName }
        : { userId: self.id, email: self.email, fullName: self.fullName },
      myRelationLabel: membership.relationLabel ?? null,
      members: rows.map(mapMemberItem),
    };
  }

  const rows = await db
    .select({
      id: familyMembers.id,
      memberEmail: familyMembers.memberEmail,
      memberUserId: familyMembers.memberUserId,
      relationLabel: familyMembers.relationLabel,
      status: familyMembers.status,
      invitedAt: familyMembers.invitedAt,
      joinedAt: familyMembers.joinedAt,
      memberFullName: users.fullName,
    })
    .from(familyMembers)
    .leftJoin(users, eq(familyMembers.memberUserId, users.id))
    .where(eq(familyMembers.ownerUserId, userId))
    .orderBy(desc(familyMembers.createdAt));

  return {
    role: "owner",
    owner: { userId: self.id, email: self.email, fullName: self.fullName },
    myRelationLabel: null,
    members: rows.map(mapMemberItem),
  };
}

function mapMemberItem(row: {
  id: string;
  memberEmail: string;
  memberUserId: string | null;
  relationLabel: string | null;
  status: string;
  invitedAt: Date;
  joinedAt: Date | null;
  memberFullName: string | null;
}): FamilyMemberItem {
  return {
    id: row.id,
    memberEmail: row.memberEmail,
    memberUserId: row.memberUserId,
    memberFullName: row.memberFullName,
    relationLabel: row.relationLabel,
    status: row.status as FamilyMemberStatus,
    invitedAt: row.invitedAt.toISOString(),
    joinedAt: row.joinedAt ? row.joinedAt.toISOString() : null,
  };
}

export async function inviteFamilyMember(
  ownerUserId: string,
  input: InviteFamilyMemberInput,
): Promise<FamilyOverview> {
  const db = getDb();

  // Only a primary owner can invite family members
  const existingMembership = await findActiveMembershipForUser(ownerUserId);
  if (existingMembership) {
    throw new ForbiddenError("Only the primary family owner can invite members");
  }

  const [owner] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(and(eq(users.id, ownerUserId), isNull(users.deletedAt)))
    .limit(1);
  if (!owner) throw new NotFoundError("Owner not found");

  const normalizedEmail = input.email.trim().toLowerCase();
  if (normalizedEmail === owner.email.trim().toLowerCase()) {
    throw new ValidationError("You cannot invite your own email");
  }

  const [duplicate] = await db
    .select({ id: familyMembers.id, ownerUserId: familyMembers.ownerUserId })
    .from(familyMembers)
    .where(eq(familyMembers.memberEmail, normalizedEmail))
    .limit(1);

  if (duplicate) {
    throw new ConflictError(
      duplicate.ownerUserId === ownerUserId
        ? "This email is already in your family list"
        : "This email is already linked to another family",
    );
  }

  // Prevent cycles: don't allow inviting someone who already owns a family with members
  const [targetUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, normalizedEmail), isNull(users.deletedAt)))
    .limit(1);

  if (targetUser) {
    const [targetOwnsFamily] = await db
      .select({ id: familyMembers.id })
      .from(familyMembers)
      .where(eq(familyMembers.ownerUserId, targetUser.id))
      .limit(1);
    if (targetOwnsFamily) {
      throw new ConflictError("This email already manages its own family members");
    }
  }

  const now = new Date();
  await db.insert(familyMembers).values({
    ownerUserId,
    memberEmail: normalizedEmail,
    memberUserId: targetUser?.id ?? null,
    relationLabel: input.relationLabel?.trim() || null,
    status: targetUser ? "active" : "invited",
    invitedAt: now,
    joinedAt: targetUser ? now : null,
    updatedAt: now,
  });

  return getFamilyOverview(ownerUserId);
}

export async function removeFamilyMember(
  ownerUserId: string,
  memberId: string,
): Promise<FamilyOverview> {
  const db = getDb();
  const [deleted] = await db
    .delete(familyMembers)
    .where(and(eq(familyMembers.id, memberId), eq(familyMembers.ownerUserId, ownerUserId)))
    .returning({ id: familyMembers.id });

  if (!deleted) {
    throw new NotFoundError("Family member not found");
  }

  return getFamilyOverview(ownerUserId);
}

export async function leaveFamily(memberUserId: string): Promise<FamilyOverview> {
  const db = getDb();
  const membership = await findActiveMembershipForUser(memberUserId);
  if (!membership) {
    throw new NotFoundError("You are not a member of any shared family");
  }

  await db.delete(familyMembers).where(eq(familyMembers.id, membership.id));
  return getFamilyOverview(memberUserId);
}
