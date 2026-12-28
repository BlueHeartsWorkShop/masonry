# Changelog

[한국어](https://github.com/BlueHeartsWorkShop/masonry/blob/main/CHANGELOG.ko.md)

All notable changes to `@blueheartsworkshop/masonry` and its framework adapters (`-react`, `-vue`, `-svelte`, `-wc`) are recorded here. The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.2] - 2026-12-28

### Fixed

- Normalized non-finite, negative, and fractional inputs in `computeVirtualLayout` and `sliceVirtualWindow` to prevent `RangeError` crashes, `NaN` propagation, and unbounded DOM rendering.
- Replaced the regex track counter in `MasonryEngine` with a parenthesis- and bracket-depth scanner to handle arbitrarily nested `repeat(...)`/`minmax(...)`/`min(...)` templates.
- Guarded `MasonryEngine` constructor initialization so observers are disconnected when an invalid `itemSelector` throws during the initial refresh.
- Rejected negative CSS lengths in `parseCssLength` (returning fallback while preserving `0px`) and clamped `rowGap` to non-negative values in `MasonryEngine`.
- Added shared `resolveAspectRatio` helper requiring finite positive `width` and `height` across React, Svelte, Vue, and Web Component `MasonryImage` adapters.
- Updated `.github/workflows/mutation.yml` `paths` filter to `packages/core/src/**`, `stryker*.mjs`, and `vitest.stryker.config.ts`.
- Added `updated` hook to Vue's `measureItem` directive, included `resolvedIntrinsicSize` in Svelte's non-virtual relayout scheduling, and added shared `isSameVirtualViewportMetrics` to skip duplicate virtual viewport updates across React, Vue, and Web Components.

## [0.1.1] - 2026-12-28

### Changed

- Added Korean READMEs for all 5 sub-packages (`@blueheartsworkshop/masonry`, `-react`, `-vue`, `-svelte`, `-wc`) and fixed nested LICENSE badge links.
- Added `CONTRIBUTING.md` and `SECURITY.md`, converted README/CHANGELOG links and HTML `<img>` `src` attributes to absolute GitHub URLs, and added engineering note links.
- Fixed Biome formatting across documentation and updated the Playground version badge to `v0.1.1`.

## [0.1.0] - 2026-12-27

### Added

- Initial multi-framework monorepo release: `@blueheartsworkshop/masonry` (core), `@blueheartsworkshop/masonry-react`, `@blueheartsworkshop/masonry-vue`, `@blueheartsworkshop/masonry-svelte`, and `@blueheartsworkshop/masonry-wc`.
- DOM virtualization (`VirtualMasonryController`, `virtual`, `overscan`, `estimatedItemHeight`), lightweight `content-visibility: auto` + `contain-intrinsic-size`, and pagination sentinel guards (`loading`, `hasMore`) across all adapters.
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

[Unreleased]: https://github.com/BlueHeartsWorkShop/masonry/compare/v0.1.2...HEAD
[0.1.2]: https://github.com/BlueHeartsWorkShop/masonry/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/BlueHeartsWorkShop/masonry/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/BlueHeartsWorkShop/masonry/releases/tag/v0.1.0
