import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests only. Teaches Vitest the "@/" shortcut that Next.js uses ("@/lib/ai" = "./lib/ai").
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  test: { environment: "node" },
});
