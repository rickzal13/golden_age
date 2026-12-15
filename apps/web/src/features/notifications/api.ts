import type {
  NotificationSettings,
  UpcomingReminder,
  UpdateNotificationPrefsInput,
} from "@golden-age/shared";
import { apiClient } from "../../lib/api-client";

interface SettingsResponse {
  data: NotificationSettings;
}

export async function getNotificationSettingsApi(): Promise<NotificationSettings> {
  const res = await apiClient.get("api/v1/notifications/prefs").json<SettingsResponse>();
  return res.data;
}

export async function getRemindersApi(): Promise<UpcomingReminder[]> {
  const res = await apiClient
    .get("api/v1/notifications/reminders")
    .json<{ data: UpcomingReminder[] }>();
  return res.data;
}

export async function updateNotificationPrefsApi(
  input: UpdateNotificationPrefsInput,
): Promise<NotificationSettings> {
  const res = await apiClient
    .patch("api/v1/notifications/prefs", { json: input })
    .json<SettingsResponse>();
  return res.data;
}

export async function connectTelegramApi(): Promise<NotificationSettings> {
  const res = await apiClient
    .post("api/v1/notifications/telegram/connect")
    .json<SettingsResponse>();
  return res.data;
}

export async function disconnectTelegramApi(chatId: string): Promise<NotificationSettings> {
  const res = await apiClient
    .delete(`api/v1/notifications/telegram/${chatId}`)
    .json<SettingsResponse>();
  return res.data;
}
