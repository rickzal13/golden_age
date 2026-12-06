import { createNutritionLogInput, updateNutritionLogInput } from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth";
import {
  createNutritionLog,
  deleteNutritionLog,
  getNutritionOverview,
  updateNutritionLog,
} from "./nutrition.service";

const childParam = z.object({ childId: z.string().uuid() });
const childLogParam = z.object({
  childId: z.string().uuid(),
  logId: z.string().uuid(),
});
const dateQuery = z.object({
  date: z.string().optional(),
});

export const nutritionRoutes = new Hono()
  .get(
    "/children/:childId/nutrition",
    requireAuth,
    zValidator("param", childParam),
    zValidator("query", dateQuery),
    async (c) => {
      const { date } = c.req.valid("query");
      return c.json({
        data: await getNutritionOverview(c.req.param("childId"), c.get("user").sub, date),
      });
    },
  )
  .post(
    "/children/:childId/nutrition",
    requireAuth,
    zValidator("param", childParam),
    zValidator("json", createNutritionLogInput),
    async (c) => {
      const overview = await createNutritionLog(
        c.req.param("childId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: overview }, 201);
    },
  )
  .patch(
    "/children/:childId/nutrition/:logId",
    requireAuth,
    zValidator("param", childLogParam),
    zValidator("json", updateNutritionLogInput),
    async (c) => {
      const overview = await updateNutritionLog(
        c.req.param("childId"),
        c.req.param("logId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: overview });
    },
  )
  .delete(
    "/children/:childId/nutrition/:logId",
    requireAuth,
    zValidator("param", childLogParam),
    async (c) => {
      const overview = await deleteNutritionLog(
        c.req.param("childId"),
        c.req.param("logId"),
        c.get("user").sub,
      );
      return c.json({ data: overview });
    },
  );
