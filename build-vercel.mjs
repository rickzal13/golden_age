import * as esbuild from "esbuild";

console.log("Building API for Vercel...");

await esbuild.build({
  entryPoints: ["api/index.ts"],
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  outfile: "api/index.js",
  external: ["postgres", "bcryptjs"],
  banner: {
    js: `import { createRequire } from 'module'; const require = createRequire(import.meta.url);`,
  },
});

console.log("API built to api/index.js");
