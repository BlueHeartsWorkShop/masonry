# 트러블슈팅 및 운영 매뉴얼

[English](./troubleshooting.md) · [← README](../README.md)

렌더링 모드를 고르고, 장애를 진단하고, 접근성·보안 제약을 확인할 때 사용하는 매뉴얼입니다. 지금 장애가 발생했다면 [빠른 참조](#장애-유형과-빠른-참조-qrh)로 이동합니다. 아래의 prop 이름은 React, Vue, Svelte에서 쓰는 camelCase 표기입니다. Web Components는 kebab-case 속성(`content-visibility`, `estimated-item-height`)을 사용하며, `items`, `keyFn`, `renderItem`, `scrollContainer`는 JavaScript 프로퍼티입니다.

## 모드 선택 기준표

### 렌더링 모드

항목 수는 선택을 시작하기 위한 기준이며 라이브러리가 강제하는 한계가 아닙니다. 실제 카드와 대상 기기에서 프로파일링합니다.

| 기준           | 표준(기본값)                                 | `contentVisibility`(`deferOffscreen`)    | `virtual`                                         |
| -------------- | -------------------------------------------- | ---------------------------------------- | ------------------------------------------------- |
| 항목 수        | 수백 개 미만의 낮은 구간                     | 수백 개                                  | 수백~수천 개 또는 끝이 없는 피드                  |
| 높이 편차      | 제한 없음                                    | 제한 없음. 추정치에 가까울수록 유리      | 제한 없음. 추정치가 틀리면 스크롤바가 움직임      |
| DOM 크기       | 모든 항목                                    | 모든 항목. 화면 밖의 layout·paint는 생략 | 뷰포트와 `overscan` 범위만                        |
| 열 배정        | `i % 열 개수`(JS) 또는 브라우저(네이티브)    | 표준과 동일                              | 가장 짧은 열                                      |
| 스크롤 앵커    | `preserveScroll`(JS) 또는 브라우저(네이티브) | 표준과 동일                              | `preserveScroll`이 적용되지 않음                  |
| 요구 사항      | 없음                                         | 없음                                     | `items`와 항목 렌더러                             |
| 화면 밖 콘텐츠 | DOM에 있음                                   | DOM에 있음                               | 마운트되지 않음: 검색·포커스 불가, 내부 상태 소실 |

- `deferOffscreen`이라는 prop은 없습니다. 화면 밖 렌더링 지연은 `contentVisibility`(`true` 또는 `'auto'`)로 켭니다.
- `virtual`이 우선합니다. 가상화가 동작하면 `contentVisibility`와 `native`는 무시됩니다.
- JavaScript 패킹에서 `contentVisibility`를 켜면 엔진은 아직 렌더링되지 않은 카드의 자리표시 높이를 측정합니다. 카드가 렌더링되면 다시 배치합니다. `estimatedItemHeight` 또는 `intrinsicSize`를 실제 높이에 가깝게 지정합니다.

### `native`

| 값               | 동작                                                                      | 선택 조건                                          |
| ---------------- | ------------------------------------------------------------------------- | -------------------------------------------------- |
| `'auto'`(기본값) | Grid Lanes, CSS masonry 순으로 사용하고 없으면 JavaScript 패킹            | 브라우저마다 배치가 달라도 되는 경우               |
| `'force'`        | JavaScript 폴백까지 **`'auto'`와 동일**합니다. 아무것도 강제하지 않습니다 | 네이티브 배치를 필수로 만드는 용도로 쓰지 않습니다 |
| `'off'`          | 항상 CSS Grid와 JavaScript 패킹                                           | 모든 환경에서 같은 열 배정과 동작이 필요한 경우    |

### `preserveScroll`

| 값                 | 동작                                                              | 선택 조건                                             |
| ------------------ | ----------------------------------------------------------------- | ----------------------------------------------------- |
| `'anchor'`(기본값) | JavaScript 엔진이 다시 배치할 때 화면에 보이는 카드의 위치를 유지 | 뷰포트 위쪽에서 카드가 로드되거나 늘어나는 경우       |
| `'none'`           | 라이브러리의 보정 없음. 브라우저의 스크롤 앵커링은 동작할 수 있음 | 애플리케이션이나 라우터가 스크롤 위치를 관리하는 경우 |

`'top'` 값은 없습니다. 데이터를 교체한 뒤(예: 새 필터) 맨 위로 이동하려면 스크롤 컨테이너에서 `scrollTo({ top: 0 })`을 호출합니다. `preserveScroll`은 JavaScript 패킹에만 영향을 줍니다. 네이티브 모드와 가상화 모드는 이 값을 사용하지 않습니다.

## 장애 유형과 빠른 참조 (QRH)

강제로 다시 배치하려면 컴포넌트의 `relayout()`(Svelte `bind:this`, React `ref`, Vue 템플릿 ref, Web Component 요소)을, 코어에서는 `engine.refresh()`를 호출합니다.

| 증상                                                                         | 근본 원인                                                                                                                                                | 즉시 조치                                                                                                                       |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 카드가 겹침                                                                  | 커스텀 CSS가 셀당 카드 하나인 배치를 깨뜨리거나(`grid-column: span`, `grid-auto-flow: dense`, 명시적 배치), grid의 직계 항목에 블록 방향 margin을 지정함 | 직계 항목에서 해당 규칙을 제거하고 안쪽 요소에 스타일을 지정                                                                    |
| 크기가 바뀐 뒤 카드가 겹치거나 틈이 생김                                     | `observeItemResize`가 `false`이거나 CSS transform이 측정 사각형을 왜곡함                                                                                 | 관찰을 다시 켜고 transform을 안쪽 요소로 옮긴 뒤 `relayout()` 호출                                                              |
| 코어만 사용할 때 레이아웃이 깨짐                                             | 스타일시트 또는 클래스 누락                                                                                                                              | `@blueheartsworkshop/masonry/styles.css`를 가져오고 `bh-masonry-wrapper` > `bh-masonry` 구조를 사용                             |
| 이미지가 로드되며 화면이 밀림(CLS)                                           | 이미지 영역을 예약하지 않음                                                                                                                              | `width`와 `height` 또는 `aspectRatio`를 전달(`<bh-masonry-image>`는 `aspect-ratio` 속성). 첫 화면 이미지는 `eager` 사용         |
| 서버 렌더링한 카드가 로드 후 한 번 이동                                      | JavaScript 패킹은 마운트 후에만 실행됨                                                                                                                   | JavaScript 경로의 정상 동작. 이미지 영역을 예약하고 `native="auto"` 유지                                                        |
| 깨진 이미지가 빈 상자로 보이고 `alt` 텍스트도 안 보임                        | 로드에 성공하지 않으면 이미지가 `opacity: 0`으로 남음                                                                                                    | `onError` / `onerror` / `@error` / `image-error`를 처리해 대체 화면을 렌더링                                                    |
| 무한 스크롤이 같은 페이지를 반복 요청                                        | `loading`이 바인딩되지 않음                                                                                                                              | 요청 시작 시 `loading`을 동기적으로 `true`로, 종료 시 `false`로 설정. `<bh-masonry>`는 속성을 제거하거나 `loading="false"` 지정 |
| 마지막 페이지 이후나 오류 후에도 요청이 계속됨                               | sentinel이 계속 보이는 상태에서 `loading`이 `false`로 돌아오면 다시 관찰함                                                                               | 끝에 도달하면 `hasMore`를 `false`로 설정. 오류 시에는 사용자가 재시도할 때까지 `false` 유지                                     |
| 가상화 모드: 높이나 스크롤바가 튐                                            | `estimatedItemHeight`가 실제 높이와 많이 다르거나, 콘텐츠 크기가 늦게 바뀌거나, 열 너비가 바뀌어 캐시한 높이가 낡음                                      | 추정치를 카드 높이의 중앙값 근처로 설정하고, 미디어 영역을 예약하고, `overscan`을 늘림                                          |
| 가상화 모드: 앞에 추가하거나 순서를 바꾼 뒤 카드가 다른 카드의 높이를 가져감 | key의 기본값이 인덱스임                                                                                                                                  | 안정적인 고유 `key`(Svelte), `getKey`(React), `itemKey`(Vue), `keyFn`(WC)을 지정                                                |
| 가상화 모드: 열 개수가 잘못됨                                                | `px`·`rem`이 아닌 단위의 `minColumnWidth`는 픽셀로 읽고, CSS에만 지정한 `--masonry-min-col-width`는 무시함                                               | `minColumnWidth`를 `px` 또는 `rem` prop으로 전달하거나 `columns`를 지정                                                         |
| 중첩 스크롤 패널: `reachend`가 늦게 발생하거나 가상화가 갱신되지 않음        | 스크롤 주체를 window로 가정함                                                                                                                            | 실제 스크롤 요소를 `scrollContainer`로 전달. `scrollTarget` 옵션은 없음                                                         |
| `scrollContainer`를 전달했는데도 무시됨                                      | 반응형이 아닌 ref가 첫 렌더링에서 `null`이었음                                                                                                           | 요소를 반응형 상태에 보관(React `useState` callback ref, Vue `shallowRef`, Svelte `$state`)                                     |
| Next.js App Router: hook 또는 함수 prop 오류                                 | React 패키지에 `"use client"` 지시어가 없음                                                                                                              | 직접 만든 `"use client"` 파일에서 `Masonry`를 가져오고 `renderItem`, `getKey`, 콜백을 그 파일에 정의                            |
| Nuxt 3 SSR: 알 수 없는 파일 확장자 `.css`                                    | Node가 번들러 없이 패키지의 CSS import를 불러옴                                                                                                          | `build.transpile`에 `@blueheartsworkshop/masonry`와 `@blueheartsworkshop/masonry-vue`를 추가                                    |
| SvelteKit: hydration 불일치 또는 `window` 오류                               | 서버와 클라이언트가 다른 데이터를 렌더링하거나 애플리케이션 코드가 브라우저 전역을 읽음                                                                  | 양쪽에서 같은 `items`를 렌더링. 독립 엔진은 `onMount` 또는 `$effect`에서 생성                                                   |
| `<bh-masonry>` 주변에서 프레임워크 hydration 불일치                          | hydration 전에 요소가 업그레이드되어 자식을 자체 래퍼로 옮김                                                                                             | hydration 이후 클라이언트에서만 `@blueheartsworkshop/masonry-wc`를 가져옴                                                       |
| 프로덕션에서 Web Component 태그가 동작하지 않음                              | 타입만 가져와서 import가 제거됨                                                                                                                          | `import "@blueheartsworkshop/masonry-wc";`를 추가                                                                               |
| `customElements.define` 중복 또는 잘못된 버전의 요소                         | `registerMasonryElements()`는 이미 정의된 태그를 건너뛰므로 먼저 로드된 사본이나 같은 이름의 외부 요소가 적용됨                                          | 사본 하나만 배포(`pnpm why @blueheartsworkshop/masonry-wc`). `bh-masonry`를 직접 정의하지 않음                                  |
| 엄격한 CSP에서 스타일이 누락됨                                               | 인라인 style 속성이나 주입된 `<style>` 요소가 차단됨                                                                                                     | [보안 참고 사항](#보안-및-csp-참고-사항)을 확인                                                                                 |

## 접근성 및 키보드 계약

| 영역                 | 계약                                                                                                                                                                   | 사용자 책임                                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Tab 순서와 읽기 순서 | DOM 순서를 따릅니다. CSS `order`와 DOM 재정렬을 사용하지 않습니다                                                                                                      | `items`를 의미 순서로 정렬합니다                                                                             |
| JavaScript 모드 배치 | `i`번째 항목은 `i % 열 개수` 열에 있어 순서가 행을 가로질러 진행합니다. 패킹 때문에 다음 카드가 예상보다 위에 보일 수 있습니다                                         | 포커스 표시를 눈에 보이게 유지합니다                                                                         |
| 네이티브 모드 배치   | 브라우저가 열을 고릅니다. DOM 순서는 바뀌지 않습니다                                                                                                                   | 대상 브라우저에서 키보드 순서를 테스트합니다                                                                 |
| 가상화 모드          | 가장 짧은 열에 배치합니다. 마운트된 카드에만 접근할 수 있고, 포커스를 가진 카드가 범위를 벗어나면 포커스와 함께 제거됩니다                                             | 전체 검색이 가능해야 하거나 포커스·폼 상태를 카드 밖에 보관할 수 없는 콘텐츠는 가상화하지 않습니다           |
| 로딩 상태            | `loading`인 동안 `.bh-masonry-sentinel`에 `aria-busy="true"`를 지정합니다. React, Vue, Svelte는 reach-end 핸들러나 sentinel 콘텐츠가 있을 때만 sentinel을 렌더링합니다 | `aria-busy`만으로는 아무것도 읽어 주지 않습니다. 로딩과 목록 끝을 알리는 `role="status"` 메시지를 추가합니다 |
| 모션 줄이기          | `prefers-reduced-motion: reduce`이면 이미지 shimmer와 페이드 전환을 끕니다                                                                                             | 직접 만든 애니메이션에도 같은 규칙을 적용합니다                                                              |
| 이미지 대체 텍스트   | `<MasonryImage>`의 `alt`는 필수 prop입니다. `alt=""`는 장식 이미지에만 사용합니다. `alt`가 없는 `<bh-masonry-image>`는 `""`가 기본값입니다                             | 정보를 담은 Web Component 이미지에는 항상 `alt`를 지정합니다                                                 |

## 보안 및 CSP 참고 사항

라이브러리는 런타임에 다음 인라인 스타일을 변경합니다.

| 스타일                             | 대상        | 시점                                                     |
| ---------------------------------- | ----------- | -------------------------------------------------------- |
| `margin-block-start`               | grid 항목   | JavaScript 패킹                                          |
| `--masonry-*`                      | grid        | 레이아웃 prop을 지정하거나 `contentVisibility`를 켠 경우 |
| `aspect-ratio`                     | 이미지 래퍼 | 크기나 비율을 전달한 경우                                |
| `block-size`, `width`, `transform` | grid와 항목 | 가상화 모드                                              |

- CSSOM(`element.style`)을 통한 **클라이언트 쓰기**는 일반적으로 CSP `style-src`의 제한을 받지 않습니다.
- React, Vue, Svelte의 **서버 렌더링 HTML**에는 `style="..."` 속성이 포함될 수 있습니다. style 속성에 `'unsafe-inline'`을 허용하지 않는 정책은 이를 차단하며, hydration이 다시 적용한다고 보장할 수 없습니다. `<style>` 요소용 nonce와 hash는 속성에 적용되지 않습니다.
- 가장 좁은 허용 방법은 `style-src-attr 'unsafe-inline'`이며 `style-src-elem`은 엄격하게 유지합니다. 정책상 허용할 수 없으면 갤러리를 클라이언트에서만 렌더링합니다.
- 스타일시트는 허용된 origin의 파일로 제공합니다. `<style>` 요소를 주입하는 개발 서버에는 별도의 nonce나 개발용 정책이 필요합니다.
- 적용 전에 `Content-Security-Policy-Report-Only`로 검증합니다. 배포하는 프레임워크 경로를 각각 테스트합니다.
- 라이브러리는 사용자 콘텐츠를 sanitize하지 않습니다. Web Component의 `renderItem`이 문자열을 반환하면 텍스트로 삽입합니다. `innerHTML`로 노드를 만든다면 입력을 직접 sanitize합니다.

## svelte-masonry에서 마이그레이션

`@blueheartsworkshop/svelte-masonry`와 `@blueheart0/svelte-masonry`에 적용합니다.

- [ ] 이전 패키지를 제거하고 새 패키지를 설치합니다: `pnpm remove <old-package> && pnpm add @blueheartsworkshop/masonry-svelte`.
- [ ] 컴포넌트 import를 `@blueheartsworkshop/masonry-svelte`로 바꿉니다. Svelte 5가 필요합니다.
- [ ] 코어 전용 import(예: 이전의 `/core` 하위 경로)를 `@blueheartsworkshop/masonry`로 바꾸고 직접 의존성으로 추가합니다.
- [ ] 스타일시트 import를 `@blueheartsworkshop/masonry-svelte/styles.css`로 바꿉니다.
- [ ] 선택자의 `sm-` 접두사를 `bh-`로 바꿉니다.

| 이전                   | 이후                   |
| ---------------------- | ---------------------- |
| `.sm-masonry-wrapper`  | `.bh-masonry-wrapper`  |
| `.sm-masonry`          | `.bh-masonry`          |
| `.sm-masonry-item`     | `.bh-masonry-item`     |
| `.sm-masonry-sentinel` | `.bh-masonry-sentinel` |
| `.sm-masonry-image`    | `.bh-masonry-image`    |

- [ ] 스타일, 테스트, E2E 선택자를 검색합니다: `rg 'sm-masonry|svelte-masonry'`.
- [ ] `--masonry-*` 커스텀 속성과 `data-masonry-*` 속성은 접두사가 바뀌지 않으므로 그대로 둡니다.
- [ ] prop과 콜백을 [API 레퍼런스](./api.ko.md)와 대조하고 `pnpm exec svelte-check`를 실행합니다.
- [ ] 브라우저에서 열 배치, 스크롤 위치, 무한 로딩, RTL, SSR을 확인합니다.
