import { aefiInput, vaccinationInput } from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth";
import {
  deleteAefiRecord,
  listVaccinations,
  saveAefiRecord,
  updateVaccination,
} from "./vaccinations.service";

const childParam = z.object({ childId: z.string().uuid() });
const childRecordParam = z.object({ childId: z.string().uuid(), recordId: z.string().uuid() });

export const vaccinationRoutes = new Hono()
  .get("/children/:childId/vaccinations", requireAuth, zValidator("param", childParam), async (c) =>
    c.json({ data: await listVaccinations(c.req.param("childId"), c.get("user").sub) }),
  )
  .patch(
    "/children/:childId/vaccinations/:recordId",
    requireAuth,
    zValidator("param", childRecordParam),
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
  )
  .post(
    "/children/:childId/vaccinations/:recordId/aefi",
    requireAuth,
    zValidator("param", childRecordParam),
    zValidator("json", aefiInput),
    async (c) => {
      await saveAefiRecord(
        c.req.param("childId"),
        c.req.param("recordId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: await listVaccinations(c.req.param("childId"), c.get("user").sub) });
    },
  )
  .delete(
    "/children/:childId/vaccinations/:recordId/aefi",
    requireAuth,
    zValidator("param", childRecordParam),
    async (c) => {
      await deleteAefiRecord(c.req.param("childId"), c.req.param("recordId"), c.get("user").sub);
      return c.json({ data: await listVaccinations(c.req.param("childId"), c.get("user").sub) });
    },
  );
