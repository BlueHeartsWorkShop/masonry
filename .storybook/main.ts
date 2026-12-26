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
            find: /^@blueheartsworkshop\/svelte-masonry$/,
            replacement: fileURLToPath(new URL("../src/lib/index.ts", import.meta.url)),
          },
          {
            find: /^@blueheartsworkshop\/svelte-masonry\/core$/,
            replacement: fileURLToPath(new URL("../src/lib/core/index.ts", import.meta.url)),
          },
          {
            find: /^@blueheartsworkshop\/svelte-masonry\/styles\.css$/,
            replacement: fileURLToPath(new URL("../src/lib/styles/masonry.css", import.meta.url)),
          },
        ],
      },
    }),
};

export default config;
