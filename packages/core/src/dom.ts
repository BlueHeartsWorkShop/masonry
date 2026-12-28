import type { VirtualMasonryController } from "./virtual.js";

export interface VirtualViewportMetrics {
  containerWidth: number;
  rowGap: number;
  columnGap: number;
  minColWidth: number;
  isRtl: boolean;
  viewportTop: number;
  viewportHeight: number;
}

export interface VirtualViewportOptions {
  minColumnWidth?: string;
  gap?: string;
  rowGap?: string;
  columnGap?: string;
  dir?: "ltr" | "rtl" | "auto";
  scrollContainer?: HTMLElement | Window | null;
}

export interface SentinelOptions {
  scrollContainer?: HTMLElement | Window | null;
  rootMargin?: string;
  hasMore?: boolean;
  loading?: boolean;
}

export function parseCssLength(value: string | undefined, rootFontSize: number, fallback: number): number {
  if (!value) return fallback;
  const trimmed = value.trim();
  const numeric = Number.parseFloat(trimmed);
  if (!Number.isFinite(numeric) || numeric < 0) return fallback;
  if (trimmed.endsWith("rem")) return numeric * rootFontSize;
  return numeric;
}

export function resolveAspectRatio(
  aspectRatio: string | undefined,
  width: number | undefined,
  height: number | undefined,
): string | undefined {
  if (aspectRatio) return aspectRatio;
  if (
    typeof width === "number" &&
    Number.isFinite(width) &&
    width > 0 &&
    typeof height === "number" &&
    Number.isFinite(height) &&
    height > 0
  ) {
    return `${width} / ${height}`;
  }
  return undefined;
}

export function isSameVirtualViewportMetrics(a: VirtualViewportMetrics, b: VirtualViewportMetrics): boolean {
  return (
    a.containerWidth === b.containerWidth &&
    a.rowGap === b.rowGap &&
    a.columnGap === b.columnGap &&
    a.minColWidth === b.minColWidth &&
    a.isRtl === b.isRtl &&
    a.viewportTop === b.viewportTop &&
    a.viewportHeight === b.viewportHeight
  );
}

export function resolveColumnTracks(columns: number | undefined): string | undefined {
  return columns !== undefined && Number.isFinite(columns) && columns >= 1
    ? `repeat(${Math.floor(columns)}, minmax(0, 1fr))`
    : undefined;
}

export function resolveIntrinsicSize(
  useContentVisibility: boolean,
  intrinsicSize: string | undefined,
  estimatedItemHeight: number,
): string | undefined {
  return useContentVisibility ? (intrinsicSize ?? `auto none auto ${estimatedItemHeight}px`) : undefined;
}

export function readVirtualViewportMetrics(
  element: HTMLElement,
  options: VirtualViewportOptions,
  fallbackWidth = 960,
): VirtualViewportMetrics | null {
  const view = element.ownerDocument.defaultView;
  if (!view) return null;

  const style = view.getComputedStyle(element);
  const rootFontSize = Number.parseFloat(view.getComputedStyle(element.ownerDocument.documentElement).fontSize) || 16;
  const gridRect = element.getBoundingClientRect();
  const width = element.clientWidth || gridRect.width;
  const containerWidth = width > 0 ? width : fallbackWidth;

  const rowGap = parseCssLength(options.rowGap ?? options.gap ?? style.rowGap, rootFontSize, 16);
  const columnGap = parseCssLength(options.columnGap ?? options.gap ?? style.columnGap, rootFontSize, 16);
  const minColWidth = parseCssLength(options.minColumnWidth, rootFontSize, 16 * rootFontSize);
  const isRtl = options.dir === "rtl" || (options.dir !== "ltr" && style.direction === "rtl");

  const scroller = options.scrollContainer;
  let viewportTop: number;
  let viewportHeight: number;
  if (scroller && !("scrollY" in scroller)) {
    const scrollerRect = scroller.getBoundingClientRect();
    viewportTop = Math.max(0, scrollerRect.top - gridRect.top);
    viewportHeight = scroller.clientHeight || scrollerRect.height || 600;
  } else {
    viewportTop = Math.max(0, -gridRect.top);
    viewportHeight = view.innerHeight || 900;
  }

  return { containerWidth, rowGap, columnGap, minColWidth, isRtl, viewportTop, viewportHeight };
}

export function observeVirtualViewport(
  element: HTMLElement,
  options: VirtualViewportOptions,
  onUpdate: (metrics: VirtualViewportMetrics) => void,
): () => void {
  const view = element.ownerDocument.defaultView;
  let frame: number | null = null;
  let lastWidth = 960;

  const read = () => {
    const metrics = readVirtualViewportMetrics(element, options, lastWidth);
    if (!metrics) return;
    lastWidth = metrics.containerWidth;
    onUpdate(metrics);
  };

  const scheduleRead = () => {
    if (!view || frame !== null) return;
    if (typeof view.requestAnimationFrame === "function") {
      frame = view.requestAnimationFrame(() => {
        frame = null;
        read();
      });
    } else {
      read();
    }
  };

  element.dataset.masonryMode = "virtual";
  read();

  const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleRead);
  resizeObserver?.observe(element);

  const scrollTarget: EventTarget | null = options.scrollContainer ?? view;
  scrollTarget?.addEventListener("scroll", scheduleRead, { passive: true });
  view?.addEventListener("resize", scheduleRead, { passive: true });

  return () => {
    if (frame !== null) view?.cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    scrollTarget?.removeEventListener("scroll", scheduleRead);
    view?.removeEventListener("resize", scheduleRead);
    if (element.dataset.masonryMode === "virtual") delete element.dataset.masonryMode;
  };
}

export function observeVirtualItemHeight(
  node: HTMLElement,
  itemKey: string | number,
  controller: VirtualMasonryController,
  onChange: () => void,
): () => void {
  const height = node.getBoundingClientRect().height;
  if (controller.measure(itemKey, height)) {
    onChange();
  }

  const observer =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver((entries) => {
          const entry = entries[0];
          const nextHeight = entry?.borderBoxSize?.[0]?.blockSize ?? node.getBoundingClientRect().height;
          if (controller.measure(itemKey, nextHeight)) {
            onChange();
          }
        });
  observer?.observe(node, { box: "border-box" });
  return () => observer?.disconnect();
}

export function observeSentinel(element: HTMLElement, options: SentinelOptions, onReachEnd: () => void): () => void {
  const { scrollContainer, rootMargin = "200px 0px", hasMore = true, loading = false } = options;
  if (!hasMore || loading || typeof IntersectionObserver === "undefined") {
    return () => {};
  }

  const root = scrollContainer && !("scrollY" in scrollContainer) ? scrollContainer : null;
  let triggered = false;
  const observer = new IntersectionObserver(
    (entries) => {
      const intersecting = entries.some((entry) => entry.isIntersecting);
      if (intersecting && !triggered) {
        triggered = true;
        onReachEnd();
      } else if (!intersecting) {
        triggered = false;
      }
    },
    { root, rootMargin },
  );
  observer.observe(element);
  return () => observer.disconnect();
}
