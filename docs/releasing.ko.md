# 릴리스

[English](./releasing.md) · [← README](../README.md)

이 절차는 [Release 워크플로](../.github/workflows/release.yml)로 단일 패키지 `@blueheartsworkshop/svelte-masonry`를 npm에 배포하고 같은 버전의 GitHub 릴리스를 만드는 방법입니다.

## 버전 준비

1. `package.json`의 `version`을 배포할 버전으로 변경합니다. 올바른 SemVer여야 합니다.
2. `site/App.svelte`의 버전 배지에 `>vX.Y.Z<`가 들어가도록 갱신합니다.
3. 두 언어의 변경 이력을 함께 갱신합니다. 이번 릴리스의 항목을 두 문서에서 `## [X.Y.Z] - YYYY-MM-DD` 제목 아래로 옮기고 변경 범위를 일치시키며, 하단의 링크 정의도 갱신합니다. [영문 변경 이력](../CHANGELOG.md) · [한국어 변경 이력](../CHANGELOG.ko.md)
4. 공개 가져오기 경로와 동작 변경이 README와 양쪽 언어의 [API 레퍼런스](./api.ko.md)에 반영되었는지 확인합니다.

## 릴리스 검사

[`scripts/check-release.mjs`](../scripts/check-release.mjs)는 `package.json`의 버전을 기준으로 검사합니다.

| 명령                                | 확인 항목                                                                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check:release`                | 버전이 올바른 SemVer인지, `site/App.svelte`(있는 경우)의 배지가 일치하는지, 두 변경 이력에 `## [X.Y.Z] - ` 제목과 그 뒤의 값이 있는지 확인합니다. |
| `pnpm check:release --release`      | 추가로 두 변경 이력의 날짜가 실재하는 `YYYY-MM-DD` 날짜인지, 로컬 Git 태그 `vX.Y.Z`가 없는지 확인합니다.                                          |
| `pnpm check:release --notes <file>` | 검사 통과 후 `CHANGELOG.md`(영문)의 해당 버전 본문을 파일에 저장합니다.                                                                           |

## 배포 전 확인

릴리스할 리비전의 프로젝트 루트에서 다음 명령을 실행해 모두 성공했는지 확인합니다. Playwright 테스트에는 Chromium이 필요하며, 테스트가 `4173` 포트에서 Vite 데모를 실행합니다.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm lint && pnpm check:release && pnpm build && pnpm typecheck && pnpm test:coverage && pnpm check:packages && pnpm build:site && pnpm build-storybook && pnpm test:e2e
```

| 명령                   | 확인 항목                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm lint`            | Biome lint, 포맷, import 순서를 확인합니다.                                                       |
| `pnpm check:release`   | 버전, 배지, 변경 이력의 일치를 확인합니다(위 참고).                                               |
| `pnpm build`           | `src/lib`의 라이브러리를 보충 선언 파일과 함께 `dist`에 빌드합니다.                               |
| `pnpm typecheck`       | `svelte-check`와 `tsc --noEmit`을 실행합니다.                                                     |
| `pnpm test:coverage`   | Vitest 단위·SSR 테스트를 실행하고 v8 커버리지를 보고합니다.                                       |
| `pnpm check:packages`  | 패키징한 tarball을 검사합니다(아래 참고).                                                         |
| `pnpm build:site`      | Playground를 `site-dist`에 빌드합니다.                                                            |
| `pnpm build-storybook` | Storybook을 `storybook-static`에 빌드합니다.                                                      |
| `pnpm test:e2e`        | Chromium에서 데모를 검사합니다. LTR·RTL의 `@axe-core/playwright` WCAG 2.1 A·AA 검사를 포함합니다. |

## 패키지 검사

`pnpm check:packages`([`scripts/check-packages.mjs`](../scripts/check-packages.mjs))를 실행하기 전에 `pnpm build`를 새로 실행해야 합니다. 임시 디렉터리에 `pnpm pack`을 실행한 뒤 다음을 확인합니다.

- `publint run --strict`를 통과합니다.
- `styles.css` 진입점을 제외한 `attw --profile esm-only` 검사를 통과합니다.
- 패키징한 `package.json`에 `workspace:` 범위가 없습니다.
- tarball에 `README.md`, `LICENSE`, `dist/styles/masonry.css`, `dist/index.js`, `dist/core/index.js`가 있습니다.

패키지가 내보내는 대상은 다음과 같습니다.

| 패키지 export                                   | 빌드 대상                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------- |
| `@blueheartsworkshop/svelte-masonry`            | `types`는 `dist/index.d.ts`, `svelte`와 `default`는 `dist/index.js` |
| `@blueheartsworkshop/svelte-masonry/core`       | `types`는 `dist/core/index.d.ts`, `default`는 `dist/core/index.js`  |
| `@blueheartsworkshop/svelte-masonry/styles.css` | `dist/styles/masonry.css`                                           |

## 워크플로

- [CI](../.github/workflows/ci.yml)는 `main` 푸시와 PR에서 Node 22·24로 배포 전 확인 항목을 모두 실행합니다.
- [Pages](../.github/workflows/pages.yml)는 수동 실행하거나, `main` 푸시에 `src/**`, `site/**`, `stories/**`, `.storybook/**`, `scripts/build.mjs`, `vite.site.config.ts`, `package.json`, `pnpm-lock.yaml`, 해당 워크플로 파일의 변경이 있을 때 실행됩니다. Node 24에서 라이브러리, Playground(`SITE_BASE=/<저장소 이름>/`), Storybook(`site-dist/storybook`)을 빌드해 GitHub Pages에 배포합니다. 테스트는 실행하지 않습니다.
- [Release](../.github/workflows/release.yml)는 아래 절차로 패키지를 배포합니다.

## 배포와 릴리스

Release 워크플로는 수동으로 시작하며 `main`에서만 Node 24, `npm` environment로 실행됩니다. 배포에는 `NPM_TOKEN` 시크릿을 사용합니다. `lint`, `build`, `typecheck`, `test`(커버리지 제외), `check:packages`를 실행합니다. site·Storybook 빌드와 E2E 테스트는 **실행하지 않으므로** 먼저 같은 커밋의 CI 통과를 확인합니다.

1. 릴리스 커밋을 `main`에 푸시하고 CI 통과를 기다립니다.
2. dry run을 실행합니다(`publish` 입력의 기본값은 `false`). `pnpm publish --dry-run`을 실행하며 태그와 릴리스는 만들지 않습니다. `check:release --release`가 실패해도 dry run에서는 경고만 표시합니다.

   ```sh
   gh workflow run release.yml --ref main
   ```

3. dry run이 성공하면 배포합니다.

   ```sh
   gh workflow run release.yml --ref main -f publish=true
   ```

4. 레지스트리에서 버전을 확인합니다.

   ```sh
   npm view "@blueheartsworkshop/svelte-masonry@X.Y.Z" version
   ```

`publish=true`이면 워크플로는 다음과 같이 동작합니다.

- `pnpm check:release --release` 통과가 필요합니다.
- `--access public --provenance`로 배포하며, 이미 npm에 있는 버전이면 배포를 건너뜁니다. 프리릴리스 버전에는 `next` dist-tag를 지정합니다.
- Git 태그 `vX.Y.Z`를 만들어 푸시합니다.
- 영문 변경 이력의 해당 항목을 노트로 GitHub 릴리스를 만듭니다. 프리릴리스 버전은 프리릴리스로 표시합니다.

## 부분 실패 복구

- **npm 배포 성공, 태그 미푸시:** `publish=true`로 새로 실행하면 배포 단계를 건너뜁니다. `main`이 배포한 커밋을 그대로 가리킬 때만 다시 실행합니다. 그렇지 않으면 해당 커밋에 직접 태그를 만들고 릴리스를 생성합니다.
- **태그 푸시 성공, GitHub 릴리스 실패:** 태그가 이미 있어 새 실행은 실패합니다. 태그를 체크아웃해 릴리스를 직접 만듭니다. 프리릴리스 버전에는 `--prerelease`를 추가합니다. [GitHub CLI 릴리스 문서](https://cli.github.com/manual/gh_release_create)

  ```sh
  node scripts/check-release.mjs --notes /path/to/release-notes.md
  gh release create vX.Y.Z --verify-tag --title "vX.Y.Z" --notes-file /path/to/release-notes.md
  ```
