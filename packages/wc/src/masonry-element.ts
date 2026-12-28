import type {
  MasonryEngine,
  MasonryLayoutMetrics,
  VirtualItemLayout,
  VirtualViewportMetrics,
} from "@blueheartsworkshop/masonry";
import {
  createMasonry,
  isSameVirtualViewportMetrics,
  observeSentinel,
  observeVirtualItemHeight,
  observeVirtualViewport,
  readVirtualViewportMetrics,
  resolveColumnGeometry,
  resolveColumnTracks,
  resolveIntrinsicSize,
  VirtualMasonryController,
} from "@blueheartsworkshop/masonry";

type ItemKey = string | number;
type KeyFn<T> = (item: T, index: number) => ItemKey;
type RenderItem<T> = (item: T, index: number) => Node | string | null | undefined;

interface RenderedItem<T> {
  element: HTMLDivElement;
  value: T;
  index: number;
  renderer: RenderItem<T>;
  stopMeasuring?: () => void;
}

const viewportAttributes = ["min-column-width", "gap", "row-gap", "column-gap", "dir"];
const engineAttributes = ["native", "preserve-scroll", "observe-item-resize"];
const sentinelAttributes = ["reach-end-margin", "loading", "has-more"];
const HTMLElementBase = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);

export class BhMasonryElement<T = unknown> extends HTMLElementBase {
  static readonly observedAttributes = [
    "columns",
    ...viewportAttributes,
    ...engineAttributes,
    ...sentinelAttributes,
    "virtual",
    "overscan",
    "estimated-item-height",
    "content-visibility",
    "intrinsic-size",
  ];

  private itemValues?: readonly T[];
  private itemKey?: KeyFn<T>;
  private itemRenderer?: RenderItem<T>;
  private scroller?: HTMLElement | Window | null;
  private dom?: { wrapper: HTMLDivElement; grid: HTMLDivElement; sentinel: HTMLDivElement; fallback: DocumentFragment };
  private hostObserver?: MutationObserver;
  private engine?: MasonryEngine;
  private stopViewport?: () => void;
  private stopSentinel?: () => void;
  private viewport?: VirtualViewportMetrics;
  private readonly controller = new VirtualMasonryController();
  private readonly rendered = new Map<ItemKey, RenderedItem<T>>();
  private managed = false;
  private updateQueued = false;
  private resetEngine = false;
  private resetViewport = false;

  get items(): readonly T[] | undefined {
    return this.itemValues;
  }

  set items(value: readonly T[] | undefined) {
    const lengthChanged = this.itemValues?.length !== value?.length;
    this.itemValues = value;
    if (lengthChanged && this.isConnected) this.updateSentinel();
    this.scheduleUpdate();
  }

  get keyFn(): KeyFn<T> | undefined {
    return this.itemKey;
  }

  set keyFn(value: KeyFn<T> | undefined) {
    if (this.itemKey === value) return;
    this.itemKey = value;
    this.controller.clear();
    this.stopItemMeasurements();
    this.scheduleUpdate();
  }

  get renderItem(): RenderItem<T> | undefined {
    return this.itemRenderer;
  }

  set renderItem(value: RenderItem<T> | undefined) {
    if (this.itemRenderer === value) return;
    this.itemRenderer = value;
    this.controller.clear();
    this.stopItemMeasurements();
    this.scheduleUpdate();
  }

  get scrollContainer(): HTMLElement | Window | null | undefined {
    return this.scroller;
  }

  set scrollContainer(value: HTMLElement | Window | null | undefined) {
    if (this.scroller === value) return;
    this.scroller = value;
    this.resetEngine = true;
    this.resetViewport = true;
    if (this.isConnected) this.updateSentinel();
    this.scheduleUpdate();
  }

  connectedCallback(): void {
    if (!this.dom) {
      for (const name of ["items", "keyFn", "renderItem", "scrollContainer"] as const) {
        if (!Object.hasOwn(this, name)) continue;
        const value = Reflect.get(this, name);
        Reflect.deleteProperty(this, name);
        Reflect.set(this, name, value);
      }

      const document = this.ownerDocument;
      const wrapper = document.createElement("div");
      const grid = document.createElement("div");
      const sentinel = document.createElement("div");
      wrapper.className = "bh-masonry-wrapper";
      grid.className = "bh-masonry";
      sentinel.className = "bh-masonry-sentinel";
      wrapper.append(grid, sentinel);
      this.dom = { wrapper, grid, sentinel, fallback: document.createDocumentFragment() };
      this.append(wrapper);
    }

    this.collectChildren();
    if (typeof MutationObserver !== "undefined") {
      this.hostObserver = new MutationObserver(() => this.collectChildren());
      this.hostObserver.observe(this, { childList: true });
    }
    this.updateSentinel();
    this.updateLayout();
  }

  disconnectedCallback(): void {
    this.hostObserver?.disconnect();
    this.hostObserver = undefined;
    this.stopSentinel?.();
    this.stopSentinel = undefined;
    this.stopVirtualViewport();
    this.engine?.destroy();
    this.engine = undefined;
  }

  attributeChangedCallback(name: string, previous: string | null, value: string | null): void {
    if (previous === value || !this.isConnected || !this.dom) return;
    if (sentinelAttributes.includes(name)) {
      this.updateSentinel();
      return;
    }

    this.resetEngine ||= engineAttributes.includes(name);
    this.resetViewport ||= viewportAttributes.includes(name);
    this.scheduleUpdate();
  }

  relayout(): void {
    if (!this.isConnected || !this.dom) return;
    if (this.viewport) {
      this.viewport =
        readVirtualViewportMetrics(this.dom.grid, this.viewportOptions(), this.viewport.containerWidth) ??
        this.viewport;
      this.stopItemMeasurements();
    }
    this.scheduleUpdate();
  }

  private flag(name: string, fallback = false): boolean {
    const value = this.getAttribute(name);
    return value === null ? fallback : value !== "false";
  }

  private numberAttribute(name: string): number | undefined {
    const value = this.getAttribute(name);
    if (!value?.trim()) return undefined;
    const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
  }

  private viewportOptions() {
    const dir = this.getAttribute("dir");
    return {
      dir: dir === "ltr" || dir === "rtl" || dir === "auto" ? dir : undefined,
      minColumnWidth: this.getAttribute("min-column-width") ?? undefined,
      gap: this.getAttribute("gap") ?? undefined,
      rowGap: this.getAttribute("row-gap") ?? undefined,
      columnGap: this.getAttribute("column-gap") ?? undefined,
      scrollContainer: this.scroller,
    } as const;
  }

  private collectChildren(): void {
    if (!this.dom) return;
    const { wrapper, grid, fallback } = this.dom;
    const destination = this.managed ? fallback : grid;
    for (const child of Array.from(this.childNodes)) {
      if (child !== wrapper) destination.append(child);
    }
  }

  private scheduleUpdate(): void {
    if (this.updateQueued || !this.isConnected || !this.dom) return;
    this.updateQueued = true;
    queueMicrotask(() => {
      this.updateQueued = false;
      if (this.isConnected) this.updateLayout();
    });
  }

  private updateLayout(): void {
    if (!this.dom) return;
    const { wrapper, grid, fallback } = this.dom;
    const items = this.itemValues;
    const renderer = this.itemRenderer;
    const virtual = this.flag("virtual") && items !== undefined && renderer !== undefined;
    const options = this.viewportOptions();
    const columns = this.numberAttribute("columns");
    const estimatedHeight = this.numberAttribute("estimated-item-height") ?? 280;
    const visibility = this.getAttribute("content-visibility");
    const useContentVisibility = !virtual && (visibility === "" || visibility === "true" || visibility === "auto");
    const intrinsicSize = resolveIntrinsicSize(
      useContentVisibility,
      this.getAttribute("intrinsic-size") ?? undefined,
      estimatedHeight,
    );

    if (options.dir) wrapper.dir = options.dir;
    else wrapper.removeAttribute("dir");
    if (useContentVisibility) grid.dataset.masonryContentVisibility = "auto";
    else delete grid.dataset.masonryContentVisibility;

    grid.style.setProperty("--masonry-columns", resolveColumnTracks(columns) ?? "");
    grid.style.setProperty("--masonry-min-col-width", options.minColumnWidth ?? "");
    grid.style.setProperty("--masonry-gap", options.gap ?? "");
    grid.style.setProperty("--masonry-row-gap", options.rowGap ?? "");
    grid.style.setProperty("--masonry-col-gap", options.columnGap ?? "");
    grid.style.setProperty("--masonry-intrinsic-size", intrinsicSize ?? "");

    if (virtual || this.resetEngine) {
      this.engine?.destroy();
      this.engine = undefined;
    }
    if (!virtual || this.resetViewport) this.stopVirtualViewport();
    this.resetEngine = false;
    this.resetViewport = false;

    if (items && renderer) {
      if (!this.managed) {
        // Declarative children are kept for when the element returns to child-based rendering.
        for (const node of Array.from(grid.childNodes)) fallback.append(node);
        this.managed = true;
      }
      const keys = items.map((item, index) => this.itemKey?.(item, index) ?? index);
      if (virtual) {
        if (!this.stopViewport) {
          this.stopViewport = observeVirtualViewport(grid, options, (metrics) => {
            if (this.viewport && isSameVirtualViewportMetrics(this.viewport, metrics)) return;
            if (this.viewport) this.scheduleUpdate();
            this.viewport = metrics;
          });
        }
        if (this.viewport) {
          const { containerWidth, minColWidth, columnGap, rowGap, isRtl, viewportTop, viewportHeight } = this.viewport;
          const geometry = resolveColumnGeometry(containerWidth, columns, minColWidth, columnGap);
          this.controller.prune(new Set(keys));
          const visible = this.controller.compute(
            keys,
            {
              ...geometry,
              rowGap,
              columnGap,
              estimatedItemHeight: estimatedHeight,
              overscan: this.numberAttribute("overscan"),
              rtl: isRtl,
            },
            viewportTop,
            viewportHeight,
          );
          grid.style.blockSize = `${visible.totalHeight}px`;
          this.renderItems(grid, items, renderer, keys, visible.items);
          if (!this.isConnected) return;
          this.emitLayout({
            columnCount: geometry.columnCount,
            itemCount: items.length,
            mode: "virtual",
            renderedCount: visible.items.length,
            totalHeight: visible.totalHeight,
          });
        }
        return;
      }

      this.renderItems(
        grid,
        items,
        renderer,
        keys,
        items.map((_, index) => ({ index })),
      );
    } else {
      for (const item of this.rendered.values()) {
        item.stopMeasuring?.();
        item.element.remove();
      }
      this.rendered.clear();
      this.controller.clear();
      this.managed = false;
      grid.append(fallback);
    }

    if (!this.isConnected) return;
    if (this.engine) {
      this.engine.refresh();
    } else {
      const native = this.getAttribute("native");
      const engine = createMasonry(grid, {
        native: native === "force" || native === "off" ? native : "auto",
        preserveScroll: this.getAttribute("preserve-scroll") === "none" ? "none" : "anchor",
        scrollContainer: this.scroller,
        observeItemResize: this.flag("observe-item-resize", true),
        onLayout: (metrics) => this.emitLayout(metrics),
      });
      if (this.isConnected) this.engine = engine;
      else engine.destroy();
    }
  }

  private renderItems(
    grid: HTMLDivElement,
    items: readonly T[],
    renderer: RenderItem<T>,
    keys: ItemKey[],
    entries: readonly (Pick<VirtualItemLayout, "index"> | VirtualItemLayout)[],
  ): void {
    const visibleKeys = new Set(entries.map(({ index }) => keys[index]));
    for (const [key, item] of this.rendered) {
      if (visibleKeys.has(key)) continue;
      item.stopMeasuring?.();
      item.element.remove();
      this.rendered.delete(key);
    }

    for (const [position, entry] of entries.entries()) {
      const { index } = entry;
      const key = keys[index];
      const value = items[index];
      let item = this.rendered.get(key);
      if (!item) {
        const element = this.ownerDocument.createElement("div");
        element.className = "bh-masonry-item";
        item = { element, value, index, renderer };
        element.replaceChildren(renderer(value, index) ?? "");
        this.rendered.set(key, item);
      } else if (!Object.is(item.value, value) || item.index !== index || item.renderer !== renderer) {
        item.element.replaceChildren(renderer(value, index) ?? "");
        Object.assign(item, { value, index, renderer });
      }

      if (!this.isConnected) return;
      const { element } = item;
      if ("width" in entry) {
        element.dataset.masonryIndex = String(index);
        element.style.width = `${entry.width}px`;
        element.style.transform = `translate3d(${entry.left}px, ${entry.top}px, 0)`;
      } else {
        delete element.dataset.masonryIndex;
        element.style.width = "";
        element.style.transform = "";
      }
      const current = grid.children[position];
      if (current !== element) grid.insertBefore(element, current ?? null);

      if ("width" in entry && !item.stopMeasuring && this.isConnected) {
        item.stopMeasuring = observeVirtualItemHeight(element, key, this.controller, () => this.scheduleUpdate());
      }
    }
  }

  private stopVirtualViewport(): void {
    if (!this.stopViewport) return;
    this.stopViewport();
    this.stopViewport = undefined;
    this.viewport = undefined;
    if (this.dom) this.dom.grid.style.blockSize = "";
    this.stopItemMeasurements();
  }

  private stopItemMeasurements(): void {
    for (const item of this.rendered.values()) {
      item.stopMeasuring?.();
      item.stopMeasuring = undefined;
    }
  }

  private updateSentinel(): void {
    if (!this.dom) return;
    const { sentinel } = this.dom;
    const loading = this.flag("loading");
    if (loading) sentinel.setAttribute("aria-busy", "true");
    else sentinel.removeAttribute("aria-busy");

    this.stopSentinel?.();
    let active = true;
    const stop = observeSentinel(
      sentinel,
      {
        scrollContainer: this.scroller,
        rootMargin: this.getAttribute("reach-end-margin") ?? undefined,
        loading,
        hasMore: this.flag("has-more", true),
      },
      () => {
        if (active && this.isConnected) {
          this.dispatchEvent(new CustomEvent("masonry-reachend", { bubbles: true, composed: true }));
        }
      },
    );
    this.stopSentinel = () => {
      active = false;
      stop();
    };
  }

  private emitLayout(metrics: MasonryLayoutMetrics): void {
    this.dispatchEvent(new CustomEvent("masonry-layout", { bubbles: true, composed: true, detail: metrics }));
  }
}
