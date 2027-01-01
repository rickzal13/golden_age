import { afterEach, describe, expect, it } from "bun:test";
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { rateLimit, resetRateLimitsForTest } from "../src/middleware/rate-limit";
import { cronRoutes } from "../src/modules/cron/cron.routes";
import { telegramRoutes } from "../src/modules/telegram/telegram.routes";

const originalNodeEnv = process.env.NODE_ENV;
const originalCronSecret = process.env.CRON_SECRET;
const originalTgSecret = process.env.TELEGRAM_WEBHOOK_SECRET;

afterEach(() => {
  resetRateLimitsForTest();
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
  if (originalCronSecret === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = originalCronSecret;
  if (originalTgSecret === undefined) delete process.env.TELEGRAM_WEBHOOK_SECRET;
  else process.env.TELEGRAM_WEBHOOK_SECRET = originalTgSecret;
});

describe("security hardening", () => {
  it("rate limits repeated requests and sets Retry-After", async () => {
    const app = new Hono();
    app.use("/test", rateLimit({ windowMs: 60_000, max: 2, keyPrefix: "t" }));
    app.get("/test", (c) => c.json({ ok: true }));

    const r1 = await app.request(new Request("http://localhost/test", { headers: { "x-forwarded-for": "1.2.3.4" } }));
    const r2 = await app.request(new Request("http://localhost/test", { headers: { "x-forwarded-for": "1.2.3.4" } }));
    const r3 = await app.request(new Request("http://localhost/test", { headers: { "x-forwarded-for": "1.2.3.4" } }));

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(Number(r3.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);
  });

  it("fails closed on cron endpoints in production when CRON_SECRET is missing", async () => {
    process.env.NODE_ENV = "production";
    delete process.env.CRON_SECRET;

    const r1 = await cronRoutes.request(new Request("http://localhost/reminders"));
    const r2 = await cronRoutes.request(new Request("http://localhost/stimulation-reminders"));
    expect(r1.status).toBe(503);
    expect(r2.status).toBe(503);

    process.env.CRON_SECRET = "my-secret";
    const r3 = await cronRoutes.request(
      new Request("http://localhost/reminders", { headers: { Authorization: "Bearer wrong" } }),
    );
    expect(r3.status).toBe(401);
  });

  it("fails closed on telegram webhook in production when TELEGRAM_WEBHOOK_SECRET is missing", async () => {
    process.env.NODE_ENV = "production";
    delete process.env.TELEGRAM_WEBHOOK_SECRET;

    const r1 = await telegramRoutes.request(
      new Request("http://localhost/webhook", { method: "POST", body: JSON.stringify({}) }),
    );
    expect(r1.status).toBe(503);

    process.env.TELEGRAM_WEBHOOK_SECRET = "tg-secret";
    const r2 = await telegramRoutes.request(
      new Request("http://localhost/webhook", {
        method: "POST",
        headers: { "x-telegram-bot-api-secret-token": "wrong" },
        body: JSON.stringify({}),
      }),
    );
    expect(r2.status).toBe(401);
  });

  it("sets secureHeaders cleanly", async () => {
    const app = new Hono();
    app.use("*", secureHeaders());
    app.get("/ping", (c) => c.text("pong"));
    const res = await app.request(new Request("http://localhost/ping"));
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });
});
