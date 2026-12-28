[English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/packages/react/README.md) | **한국어**

# @blueheartsworkshop/masonry-react

[![npm version](https://img.shields.io/npm/v/%40blueheartsworkshop%2Fmasonry-react)](https://www.npmjs.com/package/@blueheartsworkshop/masonry-react) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)

CSS Grid Lanes 점진적 향상, 스크롤 위치 보존, DOM 가상화, 지연 이미지 로딩을 지원하는 React 18/19용 반응형 메이슨리 레이아웃입니다. TypeScript props로 RTL, SSR 안전 렌더링, 자식 요소 또는 타입이 지정된 아이템 데이터 기반 갤러리를 지원합니다.

## 주요 기능

- 네이티브 CSS Grid Lanes 감지 및 JavaScript 레이아웃 폴백.
- 아이템 높이가 바뀌어도 화면에 보이는 스크롤 기준점을 안정적으로 유지.
- `items`와 `renderItem`으로 대규모 타입 컬렉션을 가상화.
- `MasonryImage`로 뷰포트 근처에서 이미지를 로드.
- RTL 지원, 리사이즈 관찰, 끝 도달(reach-end) 콜백.
- 마운트 이후 브라우저 옵저버를 시작하는 SSR 호환 마크업.

## 설치

```sh
pnpm add @blueheartsworkshop/masonry-react
# or
npm i @blueheartsworkshop/masonry-react
```

Peer dependency: React 18 또는 19 (`react`, `react-dom`). **스타일:** `Masonry`와 `MasonryImage`가 자동으로 import하므로 별도의 CSS import가 필요 없습니다.

## 빠른 시작

```tsx
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-react";

type Photo = { id: string; src: string; alt: string; width: number; height: number };
const photos: Photo[] = [
  { id: "coast", src: "/coast.jpg", alt: "Rocky coast", width: 1200, height: 800 },
  { id: "forest", src: "/forest.jpg", alt: "Forest trail", width: 900, height: 1200 },
];

export function Gallery() {
  return (
    <Masonry<Photo> items={photos} getKey={(photo) => photo.id} minColumnWidth="240px" gap="16px">
      {photos.map((photo) => (
        <MasonryImage key={photo.id} {...photo} />
      ))}
    </Masonry>
  );
}
```

가상 렌더링을 사용하려면 `items`, `getKey`, `renderItem`을 제공하세요. 위의 자식 요소 모드는 전달된 children을 그대로 렌더링합니다.

## API

### `Masonry<T>` props

| Prop                                                                   | 타입                                                        | 기본값 / 용도                         |
| ---------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------- |
| `children`                                                             | `React.ReactNode`                                           | 직접 전달하는 자식 아이템.            |
| `items`                                                                | `readonly T[]`                                              | 가상 렌더링용 데이터 소스.            |
| `getKey`                                                               | `(item: T, index: number) => string \| number`              | 안정적인 아이템 키.                   |
| `renderItem`                                                           | `(item: T, index: number) => React.ReactNode`               | 가상화 시 `items`와 함께 필수.        |
| `columns`, `minColumnWidth`                                            | `number`, `string`                                          | 명시적 트랙 수 또는 반응형 최소 너비. |
| `gap`, `rowGap`, `columnGap`                                           | `string`                                                    | 그리드 간격.                          |
| `native`                                                               | `"auto" \| "force" \| "off"`                                | `"auto"` 네이티브 향상 모드.          |
| `preserveScroll`                                                       | `"anchor" \| "none"`                                        | `"anchor"`.                           |
| `scrollContainer`, `dir`                                               | `HTMLElement \| Window \| null`, `"ltr" \| "rtl" \| "auto"` | 스크롤 루트와 방향.                   |
| `virtual`, `overscan`, `estimatedItemHeight`                           | `boolean`, `number`, `number`                               | `false`, `300`, `280`.                |
| `onLayout`, `onReachEnd`                                               | `(metrics: MasonryLayoutMetrics) => void`, `() => void`     | 레이아웃 및 무한 스크롤 콜백.         |
| `loading`, `hasMore`, `reachEndMargin`, `sentinel`                     | `boolean`, `boolean`, `string`, `React.ReactNode`           | 끝 도달 상태와 센티널.                |
| `contentVisibility`, `intrinsicSize`, `observeItemResize`, `className` | `boolean \| "auto"`, `string`, `boolean`, `string`          | 렌더링, 관찰, 래퍼 옵션.              |
| `ref`                                                                  | `MasonryHandle`                                             | `relayout()`을 노출합니다.            |

### `MasonryImage` props

| Prop                                   | 타입                                             | 기본값 / 용도                                                |
| -------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------ |
| `src`, `alt`                           | `string`                                         | 필수 이미지 소스와 대체 텍스트.                              |
| `width`, `height`, `aspectRatio`       | `number`, `number`, `string`                     | 이미지 공간을 미리 확보.                                     |
| `eager`, `fetchPriority`, `rootMargin` | `boolean`, `"high" \| "low" \| "auto"`, `string` | 즉시 로드, fetch 우선순위, 지연 로드 임계값 (`"200px 0px"`). |
| `sizes`, `srcSet`, `className`         | `string`, `string`, `string`                     | 반응형 소스와 래퍼 클래스.                                   |
| `onLoad`, `onError`                    | `() => void`                                     | 이미지 로드 완료 콜백.                                       |

## 링크

- [인터랙티브 플레이그라운드](https://blueheartsworkshop.github.io/masonry/) · [API 문서](https://blueheartsworkshop.github.io/masonry/docs/api/) · [문제 해결](https://blueheartsworkshop.github.io/masonry/docs/troubleshooting/) · [Storybook](https://blueheartsworkshop.github.io/masonry/storybook/)
- 관련 패키지: [Core](https://www.npmjs.com/package/@blueheartsworkshop/masonry) · [Vue](https://www.npmjs.com/package/@blueheartsworkshop/masonry-vue) · [Svelte](https://www.npmjs.com/package/@blueheartsworkshop/masonry-svelte) · [Web Components](https://www.npmjs.com/package/@blueheartsworkshop/masonry-wc)
- [모노레포](https://github.com/BlueHeartsWorkShop/masonry)
