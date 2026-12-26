# Storybook

[English](./storybook.md) · [← README](../README.md)

Storybook 11에서 `@blueheartsworkshop/svelte-masonry` 컴포넌트를 개별로 확인합니다. 배포본은 [blueheartsworkshop.github.io/svelte-masonry/storybook](https://blueheartsworkshop.github.io/svelte-masonry/storybook/)에 있습니다.

![실시간 컨트롤이 포함된 Storybook 11 Masonry 쇼케이스](./images/storybook-showcases.png)

## 스토리 목록

`Introduction` 페이지에서 컴포넌트 스토리로 이동합니다.

| Masonry 스토리                 | 확인 내용                                           |
| ------------------------------ | --------------------------------------------------- |
| Default                        | 높이가 다른 카드와 실시간 컨트롤                    |
| Fluid Container Queries        | 유동 트랙과 `@container masonry`를 쓰는 카드 스타일 |
| Scroll Preservation            | 내부 스크롤 영역에서 카드를 펼칠 때의 앵커 보존     |
| Infinite Scroll                | `onreachend`와 sentinel 스니펫으로 항목 추가        |
| RTL Layout                     | 오른쪽에서 왼쪽 배치                                |
| Native Progressive Enhancement | `native="auto"`와 `native="off"` 비교               |
| Children Slot Mode             | `children` 스니펫으로 전달한 카드                   |

| MasonryImage 스토리   | 확인 내용                              |
| --------------------- | -------------------------------------- |
| Default               | 공간 확보, 반짝임 효과, 페이드 인      |
| Eager LCP             | `fetchpriority="high"`를 쓴 즉시 로딩  |
| Lazy Gallery          | 화면에 들어올 때 로딩하는 이미지       |
| Aspect Ratio Variants | 정사각형, 가로형, 와이드스크린, 세로형 |

## 컨트롤

- **Masonry** — `columns`(`0`은 유동 열), `minColumnWidth`, `gap`, `native`, `preserveScroll`, `dir`, `itemCount`, `showImages`, `showScrollControls`, `enableInfiniteScroll`, `narrowContainer`.
- **MasonryImage** — `aspectRatio`, `eager`, `fetchpriority`, `rootMargin`. 갤러리와 비율 스토리에서는 `aspectRatio`를 숨깁니다.

## 테마

도구 모음의 **Theme** 항목으로 라이트와 다크를 전환합니다. URL에 `?globals=theme:dark`를 추가하면 다크 모드로 열립니다.

## 실행과 빌드

```bash
pnpm storybook        # 6006 포트에서 개발 서버 실행
pnpm build-storybook  # storybook-static/에 정적 빌드
```

Pages 워크플로는 배포본을 `site-dist/storybook`에 빌드합니다. 릴리스 절차는 [릴리스](./releasing.ko.md)를 참고합니다.
