import { createMedicalRecordInput, updateMedicalRecordInput } from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth";
import {
  createMedicalRecord,
  deleteMedicalRecord,
  getMedicalHistoryOverview,
  updateMedicalRecord,
} from "./medical.service";

const childParam = z.object({ childId: z.string().uuid() });
const childRecordParam = z.object({
  childId: z.string().uuid(),
  recordId: z.string().uuid(),
});
const typeQuery = z.object({
  type: z.string().optional(),
});

export const medicalRoutes = new Hono()
  .get(
    "/children/:childId/medical",
    requireAuth,
    zValidator("param", childParam),
    zValidator("query", typeQuery),
    async (c) => {
      const { type } = c.req.valid("query");
      return c.json({
        data: await getMedicalHistoryOverview(c.req.param("childId"), c.get("user").sub, type),
      });
    },
  )
  .post(
    "/children/:childId/medical",
    requireAuth,
    zValidator("param", childParam),
    zValidator("json", createMedicalRecordInput),
    async (c) => {
      const overview = await createMedicalRecord(
        c.req.param("childId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: overview }, 201);
    },
  )
  .patch(
    "/children/:childId/medical/:recordId",
    requireAuth,
    zValidator("param", childRecordParam),
    zValidator("json", updateMedicalRecordInput),
    async (c) => {
      const overview = await updateMedicalRecord(
        c.req.param("childId"),
        c.req.param("recordId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: overview });
    },
  )
  .delete(
    "/children/:childId/medical/:recordId",
    requireAuth,
    zValidator("param", childRecordParam),
    async (c) => {
      const overview = await deleteMedicalRecord(
        c.req.param("childId"),
        c.req.param("recordId"),
        c.get("user").sub,
      );
      return c.json({ data: overview });
    },
  );
