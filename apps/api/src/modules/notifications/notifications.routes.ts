import { updateNotificationPrefsSchema } from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth";
import {
  connectTelegram,
  disconnectTelegram,
  getNotificationSettings,
  getUpcomingReminders,
  updateNotificationPrefs,
} from "./notifications.service";

const chatIdParam = z.object({ chatId: z.string().min(1).max(64) });

export const notificationsRoutes = new Hono()
  .get("/prefs", requireAuth, async (c) => {
    return c.json({ data: await getNotificationSettings(c.get("user").sub) });
  })

  .get("/reminders", requireAuth, async (c) => {
    return c.json({ data: await getUpcomingReminders(c.get("user").sub) });
  })

  .patch("/prefs", requireAuth, zValidator("json", updateNotificationPrefsSchema), async (c) => {
    return c.json({
      data: await updateNotificationPrefs(c.get("user").sub, c.req.valid("json")),
    });
  })

  .post("/telegram/connect", requireAuth, async (c) => {
    return c.json({ data: await connectTelegram(c.get("user").sub) });
  })

  .delete("/telegram/:chatId", requireAuth, zValidator("param", chatIdParam), async (c) => {
    const { chatId } = c.req.valid("param");
    return c.json({ data: await disconnectTelegram(c.get("user").sub, chatId) });
  });
