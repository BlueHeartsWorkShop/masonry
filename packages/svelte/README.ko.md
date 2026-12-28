[English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/packages/svelte/README.md) | **한국어**

# @blueheartsworkshop/masonry-svelte

[![npm version](https://img.shields.io/npm/v/%40blueheartsworkshop%2Fmasonry-svelte)](https://www.npmjs.com/package/@blueheartsworkshop/masonry-svelte) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)

CSS Grid Lanes 점진적 향상, 스크롤 위치 보존, DOM 가상화, 지연 이미지 로딩을 지원하는 Svelte 5용 반응형 메이슨리 레이아웃입니다. Runes와 타입이 지정된 snippet으로 RTL, SvelteKit SSR, 데이터 기반 갤러리를 지원합니다.

## 주요 기능

- 네이티브 CSS Grid Lanes 감지 및 JavaScript 레이아웃 폴백.
- 레이아웃이 바뀌어도 화면에 보이는 스크롤 기준점을 안정적으로 유지.
- 키가 지정된 snippet으로 타입 아이템 컬렉션을 가상화.
- `MasonryImage`를 통한 지연 이미지 로딩.
- RTL, 리사이즈 추적, 끝 도달(reach-end) 콜백.
- SvelteKit 라우트에서 안전한 SSR 컴포넌트 설정.

## 설치

```sh
pnpm add @blueheartsworkshop/masonry-svelte
# or
npm i @blueheartsworkshop/masonry-svelte
```

Peer dependency: Svelte 5. **스타일:** `Masonry`와 `MasonryImage`가 자동으로 import하므로 별도의 CSS import가 필요 없습니다.

## 빠른 시작

```svelte
<script lang="ts">
  import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-svelte";

  type Photo = { id: string; src: string; alt: string; width: number; height: number };
  let photos: Photo[] = $state([
    { id: "coast", src: "/coast.jpg", alt: "Rocky coast", width: 1200, height: 800 },
    { id: "forest", src: "/forest.jpg", alt: "Forest trail", width: 900, height: 1200 },
  ]);
</script>

<Masonry items={photos} key={(photo) => photo.id} minColumnWidth="240px" gap="16px">
  {#snippet item(photo: Photo)}
    <MasonryImage src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} />
  {/snippet}
</Masonry>
```

## API

### `Masonry<T>` props 및 snippet

| 이름                                         | 타입                                                    | 기본값 / 용도                                      |
| -------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------- |
| `items`                                      | `T[]`                                                   | 가상 렌더링용 데이터 소스.                         |
| `key`                                        | `(item: T, index: number) => string \| number`          | 안정적인 아이템 키.                                |
| `item` snippet                               | `Snippet<[T, number]>`                                  | 각 데이터 아이템을 렌더링. `virtual` 사용 시 필요. |
| `children` snippet                           | `Snippet`                                               | 직접 전달하는 자식 콘텐츠.                         |
| `columns`, `minColumnWidth`                  | `number`, `string`                                      | 트랙 수 또는 반응형 최소 너비.                     |
| `gap`, `rowGap`, `columnGap`                 | `string`                                                | 그리드 간격.                                       |
| `native`                                     | `"auto" \| "force" \| "off"`                            | `"auto"` 네이티브 향상 모드.                       |
| `preserveScroll`, `scrollContainer`          | `"anchor" \| "none"`, `HTMLElement \| Window \| null`   | `"anchor"`; 스크롤 루트.                           |
| `dir`, `observeItemResize`                   | `"ltr" \| "rtl" \| "auto"`, `boolean`                   | 방향 및 리사이즈 추적.                             |
| `virtual`, `overscan`, `estimatedItemHeight` | `boolean`, `number`, `number`                           | `false`, `300`, `280`.                             |
| `contentVisibility`, `intrinsicSize`         | `boolean \| "auto"`, `string`                           | 선택적 오프스크린 렌더링 최적화.                   |
| `loading`, `hasMore`, `reachEndMargin`       | `boolean`, `boolean`, `string`                          | 무한 스크롤 상태와 임계값.                         |
| `sentinel` snippet                           | `Snippet`                                               | 사용자 정의 끝 도달 마커.                          |
| `onlayout`, `onreachend`                     | `(metrics: MasonryLayoutMetrics) => void`, `() => void` | 레이아웃 및 끝 도달 콜백.                          |

### `MasonryImage`

| Prop                                   | 타입                                             | 기본값 / 용도                                                |
| -------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------ |
| `src`, `alt`                           | `string`                                         | 필수 이미지 소스와 대체 텍스트.                              |
| `width`, `height`, `aspectRatio`       | `number`, `number`, `string`                     | 이미지 공간을 미리 확보.                                     |
| `eager`, `fetchpriority`, `rootMargin` | `boolean`, `"high" \| "low" \| "auto"`, `string` | 즉시 로드, fetch 우선순위, 지연 로드 임계값 (`"200px 0px"`). |
| `sizes`, `srcset`, `class`             | `string`                                         | 반응형 소스와 래퍼 클래스.                                   |
| `onload`, `onerror`                    | `() => void`                                     | 이미지 로드 완료 콜백.                                       |

## 링크

- [인터랙티브 플레이그라운드](https://blueheartsworkshop.github.io/masonry/) · [API 문서](https://blueheartsworkshop.github.io/masonry/docs/api/) · [문제 해결](https://blueheartsworkshop.github.io/masonry/docs/troubleshooting/) · [Storybook](https://blueheartsworkshop.github.io/masonry/storybook/)
- 관련 패키지: [Core](https://www.npmjs.com/package/@blueheartsworkshop/masonry) · [React](https://www.npmjs.com/package/@blueheartsworkshop/masonry-react) · [Vue](https://www.npmjs.com/package/@blueheartsworkshop/masonry-vue) · [Web Components](https://www.npmjs.com/package/@blueheartsworkshop/masonry-wc)
- [모노레포](https://github.com/BlueHeartsWorkShop/masonry)
