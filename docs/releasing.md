# Releasing

[한국어](./releasing.ko.md) · [← README](../README.md)

This procedure publishes the single `@blueheartsworkshop/svelte-masonry` package and creates the corresponding GitHub release with the [Release workflow](../.github/workflows/release.yml).

## Prepare the version

1. Set `version` in `package.json` to the release version. It must be valid SemVer.
2. Update the version badge in `site/App.svelte` so that it contains `>vX.Y.Z<`.
3. Update both changelogs. Move the entries being released under a `## [X.Y.Z] - YYYY-MM-DD` heading in each file, keep their scope in sync, and update the link references at the bottom. [English changelog](../CHANGELOG.md) · [Korean changelog](../CHANGELOG.ko.md)
4. Check that public import paths and behavioral changes are reflected in the README and both languages of the [API reference](./api.md).

## Release check

[`scripts/check-release.mjs`](../scripts/check-release.mjs) reads the version from `package.json`.

| Command                             | Verification                                                                                                                                                          |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check:release`                | The version is valid SemVer, `site/App.svelte` (if present) has the matching badge, and both changelogs have a `## [X.Y.Z] - ` heading followed by a non-empty value. |
| `pnpm check:release --release`      | Also requires a real calendar date in `YYYY-MM-DD` form in both changelogs, and no existing local Git tag `vX.Y.Z`.                                                   |
| `pnpm check:release --notes <file>` | After the checks pass, writes the body of the version's section in `CHANGELOG.md` (English) to the file.                                                              |

## Pre-release checks

Run these from the project root on the release revision and require them to succeed. The Playwright suite needs Chromium and starts the Vite demo on port `4173`.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm lint && pnpm check:release && pnpm build && pnpm typecheck && pnpm test:coverage && pnpm check:packages && pnpm build:site && pnpm build-storybook && pnpm test:e2e
```

| Command                | Verification                                                                                       |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| `pnpm lint`            | Biome lint, formatting, and import order.                                                          |
| `pnpm check:release`   | Version, badge, and changelog consistency (see above).                                             |
| `pnpm build`           | Builds the library from `src/lib` into `dist`, including extra declaration files.                  |
| `pnpm typecheck`       | `svelte-check` and `tsc --noEmit`.                                                                 |
| `pnpm test:coverage`   | Vitest unit and SSR tests with a v8 coverage report.                                               |
| `pnpm check:packages`  | Checks the packed tarball (see below).                                                             |
| `pnpm build:site`      | Builds the Playground into `site-dist`.                                                            |
| `pnpm build-storybook` | Builds Storybook into `storybook-static`.                                                          |
| `pnpm test:e2e`        | Chromium checks of the demo, including `@axe-core/playwright` WCAG 2.1 A and AA checks in LTR/RTL. |

## Package check

`pnpm check:packages` ([`scripts/check-packages.mjs`](../scripts/check-packages.mjs)) needs a fresh `pnpm build`. It runs `pnpm pack` into a temporary directory and verifies that:

- `publint run --strict` passes.
- `attw --profile esm-only` passes, with the `styles.css` entry point excluded.
- The packed `package.json` contains no `workspace:` range.
- The tarball includes `README.md`, `LICENSE`, `dist/styles/masonry.css`, `dist/index.js`, and `dist/core/index.js`.

The package exports these targets:

| Package export                                  | Build targets                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------- |
| `@blueheartsworkshop/svelte-masonry`            | `dist/index.d.ts` for `types`, `dist/index.js` for `svelte` and `default` |
| `@blueheartsworkshop/svelte-masonry/core`       | `dist/core/index.d.ts` for `types`, `dist/core/index.js` for `default`    |
| `@blueheartsworkshop/svelte-masonry/styles.css` | `dist/styles/masonry.css`                                                 |

## Workflows

- [CI](../.github/workflows/ci.yml) runs on pushes and pull requests to `main`, on Node 22 and 24, and runs every pre-release check.
- [Pages](../.github/workflows/pages.yml) runs on manual dispatch, or on pushes to `main` that touch `src/**`, `site/**`, `stories/**`, `.storybook/**`, `scripts/build.mjs`, `vite.site.config.ts`, `package.json`, `pnpm-lock.yaml`, or the workflow itself. On Node 24 it builds the library, the Playground (`SITE_BASE=/<repository>/`), and Storybook (`site-dist/storybook`), then deploys to GitHub Pages. It runs no tests.
- [Release](../.github/workflows/release.yml) publishes the package, as described below.

## Publish and release

The Release workflow is started manually and runs only on `main`, on Node 24, in the `npm` environment. Publishing uses the `NPM_TOKEN` secret. It runs `lint`, `build`, `typecheck`, `test` (without coverage), and `check:packages`. It does **not** build the site or Storybook or run E2E tests, so confirm that CI passed on the same commit first.

1. Push the release commit to `main` and wait for CI to pass.
2. Start a dry run (the `publish` input defaults to `false`). It runs `pnpm publish --dry-run` and creates no tag or release. If `check:release --release` fails, the dry run only reports a warning.

   ```sh
   gh workflow run release.yml --ref main
   ```

3. After the dry run succeeds, publish:

   ```sh
   gh workflow run release.yml --ref main -f publish=true
   ```

4. Verify the version on the registry:

   ```sh
   npm view "@blueheartsworkshop/svelte-masonry@X.Y.Z" version
   ```

With `publish=true`, the workflow:

- Requires `pnpm check:release --release` to pass.
- Publishes with `--access public --provenance`, or skips publishing if the version is already on npm. Prerelease versions get the `next` dist-tag.
- Creates and pushes the Git tag `vX.Y.Z`.
- Creates the GitHub release with the English changelog section as notes, marked as a prerelease for prerelease versions.

## Recovering from a partial release

- **Published to npm, tag not pushed:** start a new run with `publish=true`; it skips the publish step. Do this only if `main` still points at the published commit. Otherwise, tag that commit and create the release manually.
- **Tag pushed, GitHub release failed:** a new run fails because the tag exists. Check out the tag and create the release manually. Add `--prerelease` for a prerelease version. [GitHub CLI release documentation](https://cli.github.com/manual/gh_release_create)

  ```sh
  node scripts/check-release.mjs --notes /path/to/release-notes.md
  gh release create vX.Y.Z --verify-tag --title "vX.Y.Z" --notes-file /path/to/release-notes.md
  ```
