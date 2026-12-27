import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-svelte";
import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { createRawSnippet, tick } from "svelte";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function stubIntersectionObserver() {
  const instances: {
    deliver: (entries: { target: Element; isIntersecting: boolean }[]) => void;
    options: IntersectionObserverInit;
    observe: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }[] = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
      constructor(callback: (typeof instances)[number]["deliver"], options: IntersectionObserverInit) {
        instances.push({ deliver: callback, options, observe: this.observe, disconnect: this.disconnect });
      }
    },
  );
  return instances;
}

function stubFrames() {
  const pending: FrameRequestCallback[] = [];
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => pending.push(callback));
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  return () => {
    for (const callback of pending.splice(0)) callback(0);
  };
}

function requireElement(container: Element, selector: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Expected ${selector}`);
  return element;
}

function labelSnippet() {
  return createRawSnippet<[unknown, number]>((value) => ({
    render: () => `<article>${value()}</article>`,
  }));
}

const imageProps = { src: "/photo.jpg", alt: "Mountain", width: 480, height: 270 };

it("sets eager image sources immediately and fades in on load", async () => {
  const onload = vi.fn();
  const { getByRole } = render(MasonryImage, {
    ...imageProps,
    eager: true,
    aspectRatio: "1 / 1",
    onload,
  });
  const image = getByRole("img", { name: "Mountain" });
  expect(image.getAttribute("loading")).toBe("eager");
  expect(image.getAttribute("src")).toBe("/photo.jpg");
  expect(image.parentElement?.style.aspectRatio).toBe("1 / 1");
  expect(image.parentElement?.classList.contains("pending")).toBe(true);

  await fireEvent.load(image);

  expect(image.classList.contains("loaded")).toBe(true);
  expect(image.parentElement?.classList.contains("pending")).toBe(false);
  expect(onload).toHaveBeenCalledOnce();
});

it("reserves space for lazy images and sets the source on intersection", async () => {
  const observe = vi.fn();
  const unobserve = vi.fn();
  const disconnect = vi.fn();
  let notify: ((entries: Pick<IntersectionObserverEntry, "target" | "isIntersecting">[]) => void) | undefined;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: NonNullable<typeof notify>) {
        notify = callback;
      }
      observe = observe;
      unobserve = unobserve;
      disconnect = disconnect;
    },
  );

  const { getByRole } = render(MasonryImage, imageProps);
  const image = getByRole("img", { name: "Mountain" });
  const wrapper = image.parentElement;
  if (!wrapper) throw new Error("Expected an image wrapper");
  expect(image.getAttribute("loading")).toBe("lazy");
  expect(image.hasAttribute("src")).toBe(false);
  expect(wrapper.style.aspectRatio).toBe("480 / 270");
  expect(observe).toHaveBeenCalledWith(wrapper);

  if (!notify) throw new Error("Expected an IntersectionObserver callback");
  notify([{ target: wrapper, isIntersecting: true }]);
  await tick();

  expect(image.getAttribute("src")).toBe("/photo.jpg");
  expect(unobserve).toHaveBeenCalledWith(wrapper);
  expect(disconnect).toHaveBeenCalledOnce();
});

it("renders children directly in the grid", () => {
  const children = createRawSnippet(() => ({ render: () => "<article>Child card</article>" }));
  const { container, getByText } = render(Masonry, { children });
  const grid = container.querySelector(".bh-masonry-wrapper > .bh-masonry");
  expect(grid).not.toBeNull();
  expect(getByText("Child card").parentElement).toBe(grid);
});

it("wraps data items and disconnects observers on unmount", () => {
  const observe = vi.fn();
  const disconnect = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = observe;
      disconnect = disconnect;
    },
  );
  const item = createRawSnippet<[unknown, number]>((value, index) => ({
    render: () => `<article>${index()}: ${value()}</article>`,
  }));
  const { container, unmount } = render(Masonry, {
    items: ["Alpha", "Beta"],
    item,
    native: "off",
  });
  const grid = container.querySelector<HTMLElement>(".bh-masonry");
  if (!grid) throw new Error("Expected a .bh-masonry grid");
  const wrappers = Array.from(grid.children);
  expect(wrappers.map((element) => element.className)).toEqual(["bh-masonry-item", "bh-masonry-item"]);
  expect(wrappers.map((element) => element.textContent)).toEqual(["0: Alpha", "1: Beta"]);
  expect(observe).toHaveBeenCalledWith(grid);
  expect(observe).toHaveBeenCalledWith(wrappers[0], { box: "border-box" });
  expect(observe).toHaveBeenCalledWith(wrappers[1], { box: "border-box" });

  unmount();

  expect(disconnect).toHaveBeenCalledOnce();
  expect(grid.hasAttribute("data-masonry-mode")).toBe(false);
  expect(container.querySelector(".bh-masonry-wrapper")).toBeNull();
});

it("forwards sizing props to CSS variables and floors the column count", async () => {
  const { container, rerender } = render(Masonry, {
    columns: 2.7,
    minColumnWidth: "12rem",
    gap: "4px",
    rowGap: "5px",
    columnGap: "6px",
    dir: "rtl",
    class: "gallery",
    native: "off",
  });
  const grid = requireElement(container, ".bh-masonry");
  const wrapper = requireElement(container, ".bh-masonry-wrapper");
  const property = (name: string) => grid.style.getPropertyValue(name);

  expect(property("--masonry-columns")).toBe("repeat(2, minmax(0, 1fr))");
  expect(property("--masonry-min-col-width")).toBe("12rem");
  expect(property("--masonry-gap")).toBe("4px");
  expect(property("--masonry-row-gap")).toBe("5px");
  expect(property("--masonry-col-gap")).toBe("6px");
  expect(wrapper.getAttribute("dir")).toBe("rtl");
  expect(wrapper.classList.contains("gallery")).toBe(true);
  expect(grid.hasAttribute("data-masonry-native")).toBe(false);

  for (const columns of [0, Number.NaN, Number.POSITIVE_INFINITY, undefined]) {
    await rerender({ columns });
    expect(property("--masonry-columns")).toBe("");
  }
});

it("relayouts after reordering, style changes, and explicit requests", async () => {
  const flush = stubFrames();
  vi.spyOn(window, "getComputedStyle").mockReturnValue({ gridTemplateColumns: "", rowGap: "" } as CSSStyleDeclaration);
  const onlayout = vi.fn();
  const { component, rerender } = render(Masonry, {
    items: ["a", "b"],
    item: labelSnippet(),
    key: (value: unknown) => String(value),
    native: "off",
    onlayout,
  });
  await tick();
  flush();
  expect(onlayout).toHaveBeenLastCalledWith({ columnCount: 1, itemCount: 2, mode: "js" });

  onlayout.mockClear();
  await rerender({ items: ["b", "a"] });
  flush();
  expect(onlayout).toHaveBeenCalledOnce();

  onlayout.mockClear();
  await rerender({ gap: "2px" });
  flush();
  expect(onlayout).toHaveBeenCalledOnce();

  onlayout.mockClear();
  component.relayout();
  flush();
  expect(onlayout).toHaveBeenCalledOnce();
});

it("reports the end of the list through a sentinel observer", () => {
  const instances = stubIntersectionObserver();
  const onreachend = vi.fn();
  const sentinel = createRawSnippet(() => ({ render: () => "<span>More</span>" }));
  const { container, unmount } = render(Masonry, { onreachend, sentinel });
  const element = requireElement(container, ".bh-masonry-sentinel");

  expect(element.textContent).toBe("More");
  expect(instances).toHaveLength(1);
  const [observer] = instances;
  expect(observer.options).toEqual({ root: null, rootMargin: "200px 0px" });
  expect(observer.observe).toHaveBeenCalledWith(element);

  observer.deliver([{ target: element, isIntersecting: false }]);
  expect(onreachend).not.toHaveBeenCalled();
  observer.deliver([
    { target: element, isIntersecting: false },
    { target: element, isIntersecting: true },
  ]);
  expect(onreachend).toHaveBeenCalledOnce();

  unmount();
  expect(observer.disconnect).toHaveBeenCalledOnce();
});

it("uses an element scroll container as the sentinel root, but not the window", () => {
  const instances = stubIntersectionObserver();
  const scrollContainer = document.createElement("div");
  render(Masonry, { onreachend: vi.fn(), scrollContainer, reachEndMargin: "10px" });
  render(Masonry, { onreachend: vi.fn(), scrollContainer: window });

  expect(instances.map(({ options }) => options)).toEqual([
    { root: scrollContainer, rootMargin: "10px" },
    { root: null, rootMargin: "200px 0px" },
  ]);
});

it("renders a sentinel without observing when there is nothing to notify", () => {
  const instances = stubIntersectionObserver();
  const sentinel = createRawSnippet(() => ({ render: () => "<span>Done</span>" }));
  const { getByText } = render(Masonry, { sentinel });
  expect(getByText("Done")).toBeDefined();
  expect(instances).toHaveLength(0);

  vi.stubGlobal("IntersectionObserver", undefined);
  expect(() => render(Masonry, { onreachend: vi.fn() })).not.toThrow();
});

it("loads lazy images at once without IntersectionObserver", async () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  const { getByRole } = render(MasonryImage, {
    src: "/photo.jpg",
    alt: "Mountain",
    width: 480,
    srcset: "/photo.jpg 1x",
    sizes: "50vw",
    class: "hero",
    fetchpriority: "high",
  });
  await tick();
  const image = getByRole("img", { name: "Mountain" });
  expect(image.getAttribute("src")).toBe("/photo.jpg");
  expect(image.getAttribute("srcset")).toBe("/photo.jpg 1x");
  expect(image.getAttribute("sizes")).toBe("50vw");
  expect(image.getAttribute("fetchpriority")).toBe("high");
  expect(image.parentElement?.classList.contains("hero")).toBe(true);
  expect(image.parentElement?.style.aspectRatio).toBe("");
});

it("passes the root margin to the lazy observer", () => {
  const instances = stubIntersectionObserver();
  render(MasonryImage, { ...imageProps, rootMargin: "7px" });
  expect(instances[0].options.rootMargin).toBe("7px");
});

it("reports each image outcome once and resets for a new source", async () => {
  const onload = vi.fn();
  const onerror = vi.fn();
  const { getByRole, rerender } = render(MasonryImage, { ...imageProps, eager: true, onload, onerror });
  const image = getByRole("img", { name: "Mountain" });

  await fireEvent.error(image);
  await fireEvent.error(image);
  expect(onerror).toHaveBeenCalledOnce();
  expect(image.classList.contains("loaded")).toBe(false);
  expect(image.parentElement?.classList.contains("pending")).toBe(false);

  await fireEvent.load(image);
  await fireEvent.load(image);
  expect(onload).toHaveBeenCalledOnce();

  await rerender({ src: "/other.jpg" });
  const replacement = getByRole("img", { name: "Mountain" });
  expect(replacement).not.toBe(image);
  expect(replacement.parentElement?.classList.contains("pending")).toBe(true);

  await fireEvent.load(image);
  await fireEvent.error(image);
  expect(onload).toHaveBeenCalledOnce();
  expect(onerror).toHaveBeenCalledOnce();
  expect(replacement.parentElement?.classList.contains("pending")).toBe(true);
});

it("settles an eager image that was already cached", async () => {
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(480);
  const onload = vi.fn();
  const { getByRole } = render(MasonryImage, { ...imageProps, eager: true, onload });
  await tick();
  expect(onload).toHaveBeenCalledOnce();
  expect(getByRole("img", { name: "Mountain" }).classList.contains("loaded")).toBe(true);
});

it("applies content-visibility and contain-intrinsic-size when enabled", async () => {
  const { container, rerender } = render(Masonry, {
    items: ["a", "b"],
    item: labelSnippet(),
    native: "off",
    contentVisibility: true,
    estimatedItemHeight: 320,
  });
  const grid = requireElement(container, ".bh-masonry");
  expect(grid.getAttribute("data-masonry-content-visibility")).toBe("auto");
  expect(grid.style.getPropertyValue("--masonry-intrinsic-size")).toBe("auto none auto 320px");

  await rerender({ contentVisibility: "auto", intrinsicSize: "auto 240px" });
  expect(grid.getAttribute("data-masonry-content-visibility")).toBe("auto");
  expect(grid.style.getPropertyValue("--masonry-intrinsic-size")).toBe("auto 240px");

  await rerender({ contentVisibility: false });
  expect(grid.hasAttribute("data-masonry-content-visibility")).toBe(false);
  expect(grid.style.getPropertyValue("--masonry-intrinsic-size")).toBe("");
});

it("guards onreachend against duplicate triggers, loading state, and hasMore=false", async () => {
  const instances = stubIntersectionObserver();
  const onreachend = vi.fn();
  const { container, rerender } = render(Masonry, {
    items: ["a", "b"],
    item: labelSnippet(),
    onreachend,
    loading: false,
    hasMore: true,
  });
  const sentinel = requireElement(container, ".bh-masonry-sentinel");
  expect(sentinel.hasAttribute("aria-busy")).toBe(false);
  expect(instances).toHaveLength(1);

  // Fires once per intersection entry; repeated intersecting events do not double-fire
  instances[0].deliver([{ target: sentinel, isIntersecting: true }]);
  instances[0].deliver([{ target: sentinel, isIntersecting: true }]);
  expect(onreachend).toHaveBeenCalledOnce();

  // Leaving and re-entering allows firing again
  instances[0].deliver([{ target: sentinel, isIntersecting: false }]);
  instances[0].deliver([{ target: sentinel, isIntersecting: true }]);
  expect(onreachend).toHaveBeenCalledTimes(2);

  // While loading=true, observer disconnects and aria-busy is set
  await rerender({ loading: true });
  expect(sentinel.getAttribute("aria-busy")).toBe("true");
  expect(instances[0].disconnect).toHaveBeenCalledOnce();
  expect(instances).toHaveLength(1);

  // Returning to loading=false reconnects
  await rerender({ loading: false });
  expect(sentinel.hasAttribute("aria-busy")).toBe(false);
  expect(instances).toHaveLength(2);

  // hasMore=false disconnects and prevents further observation
  await rerender({ hasMore: false });
  expect(instances[1].disconnect).toHaveBeenCalledOnce();
  expect(instances).toHaveLength(2);
});

it("virtualizes large item lists, reacts to scroll and resize, and cleans up", async () => {
  const flush = stubFrames();
  const resizeCallbacks: ResizeObserverCallback[] = [];
  const disconnect = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      disconnect = disconnect;
      constructor(callback: ResizeObserverCallback) {
        resizeCallbacks.push(callback);
      }
    },
  );

  const items = Array.from({ length: 40 }, (_, index) => `Card ${index}`);
  const onlayout = vi.fn();
  const scrollContainer = document.createElement("div");
  Object.defineProperty(scrollContainer, "clientHeight", { value: 300, configurable: true });
  vi.spyOn(scrollContainer, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 632, 300));

  let gridTop = 0;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this === scrollContainer) return new DOMRect(0, 0, 632, 300);
    if (this.classList.contains("bh-masonry")) return new DOMRect(0, gridTop, 632, 2000);
    return new DOMRect(0, 0, 200, 180);
  });

  const { container, component, rerender, unmount } = render(Masonry, {
    items,
    item: labelSnippet(),
    key: (value: unknown) => String(value),
    virtual: true,
    columns: 2,
    gap: "1rem",
    minColumnWidth: "12rem",
    estimatedItemHeight: 200,
    overscan: 100,
    scrollContainer,
    onlayout,
  });
  await tick();

  const grid = requireElement(container, ".bh-masonry");
  expect(grid.getAttribute("data-masonry-mode")).toBe("virtual");
  expect(grid.hasAttribute("data-masonry-content-visibility")).toBe(false);

  const initialRendered = grid.querySelectorAll(".bh-masonry-item");
  expect(initialRendered.length).toBeGreaterThan(0);
  expect(initialRendered.length).toBeLessThan(items.length);
  expect(onlayout).toHaveBeenLastCalledWith(
    expect.objectContaining({
      columnCount: 2,
      itemCount: 40,
      mode: "virtual",
      renderedCount: initialRendered.length,
    }),
  );

  // Scroll down inside scrollContainer
  gridTop = -1500;
  scrollContainer.dispatchEvent(new Event("scroll"));
  flush();
  await tick();

  const scrolledIndices = Array.from(grid.querySelectorAll<HTMLElement>(".bh-masonry-item")).map((el) =>
    Number(el.dataset.masonryIndex),
  );
  expect(scrolledIndices[0]).toBeGreaterThan(0);

  // Trigger item resize observer callback with a new height
  const itemCallback = resizeCallbacks[resizeCallbacks.length - 1];
  itemCallback?.(
    [{ borderBoxSize: [{ blockSize: 250, inlineSize: 200 }] } as unknown as ResizeObserverEntry],
    {} as ResizeObserver,
  );
  await tick();

  // Trigger relayout and key pruning + RTL + window scroll fallback + invalid length fallback
  component.relayout();
  await rerender({
    items: items.slice(0, 20),
    dir: "rtl",
    gap: "invalid",
    scrollContainer: null,
  });
  await tick();
  const rtlItem = requireElement(grid, ".bh-masonry-item");
  expect(rtlItem.style.transform).toContain("translate3d(");

  // Fallback without requestAnimationFrame and px length parsing
  await rerender({ gap: "12px" });
  vi.stubGlobal("requestAnimationFrame", undefined);
  window.dispatchEvent(new Event("resize"));
  await tick();

  // Toggling virtual off returns to normal mode cleanly
  await rerender({ virtual: false });
  await tick();
  expect(grid.getAttribute("data-masonry-mode")).toBe("js");

  unmount();
  expect(disconnect).toHaveBeenCalled();
});
