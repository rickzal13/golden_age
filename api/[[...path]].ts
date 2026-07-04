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
      DATABASE_URL: process.env.DATABASE_URL || "postgresql://localhost:5432/golden_age",
      REDIS_URL: process.env.REDIS_URL || "",
      S3_ENDPOINT: process.env.S3_ENDPOINT || "http://localhost:9000",
      S3_BUCKET: process.env.S3_BUCKET || "golden-age-dev",
      S3_ACCESS_KEY: process.env.S3_ACCESS_KEY || "minioadmin",
      S3_SECRET_KEY: process.env.S3_SECRET_KEY || "minioadmin",
      S3_REGION: process.env.S3_REGION || "us-east-1",
      JWT_PRIVATE_KEY: pem,
      JWT_PUBLIC_KEY: pub,
      SES_FROM_ADDRESS: process.env.SES_FROM_ADDRESS || "noreply@goldenage.app",
      APP_URL: process.env.APP_URL || "/",
      API_URL: process.env.API_URL || "",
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

export async function GET(request: Request) {
  const a = await initApp();
  return a.fetch(request);
}

export async function POST(request: Request) {
  const a = await initApp();
  return a.fetch(request);
}

export async function PATCH(request: Request) {
  const a = await initApp();
  return a.fetch(request);
}

export async function PUT(request: Request) {
  const a = await initApp();
  return a.fetch(request);
}

export async function DELETE(request: Request) {
  const a = await initApp();
  return a.fetch(request);
}
