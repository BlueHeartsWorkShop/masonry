import { afterEach, describe, expect, it, vi } from "vitest";
import { detectNativeMasonry, shouldUseNativeMasonry } from "../../packages/core/src/detect.js";
import { computeMasonryOffsets, createMasonry, MasonryEngine } from "../../packages/core/src/engine.js";
import { observeLazyImage } from "../../packages/core/src/lazy-image.js";
import { ScrollPreserver } from "../../packages/core/src/scroll.js";
import type { MasonryOptions } from "../../packages/core/src/types.js";

afterEach(() => {
  // Unstub first: a stubbed global may be covering a spied window method.
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe("computeMasonryOffsets", () => {
  it("packs successive rows using each row’s reduced margin box height", () => {
    expect(computeMasonryOffsets([100, 50, 10, 40, 80, 20, 25], 2, 10)).toEqual([0, 0, 0, -50, 0, -20, 0]);
  });

  it("packs three columns with a partial last row", () => {
    expect(computeMasonryOffsets([30, 90, 60, 10, 20, 30, 40, 50], 3, 5)).toEqual([0, 0, 0, -60, 0, -30, -70, 0]);
  });

  it("measures the next row from the tallest reduced item, not the raw height", () => {
    expect(computeMasonryOffsets([100, 10, 10, 100, 10, 10], 2, 0)).toEqual([0, 0, 0, -90, 0, 0]);
  });

  it("handles empty grids, partial first rows, and single columns", () => {
    expect(computeMasonryOffsets([], 3, 10)).toEqual([]);
    expect(computeMasonryOffsets([20, 30], 4, 10)).toEqual([0, 0]);
    expect(computeMasonryOffsets([20, 30], 1, 10)).toEqual([0, 0]);
    expect(computeMasonryOffsets([20, 30], 0, 10)).toEqual([0, 0]);
  });
});

describe("native detection", () => {
  it("prefers grid-lanes, then masonry, then none", () => {
    const supports = vi.fn().mockReturnValue(true);
    vi.stubGlobal("CSS", { supports });
    expect(detectNativeMasonry()).toBe("grid-lanes");
    expect(supports).toHaveBeenCalledExactlyOnceWith("display", "grid-lanes");

    supports.mockImplementation((property: string, value: string) => {
      return property === "grid-template-rows" && value === "masonry";
    });
    expect(detectNativeMasonry()).toBe("masonry");

    supports.mockReturnValue(false);
    expect(detectNativeMasonry()).toBe("none");
  });

  it("returns none without CSS or CSS.supports", () => {
    vi.stubGlobal("CSS", undefined);
    expect(detectNativeMasonry()).toBe("none");
    vi.stubGlobal("CSS", {});
    expect(detectNativeMasonry()).toBe("none");
  });

  it("resolves every mode against browser support", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    expect(shouldUseNativeMasonry()).toBe(true);
    expect(shouldUseNativeMasonry("auto")).toBe(true);
    expect(shouldUseNativeMasonry("force")).toBe(true);
    expect(shouldUseNativeMasonry("off")).toBe(false);

    vi.stubGlobal("CSS", { supports: () => false });
    expect(shouldUseNativeMasonry()).toBe(false);
    expect(shouldUseNativeMasonry("force")).toBe(false);
  });
});

function mockRect(element: Element, top: number, height: number) {
  return vi.spyOn(element, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, top, 50, height));
}

describe("ScrollPreserver", () => {
  function nested(scrollTop = 50) {
    const container = document.createElement("div");
    document.body.append(container);
    mockRect(container, 100, 100);
    Object.defineProperties(container, { clientTop: { value: 2 }, clientHeight: { value: 96 } });
    container.scrollTop = scrollTop;
    return container;
  }

  // The nested viewport above spans 102..198.
  function item(container: HTMLElement, top: number, height: number) {
    const element = document.createElement("div");
    container.append(element);
    mockRect(element, top, height);
    return element;
  }

  it("keeps the crossing anchor fixed relative to a nested scroll viewport", () => {
    const container = nested();
    const below = item(container, 110, 50);
    const anchor = item(container, 90, 60);

    const preserver = new ScrollPreserver(container);
    const snapshot = preserver.capture([below, anchor]);
    expect(snapshot).toEqual({ anchor, beforeTop: -12, scrollTop: 50 });

    mockRect(anchor, 110, 60);
    expect(preserver.restore(snapshot)).toBe(20);
    expect(container.scrollTop).toBe(70);

    anchor.remove();
    expect(preserver.restore(snapshot)).toBe(0);
    expect(container.scrollTop).toBe(70);
  });

  it("skips items outside the viewport and picks the nearest item below the top edge", () => {
    const container = nested();
    const above = item(container, 50, 52);
    const after = item(container, 199, 10);
    const far = item(container, 160, 10);
    const near = item(container, 120, 10);
    const tied = item(container, 120, 10);

    const preserver = new ScrollPreserver(container);
    expect(preserver.capture([above, after, far, near, tied])).toEqual({ anchor: near, beforeTop: 18, scrollTop: 50 });
    expect(preserver.capture([above, after])).toEqual({ anchor: null, beforeTop: 0, scrollTop: 50 });
  });

  it("treats the viewport edges precisely", () => {
    const container = nested();
    const atBottom = item(container, 198, 10);
    const atTop = item(container, 102, 10);
    const preserver = new ScrollPreserver(container);

    expect(preserver.capture([atBottom])).toEqual({ anchor: atBottom, beforeTop: 96, scrollTop: 50 });
    expect(preserver.capture([atBottom, atTop])).toEqual({ anchor: atTop, beforeTop: 0, scrollTop: 50 });
    // An item crossing the top edge wins immediately over later candidates.
    const later = item(container, 101, 10);
    expect(preserver.capture([atTop, later]).anchor).toBe(atTop);
  });

  it("uses supplied rectangles instead of measuring", () => {
    const container = nested();
    const element = document.createElement("div");
    const measure = vi.spyOn(element, "getBoundingClientRect");
    const snapshot = new ScrollPreserver(container).capture([element], [{ top: 130, bottom: 140 }]);
    expect(snapshot).toEqual({ anchor: element, beforeTop: 28, scrollTop: 50 });
    expect(measure).not.toHaveBeenCalled();
  });

  it("ignores movement up to half a pixel and applies larger deltas in both directions", () => {
    const container = nested();
    const anchor = item(container, 102, 10);
    const preserver = new ScrollPreserver(container);
    const snapshot = preserver.capture([anchor]);

    mockRect(anchor, 102.5, 10);
    expect(preserver.restore(snapshot)).toBe(0);
    mockRect(anchor, 101.5, 10);
    expect(preserver.restore(snapshot)).toBe(0);
    expect(container.scrollTop).toBe(50);

    mockRect(anchor, 92, 10);
    expect(preserver.restore(snapshot)).toBe(-10);
    expect(container.scrollTop).toBe(40);
  });

  it("does not move a container that was at the top", () => {
    const container = nested(1);
    const anchor = item(container, 102, 10);
    const preserver = new ScrollPreserver(container);
    const snapshot = preserver.capture([anchor]);
    mockRect(anchor, 140, 10);
    expect(preserver.restore(snapshot)).toBe(0);
    expect(preserver.restore({ ...snapshot, scrollTop: 2 })).toBe(38);
    expect(preserver.restore({ ...snapshot, anchor: null, scrollTop: 2 })).toBe(0);
  });

  it("defaults to the window viewport and scrolls it", () => {
    vi.stubGlobal("scrollY", 300);
    vi.stubGlobal("innerHeight", 500);
    const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    const anchor = document.createElement("div");
    document.body.append(anchor);
    mockRect(anchor, 500, 20);

    const preserver = new ScrollPreserver(null);
    expect(preserver.scrollContainer).toBe(window);
    const snapshot = preserver.capture([anchor]);
    expect(snapshot).toEqual({ anchor, beforeTop: 500, scrollTop: 300 });

    mockRect(anchor, 525, 20);
    expect(preserver.restore(snapshot)).toBe(25);
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith(0, 25);
  });

  it("is inert without a window", () => {
    vi.stubGlobal("window", undefined);
    const preserver = new ScrollPreserver();
    expect(preserver.scrollContainer).toBeNull();
    const anchor = document.createElement("div");
    document.body.append(anchor);
    mockRect(anchor, 0, 10);
    const snapshot = preserver.capture([anchor]);
    expect(snapshot).toEqual({ anchor, beforeTop: 0, scrollTop: 0 });
    expect(preserver.restore({ ...snapshot, scrollTop: 100 })).toBe(0);
  });
});

function stubIntersectionObserver() {
  const instances: {
    deliver: (entries: { target: Element; isIntersecting: boolean }[]) => void;
    options: IntersectionObserverInit;
    observe: ReturnType<typeof vi.fn>;
    unobserve: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }[] = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
      constructor(callback: (typeof instances)[number]["deliver"], options: IntersectionObserverInit) {
        instances.push({
          deliver: callback,
          options,
          observe: this.observe,
          unobserve: this.unobserve,
          disconnect: this.disconnect,
        });
      }
    },
  );
  return instances;
}

describe("observeLazyImage", () => {
  const image = () => document.createElement("img");

  it("enters immediately without IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const onEnter = vi.fn();
    const cleanup = observeLazyImage(image(), onEnter);
    expect(onEnter).toHaveBeenCalledOnce();
    expect(cleanup).not.toThrow();
  });

  it("shares observers and releases them after cleanup or entry", () => {
    const instances = stubIntersectionObserver();
    const first = image();
    const second = image();
    const firstEnter = vi.fn();
    const secondEnter = vi.fn();
    const cleanup = observeLazyImage(first, firstEnter, { threshold: [1, 0] });
    observeLazyImage(second, secondEnter, { threshold: [0, 1, 1] });

    expect(instances).toHaveLength(1);
    const [pool] = instances;
    expect(pool.options).toEqual({ root: null, rootMargin: "0px", threshold: [0, 1] });
    expect(pool.observe.mock.calls).toEqual([[first], [second]]);

    cleanup();
    expect(pool.unobserve).toHaveBeenCalledExactlyOnceWith(first);
    expect(pool.disconnect).not.toHaveBeenCalled();
    pool.deliver([
      { target: first, isIntersecting: true },
      { target: second, isIntersecting: false },
    ]);
    expect(firstEnter).not.toHaveBeenCalled();
    expect(secondEnter).not.toHaveBeenCalled();

    pool.deliver([{ target: second, isIntersecting: true }]);
    pool.deliver([{ target: second, isIntersecting: true }]);
    expect(secondEnter).toHaveBeenCalledOnce();
    expect(pool.unobserve).toHaveBeenCalledTimes(2);
    expect(pool.disconnect).toHaveBeenCalledOnce();

    const release = observeLazyImage(first, vi.fn(), { threshold: [0, 1] });
    expect(instances).toHaveLength(2);
    release();
  });

  it("observes a shared element once and keeps it until the last subscriber leaves", () => {
    const instances = stubIntersectionObserver();
    const element = image();
    const first = vi.fn();
    const second = vi.fn();
    const cleanupFirst = observeLazyImage(element, first);
    const cleanupSecond = observeLazyImage(element, second);
    const [pool] = instances;
    expect(pool.observe).toHaveBeenCalledOnce();
    expect(pool.options.threshold).toEqual([0]);

    cleanupFirst();
    cleanupFirst();
    expect(pool.unobserve).not.toHaveBeenCalled();
    expect(pool.disconnect).not.toHaveBeenCalled();
    pool.deliver([{ target: element, isIntersecting: true }]);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
    cleanupSecond();
    expect(pool.unobserve).toHaveBeenCalledOnce();
    expect(pool.disconnect).toHaveBeenCalledOnce();
  });

  it("calls every subscriber but skips one removed during delivery", () => {
    const instances = stubIntersectionObserver();
    const element = image();
    const removed = vi.fn();
    let cleanupRemoved: () => void = () => {};
    observeLazyImage(element, () => cleanupRemoved());
    cleanupRemoved = observeLazyImage(element, removed);
    const survivor = vi.fn();
    observeLazyImage(element, survivor);

    instances[0].deliver([
      { target: image(), isIntersecting: true },
      { target: element, isIntersecting: true },
    ]);
    expect(removed).not.toHaveBeenCalled();
    expect(survivor).toHaveBeenCalledOnce();
  });

  it("pools by normalized margin, threshold, and root", () => {
    const instances = stubIntersectionObserver();
    const root = document.createElement("div");
    const other = document.createElement("div");
    const cleanups = [
      observeLazyImage(image(), vi.fn(), { rootMargin: " 10px   0px " }),
      observeLazyImage(image(), vi.fn(), { rootMargin: "10px 0px" }),
      observeLazyImage(image(), vi.fn(), { rootMargin: "20px 0px" }),
      observeLazyImage(image(), vi.fn(), { rootMargin: "20px 0px", threshold: 0.5 }),
      observeLazyImage(image(), vi.fn(), { rootMargin: "10px 0px", root }),
      observeLazyImage(image(), vi.fn(), { rootMargin: "10px 0px", root }),
      observeLazyImage(image(), vi.fn(), { rootMargin: "10px 0px", root: other }),
    ];
    expect(instances.map(({ options }) => [options.root, options.rootMargin, options.threshold])).toEqual([
      [null, " 10px   0px ", [0]],
      [null, "20px 0px", [0]],
      [null, "20px 0px", [0.5]],
      [root, "10px 0px", [0]],
      [other, "10px 0px", [0]],
    ]);
    for (const cleanup of cleanups) cleanup();
    for (const instance of instances) expect(instance.disconnect).toHaveBeenCalledOnce();
  });

  it("sorts thresholds numerically", () => {
    const instances = stubIntersectionObserver();
    const cleanup = observeLazyImage(image(), vi.fn(), { threshold: [1, 0.5, 0] });
    expect(instances[0].options.threshold).toEqual([0, 0.5, 1]);
    cleanup();
  });
});

function setupEngine(heights: number[], { columns = "100px 100px", rowGap = "10px" } = {}) {
  const style = { gridTemplateColumns: columns, rowGap };
  vi.spyOn(window, "getComputedStyle").mockImplementation(() => style as CSSStyleDeclaration);

  const frames = new Map<number, FrameRequestCallback>();
  let nextFrame = 0;
  const request = vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  });
  const cancel = vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
    frames.delete(id);
  });
  const flush = () => {
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback(0);
  };

  const resize = {
    callback: () => {},
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  };
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = resize.observe;
      unobserve = resize.unobserve;
      disconnect = resize.disconnect;
      constructor(callback: () => void) {
        resize.callback = callback;
      }
    },
  );
  const mutation = { callback: () => {}, observe: vi.fn(), disconnect: vi.fn() };
  vi.stubGlobal(
    "MutationObserver",
    class {
      observe = mutation.observe;
      disconnect = mutation.disconnect;
      constructor(callback: () => void) {
        mutation.callback = callback;
      }
    },
  );

  const container = document.createElement("div");
  document.body.append(container);
  const addItem = (height: number) => {
    const element = document.createElement("div");
    mockRect(element, 0, height);
    container.append(element);
    return element;
  };
  const items = heights.map(addItem);
  const margins = () => items.map((element) => element.style.marginBlockStart);
  const create = (options?: MasonryOptions) => new MasonryEngine(container, options);

  return { style, frames, request, cancel, flush, resize, mutation, container, items, addItem, margins, create };
}

describe("MasonryEngine", () => {
  it("lays out on the next frame and reports metrics", () => {
    const t = setupEngine([100, 50, 10, 40]);
    const onLayout = vi.fn();
    const engine = t.create({ onLayout });

    expect(t.container.dataset.masonryMode).toBe("js");
    expect(t.container.dataset.masonryNative).toBeUndefined();
    expect(engine.getMetrics()).toEqual({ columnCount: 0, itemCount: 0, mode: "js" });
    expect(t.margins()).toEqual(["", "", "", ""]);

    t.flush();
    expect(t.margins()).toEqual(["", "", "", "-50px"]);
    expect(onLayout).toHaveBeenCalledExactlyOnceWith({ columnCount: 2, itemCount: 4, mode: "js" });

    const metrics = engine.getMetrics();
    metrics.itemCount = 99;
    expect(engine.getMetrics().itemCount).toBe(4);
  });

  it.each([
    ["none", 1],
    ["", 1],
    ["100px", 1],
    ["100px 100px 100px", 3],
    ["[start] 100px [middle line] 100px [end]", 2],
    ["[a] 100px[b]", 1],
    ["repeat(3, 100px)", 3],
    ["repeat(12, 10px)", 12],
    ["repeat( 2 , 100px 50px)", 4],
    ["repeat(2, [line] 10px)", 2],
    ["repeat(2, minmax(0px, 1fr))", 2],
    ["minmax(10px, 1fr) minmax(0px, 1fr)", 2],
    ["200px repeat(2, 100px)", 3],
  ])("counts the tracks in %j", (columns, count) => {
    const t = setupEngine([10], { columns });
    const engine = t.create();
    engine.layout();
    expect(engine.getMetrics().columnCount).toBe(count);
  });

  it("treats a non-numeric row gap as zero", () => {
    const t = setupEngine([100, 50, 10, 40], { rowGap: "normal" });
    t.create().layout();
    expect(t.margins()).toEqual(["", "", "", "-50px"]);
  });

  it("applies the row gap", () => {
    const t = setupEngine([100, 50, 10, 40, 30, 30], { rowGap: "20px" });
    t.create().layout();
    // Rows start at 0, 120 and 150; the columns end at 130 and 110 after two rows.
    expect(t.margins()).toEqual(["", "", "", "-50px", "", "-20px"]);
  });

  it("rewrites only margins that differ by at least half a pixel or use other units", () => {
    const t = setupEngine([100, 50, 10, 40]);
    const onLayout = vi.fn();
    const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    const engine = t.create({ onLayout });
    const [first, , , last] = t.items;
    const restore = vi.spyOn(ScrollPreserver.prototype, "restore");

    last.style.marginBlockStart = "-50.4px";
    engine.layout();
    expect(last.style.marginBlockStart).toBe("-50.4px");
    expect(restore).not.toHaveBeenCalled();

    last.style.marginBlockStart = "-50.5px";
    engine.layout();
    expect(last.style.marginBlockStart).toBe("-50px");
    expect(restore).toHaveBeenCalledOnce();

    first.style.marginBlockStart = "0em";
    engine.layout();
    expect(first.style.marginBlockStart).toBe("");
    expect(restore).toHaveBeenCalledTimes(2);

    first.style.marginBlockStart = "0px";
    engine.layout();
    expect(first.style.marginBlockStart).toBe("0px");
    expect(restore).toHaveBeenCalledTimes(2);
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("clears margins it owns when items leave, and leaves others alone", () => {
    const t = setupEngine([100, 50, 10, 40]);
    const engine = t.create();
    engine.layout();
    const [, , , last] = t.items;
    const restore = vi.spyOn(ScrollPreserver.prototype, "restore");

    last.remove();
    engine.layout();
    expect(last.style.marginBlockStart).toBe("");
    expect(t.resize.unobserve).toHaveBeenCalledExactlyOnceWith(last);
    expect(restore).toHaveBeenCalledOnce();
    expect(engine.getMetrics().itemCount).toBe(3);

    last.style.marginBlockStart = "7px";
    engine.layout();
    engine.destroy();
    expect(last.style.marginBlockStart).toBe("7px");
  });

  it("releases ownership once an item no longer needs an offset", () => {
    const t = setupEngine([100, 50, 10, 40]);
    const engine = t.create();
    engine.layout();
    const [, , , last] = t.items;

    t.style.gridTemplateColumns = "100px";
    engine.layout();
    expect(last.style.marginBlockStart).toBe("");

    last.style.marginBlockStart = "7px";
    engine.destroy();
    expect(last.style.marginBlockStart).toBe("7px");
  });

  it("restores the scroll anchor after writing margins", () => {
    const t = setupEngine([100, 50, 10, 40]);
    const scrollContainer = document.createElement("div");
    document.body.append(scrollContainer);
    scrollContainer.scrollTop = 40;
    const capture = vi.spyOn(ScrollPreserver.prototype, "capture");
    const restore = vi.spyOn(ScrollPreserver.prototype, "restore");

    const engine = t.create({ scrollContainer });
    engine.layout();

    expect(capture.mock.contexts[0]).toMatchObject({ scrollContainer });
    expect(capture.mock.calls[0][0]).toEqual(t.items);
    expect(capture.mock.calls[0][1]?.map((rect) => rect.bottom)).toEqual([100, 50, 10, 40]);
    expect(restore).toHaveBeenCalledExactlyOnceWith(capture.mock.results[0].value);
  });

  it("uses the window for scroll preservation by default and can disable it", () => {
    const t = setupEngine([100, 50, 10, 40]);
    const capture = vi.spyOn(ScrollPreserver.prototype, "capture");
    t.create().layout();
    expect(capture.mock.contexts[0]).toMatchObject({ scrollContainer: window });

    capture.mockClear();
    const engine = t.create({ preserveScroll: "none" });
    t.style.gridTemplateColumns = "100px";
    engine.layout();
    expect(capture).not.toHaveBeenCalled();
  });

  it("clears margins without measuring in native mode", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    const t = setupEngine([100, 50, 10, 40]);
    const [first] = t.items;
    first.style.marginBlockStart = "-5px";
    const capture = vi.spyOn(ScrollPreserver.prototype, "capture");
    const engine = t.create();
    engine.layout();

    expect(t.container.dataset.masonryMode).toBe("native");
    expect(t.container.dataset.masonryNative).toBe("true");
    expect(t.margins()).toEqual(["", "", "", ""]);
    expect(first.getBoundingClientRect).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();
    expect(engine.getMetrics()).toEqual({ columnCount: 2, itemCount: 4, mode: "native" });

    engine.destroy();
    expect(t.container.dataset.masonryMode).toBeUndefined();
    expect(t.container.dataset.masonryNative).toBeUndefined();
  });

  it("removes a stale native flag when native layout is off", () => {
    const t = setupEngine([]);
    t.container.dataset.masonryNative = "true";
    t.create({ native: "off" });
    expect(t.container.dataset.masonryNative).toBeUndefined();
  });

  it("coalesces scheduled layouts and cancels a pending frame on manual layout", () => {
    const t = setupEngine([10]);
    const onLayout = vi.fn();
    const engine = t.create({ onLayout });
    engine.scheduleLayout();
    engine.scheduleLayout();
    expect(t.request).toHaveBeenCalledOnce();

    engine.layout();
    expect(t.cancel).toHaveBeenCalledExactlyOnceWith(1);
    t.flush();
    expect(onLayout).toHaveBeenCalledOnce();

    engine.layout();
    expect(t.cancel).toHaveBeenCalledOnce();

    engine.scheduleLayout();
    t.flush();
    engine.scheduleLayout();
    expect(t.request).toHaveBeenCalledTimes(3);
  });

  it("lays out synchronously without requestAnimationFrame", () => {
    const t = setupEngine([10]);
    vi.stubGlobal("requestAnimationFrame", undefined);
    const onLayout = vi.fn();
    t.create({ onLayout });
    expect(onLayout).toHaveBeenCalledOnce();
  });

  it("responds to resize and mutation notifications", () => {
    const t = setupEngine([10]);
    const onLayout = vi.fn();
    const engine = t.create({ onLayout });
    expect(t.resize.observe.mock.calls).toEqual([[t.container], [t.items[0], { box: "border-box" }]]);
    expect(t.mutation.observe).toHaveBeenCalledExactlyOnceWith(t.container, { childList: true });
    t.flush();

    t.resize.callback();
    t.flush();
    expect(onLayout).toHaveBeenCalledTimes(2);

    const added = t.addItem(20);
    t.mutation.callback();
    expect(t.resize.observe).toHaveBeenLastCalledWith(added, { box: "border-box" });
    expect(t.resize.observe).toHaveBeenCalledTimes(3);
    t.flush();
    expect(engine.getMetrics().itemCount).toBe(2);
  });

  it("can skip mutation and item resize observation", () => {
    const t = setupEngine([10]);
    t.create({ observeMutations: false, observeItemResize: false });
    expect(t.mutation.observe).not.toHaveBeenCalled();
    expect(t.resize.observe).toHaveBeenCalledExactlyOnceWith(t.container);
  });

  it("works without observers", () => {
    const t = setupEngine([100, 50, 10, 40]);
    vi.stubGlobal("ResizeObserver", undefined);
    vi.stubGlobal("MutationObserver", undefined);
    const engine = t.create();
    engine.layout();
    expect(t.margins()).toEqual(["", "", "", "-50px"]);
    expect(() => engine.destroy()).not.toThrow();
  });

  it("only manages HTML children that match the item selector", () => {
    const t = setupEngine([]);
    const match = t.addItem(10);
    match.className = "card";
    t.addItem(10);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "card");
    t.container.append(svg);

    const selected = t.create({ itemSelector: ".card" });
    selected.layout();
    expect(selected.getMetrics().itemCount).toBe(1);

    const all = t.create();
    all.layout();
    expect(all.getMetrics().itemCount).toBe(2);
  });

  it("releases everything once on destroy and ignores later calls", () => {
    const t = setupEngine([100, 50, 10, 40]);
    const onLayout = vi.fn();
    const engine = t.create({ onLayout });
    engine.layout();
    engine.scheduleLayout();
    engine.destroy();
    engine.destroy();

    expect(t.margins()).toEqual(["", "", "", ""]);
    expect(t.frames.size).toBe(0);
    expect(t.resize.disconnect).toHaveBeenCalledOnce();
    expect(t.mutation.disconnect).toHaveBeenCalledOnce();
    expect(t.container.dataset.masonryMode).toBeUndefined();

    onLayout.mockClear();
    t.request.mockClear();
    t.resize.observe.mockClear();
    t.addItem(10);
    engine.layout();
    engine.scheduleLayout();
    engine.refresh();
    expect(onLayout).not.toHaveBeenCalled();
    expect(t.request).not.toHaveBeenCalled();
    expect(t.resize.observe).not.toHaveBeenCalled();
  });

  it("does not lay out a container without a window", () => {
    const detached = document.implementation.createHTMLDocument();
    const container = detached.createElement("div");
    const onLayout = vi.fn();
    const engine = createMasonry(container, { onLayout });
    engine.layout();
    engine.scheduleLayout();
    expect(engine).toBeInstanceOf(MasonryEngine);
    expect(onLayout).not.toHaveBeenCalled();
  });

  it("parses deeply nested grid track functions and clamps negative rowGap", () => {
    const t = setupEngine([100, 50, 10, 40], {
      columns: "repeat(3, minmax(min(100%, 200px), 1fr))",
      rowGap: "-20px",
    });
    const engine = t.create();
    engine.layout();
    expect(engine.getMetrics().columnCount).toBe(3);
    // With rowGap clamped to 0, item 3 (col 0) pulls up to colBottom[0] = 100 from rowTop = 100 -> offset 0.
    expect(t.margins()[3]).toBe("");
  });

  it("cleans up observers when constructor refresh throws on an invalid itemSelector", () => {
    const t = setupEngine([100, 50]);
    expect(() => t.create({ itemSelector: ":invalid-selector[" })).toThrow();
    expect(t.resize.disconnect).toHaveBeenCalledOnce();
    expect(t.mutation.disconnect).toHaveBeenCalledOnce();
    expect(t.container.dataset.masonryMode).toBeUndefined();
  });
});
