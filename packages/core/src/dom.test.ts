import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isSameVirtualViewportMetrics,
  observeSentinel,
  observeVirtualItemHeight,
  observeVirtualViewport,
  parseCssLength,
  readVirtualViewportMetrics,
  resolveAspectRatio,
  resolveColumnTracks,
  resolveIntrinsicSize,
} from "./dom.js";
import { VirtualMasonryController } from "./virtual.js";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("dom helpers", () => {
  it("parses px, rem, zero, negative, and invalid CSS lengths", () => {
    expect(parseCssLength(undefined, 16, 12)).toBe(12);
    expect(parseCssLength("invalid", 16, 12)).toBe(12);
    expect(parseCssLength("0px", 16, 12)).toBe(0);
    expect(parseCssLength("-16px", 16, 12)).toBe(12);
    expect(parseCssLength("-1rem", 16, 12)).toBe(12);
    expect(parseCssLength("24px", 16, 12)).toBe(24);
    expect(parseCssLength("1.5rem", 16, 12)).toBe(24);
  });

  it("resolves aspect ratios only from finite positive dimensions or explicit values", () => {
    expect(resolveAspectRatio("4 / 3", 100, 200)).toBe("4 / 3");
    expect(resolveAspectRatio(undefined, 100, 200)).toBe("100 / 200");
    expect(resolveAspectRatio(undefined, 0, 200)).toBeUndefined();
    expect(resolveAspectRatio(undefined, -100, 200)).toBeUndefined();
    expect(resolveAspectRatio(undefined, Number.POSITIVE_INFINITY, 200)).toBeUndefined();
    expect(resolveAspectRatio(undefined, 100, Number.NaN)).toBeUndefined();
  });

  it("compares virtual viewport metrics field by field", () => {
    const base = {
      containerWidth: 640,
      rowGap: 16,
      columnGap: 16,
      minColWidth: 256,
      isRtl: false,
      viewportTop: 0,
      viewportHeight: 800,
    };
    expect(isSameVirtualViewportMetrics(base, { ...base })).toBe(true);
    expect(isSameVirtualViewportMetrics(base, { ...base, viewportTop: 10 })).toBe(false);
    expect(isSameVirtualViewportMetrics(base, { ...base, isRtl: true })).toBe(false);
  });

  it("resolves column tracks and intrinsic sizes", () => {
    expect(resolveColumnTracks(undefined)).toBeUndefined();
    expect(resolveColumnTracks(0)).toBeUndefined();
    expect(resolveColumnTracks(3.9)).toBe("repeat(3, minmax(0, 1fr))");

    expect(resolveIntrinsicSize(false, undefined, 280)).toBeUndefined();
    expect(resolveIntrinsicSize(true, undefined, 320)).toBe("auto none auto 320px");
    expect(resolveIntrinsicSize(true, "auto 400px", 320)).toBe("auto 400px");
  });

  it("reads virtual viewport metrics for window and element scrollers", () => {
    const grid = document.createElement("div");
    document.body.append(grid);
    vi.spyOn(grid, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -120, 640, 1200));

    const winMetrics = readVirtualViewportMetrics(grid, {
      minColumnWidth: "15rem",
      gap: "12px",
      dir: "rtl",
    });
    expect(winMetrics).toMatchObject({
      containerWidth: 640,
      rowGap: 12,
      columnGap: 12,
      minColWidth: 240,
      isRtl: true,
      viewportTop: 120,
    });

    const scroller = document.createElement("div");
    vi.spyOn(scroller, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 40, 640, 500));
    const elMetrics = readVirtualViewportMetrics(grid, { scrollContainer: scroller, dir: "ltr" }, 800);
    expect(elMetrics).toMatchObject({
      isRtl: false,
      viewportTop: 160,
      viewportHeight: 500,
    });
  });

  it("observes virtual viewport updates and cleans up", () => {
    const grid = document.createElement("div");
    document.body.append(grid);
    const onUpdate = vi.fn();
    const stop = observeVirtualViewport(grid, {}, onUpdate);

    expect(grid.dataset.masonryMode).toBe("virtual");
    expect(onUpdate).toHaveBeenCalledTimes(1);

    stop();
    expect(grid.dataset.masonryMode).toBeUndefined();
  });

  it("observes virtual item height and updates controller", () => {
    const node = document.createElement("div");
    vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 180));
    const controller = new VirtualMasonryController();
    const onChange = vi.fn();

    const stop = observeVirtualItemHeight(node, "card-1", controller, onChange);
    expect(controller.getHeight("card-1")).toBe(180);
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
  });

  it("observes sentinel with loading/hasMore guards and deduplicates intersections", () => {
    const sentinel = document.createElement("div");
    const onReachEnd = vi.fn();

    const stopDisabled = observeSentinel(sentinel, { hasMore: false }, onReachEnd);
    stopDisabled();
    const stopLoading = observeSentinel(sentinel, { loading: true }, onReachEnd);
    stopLoading();
    expect(onReachEnd).not.toHaveBeenCalled();

    let callback: IntersectionObserverCallback | undefined;
    const disconnect = vi.fn();
    class FakeIO {
      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe() {}
      disconnect = disconnect;
    }
    vi.stubGlobal("IntersectionObserver", FakeIO);

    const stop = observeSentinel(sentinel, { hasMore: true, loading: false }, onReachEnd);
    callback?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    callback?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(onReachEnd).toHaveBeenCalledTimes(1);

    callback?.([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
    callback?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(onReachEnd).toHaveBeenCalledTimes(2);

    stop();
    expect(disconnect).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});

interface FakeViewOptions {
  style?: Partial<Record<"rowGap" | "columnGap" | "direction", string>>;
  rootFontSize?: string;
  innerHeight?: number;
  raf?: boolean;
}

function createFakeView({ style = {}, rootFontSize = "16px", innerHeight = 700, raf = true }: FakeViewOptions = {}) {
  const root = document.createElement("html");
  const frames: FrameRequestCallback[] = [];
  const view = Object.assign(new EventTarget(), {
    scrollY: 0,
    innerHeight,
    getComputedStyle: (target: Element) =>
      target === root ? { fontSize: rootFontSize } : { rowGap: "", columnGap: "", direction: "ltr", ...style },
    requestAnimationFrame: raf ? vi.fn((callback: FrameRequestCallback) => frames.push(callback)) : undefined,
    cancelAnimationFrame: vi.fn(),
  });
  return { view, root, frames };
}

function createGrid(fake: ReturnType<typeof createFakeView> | null, rect = new DOMRect(0, 0, 640, 1000)) {
  const grid = document.createElement("div");
  const owner = { defaultView: fake?.view ?? null, documentElement: fake?.root };
  vi.spyOn(grid, "ownerDocument", "get").mockReturnValue(owner as unknown as Document);
  vi.spyOn(grid, "getBoundingClientRect").mockReturnValue(rect);
  return grid;
}

function setClientSize(element: HTMLElement, property: "clientWidth" | "clientHeight", value: number) {
  Object.defineProperty(element, property, { configurable: true, value });
}

function stubResizeObserver() {
  const state = {
    callback: undefined as ResizeObserverCallback | undefined,
    observe: vi.fn(),
    disconnect: vi.fn(),
    emit(entries: unknown[] = []) {
      state.callback?.(entries as ResizeObserverEntry[], {} as ResizeObserver);
    },
  };
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: ResizeObserverCallback) {
        state.callback = callback;
      }
      observe = state.observe;
      disconnect = state.disconnect;
    },
  );
  return state;
}

function stubIntersectionObserver() {
  const state = {
    created: 0,
    callback: undefined as IntersectionObserverCallback | undefined,
    options: undefined as IntersectionObserverInit | undefined,
    observe: vi.fn(),
    disconnect: vi.fn(),
    emit(...intersecting: boolean[]) {
      state.callback?.(
        intersecting.map((isIntersecting) => ({ isIntersecting }) as IntersectionObserverEntry),
        {} as IntersectionObserver,
      );
    },
  };
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        state.created += 1;
        state.callback = callback;
        state.options = options;
      }
      observe = state.observe;
      disconnect = state.disconnect;
    },
  );
  return state;
}

describe("dom helpers edge cases", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("applies the fallback and unit rules of parseCssLength", () => {
    expect(parseCssLength("", 16, 7)).toBe(7);
    expect(parseCssLength("Infinity", 16, 7)).toBe(7);
    expect(parseCssLength(" 2rem ", 10, 7)).toBe(20);
    expect(parseCssLength("0px", 16, 7)).toBe(0);
  });

  it("accepts only finite column counts of at least one", () => {
    expect(resolveColumnTracks(1)).toBe("repeat(1, minmax(0, 1fr))");
    expect(resolveColumnTracks(0.9)).toBeUndefined();
    expect(resolveColumnTracks(Number.NaN)).toBeUndefined();
    expect(resolveColumnTracks(Number.POSITIVE_INFINITY)).toBeUndefined();
  });

  it("returns null without a default view", () => {
    expect(readVirtualViewportMetrics(createGrid(null), {})).toBeNull();
  });

  it("derives defaults from the root font size", () => {
    const metrics = readVirtualViewportMetrics(createGrid(createFakeView({ rootFontSize: "20px" })), {});
    expect(metrics).toEqual({
      containerWidth: 640,
      rowGap: 16,
      columnGap: 16,
      minColWidth: 320,
      isRtl: false,
      viewportTop: 0,
      viewportHeight: 700,
    });

    const unknownFont = readVirtualViewportMetrics(createGrid(createFakeView({ rootFontSize: "" })), {});
    expect(unknownFont?.minColWidth).toBe(256);
  });

  it("prefers clientWidth and falls back when there is no width", () => {
    const sized = createGrid(createFakeView());
    setClientSize(sized, "clientWidth", 500);
    expect(readVirtualViewportMetrics(sized, {})?.containerWidth).toBe(500);

    const empty = createGrid(createFakeView(), new DOMRect(0, 0, 0, 0));
    expect(readVirtualViewportMetrics(empty, {})?.containerWidth).toBe(960);
    expect(readVirtualViewportMetrics(empty, {}, 333)?.containerWidth).toBe(333);
  });

  it("resolves gaps by specific option, shared gap, then computed style", () => {
    const grid = createGrid(createFakeView({ style: { rowGap: "5px", columnGap: "6px" } }));

    expect(readVirtualViewportMetrics(grid, {})).toMatchObject({ rowGap: 5, columnGap: 6 });
    expect(readVirtualViewportMetrics(grid, { gap: "8px" })).toMatchObject({ rowGap: 8, columnGap: 8 });
    expect(readVirtualViewportMetrics(grid, { gap: "8px", rowGap: "1px", columnGap: "2px" })).toMatchObject({
      rowGap: 1,
      columnGap: 2,
    });
  });

  it("reads direction from style unless dir is explicit", () => {
    const rtl = createGrid(createFakeView({ style: { direction: "rtl" } }));
    expect(readVirtualViewportMetrics(rtl, {})?.isRtl).toBe(true);
    expect(readVirtualViewportMetrics(rtl, { dir: "auto" })?.isRtl).toBe(true);
    expect(readVirtualViewportMetrics(rtl, { dir: "ltr" })?.isRtl).toBe(false);
  });

  it("measures the viewport against window and element scrollers", () => {
    const below = createGrid(createFakeView({ innerHeight: 0 }), new DOMRect(0, 50, 640, 1000));
    expect(readVirtualViewportMetrics(below, {})).toMatchObject({ viewportTop: 0, viewportHeight: 900 });

    const scrolled = createGrid(createFakeView(), new DOMRect(0, -30, 640, 1000));
    const windowScroller = createFakeView().view as unknown as Window;
    expect(readVirtualViewportMetrics(scrolled, { scrollContainer: windowScroller })).toMatchObject({
      viewportTop: 30,
      viewportHeight: 700,
    });

    const scroller = document.createElement("div");
    const rect = vi.spyOn(scroller, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -100, 640, 400));
    expect(readVirtualViewportMetrics(below, { scrollContainer: scroller })).toMatchObject({
      viewportTop: 0,
      viewportHeight: 400,
    });

    setClientSize(scroller, "clientHeight", 250);
    expect(readVirtualViewportMetrics(below, { scrollContainer: scroller })?.viewportHeight).toBe(250);

    setClientSize(scroller, "clientHeight", 0);
    rect.mockReturnValue(new DOMRect(0, 0, 0, 0));
    expect(readVirtualViewportMetrics(below, { scrollContainer: scroller })?.viewportHeight).toBe(600);
  });

  it("batches scroll and resize events into one animation frame", () => {
    const resize = stubResizeObserver();
    const fake = createFakeView();
    const grid = createGrid(fake);
    const add = vi.spyOn(fake.view, "addEventListener");
    const onUpdate = vi.fn();
    const stop = observeVirtualViewport(grid, {}, onUpdate);

    expect(resize.observe).toHaveBeenCalledWith(grid);
    expect(add).toHaveBeenCalledWith("scroll", expect.any(Function), { passive: true });
    expect(add).toHaveBeenCalledWith("resize", expect.any(Function), { passive: true });

    fake.view.dispatchEvent(new Event("scroll"));
    fake.view.dispatchEvent(new Event("resize"));
    resize.emit();
    expect(fake.frames).toHaveLength(1);
    expect(onUpdate).toHaveBeenCalledTimes(1);

    fake.frames[0](0);
    expect(onUpdate).toHaveBeenCalledTimes(2);
    stop();
    expect(fake.view.cancelAnimationFrame).not.toHaveBeenCalled();
  });

  it("cancels the pending frame and detaches everything on cleanup", () => {
    const resize = stubResizeObserver();
    const fake = createFakeView();
    const stop = observeVirtualViewport(createGrid(fake), {}, vi.fn());

    fake.view.dispatchEvent(new Event("scroll"));
    stop();
    expect(fake.view.cancelAnimationFrame).toHaveBeenCalledWith(1);
    expect(resize.disconnect).toHaveBeenCalledTimes(1);

    // Run the cancelled frame so that a leftover listener could schedule a new one.
    fake.frames[0](0);
    fake.view.dispatchEvent(new Event("scroll"));
    fake.view.dispatchEvent(new Event("resize"));
    expect(fake.frames).toHaveLength(1);
  });

  it("listens to a custom scroll container instead of the view", () => {
    const fake = createFakeView();
    const scroller = document.createElement("div");
    const stop = observeVirtualViewport(createGrid(fake), { scrollContainer: scroller }, vi.fn());

    fake.view.dispatchEvent(new Event("scroll"));
    expect(fake.frames).toHaveLength(0);
    scroller.dispatchEvent(new Event("scroll"));
    expect(fake.frames).toHaveLength(1);

    fake.frames[0](0);
    stop();
    scroller.dispatchEvent(new Event("scroll"));
    expect(fake.frames).toHaveLength(1);
  });

  it("reads synchronously without requestAnimationFrame and remembers the last width", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const fake = createFakeView({ raf: false });
    const grid = createGrid(fake, new DOMRect(0, 0, 0, 0));
    setClientSize(grid, "clientWidth", 420);
    const onUpdate = vi.fn();
    const stop = observeVirtualViewport(grid, {}, onUpdate);

    setClientSize(grid, "clientWidth", 0);
    fake.view.dispatchEvent(new Event("resize"));
    expect(onUpdate).toHaveBeenCalledTimes(2);
    expect(onUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ containerWidth: 420 }));

    grid.dataset.masonryMode = "columns";
    stop();
    expect(grid.dataset.masonryMode).toBe("columns");
  });

  it("stays inert without a default view", () => {
    const resize = stubResizeObserver();
    const onUpdate = vi.fn();
    const stop = observeVirtualViewport(createGrid(null), {}, onUpdate);

    expect(() => resize.emit()).not.toThrow();
    expect(onUpdate).not.toHaveBeenCalled();
    expect(stop).not.toThrow();
  });

  it("reports item height changes from the border box or the element rect", () => {
    const resize = stubResizeObserver();
    const node = document.createElement("div");
    const rect = vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 100));
    const controller = new VirtualMasonryController();
    controller.measure("a", 100);
    const onChange = vi.fn();
    const stop = observeVirtualItemHeight(node, "a", controller, onChange);

    expect(onChange).not.toHaveBeenCalled();
    expect(resize.observe).toHaveBeenCalledWith(node, { box: "border-box" });

    resize.emit([{ borderBoxSize: [{ blockSize: 150 }] }]);
    expect(controller.getHeight("a")).toBe(150);
    expect(onChange).toHaveBeenCalledTimes(1);

    resize.emit([{ borderBoxSize: [{ blockSize: 150 }] }]);
    expect(onChange).toHaveBeenCalledTimes(1);

    rect.mockReturnValue(new DOMRect(0, 0, 200, 210));
    resize.emit([]);
    expect(controller.getHeight("a")).toBe(210);

    rect.mockReturnValue(new DOMRect(0, 0, 200, 220));
    resize.emit([{}]);
    expect(controller.getHeight("a")).toBe(220);

    rect.mockReturnValue(new DOMRect(0, 0, 200, 230));
    resize.emit([{ borderBoxSize: [] }]);
    expect(controller.getHeight("a")).toBe(230);
    expect(onChange).toHaveBeenCalledTimes(4);

    stop();
    expect(resize.disconnect).toHaveBeenCalledTimes(1);
  });

  it("measures items once without ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const node = document.createElement("div");
    vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 90));
    const controller = new VirtualMasonryController();
    const stop = observeVirtualItemHeight(node, 1, controller, vi.fn());

    expect(controller.getHeight(1)).toBe(90);
    expect(stop).not.toThrow();
  });

  it("observes the sentinel with default and custom observer options", () => {
    const io = stubIntersectionObserver();
    const sentinel = document.createElement("div");

    observeSentinel(sentinel, {}, vi.fn());
    expect(io.observe).toHaveBeenCalledWith(sentinel);
    expect(io.options).toEqual({ root: null, rootMargin: "200px 0px" });

    const scroller = document.createElement("div");
    observeSentinel(sentinel, { scrollContainer: scroller, rootMargin: "5px" }, vi.fn());
    expect(io.options).toEqual({ root: scroller, rootMargin: "5px" });

    observeSentinel(sentinel, { scrollContainer: window }, vi.fn());
    expect(io.options?.root).toBeNull();
  });

  it("skips the sentinel observer when disabled or unsupported", () => {
    const io = stubIntersectionObserver();
    const sentinel = document.createElement("div");

    observeSentinel(sentinel, { hasMore: false }, vi.fn());
    observeSentinel(sentinel, { loading: true }, vi.fn());
    expect(io.created).toBe(0);

    vi.stubGlobal("IntersectionObserver", undefined);
    expect(() => observeSentinel(sentinel, {}, vi.fn())()).not.toThrow();
  });

  it("fires when any sentinel entry intersects", () => {
    const io = stubIntersectionObserver();
    const onReachEnd = vi.fn();
    observeSentinel(document.createElement("div"), {}, onReachEnd);

    io.emit(false);
    expect(onReachEnd).not.toHaveBeenCalled();
    io.emit(false, true);
    expect(onReachEnd).toHaveBeenCalledTimes(1);
  });
});
