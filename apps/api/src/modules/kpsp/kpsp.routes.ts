import { submitKpspInput } from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth";
import { deleteKpspScreening, getKpspOverview, submitKpspScreening } from "./kpsp.service";

const childParam = z.object({ childId: z.string().uuid() });
const childScreeningParam = z.object({
  childId: z.string().uuid(),
  screeningId: z.string().uuid(),
});

export const kpspRoutes = new Hono()
  .get("/children/:childId/kpsp", requireAuth, zValidator("param", childParam), async (c) =>
    c.json({
      data: await getKpspOverview(c.req.param("childId"), c.get("user").sub),
    }),
  )
  .post(
    "/children/:childId/kpsp",
    requireAuth,
    zValidator("param", childParam),
    zValidator("json", submitKpspInput),
    async (c) => {
      const overview = await submitKpspScreening(
        c.req.param("childId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: overview }, 201);
    },
  )
  .delete(
    "/children/:childId/kpsp/:screeningId",
    requireAuth,
    zValidator("param", childScreeningParam),
    async (c) => {
      const overview = await deleteKpspScreening(
        c.req.param("childId"),
        c.req.param("screeningId"),
        c.get("user").sub,
      );
      return c.json({ data: overview });
    },
  );
