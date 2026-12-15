import { createApp } from "./app";
import { loadEnv } from "./env";
import { createDb } from "./lib/db";
import { setDecryptionKey } from "./lib/decryption";
import { getPrivateKeyPem, initJwt } from "./lib/jwt";

const env = loadEnv();

// Initialize infrastructure
createDb(env);
await initJwt(env);
setDecryptionKey(getPrivateKeyPem());

const app = createApp(env);

export default {
  port: env.PORT,
  fetch: app.fetch,
};

console.log(`Golden Age API running on http://localhost:${env.PORT}`);
