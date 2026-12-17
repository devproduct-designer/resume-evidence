import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// LIVE evals only (npm run eval). Costs money; never part of `npm test`.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  test: { environment: "node", include: ["lib/ai/evals/**/*.eval.ts"] },
});
