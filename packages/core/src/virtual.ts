import type { VirtualColumnGeometry, VirtualItemLayout, VirtualMasonryOptions, VirtualWindow } from "./types.js";

const DEFAULT_MIN_COLUMN_WIDTH = 256;
const DEFAULT_ESTIMATED_HEIGHT = 280;
const DEFAULT_OVERSCAN = 300;

export function resolveColumnGeometry(
  containerWidth: number,
  columns: number | undefined,
  minColumnWidth: number,
  columnGap: number,
): VirtualColumnGeometry {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
    return { columnCount: 1, columnWidth: 0 };
  }

  const gap = Number.isFinite(columnGap) && columnGap > 0 ? columnGap : 0;
  let columnCount: number;
  if (columns !== undefined && Number.isFinite(columns) && columns >= 1) {
    columnCount = Math.floor(columns);
  } else {
    const minW = Number.isFinite(minColumnWidth) && minColumnWidth > 0 ? minColumnWidth : DEFAULT_MIN_COLUMN_WIDTH;
    columnCount = Math.max(1, Math.floor((containerWidth + gap) / (minW + gap)));
  }

  const columnWidth = Math.max(0, (containerWidth - gap * (columnCount - 1)) / columnCount);
  return { columnCount, columnWidth };
}

export function computeVirtualLayout(
  heights: readonly number[],
  options: VirtualMasonryOptions,
): { items: VirtualItemLayout[]; columns: VirtualItemLayout[][]; totalHeight: number } {
  const itemCount = Number.isFinite(options.itemCount) ? Math.floor(options.itemCount) : 0;
  if (itemCount <= 0) {
    return { items: [], columns: [], totalHeight: 0 };
  }

  const colCount =
    Number.isFinite(options.columnCount) && options.columnCount >= 1 ? Math.floor(options.columnCount) : 1;
  const colWidth = Number.isFinite(options.columnWidth) && options.columnWidth > 0 ? options.columnWidth : 0;
  const rowGap = Number.isFinite(options.rowGap) && options.rowGap > 0 ? options.rowGap : 0;
  const colGap = Number.isFinite(options.columnGap) && options.columnGap > 0 ? options.columnGap : 0;
  const fallbackHeight =
    Number.isFinite(options.estimatedItemHeight) && options.estimatedItemHeight > 0
      ? options.estimatedItemHeight
      : DEFAULT_ESTIMATED_HEIGHT;

  const colHeights = new Array<number>(colCount).fill(0);
  const columns: VirtualItemLayout[][] = Array.from({ length: colCount }, () => []);
  const items: VirtualItemLayout[] = new Array(itemCount);

  for (let index = 0; index < itemCount; index++) {
    let col = 0;
    for (let c = 1; c < colCount; c++) {
      if (colHeights[c] < colHeights[col]) col = c;
    }

    const raw = heights[index];
    const height = Number.isFinite(raw) && raw > 0 ? raw : fallbackHeight;
    const top = colHeights[col];
    const visualCol = options.rtl ? colCount - 1 - col : col;
    const left = visualCol * (colWidth + colGap);

    const entry: VirtualItemLayout = { index, column: col, top, left, width: colWidth, height };
    items[index] = entry;
    columns[col].push(entry);
    colHeights[col] = top + height + rowGap;
  }

  const maxHeight = colHeights.reduce((max, h) => Math.max(max, h), 0);
  const totalHeight = Math.max(0, maxHeight - rowGap);
  return { items, columns, totalHeight };
}

function findFirstVisible(colItems: readonly VirtualItemLayout[], minY: number): number {
  let lo = 0;
  let hi = colItems.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (colItems[mid].top + colItems[mid].height < minY) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

export function sliceVirtualWindow(
  columns: readonly (readonly VirtualItemLayout[])[],
  totalHeight: number,
  viewportTop: number,
  viewportHeight: number,
  overscan = DEFAULT_OVERSCAN,
): VirtualWindow {
  const safeTotalHeight = Number.isFinite(totalHeight) && totalHeight > 0 ? totalHeight : 0;
  const safeViewportTop = Number.isFinite(viewportTop) ? viewportTop : 0;
  const safeViewportHeight = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 0;
  const pad = Number.isFinite(overscan) && overscan > 0 ? overscan : 0;
  const minY = safeViewportTop - pad;
  const maxY = safeViewportTop + safeViewportHeight + pad;
  const visible: VirtualItemLayout[] = [];

  for (const colItems of columns) {
    const start = findFirstVisible(colItems, minY);
    for (let i = start; i < colItems.length; i++) {
      const entry = colItems[i];
      if (entry.top > maxY) break;
      visible.push(entry);
    }
  }

  visible.sort((a, b) => a.index - b.index);
  return {
    items: visible,
    totalHeight: safeTotalHeight,
    startIndex: visible.length > 0 ? visible[0].index : 0,
    endIndex: visible.length > 0 ? visible[visible.length - 1].index : -1,
  };
}

export class VirtualMasonryController {
  private readonly heights = new Map<string | number, number>();

  measure(key: string | number, height: number): boolean {
    if (!Number.isFinite(height) || height <= 0) return false;
    const prev = this.heights.get(key);
    if (prev !== undefined && Math.abs(prev - height) < 0.5) return false;
    this.heights.set(key, height);
    return true;
  }

  getHeight(key: string | number): number | undefined {
    return this.heights.get(key);
  }

  prune(activeKeys: ReadonlySet<string | number>): void {
    for (const key of this.heights.keys()) {
      if (!activeKeys.has(key)) this.heights.delete(key);
    }
  }

  clear(): void {
    this.heights.clear();
  }

  compute(
    keys: readonly (string | number)[],
    options: Omit<VirtualMasonryOptions, "itemCount">,
    viewportTop: number,
    viewportHeight: number,
  ): VirtualWindow {
    const heights = keys.map((key) => this.heights.get(key) ?? 0);
    const { columns, totalHeight } = computeVirtualLayout(heights, {
      ...options,
      itemCount: keys.length,
    });
    return sliceVirtualWindow(columns, totalHeight, viewportTop, viewportHeight, options.overscan);
  }
}
