# Releasing

[한국어](./releasing.ko.md) · [← README](../README.md)

This procedure publishes the five packages of the monorepo at one shared version and creates the corresponding GitHub release with the [Release workflow](../.github/workflows/release.yml).

| Package                              | Directory         |
| ------------------------------------ | ----------------- |
| `@blueheartsworkshop/masonry`        | `packages/core`   |
| `@blueheartsworkshop/masonry-react`  | `packages/react`  |
| `@blueheartsworkshop/masonry-vue`    | `packages/vue`    |
| `@blueheartsworkshop/masonry-svelte` | `packages/svelte` |
| `@blueheartsworkshop/masonry-wc`     | `packages/wc`     |

## Prepare the version

1. Set `version` in all five `packages/*/package.json` files to the release version. It must be valid SemVer and identical in every package.
2. Update the version badge in `site/App.svelte` so that it contains `>vX.Y.Z<`.
3. Update both changelogs. Move the entries being released under a `## [X.Y.Z] - YYYY-MM-DD` heading in each file, keep their scope in sync, and update the link references at the bottom. [English changelog](../CHANGELOG.md) · [Korean changelog](../CHANGELOG.ko.md)
4. Check that public import paths and behavioral changes are reflected in the README and both languages of the [API reference](./api.md).

## Release check

[`scripts/check-release.mjs`](../scripts/check-release.mjs) reads the version from `packages/core/package.json` and requires the other four packages to match it.

| Command                             | Verification                                                                                                                                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check:release`                | The version is valid SemVer, all five packages have the same version, `site/App.svelte` (if present) has the matching badge, and both changelogs have a `## [X.Y.Z] - ` heading followed by a non-empty value. |
| `pnpm check:release --release`      | Also requires a real calendar date in `YYYY-MM-DD` form in both changelogs, and no existing local Git tag `vX.Y.Z`.                                                                                            |
| `pnpm check:release --notes <file>` | After the checks pass, writes the body of the version's section in `CHANGELOG.md` (English) to the file.                                                                                                       |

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
| `pnpm build`           | Builds all five packages into their `packages/*/dist` directories.                                 |
| `pnpm typecheck`       | Each package's type check, then `tsc --noEmit` at the root.                                        |
| `pnpm test:coverage`   | Vitest unit and SSR tests with a v8 coverage report.                                               |
| `pnpm check:packages`  | Checks the five packed tarballs (see below).                                                       |
| `pnpm build:site`      | Builds the Playground and documentation pages into `site-dist`.                                    |
| `pnpm build-storybook` | Builds Storybook into `storybook-static`.                                                          |
| `pnpm test:e2e`        | Chromium checks of the demo, including `@axe-core/playwright` WCAG 2.1 A and AA checks in LTR/RTL. |

## Package check

`pnpm check:packages` ([`scripts/check-packages.mjs`](../scripts/check-packages.mjs)) needs a fresh `pnpm build`. For each of the five packages it runs `pnpm pack` into a temporary directory and verifies that:

- `publint run --strict` passes.
- `attw --profile esm-only` passes, with the `styles.css` entry point excluded.
- The packed `package.json` contains no `workspace:` range.
- The tarball includes `README.md`, `LICENSE`, `dist/styles.css`, `dist/index.js`, and `dist/index.d.ts`.

Every package exports the same two entry points:

| Export         | Build targets                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------ |
| `.`            | `dist/index.d.ts` for `types`, `dist/index.js` for `default` (the Svelte package also sets the `svelte` condition) |
| `./styles.css` | `dist/styles.css`                                                                                                  |

The four adapters depend on `@blueheartsworkshop/masonry` through `workspace:*`, which `pnpm` replaces with the release version when packing.

## Workflows

- [CI](../.github/workflows/ci.yml) runs on pushes and pull requests to `main`, on Node 22 and 24, and runs every pre-release check.
- [Pages](../.github/workflows/pages.yml) runs on manual dispatch, or on pushes to `main` that touch `packages/**`, `site/**`, `stories/**`, `.storybook/**`, `docs/**`, `scripts/prerender-site.mjs`, `vite.site.config.ts`, `package.json`, `pnpm-lock.yaml`, or the workflow itself. On Node 24 it builds the packages, the Playground (`SITE_BASE=/<repository>/`), and Storybook (`site-dist/storybook`), then deploys to GitHub Pages. It runs no tests.
- [Release](../.github/workflows/release.yml) publishes the packages, as described below.

## Publish and release

The Release workflow is started manually and runs only on `main`, on Node 24, in the `npm` environment. Publishing uses the `NPM_TOKEN` secret. It runs `check:release`, `lint`, `build`, `typecheck`, `test` (without coverage), and `check:packages`. It does **not** build the site or Storybook or run E2E tests, so confirm that CI passed on the same commit first.

1. Push the release commit to `main` and wait for CI to pass.
2. Start a dry run (the `publish` input defaults to `false`). It runs `pnpm publish --dry-run` for each package and creates no tag or release. If `check:release --release` fails, the dry run only reports a warning.

   ```sh
   gh workflow run release.yml --ref main
   ```

3. After the dry run succeeds, publish:

   ```sh
   gh workflow run release.yml --ref main -f publish=true
   ```

4. Verify all five versions on the registry:

   ```sh
   for pkg in masonry masonry-react masonry-vue masonry-svelte masonry-wc; do
     npm view "@blueheartsworkshop/$pkg@X.Y.Z" version
   done
   ```

With `publish=true`, the workflow:

- Requires `pnpm check:release --release` to pass.
- Publishes core first, then React, Vue, Svelte, and Web Components, with `--access public --provenance`. Prerelease versions get the `next` dist-tag.
- Skips any package whose version is already on npm, and pauses 5 seconds after each publish.
- Stops at the first failed publish. No tag or release is created.
- After all five succeed, creates and pushes the Git tag `vX.Y.Z`.
- Creates the GitHub release with the English changelog section as notes, marked as a prerelease for prerelease versions.

## Recovering from a partial release

A failed publish can leave some packages on npm and others missing. Published versions cannot be overwritten. Do not bump the version to recover; finish publishing the same version from the same commit.

1. Find the failed run and read its log:

   ```sh
   gh run list --workflow release.yml
   gh run view <run-id> --log-failed
   ```

2. Fix the cause (see below).
3. Rerun the failed job. It uses the original commit and inputs, and skips the packages already published:

   ```sh
   gh run rerun <run-id> --failed
   ```

4. Verify all five versions with the loop above, then confirm the tag and the GitHub release.

A rerun cannot pick up a fix that needs a new commit. If the code or workflow must change after some packages were published, decide between releasing a new patch version and publishing the rest manually.

### `429 Too Many Requests`

npm limits how quickly **new packages** can be created, which mainly affects the first release of several packages at once. The 5-second pause reduces the chance but does not guarantee success. Wait before rerunning; if the error repeats, wait longer instead of retrying in a loop, and contact npm support if it persists. Each rerun continues from the first unpublished package.

### Stale 404 from the CDN

The npm registry is served through the Fastly CDN, which can cache a `404` for a package that was requested before it existed. A query such as `npm view` may then report a newly published package as missing for a while.

For this reason the workflow first queries `https://registry.npmjs.org/-/package/<pkg>/dist-tags` (with `/` encoded as `%2f`), which avoids the cached package document:

1. If a dist-tag equals the version, the package is skipped.
2. Otherwise, only if the endpoint returned data (the package exists), `npm view <pkg>@<version>` checks for the version.
3. Otherwise it publishes. `npm view` is never run for a package that does not exist yet, so the workflow does not create a negative cache entry itself.

Do not run `npm view` on a package name before its first publish. After publishing, check the `dist-tags` URL if `npm view` still returns `404`, then retry later. If a rerun tries to publish an existing version, npm rejects it; wait and rerun again.

### Tag or GitHub release failures

- **All packages published, tag not pushed:** rerun the failed job; it skips every publish. If you start a new run instead, do so only if `main` still points at the published commit. Otherwise, tag that commit and create the release manually.
- **Tag pushed, GitHub release failed:** a new run or rerun fails the release check because the tag exists. Check out the tag and create the release manually. Add `--prerelease` for a prerelease version. [GitHub CLI release documentation](https://cli.github.com/manual/gh_release_create)

  ```sh
  node scripts/check-release.mjs --notes /path/to/release-notes.md
  gh release create vX.Y.Z --verify-tag --title "vX.Y.Z" --notes-file /path/to/release-notes.md
  ```
