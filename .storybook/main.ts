import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/svelte-vite";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
  stories: ["../stories/**/*.stories.@(ts|tsx)", "../stories/**/*.mdx"],
  addons: ["@storybook/addon-docs"],
  framework: { name: "@storybook/svelte-vite", options: {} },
  core: { disableTelemetry: true },
  viteFinal: (viteConfig, { configType }) =>
    mergeConfig(viteConfig, {
      base: configType === "PRODUCTION" ? "./" : "/",
      resolve: {
        alias: [
          {
            find: /^@blueheartsworkshop\/masonry$/,
            replacement: fileURLToPath(new URL("../packages/core/src/index.ts", import.meta.url)),
          },
          {
            find: /^@blueheartsworkshop\/masonry\/styles\.css$/,
            replacement: fileURLToPath(new URL("../packages/core/src/styles.css", import.meta.url)),
          },
          {
            find: /^@blueheartsworkshop\/masonry-svelte$/,
            replacement: fileURLToPath(new URL("../packages/svelte/src/lib/index.ts", import.meta.url)),
          },
          {
            find: /^@blueheartsworkshop\/masonry-svelte\/styles\.css$/,
            replacement: fileURLToPath(new URL("../packages/core/src/styles.css", import.meta.url)),
          },
        ],
      },
    }),
};

export default config;
