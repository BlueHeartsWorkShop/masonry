# API 레퍼런스

[English](./api.md) · [← README](../README.md)

## 진입점

| 가져오기 경로                                   | 내보내는 항목과 용도                                                                                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@blueheartsworkshop/svelte-masonry`            | `Masonry`, `MasonryImage`, 모든 코어 API를 제공합니다. `Masonry`를 가져오면 레이아웃 스타일시트도 로드됩니다. 컴포넌트에는 Svelte 5가 필요합니다.                         |
| `@blueheartsworkshop/svelte-masonry/core`       | 프레임워크에 의존하지 않는 엔진, 헬퍼, TypeScript 타입을 제공합니다. 기본 그리드 스타일을 사용하려면 스타일시트를 별도로 가져옵니다.                                      |
| `@blueheartsworkshop/svelte-masonry/styles.css` | 그리드 레이아웃, 이름이 지정된 쿼리 컨테이너, 네이티브 레이아웃 규칙, 끝 표시 요소 스타일을 제공합니다. 이미지 스타일은 `MasonryImage` 내부에 스코프가 지정되어 있습니다. |

## `<Masonry>`

### Props

| Prop                  | 타입                                           | 기본값                                   | 설명                                                                                                                                                                            |
| --------------------- | ---------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`               | `T[]`                                          | `undefined`                              | 키를 기준으로 렌더링할 데이터입니다. `item`도 함께 전달합니다.                                                                                                                  |
| `key`                 | `(item: T, index: number) => string \| number` | 항목 인덱스                              | 항목별 키를 반환합니다. 순서가 바뀌거나 중간에 삽입되는 목록에는 고유하고 안정적인 ID를 사용합니다.                                                                             |
| `item`                | `Snippet<[T, number]>`                         | `undefined`                              | 항목과 0부터 시작하는 인덱스를 받아 `.sm-masonry-item` 래퍼 안에 렌더링합니다.                                                                                                  |
| `children`            | `Snippet`                                      | `undefined`                              | `items`와 `item` 중 하나라도 생략하면 그리드 안에 직접 렌더링합니다. 카드마다 직접 자식 HTML 요소 하나를 사용합니다.                                                            |
| `columns`             | `number`                                       | `undefined` (CSS 가변 열)                | `1` 이상의 유한한 수를 내림한 정수로 `repeat(열 수, minmax(0, 1fr))`를 설정합니다. 나머지 값은 CSS 속성을 설정하지 않습니다.                                                    |
| `minColumnWidth`      | `string`                                       | `undefined` (CSS 대체값 `16rem`)         | 가변 열의 최소 너비입니다. 기본 열 템플릿에서는 그리드 너비를 넘지 않습니다.                                                                                                    |
| `gap`                 | `string`                                       | `undefined` (CSS 대체값 `1rem`)          | 행과 열에 공통으로 쓰는 간격입니다.                                                                                                                                             |
| `rowGap`              | `string`                                       | `undefined` (공통 간격 사용)             | 블록 축 간격을 덮어씁니다.                                                                                                                                                      |
| `columnGap`           | `string`                                       | `undefined` (공통 간격 사용)             | 인라인 축 간격을 덮어씁니다.                                                                                                                                                    |
| `native`              | `NativeMasonryMode`                            | `'auto'`                                 | `'auto'`와 `'force'`는 브라우저에서 지원할 때 네이티브 masonry를 사용합니다. `'off'`는 JavaScript 배치를 선택합니다.                                                            |
| `preserveScroll`      | `ScrollPreserveStrategy`                       | `'anchor'`                               | JavaScript 재배치 중 화면에 보이는 기준 항목의 위치를 보존합니다. 엔진의 스크롤 보정을 끄려면 `'none'`을 사용합니다.                                                            |
| `scrollContainer`     | `HTMLElement \| Window \| null`                | `undefined` (그리드의 window)            | 스크롤 위치를 보존할 대상입니다. 요소를 전달하면 끝 표시 요소의 관찰 루트로도 사용합니다. 생략하거나 `null`을 넘기면 스크롤 보존에는 window, 교차 감지에는 뷰포트를 사용합니다. |
| `observeItemResize`   | `boolean`                                      | `undefined` (동작상 `true`)              | 직접 자식 항목의 테두리 상자 크기 변화를 관찰합니다. `false`여도 그리드 자체는 관찰합니다.                                                                                      |
| `dir`                 | `'ltr' \| 'rtl' \| 'auto'`                     | `undefined` (상속)                       | 바깥 래퍼에 HTML 방향을 지정합니다.                                                                                                                                             |
| `class`               | `string`                                       | `undefined`                              | `.sm-masonry-wrapper`에 클래스를 추가합니다.                                                                                                                                    |
| `onlayout`            | `(metrics: MasonryLayoutMetrics) => void`      | `undefined`                              | 레이아웃 계산이 완료될 때마다 지표의 스냅샷을 받습니다.                                                                                                                         |
| `onreachend`          | `() => void`                                   | `undefined`                              | `hasMore`가 `true`이고 `loading`이 `false`일 때 끝 표시 요소가 교차 진입할 때마다 한 번 호출됩니다.                                                                             |
| `reachEndMargin`      | `string`                                       | `'200px 0px'`                            | 끝 표시 요소를 감지하는 관찰자의 `rootMargin`입니다.                                                                                                                            |
| `sentinel`            | `Snippet`                                      | `undefined`                              | 그리드 뒤의 `.sm-masonry-sentinel` 안에 렌더링합니다. `sentinel` 또는 `onreachend`가 있으면 해당 래퍼가 생성됩니다.                                                             |
| `loading`             | `boolean`                                      | `false`                                  | 다음 페이지 요청 중 `onreachend` 중복 호출을 차단하고 `.sm-masonry-sentinel`에 `aria-busy="true"`를 설정합니다.                                                                 |
| `hasMore`             | `boolean`                                      | `true`                                   | `false`로 바꾸면 `onreachend` 관찰을 해제합니다. 선택적 `sentinel` 스니펫은 완료 안내 표시를 위해 유지됩니다.                                                                   |
| `virtual`             | `boolean`                                      | `false`                                  | DOM 가상화(`position: absolute` + `translate3d` 윈도윙)를 켜 뷰포트와 `overscan` 범위의 항목만 마운트합니다. `items`와 `item`이 필요합니다.                                     |
| `overscan`            | `number`                                       | `300`                                    | `virtual` 모드에서 뷰포트 위·아래로 여유 있게 유지할 픽셀 범위입니다.                                                                                                           |
| `estimatedItemHeight` | `number`                                       | `280`                                    | `virtual` 모드의 미측정 카드 추정 높이(px)이자 `contentVisibility` 사용 시 `contain-intrinsic-size`의 기본 높이입니다.                                                          |
| `contentVisibility`   | `boolean \| 'auto'`                            | `false`                                  | 비가상화 모드에서 직계 항목에 `content-visibility: auto`와 `contain-intrinsic-size`를 적용해 화면 밖 렌더링 비용을 줄입니다.                                                    |
| `intrinsicSize`       | `string`                                       | `auto none auto <estimatedItemHeight>px` | `contentVisibility` 사용 시 `--masonry-intrinsic-size`(`contain-intrinsic-size`) 값을 직접 지정합니다.                                                                          |

### 컴포넌트 메서드와 DOM 선택자

`bind:this`로 얻은 참조에서 `relayout(): void`를 호출할 수 있습니다. 마운트된 엔진에서 직접 자식 목록을 갱신하고 레이아웃을 예약합니다. 엔진이 준비되기 전의 호출은 효과가 없습니다.

| 선택자 또는 속성                  | 의미                                                                                                                                                                                                                   |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.sm-masonry-wrapper`             | `masonry`라는 이름의 인라인 크기 쿼리 컨테이너 역할을 하는 바깥 요소입니다.                                                                                                                                            |
| `.sm-masonry`                     | 내부 레이아웃 그리드입니다.                                                                                                                                                                                            |
| `.sm-masonry-item`                | 데이터 모드에서 생성하는 항목 래퍼입니다.                                                                                                                                                                              |
| `.sm-masonry-sentinel`            | 그리드 뒤에 선택적으로 렌더링하는 형제 요소입니다. 최소 블록 크기는 `1px`이며 브라우저 스크롤 앵커 후보에서 제외됩니다.                                                                                                |
| `data-masonry-mode`               | 그리드에 `"native"`, `"js"`, 또는 `"virtual"`이 설정됩니다.                                                                                                                                                            |
| `data-masonry-native`             | 비가상화 모드에서 `'auto'` 또는 `'force'`일 때 처음에 `"true"`를 렌더링해 하이드레이션 전에도 CSS가 네이티브 규칙을 적용할 수 있게 합니다. 연결된 엔진은 네이티브 모드에서 `"true"`를 유지하고 JS 모드에서 제거합니다. |
| `data-masonry-content-visibility` | 비가상화 모드에서 `contentVisibility`가 켜지면 `"auto"`로 설정됩니다.                                                                                                                                                  |

### CSS 사용자 정의 속성

`.sm-masonry`에 지정하거나 상위 요소에서 상속할 수 있습니다. 스타일 관련 prop을 전달하면 그리드에 인라인 사용자 정의 속성이 지정됩니다. 스타일시트에서 관리할 값은 해당 prop을 생략합니다.

| 속성                       | Prop             | CSS 대체값                                                                       |
| -------------------------- | ---------------- | -------------------------------------------------------------------------------- |
| `--masonry-columns`        | `columns`        | `repeat(auto-fill, minmax(min(100%, var(--masonry-min-col-width, 16rem)), 1fr))` |
| `--masonry-min-col-width`  | `minColumnWidth` | 가변 열 템플릿에서 `16rem`                                                       |
| `--masonry-gap`            | `gap`            | 축별 값이 없는 각 축에 `1rem`                                                    |
| `--masonry-row-gap`        | `rowGap`         | `var(--masonry-gap, 1rem)`                                                       |
| `--masonry-col-gap`        | `columnGap`      | `var(--masonry-gap, 1rem)`                                                       |
| `--masonry-intrinsic-size` | `intrinsicSize`  | `auto none auto 280px` (`contentVisibility` 활성화 시 사용)                      |

## `<MasonryImage>`

### Props

| Prop            | 타입                        | 기본값                                      | 설명                                                                                                                                                              |
| --------------- | --------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`           | `string`                    | 필수                                        | 이미지 URL입니다. 즉시 로딩하거나 뷰포트 근처에 오면 설정합니다.                                                                                                  |
| `alt`           | `string`                    | 필수                                        | 대체 텍스트입니다. 장식용 이미지에는 빈 문자열을 사용합니다.                                                                                                      |
| `width`         | `number`                    | `undefined`                                 | 이미지의 HTML 너비입니다. 너비와 높이가 모두 truthy이고 `aspectRatio`를 생략하면 두 값으로 래퍼의 종횡비를 계산합니다.                                            |
| `height`        | `number`                    | `undefined`                                 | 이미지의 HTML 높이입니다. `width`와 함께 래퍼의 종횡비를 계산하는 데 사용합니다.                                                                                  |
| `aspectRatio`   | `string`                    | `undefined` (가능하면 너비와 높이에서 계산) | `'16 / 9'`처럼 래퍼의 CSS `aspect-ratio`를 지정합니다.                                                                                                            |
| `eager`         | `boolean`                   | `false`                                     | `true`이면 `src`와 `srcset`을 즉시 설정하고 `loading="eager"`를 렌더링합니다. 기본 모드에서는 뷰포트 교차를 기다려 소스를 설정하며 `loading="lazy"`를 사용합니다. |
| `fetchpriority` | `'high' \| 'low' \| 'auto'` | `undefined`                                 | 이미지에 가져오기 우선순위 힌트를 전달합니다.                                                                                                                     |
| `rootMargin`    | `string`                    | `'200px 0px'`                               | 지연 이미지의 소스를 설정할 시점을 결정하는 뷰포트 교차 영역을 넓히거나 좁힙니다.                                                                                 |
| `sizes`         | `string`                    | `undefined`                                 | 반응형 이미지의 렌더링 크기 힌트입니다.                                                                                                                           |
| `srcset`        | `string`                    | `undefined`                                 | 소스를 설정할 때 반응형 이미지 후보를 전달합니다.                                                                                                                 |
| `class`         | `string`                    | `undefined`                                 | 이미지 래퍼에 클래스를 추가합니다.                                                                                                                                |
| `onload`        | `() => void`                | `undefined`                                 | 현재 이미지 로딩에 성공하면 호출됩니다. 하이드레이션 시 로드가 완료된 캐시 이미지도 포함합니다.                                                                   |
| `onerror`       | `() => void`                | `undefined`                                 | 현재 이미지에서 로드 오류가 발생하면 호출됩니다.                                                                                                                  |

| 선택자                         | 스타일과 상태                                                                                                                           |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `.sm-masonry-image`            | `overflow: hidden`을 사용하는 래퍼입니다. 종횡비를 알 수 있으면 인라인 `aspect-ratio`를 지정합니다.                                     |
| `.sm-masonry-image.pending`    | 현재 소스의 로드 결과를 기다리는 래퍼입니다. 스켈레톤에 `1.5s linear infinite` 애니메이션이 적용되며 로드 성공 또는 오류 시 중지됩니다. |
| `.sm-masonry-image img`        | `object-fit: cover`로 래퍼의 두 논리 축을 채우고, 처음에는 `opacity: 0`이며 `decoding="async"`를 사용합니다.                            |
| `.sm-masonry-image img.loaded` | 로드에 성공하면 `200ms ease` 전환으로 `opacity: 1`이 됩니다. 모션 감소 설정은 기본 애니메이션과 전환을 끕니다.                          |

## 코어 API

### `MasonryEngine`과 `createMasonry`

```ts
new MasonryEngine(container: HTMLElement, options?: MasonryOptions)
createMasonry(container: HTMLElement, options?: MasonryOptions): MasonryEngine
```

두 방식 모두 기존 그리드 요소에 엔진을 연결하고 모드 속성을 설정한 뒤 첫 레이아웃을 예약합니다. 기본 스타일시트를 쓰려면 요소에 `class="sm-masonry"`를 지정합니다. 엔진은 직접 자식 HTML 요소를 DOM 순서대로 선택하며 `itemSelector`로 필터링할 수 있습니다. 항목의 인라인 `margin-block-start`는 배치에 사용합니다.

| 메서드                               | 동작                                                                                                                 |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `layout(): void`                     | 예약된 프레임을 취소하고 항목을 동기화한 뒤 즉시 레이아웃을 계산합니다.                                              |
| `scheduleLayout(): void`             | 애니메이션 프레임당 한 번 계산하도록 예약합니다. 그리드의 window에 `requestAnimationFrame`이 없으면 즉시 계산합니다. |
| `refresh(): void`                    | 항목을 동기화하고 레이아웃을 예약합니다.                                                                             |
| `getMetrics(): MasonryLayoutMetrics` | 마지막 지표의 복사본을 반환합니다. 첫 계산 전에는 두 개수 모두 `0`입니다.                                            |
| `destroy(): void`                    | 예약된 레이아웃을 취소하고 관찰을 해제한 뒤 엔진이 관리하는 여백과 모드 속성을 제거합니다.                           |

### `computeMasonryOffsets`

```ts
computeMasonryOffsets(heights: number[], colCount: number, rowGap: number): number[]
```

DOM을 읽지 않는 순수 함수입니다. DOM 순서에 따른 테두리 상자 높이 배열, 정수 열 개수, 행 간격을 전달합니다. 크기 단위는 CSS 픽셀입니다. 항목마다 블록 시작 방향 오프셋을 0 또는 음수로 반환합니다. 빈 입력에는 빈 배열을, 한 열에는 모두 0을 반환합니다. 행 시뮬레이션은 [레이아웃 동작](./behavior.ko.md)을 참고합니다.

### 가상화 (`VirtualMasonryController`, `computeVirtualLayout`, `sliceVirtualWindow`, `resolveColumnGeometry`)

```ts
const controller = new VirtualMasonryController();
controller.measure(key, height);
const window = controller.compute(keys, options, viewportTop, viewportHeight);
```

`@blueheartsworkshop/svelte-masonry/core`에서 제공하는 DOM 독립 윈도윙 프리미티브입니다. `computeVirtualLayout`은 가장 짧은 열에 항목을 배치해 물리적 `left`/`top` 좌표(`rtl` 지원)를 계산하고, `sliceVirtualWindow`는 열별 이진 탐색($O(C \log(N/C))$)으로 `[viewportTop - overscan, viewportTop + viewportHeight + overscan]`과 겹치는 항목만 원본 인덱스 순으로 반환합니다.

### `ScrollPreserver`

```ts
new ScrollPreserver(container?: HTMLElement | Window | null)
readonly scrollContainer: HTMLElement | Window | null
capture(
  items: readonly HTMLElement[],
  rects?: readonly Pick<DOMRectReadOnly, 'top' | 'bottom'>[]
): Snapshot
restore(snapshot: Snapshot): number
```

컨테이너를 생략하거나 `null`을 전달하면 전역 `window`가 있을 때 사용합니다. `capture`는 스크롤 뷰포트 안에서 기준 항목을 골라 상대적인 위쪽 좌표와 스크롤 위치를 기록합니다. 이미 측정한 사각형은 `items`와 같은 순서로 전달할 수 있습니다. 빠진 사각형은 DOM에서 읽습니다. `restore`는 요청한 스크롤 보정량을 부호 있는 픽셀 값으로 반환하며 보정을 건너뛰면 `0`을 반환합니다. 실제 스크롤 이동은 브라우저가 범위 안으로 제한할 수 있습니다.

### 네이티브 지원 감지와 지연 관찰

| 시그니처                                                                                     | 동작                                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `detectNativeMasonry(): NativeMasonrySupport`                                                | 먼저 `CSS.supports('display', 'grid-lanes')`를, 다음으로 `CSS.supports('grid-template-rows', 'masonry')`를 확인합니다. 둘 다 지원하지 않거나 `CSS.supports`가 없으면 `'none'`을 반환합니다. |
| `shouldUseNativeMasonry(mode?: NativeMasonryMode): boolean`                                  | 기본값은 `'auto'`입니다. 모드가 활성화되어 있고 브라우저가 지원하면 true를 반환합니다.                                                                                                      |
| `observeLazyImage(el: Element, onEnter: () => void, options?: LazyImageOptions): () => void` | 교차 시 `onEnter`를 한 번 실행하며 조기 취소에 사용할 해제 함수를 반환합니다. `IntersectionObserver`가 없으면 콜백을 즉시 실행하고 아무 작업도 하지 않는 함수를 반환합니다.                 |

## 내보내는 TypeScript 타입

두 JavaScript 진입점에서 타입으로 가져올 수 있습니다.

| 타입                     | 정의                                                                                                                                                                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NativeMasonryMode`      | `'auto' \| 'force' \| 'off'`                                                                                                                                                                                                                            |
| `NativeMasonrySupport`   | `'grid-lanes' \| 'masonry' \| 'none'`                                                                                                                                                                                                                   |
| `ScrollPreserveStrategy` | `'anchor' \| 'none'`                                                                                                                                                                                                                                    |
| `MasonryLayoutMetrics`   | `{ columnCount: number; itemCount: number; mode: 'native' \| 'js' }`                                                                                                                                                                                    |
| `Snapshot`               | `{ anchor: HTMLElement \| null; beforeTop: number; scrollTop: number }`. 스크롤 스냅샷의 export 이름은 `Snapshot`입니다. 로컬 이름을 바꾸려면 `import type { Snapshot as ScrollSnapshot } from '@blueheartsworkshop/svelte-masonry/core'`를 사용합니다. |

### `MasonryOptions`

| 필드                 | 타입                                      | 기본값                                                                |
| -------------------- | ----------------------------------------- | --------------------------------------------------------------------- |
| `native?`            | `NativeMasonryMode`                       | `'auto'`                                                              |
| `preserveScroll?`    | `ScrollPreserveStrategy`                  | `'anchor'`                                                            |
| `scrollContainer?`   | `HTMLElement \| Window \| null`           | 브라우저에서는 그리드의 window                                        |
| `itemSelector?`      | `string`                                  | 모든 직접 자식 HTML 요소. 선택자로 그중 일부를 고를 수 있습니다.      |
| `observeMutations?`  | `boolean`                                 | `MutationObserver`가 있으면 `true`. 직접 자식 목록 변경을 관찰합니다. |
| `observeItemResize?` | `boolean`                                 | `ResizeObserver`가 있으면 `true`. 항목의 테두리 상자를 관찰합니다.    |
| `onLayout?`          | `(metrics: MasonryLayoutMetrics) => void` | `undefined`                                                           |

### `LazyImageOptions`

| 필드          | 타입                          | 기본값          |
| ------------- | ----------------------------- | --------------- |
| `root?`       | `Element \| Document \| null` | `null` (뷰포트) |
| `rootMargin?` | `string`                      | `'0px'`         |
| `threshold?`  | `number \| number[]`          | `0`             |
