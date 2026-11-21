import { vaccinationInput } from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth";
import { listVaccinations, updateVaccination } from "./vaccinations.service";
export const vaccinationRoutes = new Hono()
  .get(
    "/children/:childId/vaccinations",
    requireAuth,
    zValidator("param", z.object({ childId: z.string().uuid() })),
    async (c) =>
      c.json({ data: await listVaccinations(c.req.param("childId"), c.get("user").sub) }),
  )
  .patch(
    "/children/:childId/vaccinations/:recordId",
    requireAuth,
    zValidator("param", z.object({ childId: z.string().uuid(), recordId: z.string().uuid() })),
    zValidator("json", vaccinationInput),
    async (c) => {
      await updateVaccination(
        c.req.param("childId"),
        c.req.param("recordId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: await listVaccinations(c.req.param("childId"), c.get("user").sub) });
    },
  );
