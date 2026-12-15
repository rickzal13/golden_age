import { Hono } from "hono";
import { runReminderCron } from "../notifications/notifications.service";

export const cronRoutes = new Hono().post("/reminders", async (c) => {
  const secret = process.env.CRON_SECRET;
  if (secret && c.req.header("authorization") !== `Bearer ${secret}`) {
    return c.json({ error: { code: "UNAUTHORIZED", message: "Invalid cron secret" } }, 401);
  }

  const result = await runReminderCron();
  return c.json({ data: result });
});
