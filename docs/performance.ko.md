# 렌더링 성능

[English](./performance.md) · [← README](../README.md)

## 읽기 → 계산 → 쓰기

JavaScript 배치는 크기와 위치를 먼저 한꺼번에 읽은 뒤 여백을 기록합니다. 엔진의 레이아웃 패스는 다음 순서로 진행됩니다.

1. **읽기** 단계에서 계산된 그리드 열과 행 간격, 현재의 인라인 블록 시작 여백, 각 대상 항목의 테두리 상자 사각형을 읽습니다. 스크롤 위치를 캡처할 때 같은 사각형을 재사용합니다.
2. **계산** 단계에서는 음수 여백이 그리드 행 높이에 어떻게 반영되는지 시뮬레이션해 최종 오프셋을 구합니다. 계산량과 결과 배열 크기는 항목 수에 비례합니다.
3. **쓰기** 단계에서는 변경된 `margin-block-start`를 적용하고 필요 없어진 여백을 지웁니다. 이전 인라인 값이 비어 있거나 픽셀 단위일 때 차이가 `0.5px` 미만이면 해당 쓰기를 건너뜁니다.

여백을 초기화하고 다시 측정하는 과정이 필요하지 않습니다. 기존 여백은 위치에 영향을 주며, 시뮬레이션에는 테두리 상자 높이를 사용합니다. 이렇게 항목마다 쓰기와 읽기를 반복해 레이아웃이 여러 번 계산되는 현상을 피합니다. 여백을 쓴 뒤 스크롤을 보정해야 하면 쓰기가 끝난 뒤 기준 항목의 위치를 읽고 스크롤을 한 번 조정할 수 있습니다. 네이티브 모드에서는 브라우저가 항목을 배치하므로 엔진이 항목별 사각형을 측정하지 않습니다. [배치 알고리즘과 스크롤 앵커링](./behavior.ko.md)

## 프레임 단위 묶음 처리와 변경 감지

컨테이너와 카드의 크기, 직접 자식 목록, 목록의 키, 스타일 prop이 바뀌면 레이아웃을 요청할 수 있습니다. `scheduleLayout()`은 엔진마다 대기 중인 `requestAnimationFrame`을 최대 하나로 유지하며, 해당 프레임까지 들어온 요청을 묶습니다. `relayout()`도 이 예약 방식을 사용합니다. 코어의 `layout()`은 대기 중인 프레임을 취소하고 즉시 실행합니다.

런타임 패키지 의존성은 없습니다. 컴포넌트에서 사용하는 Svelte 5는 피어 의존성입니다. Svelte의 목록 효과는 키 배열의 길이와 같은 위치에 있는 키를 `Object.is`로 비교하며 차이를 발견하면 비교를 끝냅니다. 키 구성이 같으면 해당 효과에서 레이아웃을 예약하지 않습니다. 키가 그대로여도 카드 크기가 바뀌면 크기 관찰자가 레이아웃을 요청할 수 있습니다. JavaScript 패스는 현재 마운트된 카드를 측정하므로 실제와 비슷한 렌더링 규모에서 브라우저 성능을 측정합니다.

## 이미지로 인한 CLS 줄이기

이미지 소스를 받기 전에 공간을 확보합니다. `MasonryImage`에 `width`와 `height`를 함께 전달하면 래퍼의 `aspect-ratio`를 계산하고 이미지에 HTML 크기 속성을 지정합니다. 다른 비율로 잘라 보여 주려면 `aspectRatio`를 사용합니다. 일반 `<img>`에는 HTML 크기 속성을 지정하고 비율을 유지하며 크기가 조절되도록 스타일을 적용합니다. 공간을 미리 확보하면 서버에서 렌더링한 지연 이미지의 로딩을 포함해 이미지로 인한 누적 레이아웃 이동(CLS)을 줄일 수 있습니다. [web.dev CLS 최적화 가이드](https://web.dev/articles/optimize-cls)

## 공유 IntersectionObserver

코어의 `lazy-image.ts`는 루트, 공백을 정규화한 `rootMargin`, 정렬하고 중복을 제거한 임계값을 기준으로 `IntersectionObserver` 인스턴스를 공유합니다. 여러 이미지가 같은 옵션을 사용하면 이미지별 관찰자를 만드는 대신 한 관찰자가 여러 대상을 맡습니다. 등록된 관찰 대상 수는 이미지 수에 비례합니다.

대상이 교차하면 각 콜백은 호출자에게 알리기 전에 자기 등록을 해제합니다. 대상에 콜백이 하나도 남지 않으면 관찰을 중단합니다. 모든 대상이 해제되면 관찰자를 연결 해제하고 풀에서 해당 항목을 지웁니다. `MasonryImage`는 뷰포트용 풀을 사용하며 기본값은 `rootMargin="200px 0px"`입니다. 그리드의 선택적 끝 표시 요소는 별도 관찰자를 사용합니다.

## LCP 이미지에 우선순위 부여하기

첫 화면에서 대표 카드의 이미지가 최대 콘텐츠 렌더링(LCP) 요소가 될 가능성이 높으면 즉시 로딩을 사용합니다. `eager`를 지정한 `MasonryImage`는 SSR을 포함한 초기 HTML에 소스를 렌더링하고 `loading="eager"`를 설정합니다. `fetchpriority="high"`로 브라우저에 요청 우선순위 힌트를 보냅니다. 첫 화면 아래의 카드는 기본값인 `eager={false}`를 유지합니다. 뷰포트에 가까워지면 소스를 지정하고 이미지에는 `loading="lazy"`가 적용됩니다. [web.dev LCP 최적화 가이드](https://web.dev/articles/optimize-lcp)

```svelte
<script>
  import { MasonryImage } from '@blueheartsworkshop/masonry-svelte';
</script>

<MasonryImage
  src="/photos/hero.jpg"
  alt="해 뜨는 계곡"
  width={1200}
  height={800}
  eager
  fetchpriority="high"
/>

<MasonryImage
  src="/photos/trail.jpg"
  alt="계곡을 지나는 산책로"
  width={960}
  height={720}
/>
```

여러 너비의 이미지를 제공할 수 있으면 `srcset`과 `sizes`로 브라우저가 알맞은 소스를 고르게 합니다. 로딩 우선순위는 요청 순서에 영향을 주고, 적절한 크기의 소스는 전송량과 디코딩 비용을 줄입니다.

## 대용량 피드를 위한 DOM 가상화

수백~수천 장의 카드가 쌓이는 피드에서는 `virtual` 모드(`virtual`, `overscan`, `estimatedItemHeight`)를 활성화하세요. `Masonry`가 `VirtualMasonryController` 기반 `position: absolute` + `transform: translate3d(x, y, 0)` 배치로 전환해 뷰포트와 `overscan` 범위의 항목만 DOM에 마운트합니다. 각 카드의 실측 높이는 `ResizeObserver`로 측정되어 `0.5px` 히스테리시스 임계값과 함께 키별로 캐시되므로 전체 항목 수와 무관하게 DOM 노드 수가 일정하게 유지됩니다.

```svelte
<Masonry
  {items}
  key={(card) => card.id}
  virtual
  overscan={300}
  estimatedItemHeight={280}
  {loading}
  {hasMore}
  onreachend={loadNextPage}
>
  {#snippet item(card)}
    <article>{card.title}</article>
  {/snippet}
</Masonry>
```

## 경량 화면 밖 렌더링 지연 (`content-visibility`)

절대 위치 배치 대신 일반 CSS Grid 흐름을 유지하면서 렌더링 비용을 줄이고 싶다면 `contentVisibility` prop(`estimatedItemHeight` 또는 `intrinsicSize` 조합)을 사용하세요. `content-visibility: auto`와 `contain-intrinsic-size: auto none auto <height>px`를 함께 적용해 화면 밖 카드의 레이아웃·페인트 비용을 건너뛰면서 렌더링된 높이를 기억해 스크롤바 튐을 방지합니다. 무한 스크롤 시 `loading`과 `hasMore`를 함께 전달하면 `onreachend` 중복 호출도 자동으로 차단됩니다.

## 배치 계산 마이크로 벤치마크

`computeMasonryOffsets`는 아이템 높이를 한 번 순회하는 $O(n)$ 연산입니다. `pnpm bench` 실행 예시(Node 26, Apple Silicon, 워밍업 후 500회 샘플):

| 아이템 수 | 열 수 | 중앙값 (ms) | p95 (ms) |   Ops/sec |
| --------: | ----: | ----------: | -------: | --------: |
|       100 |     4 |      0.0003 |   0.0003 | 3,952,569 |
|     1,000 |     4 |      0.0024 |   0.0031 |   419,653 |
|    10,000 |     4 |      0.0236 |   0.0274 |    42,306 |

[이미지 스타일 설정](./customizing.ko.md) · [API 레퍼런스](./api.ko.md)
