import { describe, expect, it } from "bun:test";
import {
  DEFAULT_NOTIFICATION_PREFS,
  notificationPrefsSchema,
  updateNotificationPrefsSchema,
} from "../src";

describe("Phase 7 - Shared Notification Preferences", () => {
  it("provides default preferences with both reminders enabled", () => {
    expect(DEFAULT_NOTIFICATION_PREFS).toEqual({
      vaccineReminders: true,
      followUpReminders: true,
    });
  });

  it("validates full notification preferences", () => {
    expect(
      notificationPrefsSchema.safeParse({ vaccineReminders: false, followUpReminders: true })
        .success,
    ).toBe(true);
    expect(notificationPrefsSchema.safeParse({ vaccineReminders: "yes" }).success).toBe(false);
    expect(
      notificationPrefsSchema.safeParse({ vaccineReminders: true, followUpReminders: false })
        .success,
    ).toBe(true);
  });

  it("allows partial updates for notification preferences", () => {
    expect(updateNotificationPrefsSchema.safeParse({ vaccineReminders: false }).success).toBe(true);
    expect(updateNotificationPrefsSchema.safeParse({}).success).toBe(true);
    expect(updateNotificationPrefsSchema.safeParse({ unknown: true }).success).toBe(false);
  });
});
