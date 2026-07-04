let app: any = null;
let appPromise: Promise<any> | null = null;

async function initApp() {
  if (app) return app;
  if (appPromise) return appPromise;

  appPromise = (async () => {
    const { createApp } = await import("../apps/api/src/app");
    const { createDb } = await import("../apps/api/src/lib/db");
    const { setDecryptionKey } = await import("../apps/api/src/lib/decryption");
    const { getPrivateKeyPem, initJwt } = await import("../apps/api/src/lib/jwt");

    const pem = process.env.JWT_PRIVATE_KEY || "";
    const pub = process.env.JWT_PUBLIC_KEY || "";
    const env = {
      DATABASE_URL: process.env.DATABASE_URL || "",
      REDIS_URL: process.env.REDIS_URL || "",
      S3_ENDPOINT: process.env.S3_ENDPOINT || "",
      S3_BUCKET: process.env.S3_BUCKET || "",
      S3_ACCESS_KEY: process.env.S3_ACCESS_KEY || "",
      S3_SECRET_KEY: process.env.S3_SECRET_KEY || "",
      S3_REGION: "us-east-1",
      JWT_PRIVATE_KEY: pem,
      JWT_PUBLIC_KEY: pub,
      SES_FROM_ADDRESS: process.env.SES_FROM_ADDRESS || "noreply@goldenage.app",
      APP_URL: process.env.APP_URL || "",
      API_URL: "",
      PORT: 3000,
      NODE_ENV: "production",
      LOG_LEVEL: "info",
    } as any;

    createDb(env);
    await initJwt(env);
    setDecryptionKey(getPrivateKeyPem());

    app = createApp(env);
    return app;
  })();

  return appPromise;
}

export default async function handler(req: any, res: any) {
  const a = await initApp();

  // Extract original path from rewrite query param
  const url = new URL(req.url, `https://${req.headers.host || "localhost"}`);
  const originalPath = url.searchParams.get("__path") || "";
  url.searchParams.delete("__path");
  url.pathname = `/api/${originalPath}`;

  const fullUrl = url.toString();

  // Read body for non-GET requests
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

  const request = new Request(fullUrl, {
    method: req.method,
    headers,
    body: body || undefined,
  });

  const response = await a.fetch(request);

  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });

  if (response.body) {
    const reader = response.body.getReader();
    const pump = async () => {
      while (true) {
        const { done, value } = await reader.read();
        if (done) { res.end(); break; }
        res.write(value);
      }
    };
    pump();
  } else {
    res.end();
  }
}
