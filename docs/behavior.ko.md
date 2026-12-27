# 레이아웃 동작

[English](./behavior.md) · [← README](../README.md)

JavaScript 대체 경로는 CSS Grid로 열 너비와 행 우선 배치를 정한 뒤, 논리 방향 음수 여백으로 열 안의 세로 빈 공간을 줄입니다. 네이티브 masonry가 활성화되면 브라우저가 직접 배치합니다. 이 문서는 각 단계와 한계, 실행 시점을 명세합니다.

증상별 해결 방법은 [트러블슈팅](./troubleshooting.ko.md)을 참고합니다.

## 모드 한눈에 보기

| 모드      | 배치 주체     | 열 배정      | 라이브러리 스크롤 보정 | 선택 조건                                 |
| --------- | ------------- | ------------ | ---------------------- | ----------------------------------------- |
| `native`  | 브라우저      | 브라우저     | 없음                   | `native`가 `off`가 아니고 브라우저가 지원 |
| `js`      | 그리드와 여백 | `i % count`  | `preserveScroll`       | 그 외                                     |
| `virtual` | 절대 위치     | 가장 짧은 열 | 없음                   | `virtual`과 `items`, 항목 렌더러 지정     |

`virtual`은 `native`, `preserveScroll`, `contentVisibility`보다 우선합니다.

## 레이아웃 파이프라인

`engine.layout()` 한 번은 다음 단계를 순서대로 실행합니다.

| 단계      | 종류       | 작업                                                                              |
| --------- | ---------- | --------------------------------------------------------------------------------- |
| 1. 동기화 | DOM        | 예약된 프레임을 취소하고 항목 수집                                                |
| 2. 읽기   | 읽기       | 계산된 `grid-template-columns`와 `row-gap`, 인라인 여백, 항목 사각형, 스크롤 앵커 |
| 3. 계산   | 순수 함수  | `computeMasonryOffsets(heights, columnCount, rowGap)`                             |
| 4. 쓰기   | 쓰기       | 제거된 항목의 여백 해제 후 바뀐 `margin-block-start` 값 기록                      |
| 5. 복원   | 읽기, 쓰기 | 여백을 쓴 경우에만 앵커를 다시 측정해 스크롤 조정                                 |
| 6. 보고   | 없음       | 지표를 갱신하고 `onLayout` 호출                                                   |

항목은 그리드의 직접 자식 중 HTML 네임스페이스 요소입니다. `itemSelector`는 일치하는 자식으로 좁힙니다. 열 수는 계산된 트랙 수이며 최소 `1`입니다. 해석할 수 없는 행 간격은 `0`으로 봅니다. 네이티브 패스는 사각형 측정, 앵커 캡처, 계산을 건너뛰고 인라인 블록 시작 여백을 지웁니다.

## CSS Grid 기반 1패스 배치

![CSS Grid가 카드를 행에 놓고 블록 시작 방향의 음수 여백이 각 열에서 카드를 위로 당기는 과정](./images/packing-flow-ko.svg)

기본 스타일시트는 그리드의 직접 자식에 `align-self: start`를 적용해 카드가 각각의 높이를 유지하도록 합니다. JavaScript 경로는 DOM 순서의 정상적인 그리드 자동 배치와 셀당 카드 하나를 전제로 합니다. 따라서 항목 `i`는 항상 `i % count`열에 남습니다. 엔진은 카드를 더 짧은 열로 옮기지 않습니다.

`computeMasonryOffsets`는 DOM에 접근하지 않고 행을 한 번씩 순회하며 배치를 시뮬레이션합니다.

1. 첫 행은 0에서 시작합니다. 행 높이는 0과 첫 행 카드 높이 중 최댓값이며, 각 열의 끝 위치는 첫 카드의 높이에서 시작합니다.
2. 이전 행의 높이와 행 간격을 더해 다음 행의 시작 위치를 구합니다. 각 항목에 대해 `targetTop = columnBottom + rowGap`, `offset = Math.min(0, targetTop - rowTop)`을 계산합니다.
3. 열의 끝을 `targetTop + itemHeight`로 갱신합니다. 새 행 높이는 0과 해당 행 항목의 실질적인 여백 상자 높이(`itemHeight + offset`) 중 최댓값입니다. 카드가 모두 행 시작점 위로 당겨지면 그 행이 차지하는 높이는 0까지 줄어듭니다.

예를 들어 첫 행의 카드 높이가 `200px`, `100px`이고 행 간격이 `16px`이면 둘째 행은 `216px`에서 시작합니다. 둘째 행 왼쪽 카드는 `216px`에 놓이고, 오른쪽 카드는 `margin-block-start: -100px`가 적용되어 `116px`로 당겨집니다.

한 열에서는 오프셋이 모두 0이므로 이전 배치에서 적용한 여백을 해제합니다. 계산 결과가 0이면 인라인 속성을 지웁니다. 기존 인라인 여백이 비어 있거나 픽셀 단위이고 새 오프셋과의 차이가 `0.5px` 미만이면 쓰기를 건너뜁니다.

![열 개수 변경과 RTL 전환에 따른 반응형 재배치 애니메이션](./images/behavior-responsive-pack.gif)

## 뷰포트 앵커를 통한 스크롤 보존

![위쪽 카드가 재배치된 뒤에도 기준 카드가 스크롤 뷰포트에서 같은 위치를 유지하는 과정](./images/scroll-anchor-ko.svg)

JavaScript 모드의 기본값은 `preserveScroll: 'anchor'`입니다.

### 앵커 선택

`ScrollPreserver.capture`는 항목을 DOM 순서로 확인하며 뷰포트 밖의 항목(`bottom <= viewportTop` 또는 `top > viewportBottom`)은 무시합니다.

1. 위쪽 좌표가 뷰포트 위쪽 경계 이하인 첫 항목이 앵커입니다.
2. 경계에 걸친 항목이 없으면, 보이는 항목 중 위쪽 좌표가 경계에 가장 가까운 것이 앵커입니다.
3. 보이는 항목이 없으면 앵커가 없으며 복원하지 않습니다.

### 보정 계산

`restore`는 뷰포트 기준 좌표로 `delta = anchorTopAfter - anchorTopBefore`를 계산합니다. window는 `scrollBy(0, delta)`로, 요소는 `scrollTop += delta`로 조정합니다. 요소의 뷰포트는 경계 사각형 위쪽에 `clientTop`을 더한 위치에서 시작하며 높이는 `clientHeight`입니다.

다음 중 하나에 해당하면 보정하지 않습니다.

| 조건                         | 이유                             |
| ---------------------------- | -------------------------------- |
| 캡처 시 `scrollTop <= 1`     | 맨 위에 있는 목록은 맨 위에 유지 |
| 앵커가 없거나 DOM에서 분리됨 | 신뢰할 측정 대상이 없음          |
| `abs(delta) <= 0.5`          | 서브픽셀 오차                    |
| 패스에서 여백을 쓰지 않음    | 복원 단계를 실행하지 않음        |

### 한계

- 캡처는 여백을 쓰기 직전에 실행합니다. 따라서 그 쓰기로 생긴 이동만 보정합니다. 패스 전에 이미 콘텐츠를 밀어낸 크기 변화나 DOM 삽입은 브라우저 스크롤 앵커링에 맡깁니다.
- 기본 CSS는 그리드 자식에 브라우저 앵커링을 허용하고(`overflow-anchor: auto`) 끝 표시 요소는 제외합니다(`overflow-anchor: none`).
- 블록 축만 보정합니다.
- 네이티브 모드와 가상화 모드에는 라이브러리 보정이 없습니다. JavaScript 모드에서는 `preserveScroll: 'none'`으로 끕니다.
- 실제로 스크롤되는 요소를 `scrollContainer`에 전달합니다. 기본값은 window입니다.

![뷰포트 위쪽 카드가 펼쳐져도 스크롤 앵커가 유지되는 애니메이션](./images/behavior-scroll-anchor.gif)

## 네이티브 CSS 점진적 향상

![Grid Lanes와 이전 CSS masonry 지원을 차례로 확인하고 필요하면 JavaScript 배치를 선택하는 흐름](./images/progressive-enhancement-ko.svg)

감지는 `CSS.supports`로 다음 순서를 따릅니다.

1. `display: grid-lanes`
2. `grid-template-rows: masonry`
3. JavaScript 배치(`CSS.supports`가 없는 환경 포함)

| `native`          | 동작                                          |
| ----------------- | --------------------------------------------- |
| `'auto'` (기본값) | 위 순서를 사용                                |
| `'force'`         | JavaScript 대체 경로를 포함해 `'auto'`와 동일 |
| `'off'`           | CSS Grid와 JavaScript 배치                    |

스타일시트는 `data-masonry-native="true"`로 제한한 `@supports` 규칙에 같은 순서를 적용합니다. 이전 방식 규칙은 Grid Lanes를 지원하지 않을 때만 적용됩니다. 컴포넌트는 초기 마크업에 이 속성을 넣으므로 지원 브라우저는 하이드레이션 전부터 네이티브로 배치합니다. 엔진이 연결되면 `data-masonry-mode="native"` 또는 `"js"`로 결과를 표시합니다.

## 동적 갱신

| 변경 사항                    | 감지 방식                                              |
| ---------------------------- | ------------------------------------------------------ |
| 그리드 크기 변경             | 그리드에 대한 `ResizeObserver`(콘텐츠 상자)            |
| 항목 크기 변경               | 같은 관찰자가 각 항목을 `{ box: 'border-box' }`로 관찰 |
| 직접 자식 추가·삭제·이동     | 그리드 `childList`에 대한 `MutationObserver`           |
| 키 기반 항목 변경(컴포넌트)  | 컴포넌트가 키 목록을 감시해 패스를 예약                |
| 레이아웃 prop 또는 방향 변경 | 그리드 크기가 그대로여도 컴포넌트가 패스를 예약        |

엔진은 `window.resize`를 구독하지 않습니다. 관찰 상자 크기를 바꾸지 않는 CSS 변경처럼 위 신호에 잡히지 않는 경우에는 컴포넌트의 `relayout()` 또는 코어의 `engine.refresh()`를 호출합니다.

## 관찰자 생명주기

| 관찰자                             | 생성 시점                                   | 범위                                             | 해제 시점                 |
| ---------------------------------- | ------------------------------------------- | ------------------------------------------------ | ------------------------- |
| 엔진 `ResizeObserver`              | 엔진 생성                                   | 그리드와 항목                                    | 항목 제거, `destroy()`    |
| 엔진 `MutationObserver`            | 엔진 생성, `observeMutations: false`면 제외 | 그리드 `childList`(하위 트리 제외)               | `destroy()`               |
| 가상화 뷰포트                      | 가상화 모드 연결                            | 그리드 `ResizeObserver`, 스크롤, window `resize` | 모드 변경 또는 언마운트   |
| 가상화 항목 `ResizeObserver`       | 항목 마운트                                 | 카드 하나의 테두리 상자                          | 항목 언마운트             |
| 끝 표시 `IntersectionObserver`     | 핸들러 있음, `hasMore`, `loading` 아님      | 끝 표시 요소                                     | 재설정 조건 또는 언마운트 |
| 지연 이미지 `IntersectionObserver` | eager가 아니고 아직 근처에 없는 이미지      | root, 여백, 임계값별 공유                        | 첫 교차 후                |

엔진 요청은 `requestAnimationFrame` 한 번으로 합쳐지며(없으면 동기 실행) 첫 패스는 생성 다음 프레임에 실행됩니다. `layout()`은 동기 실행입니다. `destroy()`는 프레임 취소, 관찰자 해제, 관리하던 여백 제거, `data-masonry-mode`와 `data-masonry-native` 삭제를 수행합니다. `native`, `preserveScroll`, `scrollContainer`, `observeItemResize`가 바뀌면 엔진을 다시 만듭니다. `observeItemResize: false`는 항목 관찰만 끄며 그리드는 계속 관찰합니다.

### 지연 이미지

컴포넌트는 `rootMargin` `200px 0px`에서 로딩을 시작합니다(코어 `observeLazyImage`의 기본값은 `0px`). 관찰자는 한 번 호출된 뒤 관찰을 해제합니다. `IntersectionObserver`가 없으면 소스를 즉시 설정합니다. 컴포넌트는 페이지 뷰포트를 기준으로 관찰하므로 중첩 스크롤 패널에서는 패널의 잘림 경계 너머를 여백만큼 미리 불러오지 않습니다. 소스를 바꾸면 래퍼가 다시 `pending`이 됩니다.

## 가상화 모드

### 열 계산과 배치

- 열 수: `columns`가 있으면 `floor(columns)`, 없으면 `max(1, floor((width + columnGap) / (minColumnWidth + columnGap)))`이며 `minColumnWidth` 기본값은 `16rem`입니다.
- 열 너비: `(width - columnGap * (count - 1)) / count`.
- 각 항목은 원본 순서대로 현재 가장 짧은 열에 배치합니다. 높이가 같으면 논리 인덱스가 작은 열을 고릅니다. RTL은 시각적 열을 반전합니다.
- 전체 높이는 가장 긴 열에서 마지막 행 간격을 뺀 값입니다.

### 윈도잉과 overscan

렌더링 범위는 `viewportTop - overscan`부터 `viewportTop + viewportHeight + overscan`까지이며 `overscan` 기본값은 `300`픽셀입니다. 0이나 음수는 여분이 없다는 뜻입니다. 열마다 첫 가시 항목을 이진 탐색하고 결과는 원본 순서로 반환합니다. 배치 자체는 전체 항목에 대해 다시 계산하므로 비용은 항목 수에 선형으로 늘어납니다.

뷰포트 지표는 스크롤, window 크기 변경, 그리드 크기 변경 때 프레임 단위로 합쳐 다시 읽습니다. 첫 측정 전 기본값은 너비 `960px`, 뷰포트 높이 `900px`이며 서버 렌더링도 이 값을 사용합니다.

### 높이 캐시

| 규칙        | 동작                                                           |
| ----------- | -------------------------------------------------------------- |
| 미측정 항목 | `estimatedItemHeight` 사용, 기본값 `280`                       |
| 저장        | 항목 키 기준이며 카드가 언마운트되어도 유지                    |
| 갱신        | 0 이하 값과 `0.5px` 미만의 변화는 무시                         |
| 정리        | `items`에서 사라진 키 삭제                                     |
| 너비 변경   | 캐시를 무효화하지 않으며 마운트된 카드만 관찰을 통해 다시 측정 |

키의 기본값은 인덱스이므로 앞에 추가하거나 순서를 바꾸기 전에 안정적인 키(`key`, `getKey`, `itemKey`, `keyFn`)를 지정합니다. 언마운트된 카드는 DOM에 없으므로 검색하거나 포커스할 수 없고 내부 상태가 사라집니다.

## 페이지네이션 끝 표시 요소

끝 표시 요소는 목록 끝이 가까워졌음을 알립니다(`onreachend`, `onReachEnd`, `reachend`, `masonry-reachend` 이벤트).

| 입력              | 효과                                                         |
| ----------------- | ------------------------------------------------------------ |
| `loading`         | `true`인 동안 관찰자 없음. 끝 표시 요소에 `aria-busy="true"` |
| `hasMore`         | `false`면 관찰자 없음. 기본값 `true`                         |
| `reachEndMargin`  | `rootMargin`, 기본값 `200px 0px`                             |
| `scrollContainer` | 요소면 관찰자의 root, 아니면 뷰포트                          |

콜백은 화면에 들어올 때마다 한 번 호출됩니다. `loading`, `hasMore`, 여백, 스크롤 컨테이너, `items` 길이가 바뀌면 관찰자를 다시 만들며, 이때 끝 표시 요소가 여전히 보이면 다시 호출됩니다. `loading`을 동기적으로 연결하고 마지막에는 `hasMore`를 `false`로 설정하지 않으면 요청이 반복됩니다. `items` 대신 children을 렌더링하면 React, Vue, Svelte에서는 항목 추가만으로 관찰자가 재설정되지 않으므로 `loading`을 전환합니다.

React, Vue, Svelte는 끝 도달 핸들러나 sentinel 콘텐츠가 있을 때만 이 요소를 렌더링합니다. `<bh-masonry>`는 항상 렌더링합니다. `IntersectionObserver`가 없으면 콜백은 호출되지 않습니다. `aria-busy`만으로는 아무것도 읽어 주지 않으므로 `role="status"` 메시지를 추가합니다.

## RTL과 서버 렌더링

갤러리에 `dir="rtl"`을 지정하거나 상위 요소의 방향을 상속합니다. CSS Grid는 인라인 시작 방향부터 배치하므로 첫 열이 오른쪽에 놓입니다. JavaScript 경로는 DOM 순서를 유지하며 블록 축에 `margin-block-start`를 적용합니다.

![첫 번째 카드가 맨 오른쪽 열에 배치된 RTL 모드 Playground](./images/playground-rtl.png)

React, Vue, Svelte는 서버에서 렌더링할 수 있습니다. 코어를 가져오는 데 브라우저 전역 객체가 필요하지 않습니다. 서버는 그리드 마크업과 예약한 이미지 종횡비를 렌더링합니다. 즉시 로딩 이미지는 소스를 포함하고 지연 이미지는 클라이언트에서 소스를 받습니다. 효과와 관찰자는 마운트 후 시작하며 지원되지 않는 브라우저 API는 확인 후 건너뜁니다. JavaScript 배치는 마운트 후에만 적용됩니다. 독립 엔진은 브라우저에 HTML 그리드 요소가 생긴 뒤 생성합니다.

[트러블슈팅](./troubleshooting.ko.md) · [API 레퍼런스](./api.ko.md) · [테마](./theming.ko.md) · [커스터마이징](./customizing.ko.md) · [렌더링 성능](./performance.ko.md)
