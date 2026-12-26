import { z } from "zod";

export const familyMemberStatuses = ["invited", "active"] as const;
export type FamilyMemberStatus = (typeof familyMemberStatuses)[number];

export const inviteFamilyMemberInput = z
  .object({
    email: z.string().trim().toLowerCase().email().max(255),
    relationLabel: z.string().trim().max(60).optional(),
  })
  .strict();

export type InviteFamilyMemberInput = z.infer<typeof inviteFamilyMemberInput>;

export interface FamilyMemberItem {
  id: string;
  memberEmail: string;
  memberUserId: string | null;
  memberFullName: string | null;
  relationLabel: string | null;
  status: FamilyMemberStatus;
  invitedAt: string;
  joinedAt: string | null;
}

export interface FamilyOverview {
  role: "owner" | "member";
  owner: {
    userId: string;
    email: string;
    fullName: string;
  };
  myRelationLabel: string | null;
  members: FamilyMemberItem[];
}
