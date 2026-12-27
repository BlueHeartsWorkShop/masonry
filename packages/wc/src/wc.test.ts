import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MasonryLayoutMetrics } from "./index.js";
import { BhMasonryElement, BhMasonryImageElement, registerMasonryElements } from "./index.js";

class TestIntersectionObserver {
  static instances: TestIntersectionObserver[] = [];
  readonly observe = vi.fn<(target: Element) => void>();
  readonly unobserve = vi.fn<(target: Element) => void>();
  readonly disconnect = vi.fn();

  constructor(
    private readonly callback: IntersectionObserverCallback,
    readonly options?: IntersectionObserverInit,
  ) {
    TestIntersectionObserver.instances.push(this);
  }

  intersect(target: Element, isIntersecting = true): void {
    this.callback([{ target, isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
}

function lastIntersectionObserver(): TestIntersectionObserver {
  const observer = TestIntersectionObserver.instances.at(-1);
  if (!observer) throw new Error("Expected an IntersectionObserver");
  return observer;
}

function requiredChild<E extends HTMLElement = HTMLElement>(host: HTMLElement, selector: string): E {
  const child = host.querySelector<E>(selector);
  if (!child) throw new Error(`Missing child: ${selector}`);
  return child;
}

async function nextLayout(): Promise<void> {
  await Promise.resolve();
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

beforeEach(() => {
  TestIntersectionObserver.instances = [];
  vi.stubGlobal("IntersectionObserver", TestIntersectionObserver);
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("bh-masonry", () => {
  it("registers both elements on import and can register repeatedly", () => {
    expect(customElements.get("bh-masonry")).toBe(BhMasonryElement);
    expect(customElements.get("bh-masonry-image")).toBe(BhMasonryImageElement);
    expect(() => registerMasonryElements()).not.toThrow();
  });

  it("moves declarative children to the Light DOM grid and accepts later additions", async () => {
    const element = document.createElement("bh-masonry");
    const card = document.createElement("article");
    element.append(card);
    document.body.append(element);

    const wrapper = requiredChild(element, ":scope > .bh-masonry-wrapper");
    const grid = requiredChild(wrapper, ":scope > .bh-masonry");
    expect(element.shadowRoot).toBeNull();
    expect(grid.firstElementChild).toBe(card);
    expect(grid.nextElementSibling?.className).toBe("bh-masonry-sentinel");

    const nextCard = document.createElement("article");
    element.append(nextCard);
    await nextLayout();
    expect(Array.from(grid.children)).toEqual([card, nextCard]);

    element.remove();
    document.body.append(element);
    expect(element.children).toHaveLength(1);
    expect(grid.children).toHaveLength(2);
  });

  it("applies CSS variables, direction and content visibility and updates them on attribute changes", async () => {
    const element = document.createElement("bh-masonry");
    element.setAttribute("columns", "3");
    element.setAttribute("min-column-width", "12rem");
    element.setAttribute("gap", "1rem");
    element.setAttribute("row-gap", "8px");
    element.setAttribute("column-gap", "10px");
    element.setAttribute("dir", "rtl");
    element.setAttribute("native", "off");
    element.setAttribute("content-visibility", "auto");
    element.setAttribute("estimated-item-height", "160");
    document.body.append(element);

    const grid = requiredChild(element, ".bh-masonry");
    expect(grid.style.getPropertyValue("--masonry-columns")).toBe("repeat(3, minmax(0, 1fr))");
    expect(grid.style.getPropertyValue("--masonry-min-col-width")).toBe("12rem");
    expect(grid.style.getPropertyValue("--masonry-gap")).toBe("1rem");
    expect(grid.style.getPropertyValue("--masonry-row-gap")).toBe("8px");
    expect(grid.style.getPropertyValue("--masonry-col-gap")).toBe("10px");
    expect(grid.style.getPropertyValue("--masonry-intrinsic-size")).toBe("auto none auto 160px");
    expect(grid.dataset.masonryContentVisibility).toBe("auto");
    expect(grid.dataset.masonryMode).toBe("js");
    expect(requiredChild(element, ".bh-masonry-wrapper").dir).toBe("rtl");

    element.setAttribute("intrinsic-size", "auto 200px");
    element.removeAttribute("columns");
    element.removeAttribute("dir");
    await nextLayout();
    expect(grid.style.getPropertyValue("--masonry-columns")).toBe("");
    expect(grid.style.getPropertyValue("--masonry-intrinsic-size")).toBe("auto 200px");
    expect(requiredChild(element, ".bh-masonry-wrapper").hasAttribute("dir")).toBe(false);

    element.setAttribute("content-visibility", "false");
    await nextLayout();
    expect(grid.dataset.masonryContentVisibility).toBeUndefined();
    expect(grid.style.getPropertyValue("--masonry-intrinsic-size")).toBe("");
  });

  it("dispatches bubbling layout metrics and refreshes on relayout()", async () => {
    const element = document.createElement("bh-masonry");
    element.setAttribute("native", "off");
    element.setAttribute("preserve-scroll", "none");
    element.append(document.createElement("article"));
    const layout = vi.fn();
    const parent = document.createElement("main");
    parent.addEventListener("masonry-layout", layout);
    parent.append(element);
    document.body.append(parent);
    await nextLayout();

    const grid = requiredChild(element, ".bh-masonry");
    const gridStyle = grid.style;
    gridStyle.gridTemplateColumns = "1fr 1fr";
    layout.mockClear();
    element.relayout();
    await nextLayout();
    expect(layout.mock.calls[0][0].detail).toEqual({ mode: "js", columnCount: 2, itemCount: 1 });

    layout.mockClear();
    element.relayout();
    element.remove();
    await nextLayout();
    expect(layout).not.toHaveBeenCalled();
  });

  it("renders data by key and restores declarative children when the renderer is removed", async () => {
    const element = document.createElement("bh-masonry") as BhMasonryElement<string>;
    const fallback = document.createElement("article");
    element.append(fallback);
    element.items = ["a", "b"];
    element.keyFn = (value) => value;
    element.renderItem = (value, index) => `${index}: ${value}`;
    document.body.append(element);

    const grid = requiredChild(element, ".bh-masonry");
    const first = grid.firstElementChild;
    expect(grid.textContent).toBe("0: a1: b");

    element.items = ["b", "a"];
    await nextLayout();
    expect(grid.textContent).toBe("0: b1: a");
    expect(grid.lastElementChild).toBe(first);

    element.renderItem = undefined;
    await nextLayout();
    expect(grid.firstElementChild).toBe(fallback);
  });

  it("virtualizes the viewport, measures items, and switches back to standard layout", async () => {
    const element = document.createElement("bh-masonry") as BhMasonryElement<number>;
    const scroller = document.createElement("section");
    vi.spyOn(scroller, "clientHeight", "get").mockReturnValue(100);
    const layout = vi.fn<(event: CustomEvent<MasonryLayoutMetrics>) => void>();
    element.addEventListener("masonry-layout", (event) => layout(event as CustomEvent<MasonryLayoutMetrics>));
    element.setAttribute("columns", "1");
    element.setAttribute("virtual", "");
    element.setAttribute("overscan", "0");
    element.setAttribute("gap", "0px");
    element.setAttribute("estimated-item-height", "50");
    element.setAttribute("content-visibility", "auto");
    element.items = Array.from({ length: 100 }, (_, index) => index);
    element.renderItem = (item) => String(item);
    element.scrollContainer = scroller;
    scroller.append(element);
    document.body.append(scroller);

    const grid = requiredChild(element, ".bh-masonry");
    expect(grid.dataset.masonryMode).toBe("virtual");
    expect(grid.dataset.masonryContentVisibility).toBeUndefined();
    expect(grid.style.blockSize).toBe("5000px");
    expect(grid.children.length).toBeLessThan(100);
    expect(layout.mock.lastCall?.[0].detail).toEqual({
      mode: "virtual",
      columnCount: 1,
      itemCount: 100,
      renderedCount: grid.children.length,
      totalHeight: 5000,
    });

    const item = requiredChild(grid, '[data-masonry-index="0"]');
    vi.spyOn(item, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 75));
    element.relayout();
    await nextLayout();
    expect(grid.style.blockSize).toBe("5025px");

    vi.spyOn(grid, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -1000, 200, 5025));
    scroller.dispatchEvent(new Event("scroll"));
    await nextLayout();
    expect(grid.contains(item)).toBe(false);
    expect(requiredChild(grid, ".bh-masonry-item").style.transform).toMatch(/^translate3d\(/);

    element.setAttribute("virtual", "false");
    await nextLayout();
    expect(grid.dataset.masonryMode).toBe("js");
    expect(grid.style.blockSize).toBe("");
    expect(grid.children).toHaveLength(100);
    expect(requiredChild(grid, ".bh-masonry-item").style.transform).toBe("");
  });

  it("observes the sentinel with the configured root and guards loading and has-more", () => {
    const element = document.createElement("bh-masonry");
    const scroller = document.createElement("section");
    const reachEnd = vi.fn();
    scroller.addEventListener("masonry-reachend", reachEnd);
    element.setAttribute("reach-end-margin", "40px");
    element.setAttribute("loading", "");
    element.scrollContainer = scroller;
    scroller.append(element);
    document.body.append(scroller);

    const sentinel = requiredChild(element, ".bh-masonry-sentinel");
    expect(sentinel.getAttribute("aria-busy")).toBe("true");
    expect(TestIntersectionObserver.instances).toHaveLength(0);
    element.setAttribute("has-more", "false");
    element.removeAttribute("loading");
    expect(TestIntersectionObserver.instances).toHaveLength(0);

    element.setAttribute("has-more", "true");
    const observer = lastIntersectionObserver();
    expect(sentinel.hasAttribute("aria-busy")).toBe(false);
    expect(observer.options).toEqual({ root: scroller, rootMargin: "40px" });
    expect(observer.observe).toHaveBeenCalledWith(sentinel);
    observer.intersect(sentinel);
    observer.intersect(sentinel);
    observer.intersect(sentinel, false);
    observer.intersect(sentinel);
    expect(reachEnd).toHaveBeenCalledTimes(2);

    element.setAttribute("loading", "true");
    expect(observer.disconnect).toHaveBeenCalledOnce();
    observer.intersect(sentinel, false);
    observer.intersect(sentinel);
    expect(reachEnd).toHaveBeenCalledTimes(2);
    element.setAttribute("loading", "false");
    const resumed = lastIntersectionObserver();
    element.remove();
    expect(resumed.disconnect).toHaveBeenCalledOnce();
  });
});

describe("bh-masonry-image", () => {
  it("uses Light DOM, defers sources until intersection and dispatches load and error events", () => {
    const element = document.createElement("bh-masonry-image");
    element.setAttribute("src", "/card.jpg");
    element.setAttribute("srcset", "/card.jpg 320w");
    element.setAttribute("sizes", "320px");
    element.setAttribute("alt", "Card");
    element.setAttribute("width", "320");
    element.setAttribute("height", "160");
    element.setAttribute("fetchpriority", "low");
    element.setAttribute("root-margin", "50px");
    const load = vi.fn();
    const error = vi.fn();
    element.addEventListener("image-load", load);
    element.addEventListener("image-error", error);
    document.body.append(element);

    const wrapper = requiredChild(element, ":scope > .bh-masonry-image");
    const image = requiredChild<HTMLImageElement>(wrapper, ":scope > img");
    expect(element.shadowRoot).toBeNull();
    expect(wrapper.style.aspectRatio).toBe("320 / 160");
    expect(wrapper.classList.contains("pending")).toBe(true);
    expect(image.hasAttribute("src")).toBe(false);
    expect(image.hasAttribute("srcset")).toBe(false);
    expect(image.getAttribute("sizes")).toBe("320px");
    expect(image.alt).toBe("Card");
    expect(image.width).toBe(320);
    expect(image.height).toBe(160);
    expect(image.getAttribute("fetchpriority")).toBe("low");

    const observer = lastIntersectionObserver();
    expect(observer.options?.rootMargin).toBe("50px");
    observer.intersect(wrapper);
    expect(image.getAttribute("src")).toBe("/card.jpg");
    expect(image.getAttribute("srcset")).toBe("/card.jpg 320w");
    image.dispatchEvent(new Event("load"));
    image.dispatchEvent(new Event("load"));
    expect(load).toHaveBeenCalledOnce();
    expect(wrapper.classList.contains("pending")).toBe(false);
    expect(image.classList.contains("loaded")).toBe(true);

    element.setAttribute("src", "/new.jpg");
    element.setAttribute("aspect-ratio", "1 / 1");
    const nextImage = requiredChild(wrapper, "img");
    expect(wrapper.style.aspectRatio).toBe("1 / 1");
    expect(wrapper.classList.contains("pending")).toBe(true);
    image.dispatchEvent(new Event("error"));
    expect(error).not.toHaveBeenCalled();
    nextImage.dispatchEvent(new Event("error"));
    expect(error).toHaveBeenCalledOnce();
    expect(wrapper.classList.contains("pending")).toBe(false);
    expect(nextImage.classList.contains("loaded")).toBe(false);
  });

  it("loads eager images immediately and removes lazy observation on disconnection", () => {
    const eager = document.createElement("bh-masonry-image");
    eager.setAttribute("eager", "");
    eager.setAttribute("src", "/eager.jpg");
    document.body.append(eager);
    const image = requiredChild<HTMLImageElement>(eager, "img");
    expect(image.getAttribute("src")).toBe("/eager.jpg");
    expect(image.loading).toBe("eager");
    expect(TestIntersectionObserver.instances).toHaveLength(0);

    const lazy = document.createElement("bh-masonry-image");
    lazy.setAttribute("src", "/lazy.jpg");
    document.body.append(lazy);
    const wrapper = requiredChild(lazy, ".bh-masonry-image");
    const observer = lastIntersectionObserver();
    lazy.remove();
    expect(observer.unobserve).toHaveBeenCalledWith(wrapper);
    expect(observer.disconnect).toHaveBeenCalledOnce();
    observer.intersect(wrapper);
    expect(requiredChild(lazy, "img").hasAttribute("src")).toBe(false);
  });
});
