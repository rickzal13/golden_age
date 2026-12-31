import type {
  CompleteStimulationSessionInput,
  StimulationOverview,
  SubmitStimulationCheckinInput,
} from "@golden-age/shared";
import { apiClient } from "../../lib/api-client";

export async function getStimulationOverviewApi(
  childId: string,
): Promise<{ data: StimulationOverview }> {
  return apiClient.get(`api/v1/children/${childId}/stimulation`).json();
}

export async function submitStimulationCheckinApi(
  childId: string,
  input: SubmitStimulationCheckinInput,
): Promise<{ data: StimulationOverview }> {
  return apiClient.post(`api/v1/children/${childId}/stimulation/checkins`, { json: input }).json();
}

export async function completeStimulationSessionApi(
  childId: string,
  input: CompleteStimulationSessionInput,
): Promise<{ data: StimulationOverview }> {
  return apiClient.post(`api/v1/children/${childId}/stimulation/sessions`, { json: input }).json();
}
