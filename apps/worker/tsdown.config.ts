import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["es"],
  fixedExtension: true,
  platform: "node",
  clean: true,
  sourcemap: true,
  // workspace packages ship TS source, so bundle them
  noExternal: [/^@repo\//],
});
