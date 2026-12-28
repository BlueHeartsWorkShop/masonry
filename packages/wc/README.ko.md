[English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/packages/wc/README.md) | **한국어**

# @blueheartsworkshop/masonry-wc

[![npm version](https://img.shields.io/npm/v/%40blueheartsworkshop%2Fmasonry-wc)](https://www.npmjs.com/package/@blueheartsworkshop/masonry-wc) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)

CSS Grid Lanes 점진적 향상, 스크롤 위치 보존, DOM 가상화, 지연 이미지 로딩을 지원하는 프레임워크 독립형 반응형 메이슨리 Web Components입니다. SSR로 렌더링된 HTML이나 어떤 클라이언트 프레임워크에서든 `<bh-masonry>`를 사용할 수 있으며, RTL과 TypeScript를 지원합니다.

## 주요 기능

- 네이티브 CSS Grid Lanes 감지 및 JavaScript 레이아웃 폴백.
- 업데이트 중에도 화면에 보이는 콘텐츠 주변의 스크롤 위치를 보존.
- 렌더 콜백으로 타입이 지정된 아이템 데이터를 가상화.
- `<bh-masonry-image>`로 뷰포트 근처에서 이미지를 로드.
- RTL, 리사이즈 관찰, 끝 도달(reach-end) 이벤트.
- SSR 안전 모듈 import 및 커스텀 엘리먼트 자동 등록.

## 설치

```sh
pnpm add @blueheartsworkshop/masonry-wc
# or
npm i @blueheartsworkshop/masonry-wc
```

**스타일:** 패키지 진입점을 import하면 자동으로 import되므로 별도의 CSS import가 필요 없습니다. 패키지는 두 커스텀 엘리먼트를 자동으로 등록하며, 명시적으로 다시 등록하려면 `registerMasonryElements()`를 export합니다.

## 빠른 시작

```ts
import "@blueheartsworkshop/masonry-wc";
import type { BhMasonryElement } from "@blueheartsworkshop/masonry-wc";

interface Photo {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}

const gallery = document.querySelector<BhMasonryElement<Photo>>("bh-masonry");
if (!gallery) throw new Error("Gallery element not found");

gallery.items = [
  { id: "coast", src: "/coast.jpg", alt: "Rocky coast", width: 1200, height: 800 },
  { id: "forest", src: "/forest.jpg", alt: "Forest trail", width: 900, height: 1200 },
];
gallery.keyFn = (photo) => photo.id;
gallery.renderItem = (photo) => {
  const image = document.createElement("bh-masonry-image");
  image.setAttribute("src", photo.src);
  image.setAttribute("alt", photo.alt);
  image.setAttribute("width", String(photo.width));
  image.setAttribute("height", String(photo.height));
  return image;
};
gallery.setAttribute("virtual", "");
gallery.setAttribute("min-column-width", "240px");
gallery.setAttribute("gap", "16px");
```

외부 요인으로 지오메트리가 바뀐 뒤에는 `gallery.relayout()`을 호출하세요. `virtual`을 쓰지 않으면 자식 노드가 그대로 레이아웃됩니다.

## API

### `<bh-masonry>` attribute 및 property

| 이름                                               | 타입                                                                       | 기본값 / 용도                                               |
| -------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `columns`                                          | number attribute                                                           | 명시적 컬럼 수.                                             |
| `min-column-width`, `gap`, `row-gap`, `column-gap` | string attributes                                                          | 반응형 트랙 최소 너비와 간격.                               |
| `native`                                           | `"auto" \| "force" \| "off"` attribute                                     | `"auto"` 향상 모드.                                         |
| `preserve-scroll`                                  | `"anchor" \| "none"` attribute                                             | `"anchor"`.                                                 |
| `scrollContainer`                                  | `HTMLElement \| Window \| null` property                                   | 사용자 정의 스크롤 루트.                                    |
| `dir`, `observe-item-resize`                       | `"ltr" \| "rtl" \| "auto"`, boolean attribute                              | 방향 및 리사이즈 추적.                                      |
| `virtual`, `overscan`, `estimated-item-height`     | boolean, number, number attributes                                         | 가상 윈도우 제어 (`300`, `280`).                            |
| `items`                                            | `readonly T[]` property                                                    | 가상 렌더링용 데이터.                                       |
| `keyFn`                                            | `(item: T, index: number) => string \| number` property                    | 안정적인 아이템 키.                                         |
| `renderItem`                                       | `(item: T, index: number) => Node \| string \| null \| undefined` property | 각 가상 아이템을 생성.                                      |
| `loading`, `has-more`, `reach-end-margin`          | boolean, boolean, string attributes                                        | 무한 스크롤 상태와 임계값.                                  |
| `relayout()`                                       | method                                                                     | 지오메트리를 다시 읽고 레이아웃을 갱신.                     |
| `masonry-layout`                                   | bubbling, composed event; `detail: MasonryLayoutMetrics`                   | 레이아웃 메트릭 갱신 후 발생.                               |
| `masonry-reachend`                                 | bubbling, composed event                                                   | 센티널이 범위에 들어오고 `has-more`가 활성화되었을 때 발생. |

### `<bh-masonry-image>` attribute

| Attribute                               | 타입                                         | 기본값 / 용도                                                |
| --------------------------------------- | -------------------------------------------- | ------------------------------------------------------------ |
| `src`, `alt`                            | string                                       | 이미지 소스와 대체 텍스트.                                   |
| `width`, `height`, `aspect-ratio`       | number, number, string                       | 이미지 공간을 미리 확보.                                     |
| `eager`, `fetchpriority`, `root-margin` | boolean, `"high" \| "low" \| "auto"`, string | 즉시 로드, fetch 우선순위, 지연 로드 임계값 (`"200px 0px"`). |
| `sizes`, `srcset`                       | string                                       | 반응형 이미지 힌트.                                          |
| `image-load`, `image-error`             | bubbling, composed events                    | 이미지 로드 완료 이벤트.                                     |

## 링크

- [인터랙티브 플레이그라운드](https://blueheartsworkshop.github.io/masonry/) · [API 문서](https://blueheartsworkshop.github.io/masonry/docs/api/) · [문제 해결](https://blueheartsworkshop.github.io/masonry/docs/troubleshooting/) · [Storybook](https://blueheartsworkshop.github.io/masonry/storybook/)
- 관련 패키지: [Core](https://www.npmjs.com/package/@blueheartsworkshop/masonry) · [React](https://www.npmjs.com/package/@blueheartsworkshop/masonry-react) · [Vue](https://www.npmjs.com/package/@blueheartsworkshop/masonry-vue) · [Svelte](https://www.npmjs.com/package/@blueheartsworkshop/masonry-svelte)
- [모노레포](https://github.com/BlueHeartsWorkShop/masonry)
