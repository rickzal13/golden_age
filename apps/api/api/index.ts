import { createApp } from "../src/app";
import { createDb } from "../src/lib/db";
import { setDecryptionKey } from "../src/lib/decryption";
import { getPrivateKeyPem, initJwt } from "../src/lib/jwt";

function getEnv() {
  const pem = process.env.JWT_PRIVATE_KEY || "";
  const pub = process.env.JWT_PUBLIC_KEY || "";
  return {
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
}

const env = getEnv();

createDb(env);
try { (await import("../src/lib/redis")).createRedis(env); } catch { /* skip redis */ }
await initJwt(env);
setDecryptionKey(getPrivateKeyPem());

const app = createApp(env);

export async function GET(request: Request) {
  return app.fetch(request);
}

export async function POST(request: Request) {
  return app.fetch(request);
}

export async function PATCH(request: Request) {
  return app.fetch(request);
}

export async function PUT(request: Request) {
  return app.fetch(request);
}

export async function DELETE(request: Request) {
  return app.fetch(request);
}
