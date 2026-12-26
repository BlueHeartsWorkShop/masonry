# svelte-masonry

[![CI](https://github.com/BlueHeartsWorkShop/svelte-masonry/actions/workflows/ci.yml/badge.svg)](https://github.com/BlueHeartsWorkShop/svelte-masonry/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
![Svelte 5](https://img.shields.io/badge/Svelte-5-FF3E00)
![Zero Runtime Deps](https://img.shields.io/badge/runtime%20dependencies-0-0d9488)

[English](./README.md)

스크롤 위치를 보존하는 Svelte 5용 반응형 masonry 레이아웃입니다. 높이가 서로 다른 카드 피드와 갤러리에 사용할 수 있으며, JavaScript 엔진은 프레임워크와 독립적으로 동작합니다.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/images/playground-ko-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="./docs/images/playground-ko-light.png">
  <img src="./docs/images/playground-ko-light.png" alt="레이아웃 설정과 카드 그리드를 보여 주는 한국어 Playground">
</picture>

[인터랙티브 Playground](https://blueheartsworkshop.github.io/svelte-masonry/) · [Storybook 11](https://blueheartsworkshop.github.io/svelte-masonry/storybook/)

- **1패스 배치.** CSS Grid가 DOM 순서대로 카드를 배치합니다. JavaScript 폴백은 `margin-block-start`로 세로 빈 공간을 줄이며, 논리 속성을 사용해 RTL을 지원합니다.
- **스크롤 위치 보존.** JavaScript 배치 중 화면에 보이는 기준 카드의 이동량만큼 창 또는 요소 스크롤 컨테이너의 위치를 보정합니다.
- **점진적 향상.** `native="auto"`는 CSS Grid Lanes, CSS Masonry, JavaScript 배치 순으로 선택합니다.
- **Svelte 5와 SSR.** Runes와 스니펫을 사용해 데이터 기반 렌더링과 직접 자식 배치를 지원합니다. 관찰자와 엔진은 마운트 후 시작됩니다.
- **컨테이너 쿼리.** `@container masonry`로 갤러리의 인라인 크기에 따라 카드 스타일을 지정할 수 있습니다.
- **이미지 영역 확보.** `MasonryImage`는 `aspect-ratio`로 영역을 확보하고 공유 `IntersectionObserver`로 지연 로딩합니다. 스켈레톤을 표시한 뒤 로드된 이미지를 페이드 인합니다.
- **DOM 가상화 및 `content-visibility`.** 대용량 피드에는 `virtual`(`overscan`, `estimatedItemHeight`)로 `translate3d` 윈도윙을 적용하거나, `contentVisibility`(`contain-intrinsic-size`)로 화면 밖 렌더링을 경량 지연할 수 있습니다.
- **페이지네이션 중복 호출 방지.** `onreachend`에 `loading`과 `hasMore`를 함께 전달해 중복 요청을 차단하고 센티넬에 `aria-busy`를 반영합니다.
- **런타임 의존성 0개.** 컴포넌트에는 Svelte 5가 피어 의존성으로 필요합니다. 코어는 프레임워크 없이 동작합니다.

![기본 CSS Grid에서는 짧은 카드 아래에 빈 공간이 남습니다. JavaScript 폴백은 0 이하의 오프셋을 계산해 열마다 카드를 위로 당깁니다.](./docs/images/packing-flow-ko.svg)

## 진입점

| 가져오기 경로                                   | 내보내는 항목                                                                                      |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `@blueheartsworkshop/svelte-masonry`            | `Masonry`, `MasonryImage`, 모든 코어 API와 타입. `Masonry`는 레이아웃 CSS를 가져옵니다.            |
| `@blueheartsworkshop/svelte-masonry/core`       | 프레임워크 독립형 엔진, 네이티브 지원 감지, 스크롤 위치 보존, 지연 이미지 관찰자, TypeScript 타입. |
| `@blueheartsworkshop/svelte-masonry/styles.css` | 코어와 함께 쓰거나 명시적으로 가져올 수 있는 독립 레이아웃 스타일시트.                             |

## 빠른 시작

```sh
pnpm add @blueheartsworkshop/svelte-masonry
```

### 데이터 기반 렌더링

`items`와 `item` 스니펫을 전달하면 각 항목이 그리드 셀로 감싸집니다. 순서가 바뀔 수 있는 목록에는 안정적인 `key`를 지정합니다.

```svelte
<script lang="ts">
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';

  const cards = [
    { id: 'ridge', title: '능선길', description: '탁 트인 능선을 따라 걷는 코스입니다.' },
    { id: 'forest', title: '숲길', description: '그늘이 많은 코스입니다.' }
  ];
</script>

<Masonry items={cards} key={(card) => card.id} minColumnWidth="14rem" gap="1rem">
  {#snippet item(card)}
    <article>
      <h2>{card.title}</h2>
      <p>{card.description}</p>
    </article>
  {/snippet}
</Masonry>
```

### 자식 스니펫

`Masonry` 내부 마크업은 암시적인 `children` 스니펫으로 전달됩니다. 각각의 직접 HTML 자식 요소가 그리드 아이템이 됩니다.

```svelte
<script>
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';
</script>

<Masonry columns={2} gap="0.75rem">
  <article>능선길</article>
  <article>숲길</article>
</Masonry>
```

### 이미지 즉시 로딩과 지연 로딩

LCP(Largest Contentful Paint) 요소가 될 이미지에는 `eager`와 `fetchpriority="high"`를 지정합니다. 다른 이미지는 `eager`를 생략하면 뷰포트 근처에서 로드됩니다. `width`와 `height`를 함께 지정하거나 `aspectRatio`를 전달하면 로딩 전에 이미지가 차지할 영역을 확보할 수 있습니다.

```svelte
<script>
  import { Masonry, MasonryImage } from '@blueheartsworkshop/svelte-masonry';
</script>

<Masonry minColumnWidth="14rem">
  <MasonryImage
    src="/ridge.jpg"
    alt="바위 능선을 따라 이어진 길"
    width={800}
    height={600}
    eager
    fetchpriority="high"
  />
  <MasonryImage
    src="/forest.jpg"
    alt="숲을 가로지르는 길"
    width={600}
    height={800}
  />
</Masonry>
```

### Vanilla JavaScript

CSS 가져오기를 지원하는 번들러에서 스타일시트를 불러오고 기존 그리드에 엔진을 연결합니다. 그리드를 제거할 때는 `destroy()`를 호출합니다.

```html
<div class="sm-masonry-wrapper">
  <div id="gallery" class="sm-masonry">
    <article>능선길</article>
    <article>숲길</article>
  </div>
</div>
```

```js
import { createMasonry } from "@blueheartsworkshop/svelte-masonry/core";
import "@blueheartsworkshop/svelte-masonry/styles.css";

const engine = createMasonry(document.getElementById("gallery"), {
  onLayout: ({ columnCount, mode }) => console.log(columnCount, mode),
});

function unmountGallery() {
  engine.destroy();
}
```

그리드에 `--masonry-columns` 또는 `--masonry-min-col-width`를 지정해 열을 조절할 수 있습니다. `--masonry-gap`은 두 축의 간격을 설정하며, `--masonry-row-gap`과 `--masonry-col-gap`으로 각 축의 값을 덮어쓸 수 있습니다.

## 문서

Playground는 오른쪽에서 왼쪽으로 배치하는 RTL 레이아웃도 지원합니다. [RTL 스크린샷](./docs/images/playground-rtl.png)

- [API 레퍼런스](./docs/api.ko.md) ([English](./docs/api.md))
- [레이아웃 및 스크롤 동작](./docs/behavior.ko.md) ([English](./docs/behavior.md))
- [비교](./docs/comparison.ko.md) ([English](./docs/comparison.md))
- [커스터마이징](./docs/customizing.ko.md) ([English](./docs/customizing.md))
- [테마](./docs/theming.ko.md) ([English](./docs/theming.md))
- [성능](./docs/performance.ko.md) ([English](./docs/performance.md))
- [Storybook](./docs/storybook.ko.md) ([English](./docs/storybook.md))
- [릴리스](./docs/releasing.ko.md) ([English](./docs/releasing.md))
- [변경 이력](./CHANGELOG.ko.md) ([English](./CHANGELOG.md))

## 개발

Node 22 이상과 `pnpm@12.29.0`을 사용합니다. CI는 Node 22와 24에서 아래 명령을 실행합니다. 로컬에 Chromium 시스템 의존성이 준비되어 있다면 `pnpm exec playwright install chromium`으로 브라우저를 설치합니다. [CI 워크플로](./.github/workflows/ci.yml)

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm check:release
pnpm build
pnpm typecheck
pnpm test:coverage
pnpm check:packages
pnpm build:site
pnpm build-storybook
pnpm exec playwright install --with-deps chromium
pnpm test:e2e
```

| 명령                   | 용도                                                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`             | Playwright에서 사용하는 로컬 Vite 데모를 실행합니다.                                                                    |
| `pnpm lint`            | Biome으로 lint 규칙, 포맷, 가져오기 순서를 검사합니다.                                                                  |
| `pnpm format`          | Biome 포맷을 적용합니다.                                                                                                |
| `pnpm typecheck`       | `svelte-check`와 `tsc --noEmit`을 실행합니다.                                                                           |
| `pnpm test:coverage`   | v8 커버리지 프로바이더로 Vitest를 실행합니다.                                                                           |
| `pnpm test:e2e`        | Chromium 테스트를 실행합니다. `@axe-core/playwright`로 데모의 LTR·RTL 모드에서 WCAG 2.1 A 및 AA 규칙을 자동 검사합니다. |
| `pnpm check:packages`  | 빌드한 라이브러리를 패킹하고 `publint` 엄격 모드, `attw`, 파일 검사로 tarball을 검증합니다.                             |
| `pnpm check:release`   | SemVer 버전, Playground 배지, 두 변경 이력의 버전 제목을 검사합니다.                                                    |
| `pnpm storybook`       | Storybook 11을 `6006` 포트에서 실행합니다.                                                                              |
| `pnpm build-storybook` | Storybook 정적 파일을 `storybook-static/`에 빌드합니다.                                                                 |
| `pnpm build:site`      | GitHub Pages용 Playground를 `site-dist/`에 빌드합니다.                                                                  |

## 라이선스

[MIT](./LICENSE)
