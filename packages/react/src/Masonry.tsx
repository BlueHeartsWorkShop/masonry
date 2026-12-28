import {
  createMasonry,
  isSameVirtualViewportMetrics,
  type MasonryEngine,
  type MasonryLayoutMetrics,
  type NativeMasonryMode,
  observeSentinel,
  observeVirtualItemHeight,
  observeVirtualViewport,
  parseCssLength,
  readVirtualViewportMetrics,
  resolveColumnGeometry,
  resolveColumnTracks,
  resolveIntrinsicSize,
  type ScrollPreserveStrategy,
  type VirtualItemLayout,
  VirtualMasonryController,
  type VirtualViewportMetrics,
} from "@blueheartsworkshop/masonry";
import * as React from "react";
import "@blueheartsworkshop/masonry/styles.css";

export interface MasonryHandle {
  relayout(): void;
}

export interface MasonryProps<T> {
  items?: readonly T[];
  getKey?: (item: T, index: number) => string | number;
  renderItem?: (item: T, index: number) => React.ReactNode;
  children?: React.ReactNode;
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
  className?: string;
  onLayout?: (metrics: MasonryLayoutMetrics) => void;
  onReachEnd?: () => void;
  reachEndMargin?: string;
  sentinel?: React.ReactNode;
  virtual?: boolean;
  overscan?: number;
  estimatedItemHeight?: number;
  contentVisibility?: boolean | "auto";
  intrinsicSize?: string;
  loading?: boolean;
  hasMore?: boolean;
}

interface VirtualItemProps {
  entry: VirtualItemLayout;
  itemKey: string | number;
  controller: VirtualMasonryController;
  onMeasure: () => void;
  children: React.ReactNode;
}

function VirtualItem({ entry, itemKey, controller, onMeasure, children }: VirtualItemProps) {
  const item = React.useRef<HTMLDivElement>(null);
  const { index, left, top, width } = entry;

  // biome-ignore lint/correctness/useExhaustiveDependencies: Measure after width changes even without ResizeObserver.
  React.useEffect(() => {
    if (item.current) return observeVirtualItemHeight(item.current, itemKey, controller, onMeasure);
  }, [itemKey, controller, onMeasure, width]);

  return (
    <div
      ref={item}
      className="bh-masonry-item"
      data-masonry-index={index}
      style={{ width, transform: `translate3d(${left}px, ${top}px, 0)` }}
    >
      {children}
    </div>
  );
}

function MasonryInner<T>(
  {
    items,
    getKey,
    renderItem,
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
    className,
    onLayout,
    onReachEnd,
    reachEndMargin = "200px 0px",
    sentinel,
    virtual = false,
    overscan = 300,
    estimatedItemHeight = 280,
    contentVisibility = false,
    intrinsicSize,
    loading = false,
    hasMore = true,
  }: MasonryProps<T>,
  ref: React.ForwardedRef<MasonryHandle>,
) {
  const grid = React.useRef<HTMLDivElement>(null);
  const sentinelElement = React.useRef<HTMLDivElement>(null);
  const engine = React.useRef<MasonryEngine | null>(null);
  const layoutCallback = React.useRef(onLayout);
  const reachEndCallback = React.useRef(onReachEnd);
  const [controller] = React.useState(() => new VirtualMasonryController());
  const [measureVersion, onMeasure] = React.useReducer((version: number) => version + 1, 0);
  const [viewport, setViewport] = React.useState<VirtualViewportMetrics>(() => ({
    containerWidth: 960,
    viewportTop: 0,
    viewportHeight: 900,
    rowGap: parseCssLength(rowGap ?? gap, 16, 16),
    columnGap: parseCssLength(columnGap ?? gap, 16, 16),
    minColWidth: parseCssLength(minColumnWidth, 16, 256),
    isRtl: dir === "rtl",
  }));
  const viewportOptions = React.useMemo(
    () => ({ minColumnWidth, gap, rowGap, columnGap, dir, scrollContainer }),
    [minColumnWidth, gap, rowGap, columnGap, dir, scrollContainer],
  );
  const keys = React.useMemo(() => items?.map((item, index) => getKey?.(item, index) ?? index) ?? [], [items, getKey]);
  const isVirtual = Boolean(virtual && items && renderItem);
  const useContentVisibility = !isVirtual && (contentVisibility === true || contentVisibility === "auto");
  const resolvedIntrinsicSize = resolveIntrinsicSize(useContentVisibility, intrinsicSize, estimatedItemHeight);
  const columnTracks = resolveColumnTracks(columns);
  const columnGeometry = resolveColumnGeometry(
    viewport.containerWidth,
    columns,
    viewport.minColWidth,
    viewport.columnGap,
  );
  const { columnCount, columnWidth } = columnGeometry;
  const virtualWindow = isVirtual
    ? controller.compute(
        keys,
        {
          columnCount,
          columnWidth,
          rowGap: viewport.rowGap,
          columnGap: viewport.columnGap,
          estimatedItemHeight,
          overscan,
          rtl: viewport.isRtl,
        },
        viewport.viewportTop,
        viewport.viewportHeight,
      )
    : undefined;
  const renderedCount = virtualWindow?.items.length;
  const totalHeight = virtualWindow?.totalHeight;
  const itemCount = keys.length;
  const observeReachEnd = Boolean(onReachEnd) && hasMore && !loading;

  React.useEffect(() => {
    layoutCallback.current = onLayout;
    reachEndCallback.current = onReachEnd;
  }, [onLayout, onReachEnd]);

  React.useEffect(() => {
    if (!grid.current || isVirtual) return;
    const instance = createMasonry(grid.current, {
      native,
      preserveScroll,
      scrollContainer,
      observeItemResize,
      onLayout: (metrics) => layoutCallback.current?.(metrics),
    });
    engine.current = instance;
    return () => {
      engine.current = null;
      instance.destroy();
    };
  }, [isVirtual, native, preserveScroll, scrollContainer, observeItemResize]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Style changes can affect packing without changing the grid size.
  React.useEffect(() => {
    engine.current?.scheduleLayout();
  }, [columnTracks, minColumnWidth, gap, rowGap, columnGap, dir, resolvedIntrinsicSize]);

  React.useEffect(() => {
    if (grid.current && isVirtual) {
      return observeVirtualViewport(grid.current, viewportOptions, (metrics) => {
        setViewport((previous) => (isSameVirtualViewportMetrics(previous, metrics) ? previous : metrics));
      });
    }
  }, [isVirtual, viewportOptions]);

  React.useEffect(() => {
    controller.prune(new Set(keys));
  }, [controller, keys]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Report virtual passes even when their summary counts match.
  React.useEffect(() => {
    if (isVirtual) {
      layoutCallback.current?.({ columnCount, itemCount, mode: "virtual", renderedCount, totalHeight });
    }
  }, [isVirtual, columnCount, itemCount, renderedCount, totalHeight, viewport, measureVersion]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Re-arm after appends even if the sentinel stays visible.
  React.useEffect(() => {
    if (!sentinelElement.current || !observeReachEnd) return;
    let active = true;
    const disconnect = observeSentinel(sentinelElement.current, { scrollContainer, rootMargin: reachEndMargin }, () => {
      if (active) reachEndCallback.current?.();
    });
    return () => {
      active = false;
      disconnect();
    };
  }, [observeReachEnd, scrollContainer, reachEndMargin, itemCount]);

  React.useImperativeHandle(
    ref,
    () => ({
      relayout() {
        if (isVirtual && grid.current) {
          const metrics = readVirtualViewportMetrics(grid.current, viewportOptions, viewport.containerWidth);
          if (metrics) setViewport(metrics);
          else onMeasure();
        } else {
          engine.current?.refresh();
        }
      },
    }),
    [isVirtual, viewportOptions, viewport.containerWidth],
  );

  const style: React.CSSProperties & Record<`--masonry-${string}`, string | undefined> = {
    blockSize: totalHeight,
    "--masonry-columns": columnTracks,
    "--masonry-min-col-width": minColumnWidth,
    "--masonry-gap": gap,
    "--masonry-row-gap": rowGap,
    "--masonry-col-gap": columnGap,
    "--masonry-intrinsic-size": resolvedIntrinsicSize,
  };

  let content = children;
  if (items && renderItem) {
    content = virtualWindow
      ? virtualWindow.items.map((entry) => (
          <VirtualItem
            key={keys[entry.index]}
            entry={entry}
            itemKey={keys[entry.index]}
            controller={controller}
            onMeasure={onMeasure}
          >
            {renderItem(items[entry.index], entry.index)}
          </VirtualItem>
        ))
      : items.map((item, index) => (
          <div className="bh-masonry-item" key={keys[index]}>
            {renderItem(item, index)}
          </div>
        ));
  }

  return (
    <div className={className ? `bh-masonry-wrapper ${className}` : "bh-masonry-wrapper"} dir={dir}>
      <div
        key={isVirtual ? "virtual" : "grid"}
        ref={grid}
        className="bh-masonry"
        data-masonry-mode={isVirtual ? "virtual" : undefined}
        data-masonry-native={!isVirtual && native !== "off" ? "true" : undefined}
        data-masonry-content-visibility={useContentVisibility ? "auto" : undefined}
        style={style}
      >
        {content}
      </div>
      {(onReachEnd || (sentinel != null && sentinel !== false)) && (
        <div ref={sentinelElement} className="bh-masonry-sentinel" aria-busy={loading || undefined}>
          {sentinel}
        </div>
      )}
    </div>
  );
}

export const Masonry = React.forwardRef(MasonryInner) as <T>(
  props: MasonryProps<T> & React.RefAttributes<MasonryHandle>,
) => React.ReactElement;
