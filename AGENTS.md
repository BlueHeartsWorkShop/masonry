# AGENTS.md

`BlueHeartsWorkShop/masonry` 저장소에서 작업하는 AI 에이전트를 위한 프로젝트 안내서입니다.

## 프로젝트 개요

- **목적** — CSS Grid 기반의 반응형 masonry 배치, 스크롤 앵커 보존, DOM 가상화를 제공하는 멀티 프레임워크 모노레포입니다 (`@blueheartsworkshop/masonry`, `-react`, `-vue`, `-svelte`, `-wc`).
- **현재 버전** — `0.1.0` (5개 패키지 동일 버전 유지).
- **런타임 및 개발 도구** — Node `>=22`(CI는 Node 22·24 매트릭스, Pages·Release는 Node 24), `pnpm@12.29.0`, ESM 전용. 각 프레임워크 패키지는 해당 프레임워크만 피어 의존성으로 요구하며 코어·WC는 런타임 의존성 0개입니다.

## 저장소 구조

### 패키지 (`packages/*`)

- `packages/core` (`@blueheartsworkshop/masonry`) — 1패스 배치 엔진, 가상화 컨트롤러, 네이티브 지원 감지, 스크롤 앵커 보정, 지연 이미지 관찰자, DOM 옵저버 헬퍼(`dom.ts`), 통합 스타일시트(`styles.css`, `.bh-masonry*`).
- `packages/react` (`@blueheartsworkshop/masonry-react`) — React 18/19 `Masonry`, `MasonryImage` (`tsc` 빌드).
- `packages/vue` (`@blueheartsworkshop/masonry-vue`) — Vue 3.5+ `Masonry`, `MasonryImage` (`defineComponent` + `h()` render function, `tsc` 빌드).
- `packages/svelte` (`@blueheartsworkshop/masonry-svelte`) — Svelte 5 Runes·Snippets 기반 `Masonry`, `MasonryImage` (`svelte-package` 빌드).
- `packages/wc` (`@blueheartsworkshop/masonry-wc`) — Light DOM Custom Elements `<bh-masonry>`, `<bh-masonry-image>` (`tsc` 빌드).

### 데모, Playground, Storybook

- `demo/`, `index.html` — `pnpm dev`로 실행하는 Vite 데모입니다. E2E 테스트의 대상이기도 합니다.
- `site/` — GitHub Pages [인터랙티브 Playground](https://blueheartsworkshop.github.io/masonry/)입니다. 패키지 import를 `packages/*`로 alias하며 `site-dist/`에 빌드합니다. `site/App.svelte`에는 버전 배지가 있습니다.
- `stories/`, `.storybook/` — Storybook 11 스토리, MDX 소개 문서, 설정과 테마입니다. 배포본은 Playground 하위의 `/storybook/`입니다. `.storybook/storybook.lock`은 Storybook CLI만 쓰는 파일이므로 직접 수정하지 않습니다.

### 도구와 설정

- `packages/svelte/scripts/build.mjs` — `svelte-package` 실행 후 `.d.svelte.ts` 선언과 `styles.css`를 보충합니다.
- `scripts/check-release.mjs`, `scripts/check-packages.mjs` — 릴리스 검사와 패키지 검사입니다. 상세 내용은 `docs/releasing.ko.md`를 참고합니다.
- `biome.json` — Biome lint·format 설정입니다(공백 2칸, 줄 폭 120, 큰따옴표, 세미콜론, trailing comma, import 정리).
- `vite.config.ts` — 데모 개발 서버와 Vitest(jsdom, v8 coverage) 설정입니다.
- `vite.site.config.ts` — `site/` 빌드 설정입니다. base 경로는 `SITE_BASE`(기본 `./`)로 지정합니다.
- `tsconfig.json`, `svelte.config.js`, `playwright.config.ts`, `pnpm-workspace.yaml` — TypeScript, Svelte, Playwright, pnpm 설정입니다. `tsconfig.json`의 `include`에는 `site/`와 `stories/`가 없습니다.

### 테스트, 문서, 워크플로

- `tests/unit/` — Vitest 단위·SSR 테스트입니다.
- `tests/bdd/` — `@amiceli/vitest-cucumber` 기반 Gherkin 명세(`masonry.feature`)와 구현입니다.
- `stryker.config.mjs`, `vitest.stryker.config.ts` — `packages/core/src/`의 뮤테이션 테스트 설정입니다. 보고서는 `reports/mutation/`에 생성합니다.
- `.github/workflows/mutation.yml` — 코어 또는 Stryker 설정 변경 시 뮤테이션 테스트를 실행합니다.
- `tests/e2e/demo.spec.ts` — Playwright Chromium 동작 테스트입니다.
- `tests/e2e/a11y.spec.ts` — `@axe-core/playwright`로 데모의 LTR·RTL 모드에서 WCAG 2.1 A·AA(2.0 태그 포함) 위반을 검사합니다.
- `docs/` — 영문·한국어 상세 문서입니다. `site/docs.ts`와 `scripts/prerender-site.mjs`가 같은 slug 목록으로 `/docs/<slug>/` 페이지를 만들므로, 문서를 추가하면 두 곳을 함께 갱신합니다.
- `docs/images/*.svg` — 아키텍처 다이어그램입니다.
- `docs/images/*.png` — README에서 사용하는 Playground 스크린샷(라이트·다크·한국어·RTL)입니다.
- `.github/workflows/ci.yml` — `main` 푸시 및 PR의 검증 절차입니다.
- `.github/workflows/pages.yml` — Playground와 Storybook의 GitHub Pages 배포입니다. 테스트는 실행하지 않습니다.
- `.github/workflows/release.yml` — 수동 실행하는 npm 배포 및 GitHub 릴리스입니다(기본값은 dry run).

## 스크립트

| 명령                   | 설명                                                          |
| ---------------------- | ------------------------------------------------------------- |
| `pnpm dev`             | Vite 데모 실행                                                |
| `pnpm lint`            | Biome lint·format·import 검사                                 |
| `pnpm format`          | Biome 포맷 적용                                               |
| `pnpm build`           | 라이브러리를 `dist/`에 빌드                                   |
| `pnpm check`           | `svelte-check`                                                |
| `pnpm typecheck`       | `svelte-check`와 `tsc --noEmit`                               |
| `pnpm check:release`   | 버전, 변경 이력, 버전 배지 검사                               |
| `pnpm check:packages`  | tarball을 `publint`, `attw`, 파일 목록으로 검사(`build` 선행) |
| `pnpm test`            | Vitest 1회 실행                                               |
| `pnpm test:coverage`   | Vitest와 v8 coverage(text, html, lcov. 임계값 없음)           |
| `pnpm test:watch`      | Vitest watch 모드                                             |
| `pnpm test:bdd`        | BDD 명세만 실행                                               |
| `pnpm test:mutation`   | Stryker 뮤테이션 테스트(기준 80%)                             |
| `pnpm test:e2e`        | Playwright Chromium 테스트(데모를 `4173` 포트에서 실행)       |
| `pnpm storybook`       | Storybook 11 실행(`6006` 포트)                                |
| `pnpm build-storybook` | `storybook-static/`에 Storybook 빌드                          |
| `pnpm build:site`      | `site-dist/`에 Playground와 `/docs/` 페이지 빌드              |
| `pnpm bench`           | `computeMasonryOffsets` 벤치마크(`build` 선행)                |

## 검증 명령어 (CI 기준)

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm lint && pnpm check:release && pnpm build && pnpm typecheck && pnpm test:coverage && pnpm check:packages && pnpm build:site && pnpm build-storybook && pnpm test:e2e
```

CI는 E2E 직전에 `pnpm exec playwright install --with-deps chromium`으로 시스템 의존성까지 설치합니다.

## 핵심 기술 컨벤션 및 주의사항

1. **1패스 배치** — `computeMasonryOffsets(heights, colCount, rowGap)`는 DOM에 접근하지 않는 순수 함수입니다. 그리드의 행과 열 순서를 따라 `rowTop`과 열별 `colBottom`을 갱신하며, `Math.min(0, colBottom[col] + rowGap - rowTop)`으로 블록 시작 여백을 계산합니다.
2. **DOM 읽기·쓰기 분리** — `MasonryEngine.layout()`은 계산된 스타일과 카드 사각형, 스크롤 앵커를 먼저 읽은 뒤 여백을 일괄 적용합니다. 앵커 보정용 `afterTop`은 여백 적용이 끝난 뒤 읽습니다. 관찰자 콜백에서 발생하는 갱신은 `scheduleLayout()`으로 프레임당 한 번으로 모읍니다.
3. **논리 속성과 RTL** — 배치에는 `margin-block-start`, `min-inline-size` 등 논리 속성을 사용합니다. `dir`을 래퍼에 적용하고 DOM 순서를 유지합니다. 래퍼의 `container: masonry / inline-size`로 `@container masonry` 쿼리를 지원합니다.
4. **`@supports` 기반 점진적 향상** — `native="auto"`에서 `display: grid-lanes`, `grid-template-rows: masonry`, JavaScript 순으로 선택합니다. `detectNativeMasonry()`와 CSS의 `@supports` 우선순위를 일치시키고 `native="off"`의 JavaScript 경로를 유지합니다.
5. **SSR 안전성과 의존성** — 모듈을 불러올 때 브라우저 전용 전역에 접근하지 않습니다. Svelte의 브라우저 관찰 및 엔진 연결은 `$effect`에서 설정하고 해제합니다. 런타임 의존성 0개를 유지하며 Svelte는 피어 의존성으로 둡니다.
6. **문서 동기화** — 공개 API, CSS 변수, 동작, 릴리스 변경 시 `README.md`와 `README.ko.md`, `CHANGELOG.md`와 `CHANGELOG.ko.md`, `docs/*.md`와 각 `docs/*.ko.md`를 함께 점검하고 해당하는 문서와 예제를 두 언어 모두 갱신합니다. 배치나 스크롤 동작이 바뀌면 관련 SVG도 함께 점검합니다. 화면이 바뀌면 `docs/images/*.png`도 점검하고, 버전을 바꾸면 `site/App.svelte`의 배지도 맞춥니다.

## 개인 위키(`llm-wiki`) 연동 규칙 (로컬 공용)

- **조회** — 과거 결정, 환경 설정, 트러블슈팅은 추측하지 말고 먼저 `/Users/louis/.local/bin/llm-wiki search "<질문>" --k 5`로 조회합니다.
- **기록** — 위키에 중요한 설계 결정이나 교훈을 남길 때는 `~/Develop/llm-wiki/raw/remote/YYYY-MM-DD-svelte-masonry-<주제>.md`에 새 기록을 추가합니다. 기존 위키 페이지와 비밀값은 기록 대상에서 제외합니다.
