<script lang="ts" generics="T">
import type { Snippet } from "svelte";
import { untrack } from "svelte";
import type { MasonryEngine } from "../core/engine.js";
import { createMasonry } from "../core/engine.js";
import type { MasonryLayoutMetrics, NativeMasonryMode, ScrollPreserveStrategy } from "../core/types.js";
import { resolveColumnGeometry, VirtualMasonryController } from "../core/virtual.js";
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

function parseCssLength(value: string | undefined, rootFontSize: number, fallback: number): number {
  if (!value) return fallback;
  const trimmed = value.trim();
  const numeric = Number.parseFloat(trimmed);
  if (!Number.isFinite(numeric)) return fallback;
  if (trimmed.endsWith("rem")) return numeric * rootFontSize;
  return numeric;
}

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
const resolvedIntrinsicSize = $derived(
  useContentVisibility ? (intrinsicSize ?? `auto none auto ${estimatedItemHeight}px`) : undefined,
);
const columnTracks = $derived(
  columns !== undefined && Number.isFinite(columns) && columns >= 1
    ? `repeat(${Math.floor(columns)}, minmax(0, 1fr))`
    : undefined,
);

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

function readVirtualMetrics(element: HTMLElement): void {
  const view = element.ownerDocument.defaultView;
  if (!view) return;

  const style = view.getComputedStyle(element);
  const rootFontSize = Number.parseFloat(view.getComputedStyle(element.ownerDocument.documentElement).fontSize) || 16;
  const gridRect = element.getBoundingClientRect();
  const width = element.clientWidth || gridRect.width;
  if (width > 0) containerWidth = width;

  resolvedRowGap = parseCssLength(rowGap ?? gap ?? style.rowGap, rootFontSize, 16);
  resolvedColumnGap = parseCssLength(columnGap ?? gap ?? style.columnGap, rootFontSize, 16);
  resolvedMinColWidth = parseCssLength(minColumnWidth, rootFontSize, 16 * rootFontSize);
  isRtl = dir === "rtl" || (dir !== "ltr" && style.direction === "rtl");

  const scroller = scrollContainer;
  if (scroller && !("scrollY" in scroller)) {
    const scrollerRect = scroller.getBoundingClientRect();
    viewportTop = Math.max(0, scrollerRect.top - gridRect.top);
    viewportHeight = scroller.clientHeight || scrollerRect.height || 600;
  } else {
    viewportTop = Math.max(0, -gridRect.top);
    viewportHeight = view.innerHeight || 900;
  }
}

function measureVirtualItem(itemKey: string | number) {
  return (node: HTMLElement) => {
    const height = node.getBoundingClientRect().height;
    if (virtualController.measure(itemKey, height)) {
      measureVersion += 1;
    }

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver((entries) => {
            const entry = entries[0];
            const nextHeight = entry?.borderBoxSize?.[0]?.blockSize ?? node.getBoundingClientRect().height;
            if (virtualController.measure(itemKey, nextHeight)) {
              measureVersion += 1;
            }
          });
    observer?.observe(node, { box: "border-box" });
    return () => observer?.disconnect();
  };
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
  element.dataset.masonryMode = "virtual";
  void [columns, minColumnWidth, gap, rowGap, columnGap, dir, scrollContainer];
  const view = element.ownerDocument.defaultView;
  let frame: number | null = null;

  const scheduleRead = () => {
    if (!view || frame !== null) return;
    if (typeof view.requestAnimationFrame === "function") {
      frame = view.requestAnimationFrame(() => {
        frame = null;
        readVirtualMetrics(element);
      });
    } else {
      readVirtualMetrics(element);
    }
  };

  readVirtualMetrics(element);

  const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleRead);
  resizeObserver?.observe(element);

  const scrollTarget: EventTarget | null = scrollContainer ?? view;
  scrollTarget?.addEventListener("scroll", scheduleRead, { passive: true });
  view?.addEventListener("resize", scheduleRead, { passive: true });

  return () => {
    if (frame !== null) view?.cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    scrollTarget?.removeEventListener("scroll", scheduleRead);
    view?.removeEventListener("resize", scheduleRead);
    if (element.dataset.masonryMode === "virtual") delete element.dataset.masonryMode;
  };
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
  void [columnTracks, minColumnWidth, gap, rowGap, columnGap, dir];
  engine?.scheduleLayout();
});

$effect(() => {
  const element = sentinelElement;
  const callback = onreachend;
  void keys.length;
  if (!element || !callback || !hasMore || loading || typeof IntersectionObserver === "undefined") return;

  const root = scrollContainer && !("scrollY" in scrollContainer) ? scrollContainer : null;
  let triggered = false;
  const observer = new IntersectionObserver(
    (entries) => {
      const intersecting = entries.some((entry) => entry.isIntersecting);
      if (intersecting && !triggered) {
        triggered = true;
        callback();
      } else if (!intersecting) {
        triggered = false;
      }
    },
    { root, rootMargin: reachEndMargin },
  );
  observer.observe(element);
  return () => observer.disconnect();
});

export function relayout(): void {
  if (isVirtual && grid) {
    readVirtualMetrics(grid);
    measureVersion += 1;
  } else {
    engine?.refresh();
  }
}
</script>

<div class={['sm-masonry-wrapper', className]} {dir}>
  <div
    class="sm-masonry"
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
          class="sm-masonry-item"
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
        <div class="sm-masonry-item">
          {@render item(value, index)}
        </div>
      {/each}
    {:else}
      {@render children?.()}
    {/if}
  </div>

  {#if onreachend || sentinel}
    <div class="sm-masonry-sentinel" aria-busy={loading ? 'true' : undefined} bind:this={sentinelElement}>
      {@render sentinel?.()}
    </div>
  {/if}
</div>
