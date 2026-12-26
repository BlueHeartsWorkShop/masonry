import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { createRawSnippet, tick } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import { Masonry, MasonryImage } from "../../src/lib/index.js";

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
  const grid = container.querySelector(".sm-masonry-wrapper > .sm-masonry");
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
  const grid = container.querySelector<HTMLElement>(".sm-masonry");
  if (!grid) throw new Error("Expected a .sm-masonry grid");
  const wrappers = Array.from(grid.children);
  expect(wrappers.map((element) => element.className)).toEqual(["sm-masonry-item", "sm-masonry-item"]);
  expect(wrappers.map((element) => element.textContent)).toEqual(["0: Alpha", "1: Beta"]);
  expect(observe).toHaveBeenCalledWith(grid);
  expect(observe).toHaveBeenCalledWith(wrappers[0], { box: "border-box" });
  expect(observe).toHaveBeenCalledWith(wrappers[1], { box: "border-box" });

  unmount();

  expect(disconnect).toHaveBeenCalledOnce();
  expect(grid.hasAttribute("data-masonry-mode")).toBe(false);
  expect(container.querySelector(".sm-masonry-wrapper")).toBeNull();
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
  const grid = requireElement(container, ".sm-masonry");
  const wrapper = requireElement(container, ".sm-masonry-wrapper");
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
  const element = requireElement(container, ".sm-masonry-sentinel");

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
