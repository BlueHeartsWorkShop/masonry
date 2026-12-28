<script lang="ts" generics="T">
import type {
  MasonryEngine,
  MasonryLayoutMetrics,
  NativeMasonryMode,
  ScrollPreserveStrategy,
} from "@blueheartsworkshop/masonry";
import {
  createMasonry,
  observeSentinel,
  observeVirtualItemHeight,
  observeVirtualViewport,
  readVirtualViewportMetrics,
  resolveColumnGeometry,
  resolveColumnTracks,
  resolveIntrinsicSize,
  VirtualMasonryController,
} from "@blueheartsworkshop/masonry";
import type { Snippet } from "svelte";
import { untrack } from "svelte";
import "@blueheartsworkshop/masonry/styles.css";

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
  virtual?: boolean;
  overscan?: number;
  estimatedItemHeight?: number;
  contentVisibility?: boolean | "auto";
  intrinsicSize?: string;
  loading?: boolean;
  hasMore?: boolean;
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
  virtual = false,
  overscan = 300,
  estimatedItemHeight = 280,
  contentVisibility = false,
  intrinsicSize,
  loading = false,
  hasMore = true,
}: Props = $props();

let grid = $state<HTMLDivElement>();
let sentinelElement = $state<HTMLDivElement>();
let engine = $state.raw<MasonryEngine>();
let previousKeys: (string | number)[] = [];

const virtualController = new VirtualMasonryController();
let containerWidth = $state(960);
let viewportTop = $state(0);
let viewportHeight = $state(900);
let resolvedRowGap = $state(16);
let resolvedColumnGap = $state(16);
let resolvedMinColWidth = $state(256);
let isRtl = $state(false);
let measureVersion = $state(0);

const keys = $derived(items?.map((value, index) => key?.(value, index) ?? index) ?? []);
const isVirtual = $derived(Boolean(virtual && items && item));
const useContentVisibility = $derived(!isVirtual && (contentVisibility === true || contentVisibility === "auto"));
const resolvedIntrinsicSize = $derived(resolveIntrinsicSize(useContentVisibility, intrinsicSize, estimatedItemHeight));
const columnTracks = $derived(resolveColumnTracks(columns));

const virtualGeometry = $derived(
  resolveColumnGeometry(containerWidth, columns, resolvedMinColWidth, resolvedColumnGap),
);

const virtualWindow = $derived.by(() => {
  void measureVersion;
  return virtualController.compute(
    keys,
    {
      columnCount: virtualGeometry.columnCount,
      columnWidth: virtualGeometry.columnWidth,
      rowGap: resolvedRowGap,
      columnGap: resolvedColumnGap,
      estimatedItemHeight,
      overscan,
      rtl: isRtl,
    },
    viewportTop,
    viewportHeight,
  );
});

function measureVirtualItem(itemKey: string | number) {
  return (node: HTMLElement) =>
    observeVirtualItemHeight(node, itemKey, virtualController, () => {
      measureVersion += 1;
    });
}

$effect(() => {
  if (!grid || isVirtual) {
    engine = undefined;
    return;
  }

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
  if (!grid || !isVirtual) return;

  const element = grid;
  void columns;
  return observeVirtualViewport(
    element,
    { minColumnWidth, gap, rowGap, columnGap, dir, scrollContainer },
    (metrics) => {
      containerWidth = metrics.containerWidth;
      resolvedRowGap = metrics.rowGap;
      resolvedColumnGap = metrics.columnGap;
      resolvedMinColWidth = metrics.minColWidth;
      isRtl = metrics.isRtl;
      viewportTop = metrics.viewportTop;
      viewportHeight = metrics.viewportHeight;
    },
  );
});

$effect(() => {
  if (keys.length !== previousKeys.length || keys.some((value, index) => !Object.is(value, previousKeys[index]))) {
    previousKeys = keys;
    if (isVirtual) {
      virtualController.prune(new Set(keys));
    } else {
      untrack(() => engine?.scheduleLayout());
    }
  }
});

$effect(() => {
  if (!isVirtual || !items) return;
  const metrics: MasonryLayoutMetrics = {
    columnCount: virtualGeometry.columnCount,
    itemCount: items.length,
    mode: "virtual",
    renderedCount: virtualWindow.items.length,
    totalHeight: virtualWindow.totalHeight,
  };
  untrack(() => onlayout?.(metrics));
});

$effect(() => {
  if (isVirtual) return;
  // Style changes can affect packing even when the grid's border box stays constant.
  void [columnTracks, minColumnWidth, gap, rowGap, columnGap, dir, resolvedIntrinsicSize];
  engine?.scheduleLayout();
});

$effect(() => {
  const element = sentinelElement;
  const callback = onreachend;
  void keys.length;
  if (!element || !callback) return;

  return observeSentinel(element, { scrollContainer, rootMargin: reachEndMargin, hasMore, loading }, callback);
});

export function relayout(): void {
  if (isVirtual && grid) {
    const metrics = readVirtualViewportMetrics(
      grid,
      { minColumnWidth, gap, rowGap, columnGap, dir, scrollContainer },
      containerWidth,
    );
    if (metrics) {
      containerWidth = metrics.containerWidth;
      resolvedRowGap = metrics.rowGap;
      resolvedColumnGap = metrics.columnGap;
      resolvedMinColWidth = metrics.minColWidth;
      isRtl = metrics.isRtl;
      viewportTop = metrics.viewportTop;
      viewportHeight = metrics.viewportHeight;
    }
    measureVersion += 1;
  } else {
    engine?.refresh();
  }
}
</script>

<div class={['bh-masonry-wrapper', className]} {dir}>
  <div
    class="bh-masonry"
    bind:this={grid}
    data-masonry-mode={isVirtual ? 'virtual' : undefined}
    data-masonry-native={!isVirtual && native !== 'off' ? 'true' : undefined}
    data-masonry-content-visibility={useContentVisibility ? 'auto' : undefined}
    style:block-size={isVirtual ? `${virtualWindow.totalHeight}px` : undefined}
    style:--masonry-columns={columnTracks}
    style:--masonry-min-col-width={minColumnWidth}
    style:--masonry-gap={gap}
    style:--masonry-row-gap={rowGap}
    style:--masonry-col-gap={columnGap}
    style:--masonry-intrinsic-size={resolvedIntrinsicSize}
  >
    {#if isVirtual && items && item}
      {#each virtualWindow.items as entry (keys[entry.index])}
        <div
          class="bh-masonry-item"
          data-masonry-index={entry.index}
          style:width={`${entry.width}px`}
          style:transform={`translate3d(${entry.left}px, ${entry.top}px, 0)`}
          {@attach measureVirtualItem(keys[entry.index])}
        >
          {@render item(items[entry.index], entry.index)}
        </div>
      {/each}
    {:else if items && item}
      {#each items as value, index (keys[index])}
        <div class="bh-masonry-item">
          {@render item(value, index)}
        </div>
      {/each}
    {:else}
      {@render children?.()}
    {/if}
  </div>

  {#if onreachend || sentinel}
    <div class="bh-masonry-sentinel" aria-busy={loading ? 'true' : undefined} bind:this={sentinelElement}>
      {@render sentinel?.()}
    </div>
  {/if}
</div>
