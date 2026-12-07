import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.js" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "miapaprika-cms-api",
    entrypoint,
    compatibilityDate: "2026-12-06",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      headSamplingRate: 1,
      logs: { enabled: true },
      traces: { enabled: true },
    },
    vars: {
      MEDIA_PUBLIC_URL: "https://pub-ab127bd808a04af0b937365274f34fba.r2.dev",
      ALLOWED_ORIGINS: "http://localhost:*,http://127.0.0.1:*,https://*.vercel.app",
    },
    d1Databases: [
      {
        binding: "DB",
        databaseName: "miapaprika-cms",
      },
    ],
    r2Buckets: [
      {
        binding: "MEDIA",
        bucketName: "miapaprika",
      },
    ],
  },
});
