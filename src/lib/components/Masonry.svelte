<script lang="ts" generics="T">
import type { Snippet } from "svelte";
import { untrack } from "svelte";
import type { MasonryEngine } from "../core/engine.js";
import { createMasonry } from "../core/engine.js";
import type { MasonryLayoutMetrics, NativeMasonryMode, ScrollPreserveStrategy } from "../core/types.js";
import "../styles/masonry.css";

interface Props {
  items?: T[];
  key?: (item: T, index: number) => string | number;
  item?: Snippet<[T, number]>;
  children?: Snippet;
  columns?: number;
  minColumnWidth?: string;
  gap?: string;
  rowGap?: string;
  columnGap?: string;
  native?: NativeMasonryMode;
  preserveScroll?: ScrollPreserveStrategy;
  scrollContainer?: HTMLElement | Window | null;
  observeItemResize?: boolean;
  dir?: "ltr" | "rtl" | "auto";
  class?: string;
  onlayout?: (metrics: MasonryLayoutMetrics) => void;
  onreachend?: () => void;
  reachEndMargin?: string;
  sentinel?: Snippet;
}

let {
  items,
  key,
  item,
  children,
  columns,
  minColumnWidth,
  gap,
  rowGap,
  columnGap,
  native = "auto",
  preserveScroll = "anchor",
  scrollContainer,
  observeItemResize,
  dir,
  class: className,
  onlayout,
  onreachend,
  reachEndMargin = "200px 0px",
  sentinel,
}: Props = $props();

let grid = $state<HTMLDivElement>();
let sentinelElement = $state<HTMLDivElement>();
let engine = $state.raw<MasonryEngine>();
let previousKeys: (string | number)[] = [];
const keys = $derived(items?.map((value, index) => key?.(value, index) ?? index) ?? []);
const columnTracks = $derived(
  columns !== undefined && Number.isFinite(columns) && columns >= 1
    ? `repeat(${Math.floor(columns)}, minmax(0, 1fr))`
    : undefined,
);

$effect(() => {
  if (!grid) return;

  const element = grid;
  const options = { native, preserveScroll, scrollContainer, observeItemResize };
  const instance = untrack(() =>
    createMasonry(element, {
      ...options,
      onLayout: (metrics) => onlayout?.(metrics),
    }),
  );
  engine = instance;
  return () => instance.destroy();
});

$effect(() => {
  if (keys.length !== previousKeys.length || keys.some((value, index) => !Object.is(value, previousKeys[index]))) {
    previousKeys = keys;
    untrack(() => engine?.scheduleLayout());
  }
});

$effect(() => {
  // Style changes can affect packing even when the grid's border box stays constant.
  void [columnTracks, minColumnWidth, gap, rowGap, columnGap, dir];
  engine?.scheduleLayout();
});

$effect(() => {
  const element = sentinelElement;
  const callback = onreachend;
  if (!element || !callback || typeof IntersectionObserver === "undefined") return;

  const root = scrollContainer && !("scrollY" in scrollContainer) ? scrollContainer : null;
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) callback();
    },
    { root, rootMargin: reachEndMargin },
  );
  observer.observe(element);
  return () => observer.disconnect();
});

export function relayout(): void {
  engine?.refresh();
}
</script>

<div class={['sm-masonry-wrapper', className]} {dir}>
  <div
    class="sm-masonry"
    bind:this={grid}
    data-masonry-native={native === 'off' ? undefined : 'true'}
    style:--masonry-columns={columnTracks}
    style:--masonry-min-col-width={minColumnWidth}
    style:--masonry-gap={gap}
    style:--masonry-row-gap={rowGap}
    style:--masonry-col-gap={columnGap}
  >
    {#if items && item}
      {#each items as value, index (keys[index])}
        <div class="sm-masonry-item">
          {@render item(value, index)}
        </div>
      {/each}
    {:else}
      {@render children?.()}
    {/if}
  </div>

  {#if onreachend || sentinel}
    <div class="sm-masonry-sentinel" bind:this={sentinelElement}>
      {@render sentinel?.()}
    </div>
  {/if}
</div>
