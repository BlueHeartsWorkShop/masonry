# 변경 이력

[English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/CHANGELOG.md)

`@blueheartsworkshop/masonry`와 프레임워크 어댑터(`-react`, `-vue`, `-svelte`, `-wc`)의 주요 변경 사항을 이 문서에 기록합니다. 형식은 [Keep a Changelog 1.1.0](https://keepachangelog.com/ko/1.1.0/)을 따르며, 버전은 [유의적 버전](https://semver.org/lang/ko/)으로 관리합니다.

## [Unreleased]

## [0.1.2] - 2026-12-28

### 수정

- `computeVirtualLayout`과 `sliceVirtualWindow`에서 비유한(`NaN`/`Infinity`)·음수·소수 입력을 정규화해 `RangeError` 크래시, `NaN` 전파 및 전체 DOM 폭증을 방지했습니다.
- `MasonryEngine`의 트랙 카운터를 정규식에서 괄호·대괄호 깊이 추적 스캐너(`splitTracks`)로 교체해 다중 중첩 `repeat(...)`/`minmax(...)`/`min(...)` 식을 정확히 파싱합니다.
- `MasonryEngine` 생성자에서 잘못된 `itemSelector`로 초기 `refresh()`가 예외를 던질 때 `destroy()`로 옵저버를 정리하도록 보호했습니다.
- `parseCssLength`에서 음수 입력 시 폴백을 반환(`0px`는 `0` 유지)하고 `MasonryEngine`의 `rowGap`을 `0` 이상으로 클램핑했습니다.
- 공통 헬퍼 `resolveAspectRatio`를 도입해 React/Svelte/Vue/Web Component `MasonryImage` 어댑터 모두 유한 양수 `width`/`height`에서만 `aspect-ratio`를 생성합니다.
- `.github/workflows/mutation.yml`의 `paths` 필터를 `packages/core/src/**`, `stryker*.mjs`, `vitest.stryker.config.ts`로 갱신했습니다.
- Vue `measureItem` 디렉티브 `updated` 훅 추가, Svelte 비가상화 재스케줄 의존성에 `resolvedIntrinsicSize` 추가, 공통 `isSameVirtualViewportMetrics` 헬퍼로 React/Vue/Web Component 가상 뷰포트 중복 갱신을 방지했습니다.

## [0.1.1] - 2026-12-28

### 변경

- 5개 서브 패키지(`@blueheartsworkshop/masonry`, `-react`, `-vue`, `-svelte`, `-wc`)의 한국어 README를 추가하고 중첩된 LICENSE 배지 링크를 수정했습니다.
- `CONTRIBUTING.md`와 `SECURITY.md`를 추가하고, README·CHANGELOG 링크 및 HTML `<img>` `src` 속성을 GitHub 절대 URL로 변환했으며, 엔지니어링 노트 링크를 추가했습니다.
- 문서 Biome 포맷팅을 정비하고 Playground 버전 배지를 `v0.1.1`로 갱신했습니다.

## [0.1.0] - 2026-12-27

### 추가

- 멀티 프레임워크 모노레포 첫 릴리스: `@blueheartsworkshop/masonry`(코어), `@blueheartsworkshop/masonry-react`, `@blueheartsworkshop/masonry-vue`, `@blueheartsworkshop/masonry-svelte`, `@blueheartsworkshop/masonry-wc`.
- 모든 어댑터에 DOM 가상화(`VirtualMasonryController`, `virtual`, `overscan`, `estimatedItemHeight`), 경량 `content-visibility: auto` + `contain-intrinsic-size`, 페이지네이션 센티넬 가드(`loading`, `hasMore`) 제공.
- `@amiceli/vitest-cucumber` BDD 명세와 코어 대상 Stryker 뮤테이션 테스트.
- CSS Grid와 `margin-block-start`로 한 번에 세로 배치를 계산하는 프레임워크 독립형 `MasonryEngine`과 `computeMasonryOffsets`.
- JavaScript 배치 중 창 또는 요소 스크롤 컨테이너에서 기준 카드를 고정하는 `ScrollPreserver`.
- CSS Grid Lanes, CSS Masonry 순으로 지원을 확인하고 JavaScript로 폴백하는 네이티브 레이아웃 감지.
- `observeLazyImage`를 통한 지연 이미지용 `IntersectionObserver` 공유.
- 데이터 및 자식 스니펫을 지원하는 Svelte 5 `Masonry`와 종횡비 공간 확보, 즉시·지연 로딩, 스켈레톤에서 이미지로 전환되는 페이드 인을 지원하는 `MasonryImage`.
- `@container masonry` 쿼리용 이름 있는 컨테이너와 RTL을 위한 논리 속성을 제공하는 독립 레이아웃 스타일시트.
- Svelte 컴포넌트의 인터랙티브 예제와 문서를 제공하는 Storybook 11.
- 비교, 테마, Storybook 안내를 포함해 GitHub Pages 사이트에서 제공하는 영문·한국어 문서 페이지.
- `computeMasonryOffsets`를 측정하는 `pnpm bench`.
- 인터랙티브 GitHub Pages Playground와 문서의 라이트·다크 모드, 한국어, RTL 스크린샷. Storybook도 같은 사이트에 함께 배포합니다.
- Biome을 사용한 lint 및 포맷 검사.
- `publint` 엄격 모드, `attw`, tarball 검증을 통한 패키지 검사와 버전·변경 이력 일치 및 배포 준비 상태를 확인하는 릴리스 검사.
- v8 커버리지 보고서를 포함한 Vitest 단위·SSR 테스트.
- Playwright Chromium E2E 테스트와 `@axe-core/playwright`를 사용한 데모 LTR·RTL 모드의 WCAG 2.1 A 및 AA 자동 검사.

[Unreleased]: https://github.com/BlueHeartsWorkShop/masonry/compare/v0.1.2...HEAD
[0.1.2]: https://github.com/BlueHeartsWorkShop/masonry/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/BlueHeartsWorkShop/masonry/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/BlueHeartsWorkShop/masonry/releases/tag/v0.1.0
