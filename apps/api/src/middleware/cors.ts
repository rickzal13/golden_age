import { cors as honoCors } from "hono/cors";
import type { Env } from "../env";

export function cors(env: Env) {
  const allowedOrigins = new Set<string>([env.APP_URL]);
  if (env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:8080");
    allowedOrigins.add("http://127.0.0.1:8080");
  }

  return honoCors({
    origin: (origin) => (origin && allowedOrigins.has(origin) ? origin : env.APP_URL),
    credentials: true,
    allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "X-Request-Id",
      "Idempotency-Key",
      "X-Client-Type",
    ],
    maxAge: 86400,
  });
}
