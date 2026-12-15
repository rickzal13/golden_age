import { z } from "zod";

export const notificationPrefsSchema = z
  .object({
    vaccineReminders: z.boolean(),
    followUpReminders: z.boolean(),
  })
  .strict();

export type NotificationPrefs = z.infer<typeof notificationPrefsSchema>;

export const updateNotificationPrefsSchema = z
  .object({
    vaccineReminders: z.boolean().optional(),
    followUpReminders: z.boolean().optional(),
  })
  .strict();

export type UpdateNotificationPrefsInput = z.infer<typeof updateNotificationPrefsSchema>;

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  vaccineReminders: true,
  followUpReminders: true,
};

export interface TelegramBindingItem {
  chatId: string;
  username: string | null;
  connectedAt: string;
}

export interface TelegramStatus {
  bindings: TelegramBindingItem[];
  connectUrl: string | null;
}

export interface NotificationSettings {
  prefs: NotificationPrefs;
  telegram: TelegramStatus;
}

export interface UpcomingReminder {
  childId: string;
  childName: string;
  type: "vaccine" | "follow_up";
  title: string;
  dueDate: string;
  overdue: boolean;
}
