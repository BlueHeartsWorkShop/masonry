# Changelog

[한국어](./CHANGELOG.ko.md)

All notable changes to `@blueheartsworkshop/svelte-masonry` are recorded here. The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-27

### Added

- Initial clean-room release of `@blueheartsworkshop/svelte-masonry`.
- BDD specs with `@amiceli/vitest-cucumber` and Stryker mutation testing of the core.
- Framework-agnostic `MasonryEngine` and `computeMasonryOffsets` for one-pass vertical packing with CSS Grid and `margin-block-start`.
- `ScrollPreserver` for anchor-based scroll compensation in the window or an element scroll container during JavaScript packing.
- Native layout detection that prefers CSS Grid Lanes, then CSS Masonry, with a JavaScript fallback.
- Shared `IntersectionObserver` pooling for lazy images through `observeLazyImage`.
- Svelte 5 `Masonry` with data and children snippets, and `MasonryImage` with aspect-ratio reservation, eager and lazy loading, and a skeleton that gives way to a fade-in image.
- Standalone layout stylesheet with a named `masonry` container for `@container masonry` queries and logical properties for RTL.
- Storybook 11 for interactive Svelte component examples and documentation.
- English and Korean documentation pages on the GitHub Pages site, including comparison, theming, and Storybook guides.
- `pnpm bench` for measuring `computeMasonryOffsets`.
- Interactive GitHub Pages Playground with light, dark, Korean, and RTL screenshots in the documentation. Storybook is published alongside it.
- Biome linting and formatting.
- Package checks with strict `publint`, `attw`, and tarball validation, plus release checks for version and changelog consistency and publish readiness.
- Vitest unit and SSR tests with v8 coverage reports.
- Playwright end-to-end tests in Chromium, including automated WCAG 2.1 A and AA checks with `@axe-core/playwright` for the demo in LTR and RTL.

[Unreleased]: https://github.com/BlueHeartsWorkShop/svelte-masonry/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/BlueHeartsWorkShop/svelte-masonry/releases/tag/v0.1.0
