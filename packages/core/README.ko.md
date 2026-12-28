[English](https://github.com/BlueHeartsWorkShop/masonry/blob/main/packages/core/README.md) | **한국어**

# @blueheartsworkshop/masonry

[![npm version](https://img.shields.io/npm/v/%40blueheartsworkshop%2Fmasonry)](https://www.npmjs.com/package/@blueheartsworkshop/masonry) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-ready-blue.svg)](https://www.typescriptlang.org/)

CSS Grid Lanes 점진적 향상, 스크롤 위치 보존, DOM 가상화, 지연 이미지 로딩을 지원하는 프레임워크 독립형 반응형 메이슨리 레이아웃 엔진입니다. RTL, SSR 안전 import, 런타임 의존성 없는 순수 DOM 연동을 지원합니다.

## 주요 기능

- 네이티브 CSS Grid Lanes 감지 및 JavaScript 레이아웃 폴백.
- 아이템 크기나 레이아웃이 바뀌어도 화면에 보이는 스크롤 기준점을 유지.
- 가상 윈도우 계산 및 측정된 아이템 높이 추적.
- 지연 이미지 활성화를 위한 IntersectionObserver 헬퍼.
- 논리적 CSS 속성과 RTL을 고려한 가상 레이아웃.
- 명시적인 엔진 정리(cleanup)를 갖춘 리사이즈·뮤테이션 옵저버.

## 설치

```sh
pnpm add @blueheartsworkshop/masonry
# or
npm i @blueheartsworkshop/masonry
```

**스타일:** 수동 import가 필요합니다. 애플리케이션 진입점에서 `@blueheartsworkshop/masonry/styles.css`를 한 번 import하세요.

## 빠른 시작

```ts
import { createMasonry, type MasonryOptions } from "@blueheartsworkshop/masonry";
import "@blueheartsworkshop/masonry/styles.css";

const container = document.querySelector<HTMLElement>("#gallery");
if (!container) throw new Error("Gallery element not found");

const options: MasonryOptions = {
  native: "auto",
  preserveScroll: "anchor",
  onLayout: ({ columnCount, itemCount, mode }) => {
    console.info(`${itemCount} items in ${columnCount} columns (${mode})`);
  },
};

const masonry = createMasonry(container, options);
// Call after application-driven updates when observeMutations is disabled.
masonry.refresh();
// Call when the gallery is removed.
// masonry.destroy();
```

## API

| Export                                                                | 용도                                                                                                                |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `createMasonry(container, options?)`                                  | 기존 요소에 대한 `MasonryEngine`을 생성합니다.                                                                      |
| `MasonryEngine`                                                       | `layout()`, `scheduleLayout()`, `refresh()`, `destroy()`, `getMetrics()`.                                           |
| `MasonryOptions`                                                      | `native`, `preserveScroll`, `scrollContainer`, `itemSelector`, `observeMutations`, `observeItemResize`, `onLayout`. |
| `MasonryLayoutMetrics`                                                | `columnCount`, `itemCount`, `mode` (`native`, `js`, `virtual`), 선택적 `renderedCount` 및 `totalHeight`.            |
| `computeMasonryOffsets(heights, colCount, rowGap)`                    | 측정된 DOM 아이템 높이를 바탕으로 세로 오프셋을 계산합니다.                                                         |
| `VirtualMasonryController`                                            | 측정된 높이를 추적하고 가상 가시 윈도우를 계산합니다.                                                               |
| `computeVirtualLayout`, `sliceVirtualWindow`, `resolveColumnGeometry` | 저수준 가상 레이아웃 헬퍼.                                                                                          |
| `observeLazyImage(element, onEnter, options?)`                        | 요소가 설정된 뷰포트에 진입할 때까지 관찰합니다.                                                                    |
| `detectNativeMasonry()`, `shouldUseNativeMasonry(mode?)`              | 네이티브 메이슨리 지원 여부와 모드 선택을 확인합니다.                                                               |
| `ScrollPreserver`, `MasonryOptions`, `VirtualMasonryOptions`          | 패키지 루트에서 export되는 스크롤 및 레이아웃 타입.                                                                 |

### `MasonryOptions` 기본값

| 옵션                                     | 타입                                      | 기본값         |
| ---------------------------------------- | ----------------------------------------- | -------------- |
| `native`                                 | `"auto" \| "force" \| "off"`              | `"auto"`       |
| `preserveScroll`                         | `"anchor" \| "none"`                      | `"anchor"`     |
| `scrollContainer`                        | `HTMLElement \| Window \| null`           | `window`       |
| `itemSelector`                           | `string`                                  | `":scope > *"` |
| `observeMutations` / `observeItemResize` | `boolean`                                 | `true`         |
| `onLayout`                               | `(metrics: MasonryLayoutMetrics) => void` | —              |

## 링크

- [인터랙티브 플레이그라운드](https://blueheartsworkshop.github.io/masonry/) · [API 문서](https://blueheartsworkshop.github.io/masonry/docs/api/) · [문제 해결](https://blueheartsworkshop.github.io/masonry/docs/troubleshooting/) · [Storybook](https://blueheartsworkshop.github.io/masonry/storybook/)
- 관련 패키지: [React](https://www.npmjs.com/package/@blueheartsworkshop/masonry-react) · [Vue](https://www.npmjs.com/package/@blueheartsworkshop/masonry-vue) · [Svelte](https://www.npmjs.com/package/@blueheartsworkshop/masonry-svelte) · [Web Components](https://www.npmjs.com/package/@blueheartsworkshop/masonry-wc)
- [모노레포](https://github.com/BlueHeartsWorkShop/masonry)
