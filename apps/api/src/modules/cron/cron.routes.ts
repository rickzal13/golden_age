import { Hono } from "hono";
import { runReminderCron } from "../notifications/notifications.service";
import { runStimulationTelegramReminders } from "../stimulation/stimulation.service";

function verifyCronSecret(authHeader: string | undefined): { ok: true } | { ok: false; status: 401 | 503; code: string; message: string } {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return {
        ok: false,
        status: 503,
        code: "NOT_CONFIGURED",
        message: "Cron secret is not configured",
      };
    }
    return { ok: true };
  }
  if (authHeader !== `Bearer ${secret}`) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      message: "Invalid cron secret",
    };
  }
  return { ok: true };
}

export const cronRoutes = new Hono()
  .get("/reminders", async (c) => {
    const check = verifyCronSecret(c.req.header("authorization"));
    if (!check.ok) {
      return c.json({ error: { code: check.code, message: check.message } }, check.status);
    }

    const result = await runReminderCron();
    return c.json({ data: result });
  })
  .get("/stimulation-reminders", async (c) => {
    const check = verifyCronSecret(c.req.header("authorization"));
    if (!check.ok) {
      return c.json({ error: { code: check.code, message: check.message } }, check.status);
    }

    const result = await runStimulationTelegramReminders();
    return c.json({ data: result });
  });
