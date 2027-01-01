import { Hono } from "hono";
import { sendTelegramMessage } from "../../lib/telegram";
import { handleIncomingMessage } from "../assistant/assistant.service";
import { bindTelegramByToken } from "../notifications/notifications.service";

interface TelegramWebhookBody {
  message?: {
    text?: string;
    chat?: { id?: number | string; username?: string };
  };
}

export const telegramRoutes = new Hono().post("/webhook", async (c) => {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return c.json(
        { error: { code: "NOT_CONFIGURED", message: "Webhook secret is not configured" } },
        503,
      );
    }
  } else if (c.req.header("x-telegram-bot-api-secret-token") !== secret) {
    return c.json({ error: { code: "UNAUTHORIZED", message: "Invalid webhook secret" } }, 401);
  }

  const body = (await c.req.json()) as TelegramWebhookBody;
  const text = body.message?.text;
  const chatId = body.message?.chat?.id;
  const username = body.message?.chat?.username;

  if (!text || chatId === undefined) return c.json({ ok: true });

  let reply: string | null = null;

  if (text.startsWith("/start")) {
    const token = text.slice("/start".length).trim();
    if (token) {
      const bound = await bindTelegramByToken(token, String(chatId), username);
      reply = bound
        ? "Your Golden Age account is now connected. Type /help to see the available commands."
        : "Connection token is invalid or expired. Reconnect from the web app.";
    } else {
      reply = "Hello! Type /help to see commands and how to ask questions.";
    }
  } else {
    try {
      reply = await handleIncomingMessage(String(chatId), text);
    } catch (err) {
      reply = "Sorry, something went wrong while processing your message. Please try again later.";
      console.error("[Telegram] handleIncomingMessage error:", err);
    }
  }

  if (reply) {
    try {
      await sendTelegramMessage(String(chatId), reply);
    } catch (err) {
      console.error("[Telegram] failed to reply:", err);
    }
  }

  return c.json({ ok: true });
});
