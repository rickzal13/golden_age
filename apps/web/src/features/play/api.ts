import type {
  AiGeneratedActivity,
  AiSoundItemRequestInput,
  AiStoryRequestInput,
  CreatePlayLogInput,
  CustomSoundItem,
  CustomSoundItemInput,
  CustomStory,
  CustomStoryInput,
  FamilyPlayBank,
  GenerateAiPlayInput,
  PlayOverview,
  UpdatePlayPreferencesInput,
} from "@golden-age/shared";
import { apiClient } from "../../lib/api-client";

export async function getPlayOverviewApi(childId: string): Promise<{ data: PlayOverview }> {
  return apiClient.get(`api/v1/children/${childId}/play`).json();
}

export async function createPlayLogApi(
  childId: string,
  input: CreatePlayLogInput,
): Promise<{ data: PlayOverview }> {
  return apiClient.post(`api/v1/children/${childId}/play/logs`, { json: input }).json();
}

export async function deletePlayLogApi(
  childId: string,
  logId: string,
): Promise<{ data: PlayOverview }> {
  return apiClient.delete(`api/v1/children/${childId}/play/logs/${logId}`).json();
}

export async function updatePlayPreferencesApi(
  childId: string,
  input: UpdatePlayPreferencesInput,
): Promise<{ data: PlayOverview }> {
  return apiClient.patch(`api/v1/children/${childId}/play/preferences`, { json: input }).json();
}

export async function generateAiPlayApi(
  childId: string,
  input: GenerateAiPlayInput,
): Promise<{ data: AiGeneratedActivity }> {
  return apiClient.post(`api/v1/children/${childId}/play/generate`, { json: input }).json();
}

// ── Family Custom Content Bank ──

export async function getFamilyPlayBankApi(): Promise<{ data: FamilyPlayBank }> {
  return apiClient.get("api/v1/play/bank").json();
}

export async function createCustomSoundItemApi(
  input: CustomSoundItemInput,
): Promise<{ data: CustomSoundItem }> {
  return apiClient.post("api/v1/play/bank/sound-items", { json: input }).json();
}

export async function updateCustomSoundItemApi(
  id: string,
  input: CustomSoundItemInput,
): Promise<{ data: CustomSoundItem }> {
  return apiClient.patch(`api/v1/play/bank/sound-items/${id}`, { json: input }).json();
}

export async function deleteCustomSoundItemApi(id: string): Promise<void> {
  await apiClient.delete(`api/v1/play/bank/sound-items/${id}`);
}

export async function createCustomStoryApi(
  input: CustomStoryInput,
): Promise<{ data: CustomStory }> {
  return apiClient.post("api/v1/play/bank/stories", { json: input }).json();
}

export async function updateCustomStoryApi(
  id: string,
  input: CustomStoryInput,
): Promise<{ data: CustomStory }> {
  return apiClient.patch(`api/v1/play/bank/stories/${id}`, { json: input }).json();
}

export async function deleteCustomStoryApi(id: string): Promise<void> {
  await apiClient.delete(`api/v1/play/bank/stories/${id}`);
}

export async function generateAiSoundItemApi(
  input: AiSoundItemRequestInput,
): Promise<{ data: CustomSoundItemInput }> {
  return apiClient.post("api/v1/play/ai/sound-item", { json: input }).json();
}

export async function generateAiStoryApi(
  input: AiStoryRequestInput,
): Promise<{ data: CustomStoryInput }> {
  return apiClient.post("api/v1/play/ai/story", { json: input }).json();
}
