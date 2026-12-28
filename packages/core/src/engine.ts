import { shouldUseNativeMasonry } from "./detect.js";
import { ScrollPreserver } from "./scroll.js";
import type { MasonryLayoutMetrics, MasonryOptions } from "./types.js";

export function computeMasonryOffsets(heights: number[], colCount: number, rowGap: number): number[] {
  const offsets = heights.map(() => 0);
  if (colCount <= 1 || heights.length === 0) return offsets;

  const colBottom = heights.slice(0, colCount);
  let rowTop = 0;
  let rowHeight = colBottom.reduce((max, height) => Math.max(max, height), 0);

  for (let start = colCount; start < heights.length; start += colCount) {
    rowTop += rowHeight + rowGap;
    rowHeight = 0;

    for (let col = 0; col < colCount && start + col < heights.length; col++) {
      const index = start + col;
      const targetTop = colBottom[col] + rowGap;
      const offset = Math.min(0, targetTop - rowTop);
      offsets[index] = offset;
      colBottom[col] = targetTop + heights[index];
      rowHeight = Math.max(rowHeight, heights[index] + offset);
    }
  }

  return offsets;
}

function splitTracks(template: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let parenDepth = 0;
  let bracketDepth = 0;

  for (let i = 0; i < template.length; i++) {
    const ch = template[i];
    if (ch === "[" && parenDepth === 0) {
      if (current.trim()) tokens.push(current.trim());
      current = ch;
      bracketDepth++;
      continue;
    }
    if (bracketDepth > 0) {
      current += ch;
      if (ch === "]") {
        bracketDepth--;
        if (bracketDepth === 0) {
          tokens.push(current.trim());
          current = "";
        }
      }
      continue;
    }
    if (ch === "(") {
      parenDepth++;
      current += ch;
    } else if (ch === ")") {
      parenDepth = Math.max(0, parenDepth - 1);
      current += ch;
    } else if (/\s/.test(ch) && parenDepth === 0) {
      if (current.trim()) {
        tokens.push(current.trim());
        current = "";
      }
    } else {
      current += ch;
    }
  }
  if (current.trim()) tokens.push(current.trim());
  return tokens;
}

function countTracks(template: string): number {
  // Resolved grid tracks are normally pixel lengths. Native layouts can retain track functions.
  const tracks = splitTracks(template);
  let count = 0;
  for (const track of tracks) {
    if (track.startsWith("[") || track === "none") continue;
    const repeat = /^repeat\(\s*(\d+)\s*,\s*(.+)\)$/.exec(track);
    count += repeat ? Number(repeat[1]) * countTracks(repeat[2]) : 1;
  }
  return count;
}

export class MasonryEngine {
  private readonly view: Window | null;
  private readonly scroll: ScrollPreserver | null;
  private readonly resizeObserver: ResizeObserver | null;
  private readonly mutationObserver: MutationObserver | null;
  private readonly items = new Set<HTMLElement>();
  private readonly managedMargins = new Set<HTMLElement>();
  private readonly native: boolean;
  private frame: number | null = null;
  private destroyed = false;
  private metrics: MasonryLayoutMetrics;

  constructor(
    private readonly container: HTMLElement,
    private readonly options: MasonryOptions = {},
  ) {
    this.view = container.ownerDocument.defaultView;
    this.native = shouldUseNativeMasonry(options.native);
    this.metrics = { columnCount: 0, itemCount: 0, mode: this.native ? "native" : "js" };
    this.scroll = options.preserveScroll === "none" ? null : new ScrollPreserver(options.scrollContainer ?? this.view);

    container.dataset.masonryMode = this.metrics.mode;
    if (this.native) container.dataset.masonryNative = "true";
    else delete container.dataset.masonryNative;

    this.resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => this.scheduleLayout());
    this.resizeObserver?.observe(container);

    this.mutationObserver =
      options.observeMutations === false || typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver(() => this.refresh());
    this.mutationObserver?.observe(container, { childList: true });
    try {
      this.refresh();
    } catch (error) {
      this.destroy();
      throw error;
    }
  }

  layout(): void {
    if (this.destroyed || !this.view) return;
    this.cancelFrame();
    this.syncItems();
    const items = [...this.items];

    const style = this.view.getComputedStyle(this.container);
    const columnCount = Math.max(1, countTracks(style.gridTemplateColumns));
    const rowGap = Math.max(0, Number.parseFloat(style.rowGap) || 0);
    const margins = items.map((item) => item.style.marginBlockStart);
    const rects = this.native ? [] : items.map((item) => item.getBoundingClientRect());
    const snapshot = this.native ? undefined : this.scroll?.capture(items, rects);

    const offsets = this.native
      ? []
      : computeMasonryOffsets(
          rects.map(({ height }) => height),
          columnCount,
          rowGap,
        );

    let wroteMargins = false;
    for (const item of this.managedMargins) {
      if (this.items.has(item)) continue;
      item.style.marginBlockStart = "";
      this.managedMargins.delete(item);
      wroteMargins = true;
    }

    for (const [index, item] of items.entries()) {
      const previous = margins[index];
      if (this.native) {
        if (previous) item.style.marginBlockStart = "";
        continue;
      }

      const offset = offsets[index];
      const numeric = previous === "" ? 0 : Number.parseFloat(previous);
      if ((previous === "" || previous.endsWith("px")) && Math.abs(numeric - offset) < 0.5) {
        continue;
      }
      item.style.marginBlockStart = offset === 0 ? "" : `${offset}px`;
      if (offset === 0) this.managedMargins.delete(item);
      else this.managedMargins.add(item);
      wroteMargins = true;
    }

    if (wroteMargins && snapshot) this.scroll?.restore(snapshot);
    this.metrics = { columnCount, itemCount: items.length, mode: this.metrics.mode };
    this.options.onLayout?.(this.getMetrics());
  }

  scheduleLayout(): void {
    if (this.destroyed || this.frame !== null || !this.view) return;
    if (typeof this.view.requestAnimationFrame === "function") {
      this.frame = this.view.requestAnimationFrame(() => {
        this.frame = null;
        this.layout();
      });
    } else {
      this.layout();
    }
  }

  refresh(): void {
    if (this.destroyed) return;
    this.syncItems();
    this.scheduleLayout();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.cancelFrame();
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();

    for (const item of this.managedMargins) item.style.marginBlockStart = "";
    this.managedMargins.clear();
    this.items.clear();
    delete this.container.dataset.masonryMode;
    delete this.container.dataset.masonryNative;
  }

  getMetrics(): MasonryLayoutMetrics {
    return { ...this.metrics };
  }

  private cancelFrame(): void {
    if (this.frame === null) return;
    this.view?.cancelAnimationFrame(this.frame);
    this.frame = null;
  }

  private syncItems(): void {
    const selector = this.options.itemSelector;
    const selected = selector ? new Set(this.container.querySelectorAll(selector)) : null;
    const next = new Set(
      Array.from(this.container.children).filter(
        (item): item is HTMLElement =>
          item.namespaceURI === "http://www.w3.org/1999/xhtml" && (!selected || selected.has(item)),
      ),
    );

    const observer = this.options.observeItemResize === false ? null : this.resizeObserver;
    for (const item of this.items) {
      if (!next.has(item)) observer?.unobserve(item);
    }
    for (const item of next) {
      if (!this.items.has(item)) observer?.observe(item, { box: "border-box" });
    }

    this.items.clear();
    for (const item of next) this.items.add(item);
  }
}

export function createMasonry(container: HTMLElement, options?: MasonryOptions): MasonryEngine {
  return new MasonryEngine(container, options);
}
