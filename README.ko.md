# @blueheartsworkshop/masonry

[![CI](https://github.com/BlueHeartsWorkShop/masonry/actions/workflows/ci.yml/badge.svg)](https://github.com/BlueHeartsWorkShop/masonry/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/masonry/blob/main/LICENSE)
![Frameworks](https://img.shields.io/badge/React%20%C2%B7%20Vue%203%20%C2%B7%20Svelte%205%20%C2%B7%20WC-18181b)
![Zero Runtime Deps](https://img.shields.io/badge/runtime%20dependencies-0-0d9488)

[English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/README.md)

**React 18/19**, **Vue 3**, **Svelte 5**, **Web Components**, **Vanilla JS**를 모두 지원하는 반응형 멀티 프레임워크 masonry 레이아웃 라이브러리입니다. 스크롤 위치 보존, 네이티브 CSS Grid Lanes 점진적 향상, DOM 가상화, 이미지 지연 로딩을 제공합니다.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/BlueHeartsWorkShop/masonry/main/docs/images/playground-ko-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/BlueHeartsWorkShop/masonry/main/docs/images/playground-ko-light.png">
  <img src="https://raw.githubusercontent.com/BlueHeartsWorkShop/masonry/main/docs/images/playground-ko-light.png" alt="레이아웃 설정과 카드 그리드를 보여 주는 한국어 Playground">
</picture>

[인터랙티브 Playground](https://blueheartsworkshop.github.io/masonry/) · [Storybook 11](https://blueheartsworkshop.github.io/masonry/storybook/)

- **1패스 배치.** CSS Grid가 DOM 순서대로 카드를 배치합니다. JavaScript 폴백은 `margin-block-start`로 세로 빈 공간을 줄이며, 논리 속성을 사용해 RTL을 지원합니다.
- **스크롤 위치 보존.** JavaScript 배치 중 화면에 보이는 기준 카드의 이동량만큼 창 또는 요소 스크롤 컨테이너의 위치를 보정합니다.
- **점진적 향상.** `native="auto"`는 CSS Grid Lanes, CSS Masonry, JavaScript 배치 순으로 선택합니다.
- **멀티 프레임워크 동등성 & SSR.** React, Vue 3, Svelte 5, Web Components 어댑터가 단일 프레임워크 독립 코어와 스타일시트를 공유합니다. 브라우저 관찰자는 마운트 후에만 시작됩니다.
- **컨테이너 쿼리.** `@container masonry`로 갤러리의 인라인 크기에 따라 카드 스타일을 지정할 수 있습니다.
- **이미지 영역 확보.** `MasonryImage` / `<bh-masonry-image>`는 `aspect-ratio`로 영역을 확보하고 공유 `IntersectionObserver`로 지연 로딩합니다. 스켈레톤을 표시한 뒤 로드된 이미지를 페이드 인합니다.
- **DOM 가상화 및 `content-visibility`.** 대용량 피드에는 `virtual`(`overscan`, `estimatedItemHeight`)로 `translate3d` 윈도윙을 적용하거나, `contentVisibility`(`contain-intrinsic-size`)로 화면 밖 렌더링을 경량 지연할 수 있습니다.
- **페이지네이션 중복 호출 방지.** `onReachEnd` / `@reachend` / `onreachend` / `masonry-reachend`에 `loading`과 `hasMore`를 함께 전달해 중복 요청을 차단하고 센티넬에 `aria-busy`를 반영합니다.
- **런타임 의존성 0개.** 각 프레임워크 패키지는 해당 프레임워크만 피어 의존성으로 요구하며, 코어와 Web Components 패키지는 외부 의존성이 없습니다.

![기본 CSS Grid에서는 짧은 카드 아래에 빈 공간이 남습니다. JavaScript 폴백은 0 이하의 오프셋을 계산해 열마다 카드를 위로 당깁니다.](https://raw.githubusercontent.com/BlueHeartsWorkShop/masonry/main/docs/images/packing-flow-ko.svg)

## 패키지 구성

| 패키지                               | 대상              | 내보내는 항목                                                                                                                                  |
| ------------------------------------ | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `@blueheartsworkshop/masonry`        | 코어 / Vanilla JS | `createMasonry`, `MasonryEngine`, `VirtualMasonryController`, `ScrollPreserver`, `observeLazyImage`, DOM 헬퍼, TypeScript 타입, `./styles.css` |
| `@blueheartsworkshop/masonry-react`  | React 18 / 19     | `Masonry`, `MasonryImage`, 코어 전체 re-export, `./styles.css`                                                                                 |
| `@blueheartsworkshop/masonry-vue`    | Vue 3.5+          | `Masonry`, `MasonryImage`, 코어 전체 re-export, `./styles.css`                                                                                 |
| `@blueheartsworkshop/masonry-svelte` | Svelte 5          | `Masonry`, `MasonryImage`, 코어 전체 re-export, `./styles.css`                                                                                 |
| `@blueheartsworkshop/masonry-wc`     | Web Components    | `<bh-masonry>`, `<bh-masonry-image>`, `registerMasonryElements`, 코어 전체 re-export, `./styles.css`                                           |

## 빠른 시작

### React

```sh
pnpm add @blueheartsworkshop/masonry-react
```

```tsx
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-react";

export function Gallery({
  items,
}: {
  items: { id: string; src: string; alt: string; width: number; height: number }[];
}) {
  return (
    <Masonry
      items={items}
      getKey={(item) => item.id}
      minColumnWidth="14rem"
      gap="1rem"
      renderItem={(item) => <MasonryImage src={item.src} alt={item.alt} width={item.width} height={item.height} />}
    />
  );
}
```

### Vue 3

```sh
pnpm add @blueheartsworkshop/masonry-vue
```

```vue
<script setup lang="ts">
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-vue";
defineProps<{ items: { id: string; src: string; alt: string; width: number; height: number }[] }>();
</script>

<template>
  <Masonry :items="items" :item-key="(item) => item.id" min-column-width="14rem" gap="1rem">
    <template #item="{ item }">
      <MasonryImage :src="item.src" :alt="item.alt" :width="item.width" :height="item.height" />
    </template>
  </Masonry>
</template>
```

### Svelte 5

```sh
pnpm add @blueheartsworkshop/masonry-svelte
```

```svelte
<script lang="ts">
  import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-svelte";
  let { items } = $props();
</script>

<Masonry {items} key={(item) => item.id} minColumnWidth="14rem" gap="1rem">
  {#snippet item(card)}
    <MasonryImage src={card.src} alt={card.alt} width={card.width} height={card.height} />
  {/snippet}
</Masonry>
```

### Web Components

```sh
pnpm add @blueheartsworkshop/masonry-wc
```

```html
<script type="module">
  import "@blueheartsworkshop/masonry-wc";
  import "@blueheartsworkshop/masonry-wc/styles.css";
</script>

<bh-masonry min-column-width="14rem" gap="1rem">
  <article>능선길</article>
  <article>숲길</article>
</bh-masonry>
```

### Vanilla JavaScript (코어)

```sh
pnpm add @blueheartsworkshop/masonry
```

```html
<div class="bh-masonry-wrapper">
  <div id="gallery" class="bh-masonry">
    <article>능선길</article>
    <article>숲길</article>
  </div>
</div>
```

```js
import { createMasonry } from "@blueheartsworkshop/masonry";
import "@blueheartsworkshop/masonry/styles.css";

const engine = createMasonry(document.getElementById("gallery"), {
  onLayout: ({ columnCount, mode }) => console.log(columnCount, mode),
});

// 언마운트 시 engine.destroy() 호출
```

그리드에 `--masonry-columns` 또는 `--masonry-min-col-width`를 지정해 열을 조절할 수 있습니다. `--masonry-gap`은 두 축의 간격을 설정하며, `--masonry-row-gap`과 `--masonry-col-gap`으로 각 축의 값을 덮어쓸 수 있습니다.

## 문서

Playground는 오른쪽에서 왼쪽으로 배치하는 RTL 레이아웃도 지원합니다. [RTL 스크린샷](https://raw.githubusercontent.com/BlueHeartsWorkShop/masonry/main/docs/images/playground-rtl.png)

- [API 레퍼런스](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/api.ko.md) ([English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/api.md))
- [레이아웃 및 스크롤 동작](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/behavior.ko.md) ([English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/behavior.md))
- [비교](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/comparison.ko.md) ([English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/comparison.md))
- [커스터마이징](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/customizing.ko.md) ([English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/customizing.md))
- [테마](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/theming.ko.md) ([English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/theming.md))
- [성능](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/performance.ko.md) ([English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/performance.md))
- [Storybook](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/storybook.ko.md) ([English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/storybook.md))
- [트러블슈팅](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/troubleshooting.ko.md) ([English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/troubleshooting.md))
- [릴리스](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/releasing.ko.md) ([English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/docs/releasing.md))
- [변경 이력](https://github.com/BlueHeartsWorkShop/masonry/blob/main/CHANGELOG.ko.md) ([English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/CHANGELOG.md))

## 개발

Node 22 이상과 `pnpm@12.29.0`을 사용합니다. CI는 Node 22와 24에서 아래 명령을 실행합니다. [CI 워크플로](https://github.com/BlueHeartsWorkShop/masonry/blob/main/.github/workflows/ci.yml)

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

## 엔지니어링 노트

설계 배경과 핵심 아키텍처 트레이드오프는 기술 블로그에서 자세히 다룹니다:

- [핀터레스트 격자에서 빈틈을 메워도 보던 사진은 제자리에](https://blueheartsworkshop.github.io/notes/masonry-layout-engine.html)

## 라이선스

[MIT](https://github.com/BlueHeartsWorkShop/masonry/blob/main/LICENSE)
