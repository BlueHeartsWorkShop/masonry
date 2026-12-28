[English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/packages/vue/README.md) | **한국어**

# @blueheartsworkshop/masonry-vue

[![npm version](https://img.shields.io/npm/v/%40blueheartsworkshop%2Fmasonry-vue)](https://www.npmjs.com/package/@blueheartsworkshop/masonry-vue) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)

CSS Grid Lanes 점진적 향상, 스크롤 위치 보존, DOM 가상화, 지연 이미지 로딩을 지원하는 Vue 3.5+용 반응형 메이슨리 레이아웃입니다. 타입이 지정된 props와 slot으로 RTL 갤러리, Nuxt SSR, 대용량 데이터셋을 지원합니다.

## 주요 기능

- 네이티브 CSS Grid Lanes 감지 및 JavaScript 레이아웃 폴백.
- 레이아웃이 바뀌어도 화면에 보이는 스크롤 기준점을 유지.
- 타입이 지정된 `item` slot으로 아이템 배열을 가상화.
- `MasonryImage` 컴포넌트를 통한 지연 이미지 로딩.
- RTL, 리사이즈 관찰, 끝 도달(reach-end) 이벤트 지원.
- SSR 안전 설정. 브라우저 옵저버는 마운트 이후에 연결됩니다.

## 설치

```sh
pnpm add @blueheartsworkshop/masonry-vue
# or
npm i @blueheartsworkshop/masonry-vue
```

Peer dependency: Vue 3.5+. **스타일:** `Masonry`와 `MasonryImage`가 자동으로 import하므로 별도의 CSS import가 필요 없습니다.

## 빠른 시작

```vue
<script setup lang="ts">
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-vue";

interface Photo {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}

const photos: Photo[] = [
  { id: "coast", src: "/coast.jpg", alt: "Rocky coast", width: 1200, height: 800 },
  { id: "forest", src: "/forest.jpg", alt: "Forest trail", width: 900, height: 1200 },
];
</script>

<template>
  <Masonry :items="photos" :item-key="(photo: Photo) => photo.id" min-column-width="240px" gap="16px">
    <template #item="{ item }">
      <MasonryImage :src="item.src" :alt="item.alt" :width="item.width" :height="item.height" />
    </template>
  </Masonry>
</template>
```

## API

### `Masonry` props, slot, 이벤트

| 이름                                         | 타입                                                    | 기본값 / 용도                                    |
| -------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| `items`                                      | `readonly unknown[]`                                    | `item` slot에 전달할 아이템 데이터.              |
| `itemKey`                                    | `(item: unknown, index: number) => string \| number`    | 가상 아이템의 안정적인 키.                       |
| `#item`                                      | `{ item: unknown; index: number }`                      | 각 데이터 아이템을 렌더링.                       |
| `#default`                                   | —                                                       | 아이템 데이터를 쓰지 않을 때의 직접 자식 콘텐츠. |
| `#sentinel`                                  | —                                                       | 사용자 정의 끝 도달 마커.                        |
| `columns`, `minColumnWidth`                  | `number`, `string`                                      | 트랙 수 또는 반응형 최소 너비.                   |
| `gap`, `rowGap`, `columnGap`                 | `string`                                                | 그리드 간격.                                     |
| `native`                                     | `"auto" \| "force" \| "off"`                            | `"auto"` 네이티브 향상 모드.                     |
| `preserveScroll`, `scrollContainer`          | `"anchor" \| "none"`, `HTMLElement \| Window \| null`   | `"anchor"`; 스크롤 루트.                         |
| `dir`, `observeItemResize`                   | `"ltr" \| "rtl" \| "auto"`, `boolean`                   | 방향 및 리사이즈 추적.                           |
| `virtual`, `overscan`, `estimatedItemHeight` | `boolean`, `number`, `number`                           | `false`, `300`, `280`.                           |
| `contentVisibility`, `intrinsicSize`         | `boolean \| "auto"`, `string`                           | 선택적 오프스크린 렌더링 최적화.                 |
| `loading`, `hasMore`, `reachEndMargin`       | `boolean`, `boolean`, `string`                          | 무한 스크롤 상태와 임계값.                       |
| `@layout`, `@reachend`                       | `(metrics: MasonryLayoutMetrics) => void`, `() => void` | 레이아웃 및 끝 도달 이벤트.                      |

### `MasonryImage`

| Prop / 이벤트                          | 타입                                             | 기본값 / 용도                                                |
| -------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------ |
| `src`, `alt`                           | `string`                                         | 필수 이미지 소스와 대체 텍스트.                              |
| `width`, `height`, `aspectRatio`       | `number`, `number`, `string`                     | 이미지 공간을 미리 확보.                                     |
| `eager`, `fetchpriority`, `rootMargin` | `boolean`, `"high" \| "low" \| "auto"`, `string` | 즉시 로드, fetch 우선순위, 지연 로드 임계값 (`"200px 0px"`). |
| `sizes`, `srcset`                      | `string`                                         | 반응형 이미지 소스 힌트.                                     |
| `@load`, `@error`                      | `() => void`                                     | 이미지 로드 완료 이벤트.                                     |

## 링크

- [인터랙티브 플레이그라운드](https://blueheartsworkshop.github.io/masonry/) · [API 문서](https://blueheartsworkshop.github.io/masonry/docs/api/) · [문제 해결](https://blueheartsworkshop.github.io/masonry/docs/troubleshooting/) · [Storybook](https://blueheartsworkshop.github.io/masonry/storybook/)
- 관련 패키지: [Core](https://www.npmjs.com/package/@blueheartsworkshop/masonry) · [React](https://www.npmjs.com/package/@blueheartsworkshop/masonry-react) · [Svelte](https://www.npmjs.com/package/@blueheartsworkshop/masonry-svelte) · [Web Components](https://www.npmjs.com/package/@blueheartsworkshop/masonry-wc)
- [모노레포](https://github.com/BlueHeartsWorkShop/masonry)
