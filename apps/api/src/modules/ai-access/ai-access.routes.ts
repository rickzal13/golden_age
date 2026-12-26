import {
  aiAccessStatuses,
  aiFeatures,
  requestAiAccessInput,
  updateAiAccessInput,
} from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireSuperAdmin } from "../../middleware/ai-access";
import { requireAuth } from "../../middleware/auth";
import {
  getMyAiAccess,
  listUsersAiAccess,
  requestAiAccess,
  reviewAiAccess,
} from "./ai-access.service";

const listQuerySchema = z.object({
  status: z.enum(["all", ...aiAccessStatuses]).optional(),
  q: z.string().max(100).optional(),
});

const reviewParamSchema = z.object({
  userId: z.string().uuid(),
  feature: z.enum(aiFeatures),
});

export const aiAccessRoutes = new Hono()
  // ── User endpoints ──
  .get("/ai-access/me", requireAuth, async (c) => {
    const user = c.get("user");
    return c.json({ data: await getMyAiAccess(user.sub, user.email) });
  })
  .post(
    "/ai-access/request",
    requireAuth,
    zValidator("json", requestAiAccessInput),
    async (c) => {
      const user = c.get("user");
      const data = await requestAiAccess(user.sub, user.email, c.req.valid("json"));
      return c.json({ data });
    },
  )
  // ── Super Admin endpoints ──
  .get(
    "/admin/ai-access",
    requireAuth,
    requireSuperAdmin,
    zValidator("query", listQuerySchema),
    async (c) => {
      const query = c.req.valid("query");
      const rows = await listUsersAiAccess({ status: query.status, q: query.q });
      return c.json({ data: rows });
    },
  )
  .patch(
    "/admin/ai-access/:userId/:feature",
    requireAuth,
    requireSuperAdmin,
    zValidator("param", reviewParamSchema),
    zValidator("json", updateAiAccessInput),
    async (c) => {
      const { userId, feature } = c.req.valid("param");
      const { status, adminNote } = c.req.valid("json");
      const updated = await reviewAiAccess(
        c.get("user").sub,
        userId,
        feature,
        status,
        adminNote,
      );
      return c.json({ data: updated });
    },
  );
