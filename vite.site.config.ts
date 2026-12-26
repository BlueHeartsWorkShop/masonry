import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [svelte()],
  root: "site",
  base: process.env.SITE_BASE ?? "./",
  build: { outDir: "../site-dist", emptyOutDir: true },
  resolve: {
    alias: {
      "@blueheartsworkshop/svelte-masonry/core": fileURLToPath(new URL("./src/lib/core/index.ts", import.meta.url)),
      "@blueheartsworkshop/svelte-masonry/styles.css": fileURLToPath(
        new URL("./src/lib/styles/masonry.css", import.meta.url),
      ),
      "@blueheartsworkshop/svelte-masonry": fileURLToPath(new URL("./src/lib/index.ts", import.meta.url)),
    },
  },
});
