import { afterEach, describe, expect, it, vi } from "vitest";
import { detectNativeMasonry, shouldUseNativeMasonry } from "../../src/lib/core/detect.js";
import { computeMasonryOffsets } from "../../src/lib/core/engine.js";
import { observeLazyImage } from "../../src/lib/core/lazy-image.js";
import { ScrollPreserver } from "../../src/lib/core/scroll.js";

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("computeMasonryOffsets", () => {
  it("packs successive rows using each row’s reduced margin box height", () => {
    expect(computeMasonryOffsets([100, 50, 10, 40, 80, 20, 25], 2, 10)).toEqual([0, 0, 0, -50, 0, -20, 0]);
  });

  it("handles empty grids, partial first rows, and single columns", () => {
    expect(computeMasonryOffsets([], 3, 10)).toEqual([]);
    expect(computeMasonryOffsets([20, 30], 4, 10)).toEqual([0, 0]);
    expect(computeMasonryOffsets([20, 30], 1, 10)).toEqual([0, 0]);
  });
});

it("prefers grid-lanes and falls back to JS when native layout is disabled or unavailable", () => {
  const supports = vi.fn().mockReturnValue(true);
  vi.stubGlobal("CSS", { supports });
  expect(detectNativeMasonry()).toBe("grid-lanes");
  expect(supports).toHaveBeenCalledExactlyOnceWith("display", "grid-lanes");
  expect(shouldUseNativeMasonry("off")).toBe(false);

  supports.mockImplementation((property: string) => property === "grid-template-rows");
  expect(detectNativeMasonry()).toBe("masonry");
  vi.stubGlobal("CSS", undefined);
  expect(shouldUseNativeMasonry("auto")).toBe(false);
});

it("keeps the crossing anchor fixed relative to a nested scroll viewport", () => {
  const container = document.createElement("div");
  const below = document.createElement("div");
  const anchor = document.createElement("div");
  document.body.append(container);
  container.append(below, anchor);

  let viewportTop = 100;
  let anchorTop = 90;
  vi.spyOn(container, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, viewportTop, 200, 100));
  vi.spyOn(anchor, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, anchorTop, 50, 60));
  vi.spyOn(below, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 110, 50, 50));
  Object.defineProperties(container, {
    clientTop: { value: 2 },
    clientHeight: { value: 96 },
  });
  container.scrollTop = 50;

  const preserver = new ScrollPreserver(container);
  const snapshot = preserver.capture([below, anchor]);
  expect(snapshot).toEqual({ anchor, beforeTop: -12, scrollTop: 50 });

  viewportTop += 5;
  anchorTop += 25;
  expect(preserver.restore(snapshot)).toBe(20);
  expect(container.scrollTop).toBe(70);

  anchor.remove();
  expect(preserver.restore(snapshot)).toBe(0);
});

it("shares observers and releases them after cleanup or entry", () => {
  const observe = vi.fn();
  const unobserve = vi.fn();
  const disconnect = vi.fn();
  let deliver: (entries: Partial<IntersectionObserverEntry>[]) => void = () => {};
  const IntersectionObserverMock = vi.fn((callback: typeof deliver) => {
    deliver = callback;
    return { observe, unobserve, disconnect };
  });
  vi.stubGlobal("IntersectionObserver", IntersectionObserverMock);

  const first = document.createElement("img");
  const second = document.createElement("img");
  const firstEnter = vi.fn();
  const secondEnter = vi.fn();
  const cleanup = observeLazyImage(first, firstEnter, { threshold: [1, 0] });
  observeLazyImage(second, secondEnter, { threshold: [0, 1] });

  expect(IntersectionObserverMock).toHaveBeenCalledTimes(1);
  expect(observe).toHaveBeenCalledTimes(2);
  cleanup();
  deliver([
    { target: first, isIntersecting: true },
    { target: second, isIntersecting: true },
  ]);

  expect(firstEnter).not.toHaveBeenCalled();
  expect(secondEnter).toHaveBeenCalledTimes(1);
  expect(unobserve).toHaveBeenCalledTimes(2);
  expect(disconnect).toHaveBeenCalledTimes(1);
});
