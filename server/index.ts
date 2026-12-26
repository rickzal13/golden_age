import { createApp } from "../apps/api/src/app";
import { createDb } from "../apps/api/src/lib/db";
import { setDecryptionKey } from "../apps/api/src/lib/decryption";
import { getPrivateKeyPem, initJwt } from "../apps/api/src/lib/jwt";

const pem = process.env.JWT_PRIVATE_KEY || "";
const pub = process.env.JWT_PUBLIC_KEY || "";
const env = {
  DATABASE_URL: process.env.DATABASE_URL || "",
  JWT_PRIVATE_KEY: pem,
  JWT_PUBLIC_KEY: pub,
  APP_URL: process.env.APP_URL || "",
  API_URL: "",
  PORT: 3000,
  NODE_ENV: "production",
  LOG_LEVEL: "info",
} as any;

createDb(env);
await initJwt(env);
setDecryptionKey(getPrivateKeyPem());

const app = createApp(env);

export default async function handler(req: any, res: any) {
  try {
    const url = new URL(req.url || "/", `https://${req.headers.host || "localhost"}`);
    const originalPath = url.searchParams.get("__path") || "";
    url.searchParams.delete("__path");
    if (originalPath) url.pathname = `/api/${originalPath}`;

    let body: string | undefined;
    if (req.method !== "GET" && req.method !== "HEAD") {
      body = await new Promise((resolve) => {
        let data = "";
        req.on("data", (chunk: string) => (data += chunk));
        req.on("end", () => resolve(data || undefined));
      });
    }

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (value) headers.set(key, Array.isArray(value) ? value.join(",") : String(value));
    }
    headers.set("x-forwarded-for", req.socket?.remoteAddress || "");
    headers.set("x-forwarded-proto", "https");

    const request = new Request(url.toString(), {
      method: req.method,
      headers,
      body: body || undefined,
    });

    const response = await app.fetch(request);

    res.statusCode = response.status;
    const setCookies =
      typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") return;
      res.setHeader(key, value);
    });
    if (setCookies.length > 0) {
      res.setHeader("set-cookie", setCookies);
    }

    if (response.body) {
      const reader = response.body.getReader();
      const pump = async () => {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            res.end();
            break;
          }
          res.write(value);
        }
      };
      await pump();
    } else {
      res.end();
    }
  } catch (err: any) {
    console.error("Handler error:", err.message, err.stack);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        error: { code: "INTERNAL_ERROR", message: err.message || "Unknown error" },
      }),
    );
  }
}
