# Masonry 커스터마이징

[English](./customizing.md) · [← README](../README.md)

## 반응형 열과 간격

`Masonry`의 바깥 래퍼는 `masonry`라는 이름의 인라인 크기 컨테이너입니다. 이 컨테이너의 크기를 쿼리해 내부 그리드에 사용자 정의 속성을 지정합니다. CSS 캐스케이드에서 제어할 값은 관련 스타일 prop을 생략합니다. Svelte 스타일 블록의 `:global(...)` 선택자는 컴포넌트 내부에 렌더링된 요소에 스타일을 적용합니다.

```svelte
<script>
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';
</script>

<Masonry class="gallery">
  <article>A</article>
  <article>B</article>
  <article>C</article>
</Masonry>

<style>
  :global(.gallery > .sm-masonry) {
    --masonry-columns: minmax(0, 1fr);
    --masonry-gap: 0.75rem;
  }

  @container masonry (inline-size >= 32rem) {
    :global(.gallery > .sm-masonry) {
      --masonry-columns: repeat(2, minmax(0, 1fr));
      --masonry-col-gap: 1rem;
    }
  }

  @container masonry (inline-size >= 56rem) {
    :global(.gallery > .sm-masonry) {
      --masonry-columns: repeat(3, minmax(0, 1fr));
      --masonry-row-gap: 1.25rem;
    }
  }
</style>
```

### 고정 열과 가변 열

| 목표                              | 설정                                                                                                                                           |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 너비에 상관없이 열 개수 고정      | `<Masonry columns={3}>`은 같은 너비의 열 세 개를 만듭니다.                                                                                     |
| 중단점별로 열 개수 지정           | 위 예시처럼 `@container` 규칙에서 `--masonry-columns`를 설정합니다.                                                                            |
| 가용 너비에 들어가는 만큼 열 생성 | `columns`와 `--masonry-columns`를 생략하고 `minColumnWidth="14rem"` 또는 CSS의 `--masonry-min-col-width`를 사용합니다. 기본값은 `16rem`입니다. |

가변 열 템플릿은 `auto-fill`을 사용하며 최소 너비를 `100%`로 제한해 좁은 그리드에도 한 열이 들어갈 수 있습니다. `--masonry-gap`은 두 축에 공통으로 적용됩니다. 축마다 조절하려면 `--masonry-row-gap` 또는 `--masonry-col-gap`을 설정합니다. 코어 API에서는 `@blueheartsworkshop/svelte-masonry/styles.css`를 가져온 뒤 `.sm-masonry`를 `.sm-masonry-wrapper`로 감싸면 같은 이름의 쿼리 컨테이너를 사용할 수 있습니다.

## 중첩 스크롤 컨테이너

실제로 스크롤되는 요소를 바인딩하고 참조를 `scrollContainer`에 전달합니다. 이 요소가 스크롤 위치 보존의 기준이 되며, `onreachend`를 사용할 때는 끝 표시 요소의 교차 관찰 루트가 됩니다.

```svelte
<script lang="ts">
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';

  let panel = $state<HTMLDivElement>();
</script>

<div class="scroll-panel" bind:this={panel}>
  <Masonry scrollContainer={panel} minColumnWidth="12rem">
    <article>A</article>
    <article>B</article>
  </Masonry>
</div>

<style>
  .scroll-panel {
    max-block-size: 32rem;
    overflow: auto;
  }
</style>
```

코어 API에서는 `createMasonry(grid, { scrollContainer: panel })`로 지정합니다. `MasonryImage`는 자체 `rootMargin`으로 뷰포트를 관찰합니다. 지연 이미지 로딩에 별도 요소를 루트로 지정하려면 코어의 `observeLazyImage`에 `{ root: panel }`을 전달합니다.

## 무한 스크롤

컴포넌트는 그리드 뒤에 끝 표시 요소를 배치합니다. `reachEndMargin`의 아래쪽 값에 양수를 지정하면 목록 끝에 도달하기 전에 가져오기를 시작합니다. 아래 예시에서 앱은 첫 페이지를 전달하고, `/api/cards?cursor=…`는 고유 ID가 있는 카드와 다음 커서를 반환합니다. 다음 페이지가 없으면 커서는 `null`입니다. 콜백은 요청이 진행 중이거나 다음 커서가 없으면 추가 요청을 보내지 않습니다.

```svelte
<script lang="ts">
  import { untrack } from 'svelte';
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';

  type Card = { id: string; title: string };
  type Page = { cards: Card[]; nextCursor: string | null };

  let { initial }: { initial: Page } = $props();
  const firstPage = untrack(() => initial);
  let cards = $state<Card[]>(firstPage.cards);
  let cursor = $state<string | null>(firstPage.nextCursor);
  let loading = $state(false);
  let failed = $state(false);

  async function loadMore() {
    if (loading || cursor === null) return;
    loading = true;
    failed = false;
    try {
      const response = await fetch(`/api/cards?cursor=${encodeURIComponent(cursor)}`);
      if (!response.ok) throw new Error(String(response.status));
      const page: Page = await response.json();
      cards = [...cards, ...page.cards];
      cursor = page.nextCursor;
    } catch {
      failed = true;
    } finally {
      loading = false;
    }
  }
</script>

<Masonry
  items={cards}
  key={(card) => card.id}
  onreachend={cursor === null || failed ? undefined : loadMore}
  reachEndMargin="0px 0px 320px"
>
  {#snippet item(card)}
    <article>{card.title}</article>
  {/snippet}

  {#snippet sentinel()}
    {#if loading}
      <span role="status">불러오는 중…</span>
    {:else if failed}
      <button type="button" onclick={loadMore}>다시 시도</button>
    {:else if cursor !== null}
      <button type="button" onclick={loadMore}>더 보기</button>
    {:else}
      <span>목록 끝</span>
    {/if}
  {/snippet}
</Masonry>
```

관찰자는 교차 알림을 받을 때 실행됩니다. 페이지를 추가한 뒤에도 끝 표시 요소가 계속 범위 안에 있으면, 요소가 범위를 벗어났다가 다시 들어올 때까지 새 알림이 없을 수 있습니다. 이때나 `IntersectionObserver`를 사용할 수 없는 환경에서는 버튼으로 불러올 수 있습니다.

## 가상화와 카드 펼치기

외부 가상화 도구에서 렌더링 범위와 생략된 카드의 공간을 관리합니다. 실제 카드는 정상 흐름에 있는 그리드의 직접 자식으로 두고, 공간을 확보하는 요소는 카드로 배치되지 않도록 그리드 밖에 둡니다. 엔진은 현재 마운트된 항목을 그리드의 첫 셀부터 배치합니다. 목록 일부만 렌더링하면서 전체 목록에서의 위치를 유지하려면 가상화 도구가 열 정렬과 오프셋을 맞춰야 합니다.

가상화 도구가 새 DOM 범위를 반영하거나 카드 크기를 직접 바꾼 뒤 `relayout()`을 호출합니다. 변경 사항이 미반영 상태라면 Svelte의 `tick()`을 기다립니다. 항목 크기 변경은 기본적으로 자동 감지됩니다. 아래 예시는 관찰을 끄고 명시적으로 갱신하는 방법입니다.

```svelte
<script lang="ts">
  import { tick } from 'svelte';
  import { Masonry } from '@blueheartsworkshop/svelte-masonry';

  let grid: { relayout(): void } | undefined = $state();
  let expanded = $state(false);

  async function toggleCard() {
    expanded = !expanded;
    await tick();
    grid?.relayout();
  }
</script>

<Masonry bind:this={grid} observeItemResize={false}>
  <article>
    <button type="button" onclick={toggleCard} aria-expanded={expanded}>상세 정보</button>
    {#if expanded}<p>추가 카드 내용</p>{/if}
  </article>
</Masonry>
```

가상화 도구가 스크롤을 보정하면 `preserveScroll="none"`으로 엔진의 보정을 끌 수 있습니다. 독립 엔진에서는 같은 시점에 `engine.refresh()`를 호출합니다.

## 이미지 자리 표시와 모션

`width`와 `height`에는 원본 크기를 전달하고, 다른 비율로 잘라 보여 주려면 `aspectRatio`를 지정합니다. 래퍼가 지정된 비율을 사용하고 이미지는 `object-fit: cover`로 그 안을 채웁니다. 인라인 비율을 생성하는 prop을 생략하면 래퍼 클래스에 CSS `aspect-ratio`를 지정할 수 있습니다.

사용자 정의 클래스로 스켈레톤과 페이드 전환의 적용 범위를 제한합니다. 기본 스켈레톤 애니메이션은 한 주기에 `1.5s`, 페이드 전환은 `200ms`입니다. 아래 예시는 그라데이션, 애니메이션 주기, 페이드 시간을 바꾸고 모션 감소 설정을 반영합니다.

```svelte
<script>
  import { MasonryImage } from '@blueheartsworkshop/svelte-masonry';
</script>

<MasonryImage
  class="gallery-photo"
  src="/photos/coast.jpg"
  alt="바위가 있는 해안선"
  width={1200}
  height={800}
  aspectRatio="4 / 3"
/>

<style>
  :global(.gallery-photo.sm-masonry-image.pending) {
    background: linear-gradient(100deg, #dce5ee 20%, #f3f8fc 45%, #dce5ee 70%)
      100% / 220% 100%;
    animation: photo-shimmer 1.8s linear infinite;
  }

  :global(.gallery-photo.sm-masonry-image img) {
    transition: opacity 320ms ease-out;
  }

  @keyframes photo-shimmer {
    to { background-position: -100% 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.gallery-photo.sm-masonry-image.pending) { animation: none; }
    :global(.gallery-photo.sm-masonry-image img) { transition: none; }
  }
</style>
```

전체 prop은 [API 레퍼런스](./api.ko.md), 이미지 로딩 우선순위는 [렌더링 성능](./performance.ko.md)을 참고합니다.
