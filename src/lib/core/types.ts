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
   * Whether the layout is using native CSS masonry, JS-based packing, or DOM virtualization.
   */
  mode: "native" | "js" | "virtual";

  /**
   * Number of currently mounted DOM items (populated in virtual mode).
   */
  renderedCount?: number;

  /**
   * Total computed content height in pixels (populated in virtual mode).
   */
  totalHeight?: number;
}

/**
 * Resolved column geometry for virtualized masonry.
 */
export interface VirtualColumnGeometry {
  /**
   * Number of active columns.
   */
  columnCount: number;

  /**
   * Width of each column in pixels.
   */
  columnWidth: number;
}

/**
 * Options for computing a virtualized masonry layout.
 */
export interface VirtualMasonryOptions {
  /**
   * Total number of items in the dataset.
   */
  itemCount: number;

  /**
   * Number of columns in the masonry grid.
   */
  columnCount: number;

  /**
   * Width of each column in pixels.
   */
  columnWidth: number;

  /**
   * Vertical gap between items in pixels.
   */
  rowGap: number;

  /**
   * Horizontal gap between columns in pixels.
   */
  columnGap: number;

  /**
   * Estimated height in pixels for items not yet measured.
   */
  estimatedItemHeight: number;

  /**
   * Extra pixels rendered above and below the viewport.
   * @default 300
   */
  overscan?: number;

  /**
   * Whether to position columns right-to-left.
   * @default false
   */
  rtl?: boolean;
}

/**
 * Computed position and dimensions for a single virtualized masonry item.
 */
export interface VirtualItemLayout {
  /**
   * Zero-based index in the source items array.
   */
  index: number;

  /**
   * Zero-based logical column index.
   */
  column: number;

  /**
   * Top offset in pixels relative to the masonry container.
   */
  top: number;

  /**
   * Physical left offset in pixels for translate3d positioning.
   */
  left: number;

  /**
   * Width of the item in pixels.
   */
  width: number;

  /**
   * Measured or estimated height of the item in pixels.
   */
  height: number;
}

/**
 * Visible slice of items and container height produced by virtualization.
 */
export interface VirtualWindow {
  /**
   * Items intersecting the viewport plus overscan, sorted by source index.
   */
  items: VirtualItemLayout[];

  /**
   * Total scrollable height of the masonry container in pixels.
   */
  totalHeight: number;

  /**
   * Lowest source index in the visible window (0 when empty).
   */
  startIndex: number;

  /**
   * Highest source index in the visible window (-1 when empty).
   */
  endIndex: number;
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
