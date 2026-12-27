# 테마

[English](./theming.md) · [← README](../README.md)

기본 스타일시트는 레이아웃과 이미지 로딩만 담당합니다. 카드 색상, 타이포그래피, 테마는 앱에서 정합니다. 이 문서는 스타일시트와 DOM 헬퍼가 제공하는 모든 스타일 훅을 정확한 기본값과 함께 정리합니다. Core, React, Vue, Svelte, Web Component 패키지에 모두 적용됩니다.

## 스타일시트 불러오기

프레임워크 패키지와 Web Component 패키지는 스타일시트를 직접 가져옵니다. 코어 패키지를 쓸 때는 스타일시트를 가져오고 두 요소를 모두 만듭니다.

```js
import "@blueheartsworkshop/masonry/styles.css";
```

```html
<div class="bh-masonry-wrapper">
  <div class="bh-masonry">
    <article>A</article>
  </div>
</div>
```

아래 예제는 전역 스타일시트에 넣는 일반 CSS입니다. Svelte의 `<style>` 블록에서는 선택자를 `:global(...)`로 감싸고, Vue의 scoped 스타일에서는 `:deep(...)`을 사용합니다.

## 사용자 정의 속성

| 속성                       | 제어 대상                | 기본값                                                      |
| -------------------------- | ------------------------ | ----------------------------------------------------------- |
| `--masonry-columns`        | `grid-template-columns`  | `repeat(auto-fill, minmax(min(100%, <최소 열 너비>), 1fr))` |
| `--masonry-min-col-width`  | 유동 열의 최소 너비      | `16rem`                                                     |
| `--masonry-gap`            | 양방향 간격              | `1rem`                                                      |
| `--masonry-row-gap`        | 블록 축 간격             | `var(--masonry-gap, 1rem)`                                  |
| `--masonry-col-gap`        | 인라인 축 간격           | `var(--masonry-gap, 1rem)`                                  |
| `--masonry-intrinsic-size` | `contain-intrinsic-size` | `auto none auto 280px`                                      |

사용자 정의 속성은 이 여섯 개가 전부입니다. 색상, shimmer, 시간 토큰은 없습니다.

`--masonry-columns`를 지정하면 `--masonry-min-col-width`는 효과가 없습니다. 여섯 속성은 모두 상속되므로 `:root`나 상위 요소에 지정한 값은 중첩된 것을 포함해 아래의 모든 갤러리에 적용됩니다.

```css
.gallery > .bh-masonry-wrapper > .bh-masonry,
.gallery > .bh-masonry {
  --masonry-min-col-width: 14rem;
  --masonry-row-gap: 1.5rem;
  --masonry-col-gap: 1rem;
}
```

### 인라인 값을 쓰는 prop

| Prop (속성)                           | 인라인으로 쓰는 속성                                  |
| ------------------------------------- | ----------------------------------------------------- |
| `columns`                             | `--masonry-columns`, 값은 `repeat(n, minmax(0, 1fr))` |
| `minColumnWidth` (`min-column-width`) | `--masonry-min-col-width`                             |
| `gap`                                 | `--masonry-gap`                                       |
| `rowGap` (`row-gap`)                  | `--masonry-row-gap`                                   |
| `columnGap` (`column-gap`)            | `--masonry-col-gap`                                   |
| `intrinsicSize` (`intrinsic-size`)    | `--masonry-intrinsic-size`                            |

인라인 값은 스타일시트 규칙보다 우선합니다. CSS에서 제어할 값은 해당 prop을 생략합니다. `columns`는 내림하며 `1` 미만의 값은 무시합니다.

`contentVisibility`를 켜면 컴포넌트는 `intrinsicSize` 또는 `auto none auto <estimatedItemHeight>px`로 `--masonry-intrinsic-size`를 항상 씁니다. 이 값은 CSS가 아니라 해당 prop으로 바꿉니다.

### 가상화 모드의 차이

가상화 모드는 JavaScript로 카드를 배치하므로 CSS 캐스케이드 일부가 적용되지 않습니다.

| 설정                                                      | 가상화 모드에서의 동작                                          |
| --------------------------------------------------------- | --------------------------------------------------------------- |
| `--masonry-row-gap`, `--masonry-col-gap`, `--masonry-gap` | 해당 prop을 생략하면 계산된 `row-gap`, `column-gap`을 통해 반영 |
| `--masonry-columns`, `--masonry-min-col-width`            | 무시합니다. `columns` 또는 `minColumnWidth` prop을 사용         |
| 간격 및 너비 prop                                         | `px`와 `rem`만 변환합니다. 다른 단위는 픽셀로 읽습니다          |

## 클래스

| 선택자                         | 요소                               | 기본 선언                                                                                                                      |
| ------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `.bh-masonry-wrapper`          | 바깥 요소                          | `container: masonry / inline-size`                                                                                             |
| `.bh-masonry`                  | 그리드                             | `display: grid`, `grid-template-columns`, `row-gap`, `column-gap`                                                              |
| `.bh-masonry > *`              | 모든 직접 자식                     | `align-self: start`, `min-inline-size: 0`, `overflow-anchor: auto`                                                             |
| `.bh-masonry-item`             | `items` 렌더링에서 만드는 래퍼     | 가상화 모드에서만 스타일 적용                                                                                                  |
| `.bh-masonry-sentinel`         | 무한 로딩 끝 표시 요소             | `min-block-size: 1px`, `overflow-anchor: none`                                                                                 |
| `.bh-masonry-image`            | 이미지 래퍼                        | `overflow: hidden`                                                                                                             |
| `.bh-masonry-image.pending`    | 소스가 로드되거나 실패하기 전 래퍼 | 스켈레톤 그라디언트와 shimmer                                                                                                  |
| `.bh-masonry-image img`        | 이미지                             | `display: block`, `inline-size: 100%`, `block-size: 100%`, `object-fit: cover`, `opacity: 0`, `transition: opacity 200ms ease` |
| `.bh-masonry-image img.loaded` | 로드된 이미지                      | `opacity: 1`                                                                                                                   |

직접 자식의 `align-self`를 바꾸거나, 블록 방향 여백을 주거나, 열을 병합하거나, `grid-auto-flow: dense`를 사용하지 않습니다. JavaScript 배치는 셀당 카드 하나를 전제로 합니다. 대신 안쪽 요소에 스타일을 지정합니다.

로드에 실패한 이미지는 `pending`이 사라지지만 `loaded`가 붙지 않아 보이지 않습니다. 오류 이벤트를 처리해 대체 콘텐츠를 렌더링합니다.

## 데이터 속성

| 속성                              | 값                        | 대상        | 설정 주체와 효과                                                                                                                    |
| --------------------------------- | ------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `data-masonry-mode`               | `native`, `js`, `virtual` | 그리드      | 엔진 또는 가상화 관찰자. `virtual`은 그리드를 `display: block; position: relative`로 전환                                           |
| `data-masonry-native`             | `true`                    | 그리드      | `native`가 `off`가 아니면 컴포넌트가 마운트 전에 설정하고, 엔진이 감지 후 유지하거나 제거합니다. 네이티브 `@supports` 규칙을 활성화 |
| `data-masonry-content-visibility` | `auto`                    | 그리드      | `contentVisibility`. 직접 자식에 `content-visibility: auto` 적용                                                                    |
| `data-masonry-index`              | 원본 인덱스               | 가상화 항목 | 가상화 모드. 스타일시트에서는 사용하지 않음                                                                                         |

```css
.bh-masonry[data-masonry-mode="js"] > * {
  outline: 1px dashed currentColor;
}
```

이 속성은 읽기 전용으로 다룹니다.

## 컨테이너 쿼리

래퍼는 `masonry`라는 이름의 인라인 크기 쿼리 컨테이너입니다. 스타일시트는 컨테이너만 선언하고 `@container` 규칙은 제공하지 않으므로 분기점은 직접 정합니다.

```css
.bh-masonry {
  --masonry-gap: 0.75rem;
}

@container masonry (inline-size >= 48rem) {
  .bh-masonry {
    --masonry-gap: 1.25rem;
  }
}
```

- 쿼리는 래퍼의 자손에만 스타일을 줄 수 있으며 래퍼 자체에는 적용되지 않습니다.
- 갤러리를 중첩하면 가장 가까운 `masonry` 조상이 쿼리에 응답합니다.
- 인라인 크기 격리 때문에 래퍼는 콘텐츠로부터 너비를 얻을 수 없습니다. 내용에 맞춰 줄어드는 부모(float, `inline-block`, 늘어나지 않는 flex 항목)에서는 너비를 지정합니다.
- `<bh-masonry>`는 스타일이 없는 커스텀 요소입니다. `bh-masonry, bh-masonry-image { display: block; }`을 추가합니다.

## 라이트 모드와 다크 모드

라이브러리는 다크 테마와 `prefers-color-scheme` 규칙을 제공하지 않습니다. 이미지 스켈레톤은 고정된 밝은 색을 사용합니다.

### 스켈레톤과 shimmer 값

| 항목        | 값                                                               |
| ----------- | ---------------------------------------------------------------- |
| 그라디언트  | `linear-gradient(100deg, #e5e7eb 20%, #f3f4f6 45%, #e5e7eb 70%)` |
| 위치와 크기 | `100% / 220% 100%`                                               |
| 애니메이션  | `bh-masonry-shimmer 1.5s linear infinite`                        |
| 키프레임    | `to { background-position: -100% 0; }`                           |
| 페이드 인   | `opacity 200ms ease`                                             |

색만 바꾸고 shimmer를 유지하려면 `background-image`를 덮어씁니다. 루트 요소의 `dark` 클래스를 따르는 경우는 다음과 같습니다.

```css
:root.dark .bh-masonry-image.pending {
  background-image: linear-gradient(100deg, #2b2d27 20%, #3a3c34 45%, #2b2d27 70%);
}
```

시스템 설정을 따르려면 다음과 같이 작성합니다.

```css
@media (prefers-color-scheme: dark) {
  :root .bh-masonry-image.pending {
    background-image: linear-gradient(100deg, #2b2d27 20%, #3a3c34 45%, #2b2d27 70%);
  }
}
```

움직이지 않는 자리표시자는 다음과 같이 만듭니다.

```css
:root .bh-masonry-image.pending {
  background: #e8e2d8;
  animation: none;
}
```

특정 갤러리나 이미지에만 적용하려면 클래스로 범위를 좁힙니다. Svelte와 React의 `class` / `className`, Vue의 `class`는 `.bh-masonry-image` 자체에 붙습니다(`.photo.bh-masonry-image`). Web Component에서는 클래스가 호스트에 남습니다(`.photo .bh-masonry-image`).

## 오른쪽에서 왼쪽 배치

갤러리에 `dir="rtl"`을 전달하거나 상위 요소의 방향을 상속합니다. 첫 카드는 오른쪽에서 시작합니다.

| 규칙 또는 쓰기 대상 | 속성                                                                       |
| ------------------- | -------------------------------------------------------------------------- |
| 직접 자식           | `min-inline-size`                                                          |
| 끝 표시 요소        | `min-block-size`                                                           |
| 이미지              | `inline-size`, `block-size`                                                |
| JavaScript 배치     | `margin-block-start`                                                       |
| 가상화 모드(예외)   | 물리 속성 `top: 0; left: 0`과 `translate3d`, 열 반전은 JavaScript에서 처리 |

카드 스타일에는 `margin-inline`, `padding-inline`, `text-align: start`를 사용합니다. 덮어써야 할 `[dir="rtl"]` 규칙은 없습니다. 가상화 모드는 연결, 스크롤, 크기 변경 시점에 방향을 읽으므로 상위 요소의 `dir`을 바꾼 뒤에는 `relayout()`을 호출합니다.

## 동작 줄이기

`prefers-reduced-motion: reduce`에서 스타일시트는 두 가지를 적용합니다.

- `.bh-masonry-image.pending { animation: none; }`
- `.bh-masonry-image img { transition: none; }`

스켈레톤은 그대로 보이고 로드된 이미지는 페이드 없이 나타납니다. 라이브러리는 레이아웃을 애니메이션하지 않습니다. 더 구체적인 사용자 규칙은 이 규칙도 이기므로 직접 추가하는 움직임은 `no-preference` 안에 둡니다.

```css
@media (prefers-reduced-motion: no-preference) {
  :root .bh-masonry-image img {
    transition: opacity 320ms ease;
  }
}
```

## 명시도와 덮어쓰기

스타일시트는 `!important`와 캐스케이드 레이어를 사용하지 않습니다.

| 선택자                                                        | 명시도  |
| ------------------------------------------------------------- | ------- |
| `.bh-masonry`, `.bh-masonry > *`                              | `0,1,0` |
| `.bh-masonry-image img`                                       | `0,1,1` |
| `.bh-masonry[data-masonry-native="true"]`                     | `0,2,0` |
| `.bh-masonry[data-masonry-mode="virtual"]`                    | `0,2,0` |
| `.bh-masonry[data-masonry-content-visibility="auto"] > *`     | `0,2,0` |
| `.bh-masonry-image.pending`                                   | `0,2,0` |
| `.bh-masonry-image img.loaded`                                | `0,2,1` |
| `.bh-masonry[data-masonry-mode="virtual"] > .bh-masonry-item` | `0,3,0` |

- 컴포넌트는 JavaScript에서 스타일시트를 가져오므로 사용자 CSS와의 순서는 번들러에 따라 달라집니다. 같은 명시도에 기대지 말고 더 높은 명시도를 사용합니다.
- 레이어에 속하지 않은 라이브러리 규칙은 명시도와 관계없이 사용자의 `@layer` 안 규칙을 이깁니다. 코어 프로젝트에서 레이어에 넣으려면 `@import "@blueheartsworkshop/masonry/styles.css" layer(masonry);`로 직접 가져옵니다. 컴포넌트가 가져오는 스타일은 레이어 밖에 남습니다.
- prop, 배치, 가상화 모드가 쓰는 인라인 스타일은 `!important`가 없는 모든 규칙보다 우선합니다.

열 구성 예제는 [커스터마이징](./customizing.ko.md), 엔진이 이 스타일을 사용하는 방식은 [레이아웃 동작](./behavior.ko.md), 문제 해결은 [트러블슈팅](./troubleshooting.ko.md), 선택자는 [API 레퍼런스](./api.ko.md)를 참고합니다.
