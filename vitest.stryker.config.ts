import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    conditions: ["browser"],
    alias: [
      {
        find: /^@blueheartsworkshop\/masonry\/styles\.css$/,
        replacement: fileURLToPath(new URL("./packages/core/src/styles.css", import.meta.url)),
      },
      {
        find: /^@blueheartsworkshop\/masonry$/,
        replacement: fileURLToPath(new URL("./packages/core/src/index.ts", import.meta.url)),
      },
      {
        find: /^@blueheartsworkshop\/masonry-svelte\/styles\.css$/,
        replacement: fileURLToPath(new URL("./packages/core/src/styles.css", import.meta.url)),
      },
      {
        find: /^@blueheartsworkshop\/masonry-svelte$/,
        replacement: fileURLToPath(new URL("./packages/svelte/src/lib/index.ts", import.meta.url)),
      },
    ],
  },
  test: {
    environment: "jsdom",
    include: ["tests/unit/**/*.test.ts", "packages/core/src/**/*.test.ts"],
  },
});
