import {
  DEFAULT_NOTIFICATION_PREFS,
  type NotificationPrefs,
  type NotificationSettings,
  type UpcomingReminder,
  type UpdateNotificationPrefsInput,
  dueDate,
} from "@golden-age/shared";
import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { getDb } from "../../lib/db";
import {
  children,
  medicalRecords,
  notificationLogs,
  telegramBindings,
  users,
  vaccinationRecords,
  vaccineSchedules,
} from "../../lib/db/schema";
import { sendTelegramMessage, telegramConnectUrl } from "../../lib/telegram";
import { resolveFamilyOwnerIds } from "../family/family.service";

const REMINDER_WINDOW_DAYS = 7;
const OVERDUE_LIMIT_DAYS = 30;

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function daysBetween(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00Z`).getTime();
  const b = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

function readPrefs(raw: unknown): NotificationPrefs {
  const prefs = (raw ?? {}) as Partial<NotificationPrefs>;
  return {
    vaccineReminders: prefs.vaccineReminders ?? DEFAULT_NOTIFICATION_PREFS.vaccineReminders,
    followUpReminders: prefs.followUpReminders ?? DEFAULT_NOTIFICATION_PREFS.followUpReminders,
  };
}

function inWindow(daysUntil: number): boolean {
  return daysUntil <= REMINDER_WINDOW_DAYS && daysUntil >= -OVERDUE_LIMIT_DAYS;
}

async function alreadyNotified(dedupeKey: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ id: notificationLogs.id })
    .from(notificationLogs)
    .where(eq(notificationLogs.dedupeKey, dedupeKey))
    .limit(1);
  return Boolean(row);
}

interface ReminderItem {
  text: string;
  title: string;
  dueDate: string;
  overdue: boolean;
  type: "vaccine" | "follow_up";
  dedupeKey: string;
}

export async function getNotificationSettings(userId: string): Promise<NotificationSettings> {
  const db = getDb();
  const [user] = await db
    .select({ notificationPreferences: users.notificationPreferences })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const bindings = await db
    .select()
    .from(telegramBindings)
    .where(eq(telegramBindings.userId, userId))
    .orderBy(telegramBindings.createdAt);

  const connected = bindings.filter((b) => b.chatId);
  const pending = bindings.filter((b) => !b.chatId && b.connectToken);
  const lastPending = pending[pending.length - 1];

  return {
    prefs: readPrefs(user?.notificationPreferences),
    telegram: {
      bindings: connected.map((b) => ({
        chatId: b.chatId as string,
        username: b.username ?? null,
        connectedAt: b.connectedAt ? b.connectedAt.toISOString() : "",
      })),
      connectUrl: lastPending?.connectToken ? telegramConnectUrl(lastPending.connectToken) : null,
    },
  };
}

export async function updateNotificationPrefs(
  userId: string,
  input: UpdateNotificationPrefsInput,
): Promise<NotificationSettings> {
  const db = getDb();
  const [user] = await db
    .select({ notificationPreferences: users.notificationPreferences })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const merged = { ...readPrefs(user?.notificationPreferences), ...input };
  await db
    .update(users)
    .set({ notificationPreferences: merged, updatedAt: new Date() })
    .where(eq(users.id, userId));

  return getNotificationSettings(userId);
}

export async function connectTelegram(userId: string): Promise<NotificationSettings> {
  const db = getDb();
  const token = crypto.randomUUID().replaceAll("-", "");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await db
    .insert(telegramBindings)
    .values({ userId, connectToken: token, connectTokenExpiresAt: expiresAt });

  return getNotificationSettings(userId);
}

export async function disconnectTelegram(
  userId: string,
  chatId: string,
): Promise<NotificationSettings> {
  await getDb()
    .delete(telegramBindings)
    .where(and(eq(telegramBindings.userId, userId), eq(telegramBindings.chatId, chatId)));
  return getNotificationSettings(userId);
}

export async function bindTelegramByToken(
  token: string,
  chatId: string,
  username?: string,
): Promise<boolean> {
  const db = getDb();
  const [binding] = await db
    .select()
    .from(telegramBindings)
    .where(eq(telegramBindings.connectToken, token))
    .limit(1);

  if (!binding) return false;
  if (binding.connectTokenExpiresAt && binding.connectTokenExpiresAt < new Date()) return false;

  await db.delete(telegramBindings).where(eq(telegramBindings.chatId, chatId));

  await db
    .update(telegramBindings)
    .set({
      chatId,
      username: username ?? null,
      connectToken: null,
      connectTokenExpiresAt: null,
      connectedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(telegramBindings.id, binding.id));

  return true;
}

async function vaccineReminderItems(
  childId: string,
  dateOfBirth: string,
  today: string,
  dedupe = true,
): Promise<ReminderItem[]> {
  const db = getDb();
  const rows = await db
    .select({ record: vaccinationRecords, schedule: vaccineSchedules })
    .from(vaccinationRecords)
    .innerJoin(vaccineSchedules, eq(vaccineSchedules.id, vaccinationRecords.vaccineScheduleId))
    .where(
      and(eq(vaccinationRecords.childId, childId), isNull(vaccinationRecords.administeredDate)),
    );

  const items: ReminderItem[] = [];
  for (const { record, schedule } of rows) {
    const due = dueDate(dateOfBirth, schedule.ageMonths);
    const daysUntil = daysBetween(today, due);
    if (!inWindow(daysUntil)) continue;

    const dedupeKey = `vac:${record.id}`;
    if (dedupe && (await alreadyNotified(dedupeKey))) continue;

    const status =
      daysUntil <= 0 ? `sudah jatuh tempo (${due})` : `jatuh tempo ${due} (${daysUntil} hari lagi)`;
    items.push({
      text: `${schedule.vaccineName} dosis ${schedule.doseNumber} — ${status}`,
      title: `${schedule.vaccineName} dose ${schedule.doseNumber}`,
      dueDate: due,
      overdue: daysUntil < 0,
      type: "vaccine",
      dedupeKey,
    });
  }
  return items;
}

async function followUpReminderItems(
  childId: string,
  today: string,
  dedupe = true,
): Promise<ReminderItem[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(medicalRecords)
    .where(and(eq(medicalRecords.childId, childId), isNotNull(medicalRecords.followUpDate)));

  const items: ReminderItem[] = [];
  for (const row of rows) {
    const followUp = row.followUpDate as string;
    const daysUntil = daysBetween(today, followUp);
    if (!inWindow(daysUntil)) continue;

    const dedupeKey = `fu:${row.id}`;
    if (dedupe && (await alreadyNotified(dedupeKey))) continue;

    const status =
      daysUntil <= 0
        ? `kontrol ulang sudah jatuh tempo (${followUp})`
        : `kontrol ulang ${followUp} (${daysUntil} hari lagi)`;
    items.push({
      text: `${row.title} — ${status}`,
      title: row.title,
      dueDate: followUp,
      overdue: daysUntil < 0,
      type: "follow_up",
      dedupeKey,
    });
  }
  return items;
}

export async function runReminderCron(): Promise<{ sent: number; failed: number }> {
  const db = getDb();
  const today = todayJakarta();

  const bindings = await db
    .select()
    .from(telegramBindings)
    .where(isNotNull(telegramBindings.chatId));

  const chatsByUser = new Map<string, string[]>();
  for (const b of bindings) {
    const list = chatsByUser.get(b.userId) ?? [];
    list.push(b.chatId as string);
    chatsByUser.set(b.userId, list);
  }

  let sent = 0;
  let failed = 0;

  for (const [userId, chatIds] of chatsByUser) {
    const [user] = await db
      .select({ notificationPreferences: users.notificationPreferences })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const prefs = readPrefs(user?.notificationPreferences);

    const ownerIds = await resolveFamilyOwnerIds(userId);
    const kids = await db
      .select()
      .from(children)
      .where(and(inArray(children.parentId, ownerIds), eq(children.status, "active")));

    const sections: string[] = [];
    const allDedupeKeys: { childId: string; key: string }[] = [];

    for (const child of kids) {
      const items: ReminderItem[] = [];
      if (prefs.vaccineReminders) {
        items.push(...(await vaccineReminderItems(child.id, child.dateOfBirth, today)));
      }
      if (prefs.followUpReminders) {
        items.push(...(await followUpReminderItems(child.id, today)));
      }
      if (!items.length) continue;

      sections.push([`👶 ${child.name}`, ...items.map((i) => `• ${i.text}`)].join("\n"));
      for (const item of items) {
        allDedupeKeys.push({ childId: child.id, key: item.dedupeKey });
      }
    }

    if (!sections.length) continue;

    const message = ["Halo! Pengingat Golden Age untuk anak kamu:", "", ...sections].join("\n");

    let allSent = true;
    let lastError = "";
    for (const chatId of chatIds) {
      try {
        await sendTelegramMessage(chatId, message);
      } catch (err) {
        allSent = false;
        lastError = err instanceof Error ? err.message : String(err);
      }
    }

    if (allSent) {
      for (const { childId, key } of allDedupeKeys) {
        await db.insert(notificationLogs).values({
          userId,
          childId,
          type: "reminder",
          dedupeKey: key,
          message: key,
          status: "sent",
        });
      }
      sent++;
    } else {
      await db.insert(notificationLogs).values({
        userId,
        type: "reminder",
        message,
        status: "failed",
        error: lastError,
      });
      failed++;
    }
  }

  return { sent, failed };
}

export async function getUpcomingReminders(userId: string): Promise<UpcomingReminder[]> {
  const db = getDb();
  const today = todayJakarta();

  const ownerIds = await resolveFamilyOwnerIds(userId);
  const kids = await db
    .select()
    .from(children)
    .where(and(inArray(children.parentId, ownerIds), eq(children.status, "active")));

  const result: UpcomingReminder[] = [];
  for (const child of kids) {
    const vaccineItems = await vaccineReminderItems(child.id, child.dateOfBirth, today, false);
    for (const item of vaccineItems) {
      result.push({
        childId: child.id,
        childName: child.name,
        type: item.type,
        title: item.title,
        dueDate: item.dueDate,
        overdue: item.overdue,
      });
    }

    const followUpItems = await followUpReminderItems(child.id, today, false);
    for (const item of followUpItems) {
      result.push({
        childId: child.id,
        childName: child.name,
        type: item.type,
        title: item.title,
        dueDate: item.dueDate,
        overdue: item.overdue,
      });
    }
  }

  result.sort((a, b) => {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    return a.dueDate.localeCompare(b.dueDate);
  });

  return result;
}
