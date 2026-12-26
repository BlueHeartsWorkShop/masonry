# 테마

[English](./theming.md) · [← README](../README.md)

`@blueheartsworkshop/svelte-masonry`는 레이아웃과 이미지 로딩 스타일만 제공합니다. 카드 색상, 타이포그래피, 테마는 앱에서 정합니다.

## 사용자 정의 속성

| 속성                      | 제어 대상           | 기본값                     |
| ------------------------- | ------------------- | -------------------------- |
| `--masonry-columns`       | 그리드 트랙 목록    | `auto-fill` 트랙           |
| `--masonry-min-col-width` | 유동 열의 최소 너비 | `16rem`                    |
| `--masonry-gap`           | 양방향 간격         | `1rem`                     |
| `--masonry-row-gap`       | 블록 축 간격        | `var(--masonry-gap, 1rem)` |
| `--masonry-col-gap`       | 인라인 축 간격      | `var(--masonry-gap, 1rem)` |

`columns`, `minColumnWidth`, `gap`, `rowGap`, `columnGap` prop은 이 속성을 인라인으로 지정하므로 스타일시트보다 우선합니다. CSS에서 제어할 값은 해당 prop을 생략합니다.

## 컨테이너 쿼리

래퍼는 `masonry`라는 이름의 인라인 크기 쿼리 컨테이너입니다. 뷰포트 대신 사용 가능한 너비에 맞춰 스타일을 바꿀 수 있습니다.

```svelte
<style>
  :global(.gallery > .sm-masonry) {
    --masonry-gap: 0.75rem;
  }

  @container masonry (inline-size >= 48rem) {
    :global(.gallery > .sm-masonry) {
      --masonry-gap: 1.25rem;
    }
  }
</style>
```

## 라이트 모드와 다크 모드

라이브러리는 다크 테마를 제공하지 않습니다. `MasonryImage` 스켈레톤은 고정된 밝은 색을 사용하므로 다크 모드에서는 덮어씁니다. 다음 예제는 루트 요소의 `dark` 클래스를 따릅니다.

```svelte
<MasonryImage class="photo" src="/photos/coast.jpg" alt="바위 해안" width={1200} height={800} />

<style>
  :global(:root.dark .photo.sm-masonry-image.pending) {
    background: linear-gradient(100deg, #2b2d27 20%, #3a3c34 45%, #2b2d27 70%) 100% / 220% 100%;
  }
</style>
```

시스템 설정을 따르려면 규칙을 `@media (prefers-color-scheme: dark)` 안에 작성합니다.

## 오른쪽에서 왼쪽 배치

`Masonry`에 `dir="rtl"`을 전달하거나 상위 요소의 방향을 상속합니다. 첫 카드는 오른쪽에서 시작합니다. 엔진은 논리 속성을 사용하므로 카드 스타일에도 `margin-inline`, `padding-inline`, `text-align: start`를 권장합니다.

## 이미지 자리표시자

현재 이미지가 로드되거나 실패하기 전까지 래퍼에 `pending` 클래스가 있습니다. 배경을 바꿔 스켈레톤 모양을 정하고 `animation`으로 반짝임 효과를 바꾸거나 제거합니다. 애니메이션을 교체할 때도 동작 줄이기 설정을 지킵니다.

```svelte
<style>
  :global(.photo.sm-masonry-image.pending) {
    background: #e8e2d8;
    animation: none;
  }

  :global(.photo.sm-masonry-image img) {
    transition-duration: 320ms;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.photo.sm-masonry-image img) {
      transition: none;
    }
  }
</style>
```

열 구성 예제는 [커스터마이징](./customizing.ko.md), 선택자는 [API 레퍼런스](./api.ko.md)를 참고합니다.
