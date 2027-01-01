import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import type { Env } from "./env";
import { cors } from "./middleware/cors";
import { logger } from "./middleware/logger";
import { rateLimit } from "./middleware/rate-limit";
import { requestId } from "./middleware/request-id";
import { aiAccessRoutes } from "./modules/ai-access/ai-access.routes";
import { authRoutes } from "./modules/auth/auth.routes";
import { childrenRoutes } from "./modules/children/children.routes";
import { cronRoutes } from "./modules/cron/cron.routes";
import { familyRoutes } from "./modules/family/family.routes";
import { growthRoutes } from "./modules/growth/growth.routes";
import { kpspRoutes } from "./modules/kpsp/kpsp.routes";
import { medicalRoutes } from "./modules/medical/medical.routes";
import { milestoneRoutes } from "./modules/milestones/milestones.routes";
import { notificationsRoutes } from "./modules/notifications/notifications.routes";
import { nutritionRoutes } from "./modules/nutrition/nutrition.routes";
import { playRoutes } from "./modules/play/play.routes";
import { stimulationRoutes } from "./modules/stimulation/stimulation.routes";
import { telegramRoutes } from "./modules/telegram/telegram.routes";
import { usersRoutes } from "./modules/users/users.routes";
import { vaccinationRoutes } from "./modules/vaccinations/vaccinations.routes";

export function createApp(env: Env) {
  const app = new Hono<{ Bindings: Env }>();

  app.use("*", requestId);
  app.use("*", secureHeaders());
  app.use("*", cors(env));
  app.use("*", logger());

  // Basic per-instance rate limits on public auth endpoints
  app.use("/api/v1/auth/login", rateLimit({ windowMs: 60_000, max: 15, keyPrefix: "auth-login" }));
  app.use(
    "/api/v1/auth/register",
    rateLimit({ windowMs: 60_000, max: 10, keyPrefix: "auth-register" }),
  );
  app.use(
    "/api/v1/auth/refresh",
    rateLimit({ windowMs: 60_000, max: 30, keyPrefix: "auth-refresh" }),
  );

  app.onError((err, c) => {
    const requestId = c.get("requestId") ?? "unknown";
    const custom = err as {
      statusCode?: number;
      code?: string;
      message?: string;
      details?: unknown;
    };

    const statusCode = custom.statusCode || 500;
    const code = custom.code || "INTERNAL_ERROR";
    const message =
      statusCode >= 500 ? "An unexpected error occurred" : custom.message || "Request failed";

    if (statusCode >= 500) {
      console.error(`[${requestId}] Unhandled error:`, err);
    }

    return c.json(
      {
        error: {
          code,
          message,
          ...(statusCode < 500 && custom.details !== undefined ? { details: custom.details } : {}),
          requestId,
        },
      },
      statusCode as 400 | 401 | 403 | 404 | 409 | 429 | 500,
    );
  });

  app.get("/health", (c) => {
    return c.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      requestId: c.get("requestId"),
    });
  });

  app.get("/", (c) => {
    return c.json({
      name: "Golden Age API",
      version: "0.1.0",
      docs: `${env.API_URL}/docs`,
    });
  });

  app.route("/api/v1/auth", authRoutes);
  app.route("/api/v1/users", usersRoutes);
  app.route("/api/v1/children", childrenRoutes);
  app.route("/api/v1", growthRoutes);
  app.route("/api/v1", vaccinationRoutes);
  app.route("/api/v1", milestoneRoutes);
  app.route("/api/v1", kpspRoutes);
  app.route("/api/v1", nutritionRoutes);
  app.route("/api/v1", medicalRoutes);
  app.route("/api/v1", playRoutes);
  app.route("/api/v1", stimulationRoutes);
  app.route("/api/v1", aiAccessRoutes);
  app.route("/api/v1", familyRoutes);
  app.route("/api/v1/notifications", notificationsRoutes);
  app.route("/api/v1/telegram", telegramRoutes);
  app.route("/api/v1/cron", cronRoutes);

  return app;
}
