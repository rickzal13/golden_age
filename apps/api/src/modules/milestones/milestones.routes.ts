import { updateMilestoneInput } from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth";
import { getMilestonesOverview, updateMilestoneRecord } from "./milestones.service";

const childParam = z.object({ childId: z.string().uuid() });
const childMilestoneParam = z.object({
  childId: z.string().uuid(),
  milestoneId: z.string().uuid(),
});

export const milestoneRoutes = new Hono()
  .get("/children/:childId/milestones", requireAuth, zValidator("param", childParam), async (c) =>
    c.json({
      data: await getMilestonesOverview(c.req.param("childId"), c.get("user").sub),
    }),
  )
  .patch(
    "/children/:childId/milestones/:milestoneId",
    requireAuth,
    zValidator("param", childMilestoneParam),
    zValidator("json", updateMilestoneInput),
    async (c) => {
      const overview = await updateMilestoneRecord(
        c.req.param("childId"),
        c.req.param("milestoneId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: overview });
    },
  );
