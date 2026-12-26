import type {
  AdminAiAccessUserRow,
  AiAccessStatus,
  AiFeature,
  MyAiAccessResponse,
  RequestAiAccessInput,
  UpdateAiAccessInput,
  UserAiFeatureState,
} from "@golden-age/shared";
import { apiClient } from "../../lib/api-client";

export async function getMyAiAccessApi(): Promise<{ data: MyAiAccessResponse }> {
  return apiClient.get("api/v1/ai-access/me").json();
}

export async function requestAiAccessApi(
  input: RequestAiAccessInput,
): Promise<{ data: MyAiAccessResponse }> {
  return apiClient.post("api/v1/ai-access/request", { json: input }).json();
}

export async function listAdminAiAccessApi(params?: {
  status?: "all" | AiAccessStatus;
  q?: string;
}): Promise<{ data: AdminAiAccessUserRow[] }> {
  const searchParams: Record<string, string> = {};
  if (params?.status) searchParams.status = params.status;
  if (params?.q?.trim()) searchParams.q = params.q.trim();
  return apiClient.get("api/v1/admin/ai-access", { searchParams }).json();
}

export async function reviewAdminAiAccessApi(
  userId: string,
  feature: AiFeature,
  input: UpdateAiAccessInput,
): Promise<{ data: UserAiFeatureState }> {
  return apiClient
    .patch(`api/v1/admin/ai-access/${userId}/${feature}`, { json: input })
    .json();
}
