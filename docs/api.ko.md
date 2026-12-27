# API 레퍼런스

[English](./api.md) · [← README](../README.ko.md)

## 진입점

| 패키지                               | 루트 내보내기                                                                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `@blueheartsworkshop/masonry`        | [코어 API](#코어-api)의 런타임 함수, 클래스, 타입 전체. 코어를 직접 사용할 때는 스타일시트를 별도로 가져옵니다.                             |
| `@blueheartsworkshop/masonry-react`  | 코어 전체, `Masonry`, `MasonryImage`, 타입 `MasonryProps<T>`, `MasonryHandle`, `MasonryImageProps`. React 및 React DOM 18 또는 19.          |
| `@blueheartsworkshop/masonry-vue`    | 코어 전체, `Masonry` (`BhMasonry`), `MasonryImage` (`BhMasonryImage`). Vue 3.5+. props, 슬롯, 이벤트의 타입은 컴포넌트에 선언되어 있습니다. |
| `@blueheartsworkshop/masonry-svelte` | 코어 전체, 제네릭 `Masonry` 및 `MasonryImage` 컴포넌트. Svelte 5. props와 스니펫의 타입은 컴포넌트에 선언되어 있습니다.                     |
| `@blueheartsworkshop/masonry-wc`     | 코어 전체, `BhMasonryElement<T = unknown>`, `BhMasonryImageElement`, `registerMasonryElements`. 루트 모듈을 가져올 때 등록을 시도합니다.    |

모든 패키지는 `/styles.css` 하위 경로에서 공통 CSS를 제공합니다. 각 프레임워크의 두 컴포넌트와 WC 진입점은 이 스타일시트를 가져옵니다. 코어 모듈 가져오기와 순수 계산은 서버에서 안전합니다. 프레임워크의 DOM 관찰과 배치 콜백은 마운트 후 시작합니다. CSS import를 처리하는 번들러나 SSR 파이프라인을 사용하세요. 프레임워크 SSR은 초기 기하 정보로 가상 렌더링 범위를 출력하고, 네이티브 배치를 허용하는 비가상 그리드에 CSS 마커를 출력할 수 있습니다. 서버에서는 커스텀 요소 등록을 건너뛰고, 요소 내부 DOM은 브라우저에서 연결될 때 생성합니다.

## `<Masonry>`

### 공통 props

모두 선택 사항입니다. 타입은 전달 가능한 값의 타입입니다. `undefined`는 명시적 기본값이 없음을 뜻하며, 실제로 적용하는 대체 값이 있으면 함께 표기합니다. Vue 템플릿에서는 camelCase prop의 kebab-case 표기도 사용할 수 있습니다.

| Prop                  | 타입                            | 기본값                               | 동작 및 제약                                                                                                                                                                                                                        |
| --------------------- | ------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`             | `number`                        | `undefined`                          | 1 이상의 유한값을 내림합니다. CSS는 `repeat(n, minmax(0, 1fr))`를 적용하고 가상 배치는 열 수를 고정합니다. 그 외 값은 유동 열을 사용합니다.                                                                                         |
| `minColumnWidth`      | `string`                        | `undefined`                          | CSS 트랙의 기본 최소 너비는 `16rem`이며 기본 템플릿에서 그리드 너비를 넘지 않습니다. 가상 배치는 명시적 prop 또는 루트 글꼴 크기의 16배를 사용합니다.                                                                               |
| `gap`                 | `string`                        | `undefined`                          | 공통 CSS 간격의 대체 값은 `1rem`입니다. 가상 모드에서는 축별 prop, `gap`, 해당 축의 계산된 CSS 간격 순으로 적용합니다.                                                                                                              |
| `rowGap`              | `string`                        | `undefined`                          | 블록 축 간격입니다. 생략하면 공통 간격으로 대체합니다.                                                                                                                                                                              |
| `columnGap`           | `string`                        | `undefined`                          | 인라인 축 간격입니다. 생략하면 공통 간격으로 대체합니다.                                                                                                                                                                            |
| `native`              | `NativeMasonryMode`             | `"auto"`                             | `"auto"`와 `"force"`는 지원되는 네이티브 CSS를 우선 사용하고 지원이 없으면 JS를 사용합니다. `"off"`는 JS를 선택합니다. 가상 모드에서는 감지와 엔진을 건너뜁니다.                                                                    |
| `preserveScroll`      | `ScrollPreserveStrategy`        | `"anchor"`                           | JS 배치에서 보이는 앵커를 기준으로 여백 변경을 보정합니다. `"none"`은 라이브러리 보정을 끕니다. 네이티브 및 가상 모드에서는 라이브러리 스크롤 보정이 없습니다.                                                                      |
| `scrollContainer`     | `HTMLElement \| Window \| null` | `undefined`                          | 앵커 보정 대상, 가상 스크롤 리스너 대상, 요소인 경우 끝 센티널의 관찰 루트입니다. 생략하거나 `null`이면 그리드의 창과 뷰포트 관찰 루트를 사용합니다. 가상 뷰포트의 기하 정보는 모든 창 대상에서 그리드 소유 창을 기준으로 읽습니다. |
| `observeItemResize`   | `boolean`                       | React/Svelte `undefined`, Vue `true` | `false`가 아니면 `ResizeObserver`가 있을 때 직접 자식 항목의 테두리 상자를 관찰합니다. 그리드는 계속 관찰하며 가상 항목 측정은 이 prop과 독립적입니다.                                                                              |
| `dir`                 | `"ltr" \| "rtl" \| "auto"`      | `undefined`                          | 래퍼의 HTML 방향입니다. 생략 시 상속합니다. 가상 배치는 `"auto"` 또는 생략 시 계산된 방향을 읽고, 물리 위치를 반전하면서 원본 배열 순서를 유지합니다.                                                                               |
| `reachEndMargin`      | `string`                        | `"200px 0px"`                        | 교차 관찰 루트의 여백입니다. [센티널 옵션](#센티널-관찰)을 참고하세요.                                                                                                                                                              |
| `loading`             | `boolean`                       | `false`                              | 끝 관찰을 끄고, 센티널이 있으면 `aria-busy="true"`를 설정합니다.                                                                                                                                                                    |
| `hasMore`             | `boolean`                       | `true`                               | `false`이면 끝 관찰을 끕니다. 제공한 센티널 콘텐츠는 표시를 유지합니다.                                                                                                                                                             |
| `virtual`             | `boolean`                       | `false`                              | `items`와 항목 렌더러가 모두 필요합니다. 가상 범위의 항목만 마운트하며 네이티브 배치와 `contentVisibility`보다 우선합니다. 데이터와 렌더러 쌍이 없으면 일반 렌더링을 적용합니다.                                                    |
| `overscan`            | `number`                        | `300`                                | 가상 뷰포트 위아래에 각각 추가할 CSS 픽셀입니다. 0 이하이거나 유한하지 않으면 0을 사용합니다.                                                                                                                                       |
| `estimatedItemHeight` | `number`                        | `280`                                | 가상 배치에서 쓰는 CSS 픽셀 추정 높이입니다. 0 이하이거나 유한하지 않으면 가상 계산에서 `280`을 사용합니다. 내재 크기 문자열에는 전달한 값을 그대로 넣습니다.                                                                       |
| `contentVisibility`   | `boolean \| "auto"`             | `false`                              | `true`와 `"auto"`는 두 비가상 모드에서 직접 자식에 CSS containment를 적용합니다. 모든 자식은 마운트된 상태를 유지합니다.                                                                                                            |
| `intrinsicSize`       | `string`                        | `undefined`                          | containment가 켜지면 `auto none auto <estimatedItemHeight>px`를 적용합니다(기본 `auto none auto 280px`). 유효한 CSS `contain-intrinsic-size` 값을 전달하세요. containment가 꺼져 있으면 무시합니다.                                 |

CSS 배치에는 유효한 트랙과 간격 값을 사용하세요. 가상 기하 정보와 맞추려면 최소 너비와 간격을 `px` 또는 `rem`으로 지정하세요. 가상 모드는 앞부분의 숫자를 파싱하므로 `50%`나 `2em`은 50 또는 2픽셀로 해석하고 `calc(...)` 같은 표현식은 대체 값으로 처리합니다. [뷰포트 측정](#가상-뷰포트와-항목-관찰)과 [트러블슈팅](./troubleshooting.ko.md)을 참고하세요.

### 데이터, 콘텐츠 및 이벤트

아래 항목은 모두 기본값이 `undefined`이거나 슬롯이 제공되지 않은 상태입니다. 키 콜백이 없거나 반환 값이 nullish이면 0부터 시작하는 인덱스를 사용합니다. 가상 렌더링 범위가 변해도 안정적이고 고유한 키를 사용해야 합니다. 가상 높이 캐시에도 같은 키를 사용합니다. `items`와 항목 렌더러가 모두 있으면 빈 배열인 경우에도 데이터 렌더링이 우선합니다. 그 외에는 카드마다 직접 자식 HTML 요소를 하나씩 제공하세요. 엔진은 텍스트 및 직접 자식 SVG 노드를 건너뜁니다.

| 역할          | React                                                      | Vue                                                            | Svelte                                               |
| ------------- | ---------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------- |
| 데이터        | `items?: readonly T[]`                                     | `items?: readonly unknown[]`                                   | `items?: T[]`                                        |
| 키            | `getKey?: (item: T, index: number) => string \| number`    | `itemKey?: (item: unknown, index: number) => string \| number` | `key?: (item: T, index: number) => string \| number` |
| 항목 렌더러   | `renderItem?: (item: T, index: number) => React.ReactNode` | `item?: Slot<{ item: unknown; index: number }>`                | `item?: Snippet<[T, number]>`                        |
| 직접 자식     | `children?: React.ReactNode`                               | `default?: Slot`                                               | `children?: Snippet`                                 |
| 센티널 콘텐츠 | `sentinel?: React.ReactNode`                               | `sentinel?: Slot`                                              | `sentinel?: Snippet`                                 |
| 래퍼 클래스   | `className?: string`                                       | 속성 폴스루를 통한 `class` (`HTMLAttributes["class"]`)         | `class?: string`                                     |
| 배치          | `onLayout?: (metrics: MasonryLayoutMetrics) => void`       | `layout` 이벤트, `MasonryLayoutMetrics` 인자 하나 (`@layout`)  | `onlayout?: (metrics: MasonryLayoutMetrics) => void` |
| 끝 도달       | `onReachEnd?: () => void`                                  | `reachend` 이벤트, 인자 없음 (`@reachend`)                     | `onreachend?: () => void`                            |

React의 `Masonry<T>`는 `MasonryProps<T> & React.RefAttributes<MasonryHandle>`을 받아 `React.ReactElement`를 반환합니다. React와 Svelte는 여기 나열한 prop을 받습니다. Vue는 표준 속성 폴스루에 따라 `class`, `style`, `id` 등 선언되지 않은 속성도 루트 래퍼로 전달합니다.

센티널 콘텐츠나 끝 도달 리스너를 제공하면 그리드 뒤에 센티널을 렌더링합니다. React에서 센티널 콘텐츠의 `null`, `undefined`, `false`는 생략으로 처리합니다. 관찰에는 리스너, `hasMore`, `!loading`, `IntersectionObserver`가 필요합니다. 관찰자 하나는 교차 구간마다 한 번 호출합니다. 관련 옵션이나 항목 수가 바뀌면 프레임워크가 관찰자를 다시 생성할 수 있으므로, 추가 로딩이 끝났을 때 센티널이 계속 교차 중이면 다시 호출될 수 있습니다. 로딩 상태와 페이지 처리는 호출자가 관리합니다.

배치 알림은 엔진 실행이나 가상 배치 갱신 후의 스냅샷을 전달합니다. 뷰포트와 항목 높이를 측정하면서 한 번의 렌더링에 여러 갱신이 생길 수 있습니다. 초기 가상 기하 정보는 너비 `960px`, 뷰포트 상단 `0px`, 뷰포트 높이 `900px`입니다. Vue와 Svelte의 초기 간격은 `16px`, 최소 너비는 `256px`, 방향은 LTR입니다. React는 루트 글꼴 크기 `16px`과 `dir === "rtl"`을 기준으로 prop에서 이 초기값을 계산합니다. 마운트 후 실제 측정값에 따라 렌더링 범위가 바뀔 수 있습니다.

### 컴포넌트 핸들

`relayout(): void`에는 인자가 없습니다. React에서는 `MasonryHandle` 타입의 ref, Vue는 노출된 템플릿 ref, Svelte는 `bind:this`로 호출합니다. 비가상 모드에서는 직접 자식을 갱신하고 엔진 실행을 예약합니다. 가상 모드에서는 마지막 너비를 대체 값으로 뷰포트 수치를 다시 읽고 재계산을 요청합니다. 가상 그리드와 엔진을 모두 사용할 수 없는 시점에는 아무 작업도 하지 않습니다. 컴포넌트 해제 시 관찰자를 해제하고 엔진을 종료합니다.

## `<MasonryImage>`

### Props 및 이벤트

React는 `MasonryImageProps`를 내보내며 함수의 타입은 `MasonryImage(props: MasonryImageProps): React.JSX.Element`입니다. Svelte와 Vue는 각 컴포넌트에서 타입을 추론합니다. `src`와 `alt`만 필수입니다.

| Prop 또는 이벤트                                  | 타입                                                                                               | 기본값        | 동작 및 제약                                                                                                                                                                                                |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`                                             | `string`                                                                                           | 필수          | 즉시 로딩이거나 활성화된 시점에 브라우저로 전달하는 이미지 URL. 사용할 수 없는 이미지나 잘못된 URL은 오류 콜백을 일으킬 수 있습니다.                                                                        |
| `alt`                                             | `string`                                                                                           | 필수          | 대체 텍스트입니다. 장식 이미지에는 `""`를 사용하세요.                                                                                                                                                       |
| `width`, `height`                                 | 각각 `number`                                                                                      | `undefined`   | CSS 픽셀 단위의 HTML 이미지 치수로 전달합니다. 양의 정수를 사용하세요. 둘 다 truthy이면 래퍼의 기본 종횡비 계산에 사용합니다. 0이면 비율을 계산하지 않으며, 라이브러리는 치수의 유효성을 검사하지 않습니다. |
| `aspectRatio`                                     | `string`                                                                                           | `undefined`   | 래퍼의 인라인 CSS 종횡비입니다. 빈 문자열이나 잘못된 문자열도 치수 기반 계산보다 우선합니다. 예를 들어 `"16 / 9"`를 사용합니다.                                                                             |
| `eager`                                           | `boolean`                                                                                          | `false`       | 소스를 즉시 출력하고 `loading="eager"`를 설정합니다. 그 외에는 `loading="lazy"`를 설정하고 교차 후 소스를 지정합니다.                                                                                       |
| React `fetchPriority`, Vue/Svelte `fetchpriority` | `"high" \| "low" \| "auto"`                                                                        | `undefined`   | 브라우저의 가져오기 우선순위 힌트입니다. React 18은 소문자 HTML 속성을, React 19는 JSX 속성을 사용합니다.                                                                                                   |
| `rootMargin`                                      | `string`                                                                                           | `"200px 0px"` | 지연 활성화에 쓰는 뷰포트 교차 여백입니다. [지연 관찰 옵션](#lazyimageoptions)을 참고하세요.                                                                                                                |
| `sizes`                                           | `string`                                                                                           | `undefined`   | 반응형 소스 크기 목록이며 활성화 전에도 출력합니다.                                                                                                                                                         |
| React `srcSet`, Vue/Svelte `srcset`               | `string`                                                                                           | `undefined`   | 브라우저에 전달할 반응형 이미지 후보 목록이며 활성화 시 `src`와 함께 지정합니다.                                                                                                                            |
| 래퍼 클래스                                       | React `className?: string`, Svelte `class?: string`, Vue 클래스 폴스루 (`HTMLAttributes["class"]`) | `undefined`   | `.bh-masonry-image`에 클래스를 추가합니다. Vue는 다른 미선언 속성도 표준 폴스루로 래퍼에 전달합니다.                                                                                                        |
| 성공                                              | React `onLoad?: () => void`, Svelte `onload?: () => void`, Vue `load` 이벤트                       | `undefined`   | 인자 없음. `complete`와 `naturalWidth > 0`으로 확인한, 캐시에서 이미 로드된 이미지도 포함합니다.                                                                                                            |
| 실패                                              | React `onError?: () => void`, Svelte `onerror?: () => void`, Vue `error` 이벤트                    | `undefined`   | 인자 없음. 현재 이미지의 실패를 알리고 대기 상태를 종료합니다. 자동 재시도는 없습니다.                                                                                                                      |

`src`, `srcset`/`srcSet`, `sizes`가 바뀌면 내부 이미지가 교체되고 로드 상태가 초기화됩니다. 한 번 교차 범위에 들어온 래퍼는 소스가 바뀌어도 활성 상태를 유지합니다. 교체된 노드의 이벤트와 현재 소스의 중복 결과는 무시합니다. 지연 로딩 SSR에서는 내부 이미지의 `src`와 `srcset`을 생략합니다. 마운트 후 `IntersectionObserver`가 없으면 관찰 헬퍼가 즉시 소스를 활성화합니다. [이미지 트러블슈팅](./troubleshooting.ko.md)을 참고하세요.

## 커스텀 요소

### 등록 및 생명주기

`registerMasonryElements(): void`에는 인자가 없습니다. 이름이 비어 있으면 전역 레지스트리에 `bh-masonry`와 `bh-masonry-image`를 정의합니다. 반복 호출이 안전하며 `customElements`가 없으면 아무 작업도 하지 않습니다. 이미 등록된 정의가 우선합니다. 패키지는 `HTMLElementTagNameMap`에 `"bh-masonry": BhMasonryElement`와 `"bh-masonry-image": BhMasonryImageElement`를 추가합니다.

두 클래스는 상속받는 `HTMLElement` 멤버와 함께 다음 훅을 노출합니다.

| 훅                                                                                              | 동작                                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `static readonly observedAttributes: string[]`                                                  | 아래 각 요소의 표에 있는 관찰 대상 속성 전체를 나열합니다.                                                                                                                                                                                              |
| `connectedCallback(): void`                                                                     | Light DOM을 만들거나 재사용합니다. 그리드는 호스트 자식을 모으고 관찰과 배치를 시작합니다. 이미지는 속성을 맞추고 리스너를 연결한 뒤 즉시 로딩 또는 지연 관찰을 시작합니다.                                                                             |
| `disconnectedCallback(): void`                                                                  | 그리드는 엔진, 관찰자, 가상 렌더링 리스너를 해제합니다. 이미지는 지연 관찰을 취소하고 로드 및 오류 리스너를 제거합니다. 두 요소 모두 재연결에 사용할 내부 DOM을 보존합니다.                                                                             |
| `attributeChangedCallback(name: string, previous: string \| null, value: string \| null): void` | 이전 값과 같으면 무시합니다. 연결된 그리드는 센티널 설정을 즉시 갱신하거나 배치를 예약하고 필요에 따라 엔진이나 가상 관찰자를 다시 구성합니다. 이미지는 분리 상태에서도 소스 변경을 기록하고 연결 상태에서는 즉시 처리합니다. `null`은 속성 부재입니다. |

### `<bh-masonry>`

#### 그리드 HTML 속성

`getAttribute`로 읽는 모든 값은 `string \| null`입니다. 숫자 속성은 공백만 있는 값을 제외하고 `Number`로 변환하며 유한하지 않으면 생략한 것으로 처리합니다. 플래그는 속성이 없으면 표의 기본값을 적용하며 정확히 `"false"`인 경우에 끕니다. `""`와 `"0"` 등 그 밖의 값이 있으면 켭니다. `content-visibility`는 별도 규칙을 따릅니다.

| 속성                           | 변환 타입 또는 문법                  | 실제 기본값과 동작                                                                                                                              |
| ------------------------------ | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`                      | `number \| undefined`                | `undefined`이면 유동 열을 사용합니다. 1 이상의 유한값은 내림합니다.                                                                             |
| `min-column-width`             | CSS 최소 트랙 너비                   | 생략 시 CSS에서는 `16rem`, 가상 배치에서는 루트 글꼴 크기의 16배가 최소 너비입니다.                                                             |
| `gap`, `row-gap`, `column-gap` | CSS 간격 문자열                      | 생략 시 CSS 대체 값이나 공통 prop에 설명한 가상 간격 계산을 사용합니다.                                                                         |
| `dir`                          | `"ltr" \| "rtl" \| "auto"`           | 생략하거나 그 외 값을 사용하면 래퍼에 `dir`을 설정하지 않습니다. HTML 방향은 호스트나 조상에서 상속될 수 있습니다.                              |
| `native`                       | `NativeMasonryMode`                  | `"force"`, `"off"` 외의 값이나 생략은 `"auto"`로 처리합니다. 가상 모드가 우선합니다.                                                            |
| `preserve-scroll`              | `ScrollPreserveStrategy`             | 정확히 `"none"`이 아니면 `"anchor"`입니다. JS 배치에서 사용합니다.                                                                              |
| `observe-item-resize`          | 불리언 플래그                        | `true`. 엔진의 항목 관찰 여부를 제어합니다.                                                                                                     |
| `reach-end-margin`             | 교차 관찰 루트 여백 문자열           | `"200px 0px"`.                                                                                                                                  |
| `loading`, `has-more`          | 불리언 플래그                        | 각각 `false`, `true`. 센티널 관찰을 제어하며 `loading`은 `aria-busy="true"`를 설정합니다.                                                       |
| `virtual`                      | 불리언 플래그                        | `false`. `items`와 `renderItem` 프로퍼티가 필요합니다.                                                                                          |
| `overscan`                     | `number \| undefined`                | 생략하거나 숫자로 변환할 수 없으면 `300px`. 0 이하의 유한값은 0을 적용합니다.                                                                   |
| `estimated-item-height`        | `number \| undefined`                | 생략하거나 숫자로 변환할 수 없으면 `280px`. 0 이하의 유한값은 가상 계산에서 `280`으로 대체하고 containment에서는 변환한 값을 그대로 사용합니다. |
| `content-visibility`           | `""`, `"true"`, `"auto"`일 때 활성화 | 속성 생략, 그 외 값, 가상 모드 활성화 시 비활성화됩니다.                                                                                        |
| `intrinsic-size`               | CSS `contain-intrinsic-size` 문자열  | 실제 숫자 속성값으로 구성한 `auto none auto <estimated-item-height>px`가 기본값입니다. containment 활성화 시에만 사용합니다.                    |

#### 프로퍼티, 메서드 및 이벤트

| 멤버               | 타입                                                                             | 기본값과 동작                                                                                                                                                                                                                                             |
| ------------------ | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`            | `readonly T[] \| undefined`                                                      | `undefined`. 값을 할당하면 갱신을 예약하고, 연결 상태에서 길이가 바뀌면 센티널 관찰을 다시 시작합니다. 배열을 제자리에서 변경한 뒤에는 재할당하거나 `relayout()`을 호출해 배치를 갱신하세요.                                                              |
| `keyFn`            | `((item: T, index: number) => string \| number) \| undefined`                    | `undefined`. nullish 키는 0부터 시작하는 인덱스로 대체합니다. 함수가 바뀌면 높이 캐시를 비우고 다음 가상 배치에서 측정을 다시 시작합니다. 안정적이고 고유한 키를 사용하세요.                                                                              |
| `renderItem`       | `((item: T, index: number) => Node \| string \| null \| undefined) \| undefined` | `undefined`. 렌더러가 바뀌면 높이 캐시를 비우고 측정을 다시 시작합니다. 반환된 노드는 래퍼로 이동합니다. 문자열은 텍스트로 삽입하고 nullish 결과는 빈 텍스트로 처리합니다. 같은 키의 콘텐츠는 항목 동일성, 인덱스 또는 렌더러가 바뀌면 다시 렌더링합니다. |
| `scrollContainer`  | `HTMLElement \| Window \| null \| undefined`                                     | `undefined`. 공통 prop처럼 요소를 지정하면 스크롤 대상과 교차 루트가 바뀝니다. 프로퍼티를 바꾸면 센티널 관찰을 다시 시작하고 엔진과 가상 뷰포트 관찰자를 재설정합니다.                                                                                    |
| `relayout(): void` | 인자 및 반환값 없음                                                              | 분리 또는 초기화 전에는 아무 작업도 하지 않습니다. 그 외에는 갱신을 예약합니다. 가상 메트릭이 있으면 뷰포트를 다시 읽고 마운트된 항목을 다시 측정합니다.                                                                                                  |

그리드는 항상 빈 센티널을 생성하고 선언적 Light DOM 자식을 그리드 안으로 옮깁니다. 선언적 카드는 각각 직접 자식 HTML 요소 하나로 제공하세요. 상속받은 `class` 속성으로 호스트에 스타일을 적용할 수 있습니다. 배치 속성은 호스트에서 읽으며 각 속성에 대응하는 별도의 JavaScript 접근자는 없습니다. 데이터 모드에서는 해당 자식을 프래그먼트에 보관하고 자식 렌더링으로 돌아올 때 복원합니다. 업그레이드 전에 설정한 프로퍼티는 첫 연결 때 다시 적용합니다. 속성과 프로퍼티 변경에 따른 배치는 대체로 하나의 마이크로태스크에서 처리합니다. 센티널이 변경되면 관찰을 즉시 다시 시작할 수 있습니다. 재생성 시점에 이미 교차 중이면 콜백이 다시 실행될 수 있습니다.

| 이벤트             | 페이로드                                                                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `masonry-layout`   | `CustomEvent<MasonryLayoutMetrics>`. 엔진 또는 가상 배치가 끝나면 `detail`로 메트릭을 전달합니다.                                                                               |
| `masonry-reachend` | `detail === null`인 `CustomEvent`. `has-more`가 활성이고 `loading`이 비활성이며 `IntersectionObserver`를 사용할 수 있어야 합니다. 리스너 설치 전에도 관찰을 시작할 수 있습니다. |

두 이벤트는 버블링되며 `composed`가 활성이고 취소할 수 없습니다.

### `<bh-masonry-image>`

#### 이미지 HTML 속성

속성값은 문자열이며 생략 시 `null`입니다. 즉시 로딩, 이전 활성화, 교차 중 하나에 해당하면 소스 속성을 적용합니다. 이 요소는 위 생명주기 훅을 제공하며 HTML 속성으로 내부 이미지를 설정합니다. `class` 등 상속받은 표준 속성은 호스트에 적용합니다.

| 속성                     | 문법                                                  | 실제 기본값과 동작                                                                                                                                                                     |
| ------------------------ | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`, `srcset`, `sizes` | 각각 이미지 URL, 반응형 이미지 후보, 반응형 크기 목록 | 기본값 없음. 어느 하나라도 바뀌면 내부 이미지를 교체합니다. `sizes`는 활성화 전에도 전달합니다. 두 소스 속성이 모두 없으면 지연 관찰을 시작하지 않습니다.                              |
| `alt`                    | 대체 텍스트                                           | 생략 시 `""`.                                                                                                                                                                          |
| `width`, `height`        | CSS 픽셀 단위 HTML 이미지 치수                        | 기본값 없이 그대로 전달합니다. `Number`로 변환한 두 값이 모두 0보다 클 때만 비율을 계산합니다. 양의 정수 치수를 사용하세요.                                                            |
| `aspect-ratio`           | CSS 종횡비 문자열                                     | 생략 시 치수에서 비율을 계산하고 계산할 수 없으면 인라인 비율을 설정하지 않습니다. 잘못된 값을 명시하면 치수 기반 계산을 건너뜁니다.                                                   |
| `eager`                  | 불리언 플래그                                         | `false`. `"false"` 외의 값이 있으면 `loading="eager"`를 설정하고 소스를 활성화합니다. 그 외에는 `loading="lazy"`를 사용합니다. 한 번 교차하면 소스 변경 후에도 활성 상태를 유지합니다. |
| `fetchpriority`          | `"high" \| "low" \| "auto"`                           | 기본값 없음. 브라우저 힌트로 전달합니다.                                                                                                                                               |
| `root-margin`            | 교차 관찰 루트 여백 문자열                            | `"200px 0px"`. `IntersectionObserver`가 없으면 관찰 요청 시 즉시 활성화합니다.                                                                                                         |

#### 이벤트

`image-load`와 `image-error`는 `detail === null`인 `CustomEvent`입니다. 버블링되며 `composed`가 활성이고 취소할 수 없습니다. `naturalWidth > 0`이고 로드가 끝난 캐시 이미지도 성공에 포함하며 이 경로는 마이크로태스크에서 알립니다. 성공과 실패 모두 대기 상태를 종료합니다. 같은 결과의 반복, 교체된 이미지의 이벤트, 분리 중 도착한 결과는 무시합니다. 실패한 소스의 자동 재시도는 없습니다.

## 공통 스타일시트 및 DOM 훅

### CSS 사용자 정의 속성

등록되지 않은 CSS 사용자 정의 속성이며 JavaScript에서 전달하는 값은 `string` 또는 미설정 상태입니다. 그리드에서 설정하거나 조상에서 상속하세요. 어댑터는 전달한 스타일링 prop이나 HTML 속성을 그리드 인라인 값으로 설정하며 containment를 켜면 내재 크기 기본값도 설정합니다. 사용처 CSS 선언에 맞는 값을 써야 하며 유효하지 않은 토큰은 계산 시 해당 선언을 무효화할 수 있습니다. 가상 기하 정보는 아래의 측정과 옵션 경로를 사용하므로 CSS 트랙 오버라이드로 가상 열의 기하 정보를 지정할 수 없습니다.

| 속성                       | CSS 값 타입                                      | CSS 대체 값 및 효과                                                                                            |
| -------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `--masonry-columns`        | `grid-template-columns` 값                       | `repeat(auto-fill, minmax(min(100%, var(--masonry-min-col-width, 16rem)), 1fr))`. 비가상 열 트랙을 제어합니다. |
| `--masonry-min-col-width`  | 기본 트랙 템플릿에 들어가는 CSS 길이 또는 백분율 | `16rem`. 기본 유동 트랙 템플릿에서만 사용합니다.                                                               |
| `--masonry-gap`            | 음수가 아닌 CSS 길이·백분율 또는 `normal`        | 축별 오버라이드가 없으면 각 축에 `1rem`을 적용합니다.                                                          |
| `--masonry-row-gap`        | 음수가 아닌 CSS 길이·백분율 또는 `normal`        | `var(--masonry-gap, 1rem)`. CSS 블록 축 간격을 설정합니다.                                                     |
| `--masonry-col-gap`        | 음수가 아닌 CSS 길이·백분율 또는 `normal`        | `var(--masonry-gap, 1rem)`. CSS 인라인 축 간격을 설정합니다.                                                   |
| `--masonry-intrinsic-size` | `contain-intrinsic-size` 값                      | 스타일시트 대체 값은 `auto none auto 280px`입니다. containment 마커가 있는 그리드의 직접 자식에 사용합니다.    |

### 선택자, 속성 및 애니메이션

| 훅                                | 의미                                                                                                                                                                                                                                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `.bh-masonry-wrapper`             | `@container masonry`에서 사용하는 이름 `masonry`의 인라인 크기 쿼리 컨테이너입니다.                                                                                                                                                                                                                                            |
| `.bh-masonry`                     | 기본 CSS Grid입니다. 직접 자식에는 `align-self: start`, `min-inline-size: 0`, `overflow-anchor: auto`를 설정합니다.                                                                                                                                                                                                            |
| `.bh-masonry-item`                | 데이터 항목의 생성된 래퍼입니다. 가상 모드에서는 `top: 0; left: 0`에서 절대 배치하며 `will-change: transform`을 설정합니다. 어댑터는 픽셀 단위 너비와 `translate3d(left, top, 0)`을 쓰고 그리드 `block-size`를 전체 높이로 설정합니다.                                                                                         |
| `.bh-masonry-sentinel`            | 그리드의 형제 요소로 `min-block-size: 1px`와 `overflow-anchor: none`을 적용합니다. 로딩 중에는 `aria-busy="true"`를 설정하고 그 외에는 속성을 생략합니다.                                                                                                                                                                      |
| `data-masonry-mode`               | 그리드 모드 `"native"`, `"js"`, `"virtual"`. 가상 모드에서는 `display: block`과 `position: relative`를 적용합니다.                                                                                                                                                                                                             |
| `data-masonry-native`             | `"true"`이면 네이티브 CSS 기능 쿼리를 적용합니다. 프레임워크는 하이드레이션 전에 네이티브를 허용하는 비가상 그리드에 이 마커를 출력할 수 있습니다. 연결된 엔진은 네이티브 모드에서만 설정합니다. CSS에서는 지원되는 경우 `display: grid-lanes`를 적용하고, 그 외에는 지원되는 경우 `grid-template-rows: masonry`를 적용합니다. |
| `data-masonry-content-visibility` | `"auto"`이면 직접 자식에 `content-visibility: auto`와 내재 크기 대체 값을 적용합니다. 가상 모드에서 어댑터는 이 속성을 생략합니다.                                                                                                                                                                                             |
| `data-masonry-index`              | 가상 항목 래퍼의 0부터 시작하는 원본 인덱스로, 문자열로 직렬화합니다.                                                                                                                                                                                                                                                          |
| `.bh-masonry-image`               | 넘치는 콘텐츠를 자릅니다. 이미지 래퍼에는 명시하거나 계산한 종횡비를 인라인으로 설정합니다.                                                                                                                                                                                                                                    |
| `.bh-masonry-image.pending`       | 결과 대기 중에는 그래디언트에 `bh-masonry-shimmer` 키프레임(`1.5s linear infinite`)을 적용합니다.                                                                                                                                                                                                                              |
| `.bh-masonry-image img`           | `object-fit: cover`로 두 논리 축을 채우는 블록 이미지이며 초기 불투명도는 0입니다. 어댑터는 `decoding="async"`를 설정합니다.                                                                                                                                                                                                   |
| `.bh-masonry-image img.loaded`    | 로드 성공 시 `200ms ease` 전환으로 불투명하게 표시합니다. `prefers-reduced-motion: reduce`에서는 전환과 반짝임 효과를 끕니다.                                                                                                                                                                                                  |

## 코어 API

### 배치 엔진 및 네이티브 감지

```ts
new MasonryEngine(container: HTMLElement, options?: MasonryOptions)
createMasonry(container: HTMLElement, options?: MasonryOptions): MasonryEngine
computeMasonryOffsets(heights: number[], colCount: number, rowGap: number): number[]
detectNativeMasonry(): NativeMasonrySupport
shouldUseNativeMasonry(mode?: NativeMasonryMode): boolean
```

생성자와 팩토리는 기존 HTML 그리드에 연결됩니다. 옵션 기본값은 `{}`입니다. 그리드마다 엔진 하나를 연결하고 번들 CSS를 사용할 때는 `.bh-masonry`를 붙이세요. 생성자는 모드를 한 번 정하고 메트릭을 초기화한 뒤 dataset 마커를 설정하고 사용 가능한 관찰자를 연결하여 `refresh()`를 호출합니다. 항목은 DOM 순서의 직접 자식 HTML 요소입니다. JS 경로는 계산된 열과 행 간격, 항목 테두리 상자를 읽고 인라인 `margin-block-start`를 일괄 적용한 뒤 조건에 맞으면 스크롤을 보정합니다. JS는 계산된 행 간격의 숫자 앞부분을 파싱하며 `normal`처럼 파싱할 수 없는 값은 0으로 처리합니다. 계산된 트랙 목록에서 줄 이름과 `none`을 건너뛰고 숫자 `repeat()`를 펼쳐 열을 세며, 최소 열 수는 1입니다. 이 인라인 속성은 엔진에 맡기세요. 네이티브 배치는 선택된 항목의 기존 인라인 블록 시작 여백을 지웁니다. 엔진 해제 시 관리하던 여백을 지우며 이전 값을 복원하지 않습니다.

`computeMasonryOffsets`는 순수 함수입니다. 테두리 상자 높이와 행 간격은 음이 아닌 유한한 CSS 픽셀 단위 값, 열 수는 정수로 전달하세요. 그리드 행 순서에 따라 0 또는 음수인 블록 시작 오프셋을 반환합니다. 빈 입력이면 `[]`, `colCount <= 1`이면 모두 0입니다. 그 밖의 잘못된 입력은 보정하지 않으며 유효하지 않은 결과가 나올 수 있습니다. [배치 동작](./behavior.ko.md)을 참고하세요.

`detectNativeMasonry()`는 전역 `CSS.supports("display", "grid-lanes")`, `CSS.supports("grid-template-rows", "masonry")` 순으로 검사합니다. 둘 다 실패하거나 API가 없으면 `"none"`을 반환합니다. `shouldUseNativeMasonry()`의 기본값은 `"auto"`입니다. `"off"`는 감지 없이 false를 반환합니다. `"force"`는 `"auto"`와 동일한 지원 검사를 거칩니다.

#### 엔진 메서드

모든 메서드는 인자 없이 호출합니다. 소유 창이 없으면 배치를 실행하지 않습니다.

| 메서드                               | 동작                                                                                                                                                                   |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layout(): void`                     | 예약된 프레임을 취소하고 항목을 동기화한 뒤 즉시 배치합니다. 직전과 배치 값이 같아도 메트릭을 갱신하고 `onLayout`을 호출합니다. 종료 후에는 아무 작업도 하지 않습니다. |
| `scheduleLayout(): void`             | 중복 요청을 하나의 애니메이션 프레임으로 합칩니다. 소유 창에 `requestAnimationFrame`이 없으면 동기 실행합니다. 종료 후에는 아무 작업도 하지 않습니다.                  |
| `refresh(): void`                    | 직접 자식과 해당 크기 관찰을 동기화한 뒤 배치를 예약합니다. 종료 후에는 아무 작업도 하지 않습니다.                                                                     |
| `getMetrics(): MasonryLayoutMetrics` | 얕은 복사본을 반환합니다. 첫 배치 전에는 두 개수가 모두 0입니다. 종료 후에도 마지막 스냅샷을 읽을 수 있습니다.                                                         |
| `destroy(): void`                    | 예약 작업을 취소하고 두 관찰자를 해제하며 관리한 여백, 항목 상태, `data-masonry-mode`, `data-masonry-native`를 지웁니다. 반복 호출이 가능합니다.                       |

#### `MasonryOptions`

| 필드                 | 타입                                      | 기본값과 동작                                                                                                                                                                            |
| -------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `native?`            | `NativeMasonryMode`                       | `"auto"`. 위 네이티브 감지를 참고하세요.                                                                                                                                                 |
| `preserveScroll?`    | `ScrollPreserveStrategy`                  | `"anchor"`. 엔진이 관리하는 JS 여백이 바뀌고 조건을 충족하면 보이는 앵커를 기준으로 보정합니다.                                                                                          |
| `scrollContainer?`   | `HTMLElement \| Window \| null`           | 생략과 `null`은 그리드 소유 창을 사용합니다. 소유 뷰가 없으면 `ScrollPreserver`가 전역 창을 대신 사용합니다.                                                                             |
| `itemSelector?`      | `string`                                  | `undefined` 또는 `""`이면 모든 직접 자식 HTML 요소를 선택합니다. 비어 있지 않으면 `querySelectorAll` 결과 중 직접 자식 HTML 요소만 사용합니다. 잘못된 문법은 DOM 선택자 오류를 던집니다. |
| `observeMutations?`  | `boolean`                                 | `false`가 아니고 `MutationObserver`가 있을 때 직접 자식 목록의 변경을 관찰합니다. 수동 동기화에는 `refresh()`를 사용하세요.                                                              |
| `observeItemResize?` | `boolean`                                 | `false`가 아니고 `ResizeObserver`가 있을 때 선택된 직접 자식의 테두리 상자를 관찰합니다. API가 있으면 컨테이너 자체는 계속 관찰합니다.                                                   |
| `onLayout?`          | `(metrics: MasonryLayoutMetrics) => void` | `undefined`. 배치가 끝날 때마다 복사본을 받습니다. 콜백에서 발생한 예외는 해당 호출에서 전파됩니다.                                                                                      |

#### 배치 타입

| 내보내기                 | 정의와 해석                                                                                                                                                                                                                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NativeMasonryMode`      | `"auto" \| "force" \| "off"`.                                                                                                                                                                                                                                                                                                         |
| `NativeMasonrySupport`   | `"grid-lanes" \| "masonry" \| "none"`.                                                                                                                                                                                                                                                                                                |
| `ScrollPreserveStrategy` | `"anchor" \| "none"`.                                                                                                                                                                                                                                                                                                                 |
| `MasonryLayoutMetrics`   | `columnCount: number`, `itemCount: number`, `mode: "native" \| "js" \| "virtual"`, `renderedCount?: number`, `totalHeight?: number`. 개수에는 단위가 없습니다. 어댑터는 가상 모드에서 `renderedCount`(마운트된 항목 수)와 `totalHeight`(CSS 픽셀)를 채웁니다. 엔진은 선택된 직접 자식 HTML 요소 수를 보고하며 가상 필드는 생략합니다. |

### 스크롤 보존

```ts
new ScrollPreserver(container?: HTMLElement | Window | null)
readonly scrollContainer: HTMLElement | Window | null
capture(items: readonly HTMLElement[], rects?: readonly Pick<DOMRectReadOnly, "top" | "bottom">[]): Snapshot
restore(snapshot: Snapshot): number
```

생성자에서 대상을 생략하거나 `null`을 전달하면 전역 창을 사용합니다. 전역 창이 없으면 `null`입니다. `capture`는 항목 인덱스에 맞춰 전달받은 사각형을 사용하고 부족한 항목은 DOM에서 읽습니다. 뷰포트 상단에 걸치는 첫 교차 항목, 그런 항목이 없으면 상단 아래에서 가장 가까운 교차 항목을 선택합니다. 요소 뷰포트 상단은 테두리 상자의 상단에 `clientTop`을 더한 값이고 창 뷰포트 상단은 0입니다.

`Snapshot`은 `anchor: HTMLElement | null`, `beforeTop: number`, `scrollTop: number`로 구성합니다. 두 숫자의 단위는 CSS 픽셀이며 각각 뷰포트에 상대적인 앵커 상단과 캡처 시점의 스크롤 위치입니다. 조건에 맞는 앵커가 없으면 `anchor`는 `null`, `beforeTop`은 0입니다.

`restore`는 스크롤 대상이 없거나, 캡처한 위치가 `1px` 이하이거나, 앵커가 없거나 분리됐거나, 요청 보정량의 절댓값이 `0.5px` 이하이면 건너뜁니다. 그 밖에는 창의 `scrollBy(0, delta)`를 호출하거나 요소의 `scrollTop`에 보정량을 더합니다. 부호 있는 요청 보정량을 CSS 픽셀로 반환하고 건너뛴 경우에는 0을 반환합니다. 브라우저의 스크롤 범위에 따라 실제 이동량은 더 작을 수 있습니다.

### 가상 배치 및 측정

#### 순수 계산 함수

```ts
resolveColumnGeometry(containerWidth: number, columns: number | undefined, minColumnWidth: number, columnGap: number): VirtualColumnGeometry
computeVirtualLayout(heights: readonly number[], options: VirtualMasonryOptions): {
  items: VirtualItemLayout[];
  columns: VirtualItemLayout[][];
  totalHeight: number;
}
sliceVirtualWindow(columns: readonly (readonly VirtualItemLayout[])[], totalHeight: number, viewportTop: number, viewportHeight: number, overscan?: number): VirtualWindow
```

- `resolveColumnGeometry`는 너비와 간격을 CSS 픽셀로 받습니다. 컨테이너 너비가 0 이하이거나 유한하지 않으면 너비 0의 열 하나를 반환합니다. 명시한 열 수가 1 이상인 유한값이면 내림합니다. 그 외에는 `floor((containerWidth + gap) / (minWidth + gap))`을 최소 1로 제한해 유동 열 수를 구합니다. 잘못된 최소 너비는 `256px`, 0 이하 또는 유한하지 않은 간격은 0으로 처리합니다. 열 너비는 열 사이 간격을 제외한 공간을 열 수로 나눈 값이며 하한은 0입니다.
- `computeVirtualLayout`은 가장 짧은 논리 열에 항목을 넣으며 높이가 같으면 열 인덱스가 가장 작은 곳을 우선합니다. 인덱스에 해당하는 높이가 없거나 0 이하이거나 유한하지 않으면 추정값을 사용합니다. 전체 항목은 원본 순서, 열별 목록은 배치 순서로 반환합니다. 전체 높이는 마지막 행 간격을 제외합니다. 항목 수가 0 이하면 빈 배열 두 개와 높이 0을 반환합니다. 정수 항목 수와 유한한 기하 값을 전달하세요. 유효하지 않은 배열 길이는 `RangeError`를 던질 수 있으며 유한하지 않은 치수는 잘못된 위치로 전파될 수 있습니다.
- `sliceVirtualWindow`는 유효한 기하 값으로 배치한 결과처럼 배치 순으로 정렬되고 상단과 하단 위치가 단조 증가하는 열 목록을 받습니다. 각 열을 이진 탐색하고 overscan을 포함한 가시 범위 경계에 닿는 항목도 포함합니다. 길이와 오프셋은 그리드 기준 CSS 픽셀입니다. 음수 뷰포트 높이는 0으로 제한합니다. overscan 기본값은 `300`이며 0 이하이거나 유한하지 않으면 0입니다. 항목은 원본 인덱스 순으로 정렬하며 `totalHeight`는 전달받은 값을 반환합니다.

#### `VirtualMasonryController`

`new VirtualMasonryController()`는 인자 없이 빈 키별 높이 캐시로 시작합니다. DOM이 필요하지 않으며 관찰자를 소유하지 않습니다.

| 메서드                                                                                                                                                        | 동작                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `measure(key: string \| number, height: number): boolean`                                                                                                     | CSS 픽셀 단위의 양의 유한 높이를 저장하며 실제 저장 시 true를 반환합니다. 잘못된 높이와 기존 값과의 차이가 `0.5px` 미만인 값은 무시합니다.                                                                           |
| `getHeight(key: string \| number): number \| undefined`                                                                                                       | 캐시의 CSS 픽셀 높이를 반환하며 키가 없으면 `undefined`입니다.                                                                                                                                                       |
| `prune(activeKeys: ReadonlySet<string \| number>): void`                                                                                                      | 입력 집합에 없는 키의 캐시 높이를 삭제합니다.                                                                                                                                                                        |
| `clear(): void`                                                                                                                                               | 인자 없이 캐시를 비웁니다.                                                                                                                                                                                           |
| `compute(keys: readonly (string \| number)[], options: Omit<VirtualMasonryOptions, "itemCount">, viewportTop: number, viewportHeight: number): VirtualWindow` | `keys.length`를 항목 수로 사용하고 키 순으로 높이를 찾습니다. 없는 키는 추정값을 사용합니다. `options.overscan`을 적용해 `sliceVirtualWindow`에서 가시 범위를 추립니다. 캐시는 유지하며 중복 키는 높이를 공유합니다. |

#### 가상 배치 타입

| 내보내기                | 필드와 단위                                                                                                                                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `VirtualColumnGeometry` | `columnCount: number`(열 수), `columnWidth: number`(CSS 픽셀).                                                                                                                                                                                         |
| `VirtualItemLayout`     | `index: number`, `column: number`(각각 0부터 시작하는 원본·논리 열 인덱스), `top: number`, `left: number`, `width: number`, `height: number`(CSS 픽셀). RTL에서도 `left`는 물리 좌표입니다.                                                            |
| `VirtualWindow`         | `items: VirtualItemLayout[]`(원본 순서), `totalHeight: number`(CSS 픽셀), `startIndex: number` 및 `endIndex: number`(양끝을 포함한 원본 인덱스 최솟값과 최댓값, 비어 있으면 각각 `0`, `-1`). 두 인덱스 사이에 마운트되지 않은 항목이 있을 수 있습니다. |

아래는 `computeVirtualLayout`과 컨트롤러에서 사용하는 `VirtualMasonryOptions` 필드입니다.

| 필드                                 | 타입          | 기본값과 동작                                                                                          |
| ------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------ |
| `itemCount`                          | `number`      | `computeVirtualLayout`에는 유한 정수가 필요합니다. 컨트롤러는 `keys.length`를 사용합니다.              |
| `columnCount`                        | `number`      | 필수 유한 열 수입니다. 내림한 후 최소 1로 제한합니다.                                                  |
| `columnWidth`, `rowGap`, `columnGap` | 각각 `number` | 필수인 유한 CSS 픽셀 값입니다. 음수는 0으로 제한합니다.                                                |
| `estimatedItemHeight`                | `number`      | 필수 CSS 픽셀 추정값입니다. 0 이하이거나 유한하지 않으면 `280`을 사용합니다.                           |
| `overscan?`                          | `number`      | 컨트롤러 가시 범위 계산에서 기본 `300px`입니다. 전체 배치 계산에서는 무시합니다.                       |
| `rtl?`                               | `boolean`     | 실제 기본값은 `false`입니다. true이면 물리 열 위치를 반전하고 논리 열 인덱스와 원본 순서를 유지합니다. |

### DOM 헬퍼

#### CSS 값 계산

| 시그니처                                                                                                                                    | 동작                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `parseCssLength(value: string \| undefined, rootFontSize: number, fallback: number): number`                                                | 모두 필수 인자입니다. 공백을 제거하고 앞부분의 숫자를 파싱합니다. 유한한 숫자 앞부분이 있고 문자열이 대소문자를 구분하는 `rem`으로 끝나면 전달한 루트 글꼴 크기(CSS 픽셀)를 곱합니다. 그 외에는 앞부분의 숫자를 CSS 픽셀로 반환합니다. 생략값, 빈 문자열, 파싱할 수 없는 값은 전달한 대체 값을 반환합니다. 음수는 그대로 유지합니다. |
| `resolveColumnTracks(columns: number \| undefined): string \| undefined`                                                                    | 인자는 필수입니다. 1 이상의 유한 열 수를 내림해 `repeat(n, minmax(0, 1fr))`를 반환합니다. 그 외에는 `undefined`를 반환합니다.                                                                                                                                                                                                        |
| `resolveIntrinsicSize(useContentVisibility: boolean, intrinsicSize: string \| undefined, estimatedItemHeight: number): string \| undefined` | 모두 필수 인자입니다. 활성화되면 명시 문자열이나 높이를 넣은 `auto none auto <height>px`를 반환합니다. 비활성화되면 `undefined`를 반환합니다. CSS 문법과 높이 유효성은 검사하지 않습니다.                                                                                                                                            |

#### 가상 뷰포트와 항목 관찰

```ts
readVirtualViewportMetrics(element: HTMLElement, options: VirtualViewportOptions, fallbackWidth?: number): VirtualViewportMetrics | null
observeVirtualViewport(element: HTMLElement, options: VirtualViewportOptions, onUpdate: (metrics: VirtualViewportMetrics) => void): () => void
observeVirtualItemHeight(node: HTMLElement, itemKey: string | number, controller: VirtualMasonryController, onChange: () => void): () => void
```

- `readVirtualViewportMetrics`의 `fallbackWidth`는 기본 `960px`입니다. 소유 창이 없으면 `null`을 반환합니다. 0이 아닌 `clientWidth` 또는 경계 사각형 너비를 사용하고, 그 결과가 0 이하면 대체 너비를 사용합니다. 계산된 루트 글꼴 크기나 `16px`을 적용합니다. 스크롤 대상이 요소이면 스크롤 요소 사각형 상단에서 그리드 사각형 상단을 뺀 값을 0 이상으로 제한해 뷰포트 상단을 구합니다. 높이는 `clientHeight`, 사각형 높이, `600px` 순입니다. 창이거나 대상 생략 시 그리드 사각형 상단의 부호를 바꾼 값을 0 이상으로 제한하고 높이는 소유 창의 `innerHeight` 또는 `900px`를 사용합니다.
- `observeVirtualViewport`는 `data-masonry-mode="virtual"`을 설정한 뒤 초기 대체 너비 `960px`로 즉시 측정합니다. 다음부터는 마지막 너비를 대체 값으로 사용합니다. 대상의 스크롤, 소유 창의 크기 변경, 지원되는 경우 그리드 크기 변경을 감지합니다. 지원 시 애니메이션 프레임으로 갱신을 합치며 그 외에는 이벤트 콜백에서 동기로 읽습니다. 소유 창이 없으면 `onUpdate`를 호출하지 않습니다. 정리 함수는 예약 작업을 취소하고 관찰자와 리스너를 해제한 뒤 마커 값이 여전히 `"virtual"`이면 제거합니다.
- `observeVirtualItemHeight`는 노드의 사각형 높이를 즉시 측정하고 가능한 경우 테두리 상자를 관찰합니다. 크기 변경 시 첫 테두리 상자의 블록 크기 또는 다시 읽은 사각형 높이를 사용합니다. 컨트롤러가 측정값을 저장한 경우에만 `onChange`를 호출합니다. 정리 함수는 관찰자를 해제하고 캐시의 측정값을 유지합니다.

`VirtualViewportMetrics`는 CSS 픽셀 단위의 `containerWidth: number`, `rowGap: number`, `columnGap: number`, `minColWidth: number`, `viewportTop: number`, `viewportHeight: number`와 `isRtl: boolean`으로 구성합니다.

| `VirtualViewportOptions` 필드 | 타입                            | 기본값과 동작                                                                                                                                            |
| ----------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minColumnWidth?`             | `string`                        | `undefined`이면 계산된 루트 글꼴 크기의 16배입니다. CSS 트랙 최소 너비를 측정하는 대신 옵션을 직접 읽습니다.                                             |
| `gap?`                        | `string`                        | `undefined`. 두 축의 간격을 공통으로 덮어씁니다.                                                                                                         |
| `rowGap?`, `columnGap?`       | 각각 `string`                   | `undefined`. 축별 값, 공통 옵션, 계산된 축별 간격 순으로 사용합니다. 값이 없거나 파싱할 수 없으면 `parseCssLength`에 전달한 대체 값 `16px`을 사용합니다. |
| `dir?`                        | `"ltr" \| "rtl" \| "auto"`      | `undefined`. LTR/RTL 명시가 우선이며 auto 또는 생략 시 계산된 방향을 읽습니다.                                                                           |
| `scrollContainer?`            | `HTMLElement \| Window \| null` | `undefined`. nullish 값은 소유 창을 사용합니다. 창을 명시하면 리스너 대상이 바뀌며 기하 정보는 계속 소유 창에서 읽습니다.                                |

#### 센티널 관찰

`observeSentinel(element: HTMLElement, options: SentinelOptions, onReachEnd: () => void): () => void`는 인자 세 개가 모두 필요합니다. 교차 관찰자 하나로 교차 항목을 처음 포함한 콜백 묶음에서 콜백을 실행합니다. 교차 항목이 없는 묶음이 오면 다시 호출할 수 있는 상태가 됩니다. 비활성화되거나 API가 없으면 콜백을 호출하지 않고 아무 작업도 하지 않는 함수를 반환합니다. 그 외에는 반환 함수로 관찰을 해제합니다.

| `SentinelOptions` 필드 | 타입                            | 기본값과 동작                                                                                                           |
| ---------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `scrollContainer?`     | `HTMLElement \| Window \| null` | `undefined`. 요소를 주면 관찰 루트로 사용합니다. 창, `null`, 생략은 뷰포트를 사용합니다.                                |
| `rootMargin?`          | `string`                        | `"200px 0px"`. CSS 픽셀 또는 백분율 오프셋 1~4개를 전달하세요. 문법이 잘못되면 관찰자 생성자가 예외를 던질 수 있습니다. |
| `hasMore?`             | `boolean`                       | `true`. false이면 관찰을 건너뜁니다.                                                                                    |
| `loading?`             | `boolean`                       | `false`. true이면 관찰을 건너뜁니다.                                                                                    |

### 이미지 지연 관찰

`observeLazyImage(el: Element, onEnter: () => void, options?: LazyImageOptions): () => void`의 옵션 기본값은 `{}`입니다. 루트, 공백을 정규화한 여백, 중복을 제거해 정렬한 임곗값이 같으면 관찰자를 공유합니다. 교차 시 해당 콜백을 관찰 목록에서 제거한 뒤 한 번 호출합니다. 반환한 정리 함수는 반복 호출해도 안전하며 해당 콜백을 해제하고 공유 풀이 비면 제거합니다. `IntersectionObserver`가 없으면 `onEnter`를 동기 호출하고 아무 작업도 하지 않는 함수를 반환합니다.

#### `LazyImageOptions`

| 필드          | 타입                          | 기본값과 동작                                                                                                                                                                                             |
| ------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `root?`       | `Element \| Document \| null` | `null`이면 뷰포트를 사용합니다. 그 외에는 전달한 교차 루트를 사용합니다.                                                                                                                                  |
| `rootMargin?` | `string`                      | `"0px"`. CSS 픽셀 또는 백분율 오프셋 1~4개를 전달하세요. 문법이 잘못되면 관찰자 생성자가 예외를 던질 수 있습니다. 이미지 컴포넌트 기본값은 `"200px 0px"`입니다.                                           |
| `threshold?`  | `number \| number[]`          | `0`. 0 이상 1 이하의 비율입니다. 배열 원본을 변경하지 않고 중복을 제거한 뒤 정렬합니다. 범위를 벗어난 값은 예외를 일으킬 수 있습니다. 호출 여부는 관찰자가 전달한 항목의 `isIntersecting`으로 결정합니다. |
