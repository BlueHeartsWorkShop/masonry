/** @type {import("@stryker-mutator/api/core").PartialStrykerOptions} */
export default {
  packageManager: "pnpm",
  testRunner: "vitest",
  plugins: ["@stryker-mutator/vitest-runner"],
  vitest: { configFile: "vitest.stryker.config.ts", related: false },
  coverageAnalysis: "perTest",
  mutate: [
    "packages/core/src/**/*.ts",
    "!packages/core/src/**/*.test.ts",
    "!packages/core/src/index.ts",
    "!packages/core/src/types.ts",
  ],
  ignorePatterns: [
    ".codegraph/**",
    "docs/**",
    "coverage/**",
    "reports/**",
    ".stryker-tmp/**",
    "dist/**",
    "packages/*/dist/**",
    "site-dist/**",
    "storybook-static/**",
  ],
  reporters: ["progress", "clear-text", "html", "json"],
  htmlReporter: { fileName: "reports/mutation/index.html" },
  jsonReporter: { fileName: "reports/mutation/mutation.json" },
  thresholds: { high: 90, low: 80, break: 80 },
};
