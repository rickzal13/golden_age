import { inviteFamilyMemberInput } from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth";
import {
  getFamilyOverview,
  inviteFamilyMember,
  leaveFamily,
  removeFamilyMember,
} from "./family.service";

const idParam = z.object({ id: z.string().uuid() });

export const familyRoutes = new Hono()
  .get("/family", requireAuth, async (c) => {
    return c.json({ data: await getFamilyOverview(c.get("user").sub) });
  })
  .post(
    "/family/members",
    requireAuth,
    zValidator("json", inviteFamilyMemberInput),
    async (c) => {
      const overview = await inviteFamilyMember(c.get("user").sub, c.req.valid("json"));
      return c.json({ data: overview }, 201);
    },
  )
  .delete(
    "/family/members/:id",
    requireAuth,
    zValidator("param", idParam),
    async (c) => {
      const overview = await removeFamilyMember(c.get("user").sub, c.req.param("id"));
      return c.json({ data: overview });
    },
  )
  .post("/family/leave", requireAuth, async (c) => {
    const overview = await leaveFamily(c.get("user").sub);
    return c.json({ data: overview });
  });
