import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { createRawSnippet, tick } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import { Masonry, MasonryImage } from "../../src/lib/index.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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
