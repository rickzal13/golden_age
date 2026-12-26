import type { FamilyOverview, InviteFamilyMemberInput } from "@golden-age/shared";
import { apiClient } from "../../lib/api-client";

export async function getFamilyOverviewApi(): Promise<{ data: FamilyOverview }> {
  return apiClient.get("api/v1/family").json();
}

export async function inviteFamilyMemberApi(
  input: InviteFamilyMemberInput,
): Promise<{ data: FamilyOverview }> {
  return apiClient.post("api/v1/family/members", { json: input }).json();
}

export async function removeFamilyMemberApi(id: string): Promise<{ data: FamilyOverview }> {
  return apiClient.delete(`api/v1/family/members/${id}`).json();
}

export async function leaveFamilyApi(): Promise<{ data: FamilyOverview }> {
  return apiClient.post("api/v1/family/leave").json();
}
