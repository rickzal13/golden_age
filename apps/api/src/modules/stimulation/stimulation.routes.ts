import {
  completeStimulationSessionSchema,
  submitStimulationCheckinSchema,
} from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth";
import {
  completeStimulationSession,
  getStimulationOverview,
  submitStimulationCheckin,
} from "./stimulation.service";

const childParam = z.object({ childId: z.string().uuid() });

export const stimulationRoutes = new Hono()
  .get(
    "/children/:childId/stimulation",
    requireAuth,
    zValidator("param", childParam),
    async (c) =>
      c.json({
        data: await getStimulationOverview(c.req.param("childId"), c.get("user").sub),
      }),
  )
  .post(
    "/children/:childId/stimulation/checkins",
    requireAuth,
    zValidator("param", childParam),
    zValidator("json", submitStimulationCheckinSchema),
    async (c) =>
      c.json(
        {
          data: await submitStimulationCheckin(
            c.req.param("childId"),
            c.get("user").sub,
            c.req.valid("json"),
          ),
        },
        201,
      ),
  )
  .post(
    "/children/:childId/stimulation/sessions",
    requireAuth,
    zValidator("param", childParam),
    zValidator("json", completeStimulationSessionSchema),
    async (c) =>
      c.json(
        {
          data: await completeStimulationSession(
            c.req.param("childId"),
            c.get("user").sub,
            c.req.valid("json"),
          ),
        },
        201,
      ),
  );
