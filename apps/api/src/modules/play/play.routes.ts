import {
  INTERACTIVE_STORIES,
  MEMORY_DECK_ITEMS,
  SOUND_GAME_ITEMS,
  aiSoundItemRequestInput,
  aiStoryRequestInput,
  createPlayLogInput,
  customSoundItemInput,
  customStoryInput,
  generateAiPlayInput,
  updatePlayPreferencesInput,
} from "@golden-age/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { requireAiAccess } from "../../middleware/ai-access";
import { requireAuth } from "../../middleware/auth";
import {
  createCustomSoundItem,
  createCustomStory,
  deleteCustomSoundItem,
  deleteCustomStory,
  generateAiSoundItem,
  generateAiStory,
  getFamilyPlayBank,
  updateCustomSoundItem,
  updateCustomStory,
} from "./play-bank.service";
import {
  createPlayLog,
  deletePlayLog,
  generateAiActivity,
  getPlayOverview,
  updatePlayPreferences,
} from "./play.service";

const idParam = z.object({ id: z.string().uuid() });
const childParam = z.object({ childId: z.string().uuid() });
const childLogParam = z.object({
  childId: z.string().uuid(),
  logId: z.string().uuid(),
});

export const playRoutes = new Hono()
  // ── Static curated catalogs (single source of truth for web & mobile) ──
  .get("/play/catalog", requireAuth, (c) => {
    return c.json({
      data: {
        soundItems: SOUND_GAME_ITEMS,
        memoryItems: MEMORY_DECK_ITEMS,
        stories: INTERACTIVE_STORIES,
      },
    });
  })
  // ── Family custom content bank (user-scoped, shared across all children) ──
  .get("/play/bank", requireAuth, async (c) => {
    return c.json({ data: await getFamilyPlayBank(c.get("user").sub) });
  })
  .post(
    "/play/bank/sound-items",
    requireAuth,
    zValidator("json", customSoundItemInput),
    async (c) => {
      const item = await createCustomSoundItem(c.get("user").sub, c.req.valid("json"));
      return c.json({ data: item }, 201);
    },
  )
  .patch(
    "/play/bank/sound-items/:id",
    requireAuth,
    zValidator("param", idParam),
    zValidator("json", customSoundItemInput),
    async (c) => {
      const item = await updateCustomSoundItem(
        c.get("user").sub,
        c.req.param("id"),
        c.req.valid("json"),
      );
      return c.json({ data: item });
    },
  )
  .delete(
    "/play/bank/sound-items/:id",
    requireAuth,
    zValidator("param", idParam),
    async (c) => {
      await deleteCustomSoundItem(c.get("user").sub, c.req.param("id"));
      return c.json({ data: { deleted: true } });
    },
  )
  .post(
    "/play/bank/stories",
    requireAuth,
    zValidator("json", customStoryInput),
    async (c) => {
      const story = await createCustomStory(c.get("user").sub, c.req.valid("json"));
      return c.json({ data: story }, 201);
    },
  )
  .patch(
    "/play/bank/stories/:id",
    requireAuth,
    zValidator("param", idParam),
    zValidator("json", customStoryInput),
    async (c) => {
      const story = await updateCustomStory(
        c.get("user").sub,
        c.req.param("id"),
        c.req.valid("json"),
      );
      return c.json({ data: story });
    },
  )
  .delete(
    "/play/bank/stories/:id",
    requireAuth,
    zValidator("param", idParam),
    async (c) => {
      await deleteCustomStory(c.get("user").sub, c.req.param("id"));
      return c.json({ data: { deleted: true } });
    },
  )
  // ── AI Generators (preview & edit before saving, super admin gated) ──
  .post(
    "/play/ai/sound-item",
    requireAuth,
    requireAiAccess("play_ai"),
    zValidator("json", aiSoundItemRequestInput),
    async (c) => {
      return c.json({ data: await generateAiSoundItem(c.req.valid("json")) });
    },
  )
  .post(
    "/play/ai/story",
    requireAuth,
    requireAiAccess("play_ai"),
    zValidator("json", aiStoryRequestInput),
    async (c) => {
      return c.json({ data: await generateAiStory(c.req.valid("json")) });
    },
  )
  // ── Child-scoped Playbook routes ──
  .get(
    "/children/:childId/play",
    requireAuth,
    zValidator("param", childParam),
    async (c) => {
      return c.json({
        data: await getPlayOverview(c.req.param("childId"), c.get("user").sub),
      });
    },
  )
  .post(
    "/children/:childId/play/logs",
    requireAuth,
    zValidator("param", childParam),
    zValidator("json", createPlayLogInput),
    async (c) => {
      const overview = await createPlayLog(
        c.req.param("childId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: overview }, 201);
    },
  )
  .delete(
    "/children/:childId/play/logs/:logId",
    requireAuth,
    zValidator("param", childLogParam),
    async (c) => {
      const overview = await deletePlayLog(
        c.req.param("childId"),
        c.req.param("logId"),
        c.get("user").sub,
      );
      return c.json({ data: overview });
    },
  )
  .patch(
    "/children/:childId/play/preferences",
    requireAuth,
    zValidator("param", childParam),
    zValidator("json", updatePlayPreferencesInput),
    async (c) => {
      const overview = await updatePlayPreferences(
        c.req.param("childId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: overview });
    },
  )
  .post(
    "/children/:childId/play/generate",
    requireAuth,
    requireAiAccess("play_ai"),
    zValidator("param", childParam),
    zValidator("json", generateAiPlayInput),
    async (c) => {
      const activity = await generateAiActivity(
        c.req.param("childId"),
        c.get("user").sub,
        c.req.valid("json"),
      );
      return c.json({ data: activity });
    },
  );
