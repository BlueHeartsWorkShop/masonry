import { afterEach, describe, expect, it, vi } from "vitest";
import {
  observeSentinel,
  observeVirtualItemHeight,
  observeVirtualViewport,
  parseCssLength,
  readVirtualViewportMetrics,
  resolveColumnTracks,
  resolveIntrinsicSize,
} from "./dom.js";
import { VirtualMasonryController } from "./virtual.js";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("dom helpers", () => {
  it("parses px, rem, and invalid CSS lengths", () => {
    expect(parseCssLength(undefined, 16, 12)).toBe(12);
    expect(parseCssLength("invalid", 16, 12)).toBe(12);
    expect(parseCssLength("24px", 16, 12)).toBe(24);
    expect(parseCssLength("1.5rem", 16, 12)).toBe(24);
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
