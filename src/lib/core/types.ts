/**
 * Native masonry mode settings.
 */
export type NativeMasonryMode = "auto" | "force" | "off";

/**
 * Native masonry browser support detection result.
 */
export type NativeMasonrySupport = "grid-lanes" | "masonry" | "none";

/**
 * Scroll preservation strategy for layout shifts.
 */
export type ScrollPreserveStrategy = "anchor" | "none";

/**
 * Options for masonry layout behavior.
 */
export interface MasonryOptions {
  /**
   * Whether to use native CSS Grid masonry.
   * @default 'auto'
   */
  native?: NativeMasonryMode;

  /**
   * Strategy for preserving scroll position across layout updates.
   * @default 'anchor'
   */
  preserveScroll?: ScrollPreserveStrategy;

  /**
   * Scroll container element. Defaults to window.
   * @default window
   */
  scrollContainer?: HTMLElement | Window | null;

  /**
   * CSS selector for items within the container.
   * @default ':scope > *'
   */
  itemSelector?: string;

  /**
   * Whether to observe DOM mutations for auto-updating layout.
   * @default true
   */
  observeMutations?: boolean;

  /**
   * Whether to observe item resize changes.
   * @default true
   */
  observeItemResize?: boolean;

  /**
   * Callback invoked after each layout pass with computed metrics.
   */
  onLayout?: (metrics: MasonryLayoutMetrics) => void;
}

/**
 * Metrics describing the current masonry layout state.
 */
export interface MasonryLayoutMetrics {
  /**
   * Number of columns in the grid.
   */
  columnCount: number;

  /**
   * Total number of items laid out.
   */
  itemCount: number;

  /**
   * Whether the layout is using native CSS masonry or JS-based.
   */
  mode: "native" | "js";
}

/**
 * Options for lazy image intersection observation.
 */
export interface LazyImageOptions {
  /**
   * Root element for IntersectionObserver (null = viewport).
   * @default null
   */
  root?: Element | Document | null;

  /**
   * Margin around the root for intersection testing.
   * @default '0px'
   */
  rootMargin?: string;

  /**
   * Visibility threshold(s) for the target element.
   * @default 0
   */
  threshold?: number | number[];
}
