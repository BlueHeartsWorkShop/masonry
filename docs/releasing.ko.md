# 릴리스

[English](./releasing.md) · [← README](../README.md)

이 절차는 [Release 워크플로](../.github/workflows/release.yml)로 모노레포의 패키지 5개를 같은 버전으로 npm에 배포하고 해당 버전의 GitHub 릴리스를 만드는 방법입니다.

| 패키지                               | 디렉터리          |
| ------------------------------------ | ----------------- |
| `@blueheartsworkshop/masonry`        | `packages/core`   |
| `@blueheartsworkshop/masonry-react`  | `packages/react`  |
| `@blueheartsworkshop/masonry-vue`    | `packages/vue`    |
| `@blueheartsworkshop/masonry-svelte` | `packages/svelte` |
| `@blueheartsworkshop/masonry-wc`     | `packages/wc`     |

## 버전 준비

1. `packages/*/package.json` 5개의 `version`을 모두 배포할 버전으로 변경합니다. 올바른 SemVer여야 하며 모든 패키지가 같아야 합니다.
2. `site/App.svelte`의 버전 배지에 `>vX.Y.Z<`가 들어가도록 갱신합니다.
3. 두 언어의 변경 이력을 함께 갱신합니다. 이번 릴리스의 항목을 두 문서에서 `## [X.Y.Z] - YYYY-MM-DD` 제목 아래로 옮기고 변경 범위를 일치시키며, 하단의 링크 정의도 갱신합니다. [영문 변경 이력](../CHANGELOG.md) · [한국어 변경 이력](../CHANGELOG.ko.md)
4. 공개 가져오기 경로와 동작 변경이 README와 양쪽 언어의 [API 레퍼런스](./api.ko.md)에 반영되었는지 확인합니다.

## 릴리스 검사

[`scripts/check-release.mjs`](../scripts/check-release.mjs)는 `packages/core/package.json`의 버전을 읽고 나머지 패키지 4개가 일치하는지 요구합니다.

| 명령                                | 확인 항목                                                                                                                                                                     |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check:release`                | 버전이 올바른 SemVer인지, 패키지 5개의 버전이 같은지, `site/App.svelte`(있는 경우)의 배지가 일치하는지, 두 변경 이력에 `## [X.Y.Z] - ` 제목과 그 뒤의 값이 있는지 확인합니다. |
| `pnpm check:release --release`      | 추가로 두 변경 이력의 날짜가 실재하는 `YYYY-MM-DD` 날짜인지, 로컬 Git 태그 `vX.Y.Z`가 없는지 확인합니다.                                                                      |
| `pnpm check:release --notes <file>` | 검사 통과 후 `CHANGELOG.md`(영문)의 해당 버전 본문을 파일에 저장합니다.                                                                                                       |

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
| `pnpm build`           | 패키지 5개를 각 `packages/*/dist`에 빌드합니다.                                                   |
| `pnpm typecheck`       | 패키지별 타입 검사 후 루트에서 `tsc --noEmit`을 실행합니다.                                       |
| `pnpm test:coverage`   | Vitest 단위·SSR 테스트를 실행하고 v8 커버리지를 보고합니다.                                       |
| `pnpm check:packages`  | 패키징한 tarball 5개를 검사합니다(아래 참고).                                                     |
| `pnpm build:site`      | Playground와 문서 페이지를 `site-dist`에 빌드합니다.                                              |
| `pnpm build-storybook` | Storybook을 `storybook-static`에 빌드합니다.                                                      |
| `pnpm test:e2e`        | Chromium에서 데모를 검사합니다. LTR·RTL의 `@axe-core/playwright` WCAG 2.1 A·AA 검사를 포함합니다. |

## 패키지 검사

`pnpm check:packages`([`scripts/check-packages.mjs`](../scripts/check-packages.mjs))를 실행하기 전에 `pnpm build`를 새로 실행해야 합니다. 패키지 5개 각각에 대해 임시 디렉터리에 `pnpm pack`을 실행한 뒤 다음을 확인합니다.

- `publint run --strict`를 통과합니다.
- `styles.css` 진입점을 제외한 `attw --profile esm-only` 검사를 통과합니다.
- 패키징한 `package.json`에 `workspace:` 범위가 없습니다.
- tarball에 `README.md`, `LICENSE`, `dist/styles.css`, `dist/index.js`, `dist/index.d.ts`가 있습니다.

모든 패키지는 같은 진입점 2개를 내보냅니다.

| Export         | 빌드 대상                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------- |
| `.`            | `types`는 `dist/index.d.ts`, `default`는 `dist/index.js`(Svelte 패키지는 `svelte` 조건도 지정) |
| `./styles.css` | `dist/styles.css`                                                                              |

어댑터 4개는 `workspace:*`로 `@blueheartsworkshop/masonry`에 의존하며, `pnpm`이 패키징할 때 이를 릴리스 버전으로 바꿉니다.

## 워크플로

- [CI](../.github/workflows/ci.yml)는 `main` 푸시와 PR에서 Node 22·24로 배포 전 확인 항목을 모두 실행합니다.
- [Pages](../.github/workflows/pages.yml)는 수동 실행하거나, `main` 푸시에 `packages/**`, `site/**`, `stories/**`, `.storybook/**`, `docs/**`, `scripts/prerender-site.mjs`, `vite.site.config.ts`, `package.json`, `pnpm-lock.yaml`, 해당 워크플로 파일의 변경이 있을 때 실행됩니다. Node 24에서 패키지, Playground(`SITE_BASE=/<저장소 이름>/`), Storybook(`site-dist/storybook`)을 빌드해 GitHub Pages에 배포합니다. 테스트는 실행하지 않습니다.
- [Release](../.github/workflows/release.yml)는 아래 절차로 패키지를 배포합니다.

## 배포와 릴리스

Release 워크플로는 수동으로 시작하며 `main`에서만 Node 24, `npm` environment로 실행됩니다. 배포에는 `NPM_TOKEN` 시크릿을 사용합니다. `check:release`, `lint`, `build`, `typecheck`, `test`(커버리지 제외), `check:packages`를 실행합니다. site·Storybook 빌드와 E2E 테스트는 **실행하지 않으므로** 먼저 같은 커밋의 CI 통과를 확인합니다.

1. 릴리스 커밋을 `main`에 푸시하고 CI 통과를 기다립니다.
2. dry run을 실행합니다(`publish` 입력의 기본값은 `false`). 패키지마다 `pnpm publish --dry-run`을 실행하며 태그와 릴리스는 만들지 않습니다. `check:release --release`가 실패해도 dry run에서는 경고만 표시합니다.

   ```sh
   gh workflow run release.yml --ref main
   ```

3. dry run이 성공하면 배포합니다.

   ```sh
   gh workflow run release.yml --ref main -f publish=true
   ```

4. 레지스트리에서 5개 패키지의 버전을 모두 확인합니다.

   ```sh
   for pkg in masonry masonry-react masonry-vue masonry-svelte masonry-wc; do
     npm view "@blueheartsworkshop/$pkg@X.Y.Z" version
   done
   ```

`publish=true`이면 워크플로는 다음과 같이 동작합니다.

- `pnpm check:release --release` 통과가 필요합니다.
- 코어를 먼저, 이어서 React, Vue, Svelte, Web Components를 `--access public --provenance`로 배포합니다. 프리릴리스 버전에는 `next` dist-tag를 지정합니다.
- 이미 npm에 있는 버전의 패키지는 건너뛰고, 배포할 때마다 5초간 대기합니다.
- 첫 번째 배포 실패에서 중단합니다. 태그와 릴리스는 만들지 않습니다.
- 5개가 모두 성공하면 Git 태그 `vX.Y.Z`를 만들어 푸시합니다.
- 영문 변경 이력의 해당 항목을 노트로 GitHub 릴리스를 만듭니다. 프리릴리스 버전은 프리릴리스로 표시합니다.

## 부분 실패 복구

배포가 실패하면 일부 패키지만 npm에 올라가 있을 수 있습니다. 배포한 버전은 덮어쓸 수 없습니다. 복구하려고 버전을 올리지 말고, 같은 커밋에서 같은 버전의 배포를 마무리합니다.

1. 실패한 실행을 찾아 로그를 확인합니다.

   ```sh
   gh run list --workflow release.yml
   gh run view <run-id> --log-failed
   ```

2. 원인을 해결합니다(아래 참고).
3. 실패한 job을 다시 실행합니다. 원래의 커밋과 입력을 사용하며 이미 배포한 패키지는 건너뜁니다.

   ```sh
   gh run rerun <run-id> --failed
   ```

4. 위의 반복문으로 5개 버전을 모두 확인한 뒤 태그와 GitHub 릴리스를 확인합니다.

재실행은 새 커밋이 필요한 수정을 반영할 수 없습니다. 일부 패키지를 배포한 뒤 코드나 워크플로를 바꿔야 한다면, 새 patch 버전 릴리스와 나머지 수동 배포 중 하나를 선택합니다.

### `429 Too Many Requests`

npm은 **새 패키지**를 생성하는 속도를 제한하며, 주로 여러 패키지를 한 번에 처음 릴리스할 때 발생합니다. 5초 대기는 발생 가능성을 낮추지만 성공을 보장하지 않습니다. 기다린 뒤 다시 실행합니다. 오류가 반복되면 연속으로 재시도하지 말고 더 오래 기다리며, 계속되면 npm 지원팀에 문의합니다. 재실행할 때마다 아직 배포하지 않은 첫 패키지부터 이어집니다.

### CDN의 오래된 404 캐시

npm 레지스트리는 Fastly CDN을 통해 제공되며, 패키지가 존재하기 전에 조회하면 `404`가 캐시될 수 있습니다. 그러면 방금 배포한 패키지를 `npm view` 같은 조회가 한동안 없다고 보고할 수 있습니다.

그래서 워크플로는 캐시된 패키지 문서를 피할 수 있는 `https://registry.npmjs.org/-/package/<pkg>/dist-tags`(`/`는 `%2f`로 인코딩)를 먼저 조회합니다.

1. dist-tag 중 하나가 해당 버전이면 패키지를 건너뜁니다.
2. 그렇지 않고 endpoint가 데이터를 반환한 경우(패키지가 존재함)에만 `npm view <pkg>@<version>`으로 버전을 확인합니다.
3. 그 외에는 배포합니다. 아직 없는 패키지에는 `npm view`를 실행하지 않으므로 워크플로가 직접 negative cache를 만들지 않습니다.

첫 배포 전에는 패키지 이름을 `npm view`로 조회하지 않습니다. 배포 후에도 `npm view`가 `404`를 반환하면 `dist-tags` URL을 확인한 뒤 나중에 다시 시도합니다. 재실행이 이미 있는 버전을 배포하려 하면 npm이 거부합니다. 기다린 뒤 다시 실행합니다.

### 태그 또는 GitHub 릴리스 실패

- **모든 패키지 배포 성공, 태그 미푸시:** 실패한 job을 다시 실행하면 모든 배포를 건너뜁니다. 대신 새로 실행할 때는 `main`이 배포한 커밋을 그대로 가리키는 경우에만 실행합니다. 그렇지 않으면 해당 커밋에 직접 태그를 만들고 릴리스를 생성합니다.
- **태그 푸시 성공, GitHub 릴리스 실패:** 태그가 이미 있어 새 실행과 재실행 모두 릴리스 검사에서 실패합니다. 태그를 체크아웃해 릴리스를 직접 만듭니다. 프리릴리스 버전에는 `--prerelease`를 추가합니다. [GitHub CLI 릴리스 문서](https://cli.github.com/manual/gh_release_create)

  ```sh
  node scripts/check-release.mjs --notes /path/to/release-notes.md
  gh release create vX.Y.Z --verify-tag --title "vX.Y.Z" --notes-file /path/to/release-notes.md
  ```
