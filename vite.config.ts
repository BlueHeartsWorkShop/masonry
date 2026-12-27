import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    conditions: process.env.VITEST ? ["browser"] : undefined,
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
      {
        find: /^@blueheartsworkshop\/masonry-react\/styles\.css$/,
        replacement: fileURLToPath(new URL("./packages/core/src/styles.css", import.meta.url)),
      },
      {
        find: /^@blueheartsworkshop\/masonry-react$/,
        replacement: fileURLToPath(new URL("./packages/react/src/index.ts", import.meta.url)),
      },
      {
        find: /^@blueheartsworkshop\/masonry-vue\/styles\.css$/,
        replacement: fileURLToPath(new URL("./packages/core/src/styles.css", import.meta.url)),
      },
      {
        find: /^@blueheartsworkshop\/masonry-vue$/,
        replacement: fileURLToPath(new URL("./packages/vue/src/index.ts", import.meta.url)),
      },
      {
        find: /^@blueheartsworkshop\/masonry-wc\/styles\.css$/,
        replacement: fileURLToPath(new URL("./packages/core/src/styles.css", import.meta.url)),
      },
      {
        find: /^@blueheartsworkshop\/masonry-wc$/,
        replacement: fileURLToPath(new URL("./packages/wc/src/index.ts", import.meta.url)),
      },
    ],
  },
  test: {
    environment: "jsdom",
    include: ["tests/unit/**/*.test.{ts,tsx}", "tests/bdd/**/*.spec.ts", "packages/*/src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: ["packages/*/src/**/*.{ts,tsx,svelte}"],
      exclude: ["packages/*/src/**/index.ts", "packages/*/src/**/*.test.{ts,tsx}", "packages/core/src/types.ts"],
    },
  },
});
