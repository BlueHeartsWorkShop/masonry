import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Masonry, type MasonryHandle, MasonryImage } from "./index.js";

class IntersectionMock {
  static instances: IntersectionMock[] = [];
  readonly observe = vi.fn();
  readonly unobserve = vi.fn();
  readonly disconnect = vi.fn();

  constructor(
    private readonly callback: IntersectionObserverCallback,
    readonly options?: IntersectionObserverInit,
  ) {
    IntersectionMock.instances.push(this);
  }

  intersect(target: Element, isIntersecting = true) {
    act(() => {
      this.callback([{ target, isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    });
  }
}

function mockIntersectionObserver() {
  vi.stubGlobal("IntersectionObserver", IntersectionMock);
  return IntersectionMock.instances;
}

function readMarkup(element: React.ReactElement) {
  const template = document.createElement("template");
  template.innerHTML = renderToString(element);
  return template.content;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  IntersectionMock.instances.length = 0;
});

describe("Masonry", () => {
  it("renders children directly in a configurable grid on the server", () => {
    const markup = readMarkup(
      <Masonry
        columns={3.8}
        minColumnWidth="12rem"
        gap="8px"
        rowGap="10px"
        columnGap="12px"
        dir="rtl"
        className="gallery"
        contentVisibility="auto"
        estimatedItemHeight={150}
      >
        <article>Card</article>
      </Masonry>,
    );
    expect(markup.querySelector(".bh-masonry-wrapper.gallery")?.getAttribute("dir")).toBe("rtl");
    const grid = markup.querySelector<HTMLElement>(".bh-masonry");
    expect(grid?.firstElementChild?.tagName).toBe("ARTICLE");
    expect(grid?.getAttribute("data-masonry-native")).toBe("true");
    expect(grid?.getAttribute("data-masonry-content-visibility")).toBe("auto");
    expect(grid?.style.getPropertyValue("--masonry-columns")).toBe("repeat(3, minmax(0, 1fr))");
    expect(grid?.style.getPropertyValue("--masonry-intrinsic-size")).toBe("auto none auto 150px");
    expect(grid?.style.getPropertyValue("--masonry-min-col-width")).toBe("12rem");
    expect(grid?.style.getPropertyValue("--masonry-gap")).toBe("8px");
    expect(grid?.style.getPropertyValue("--masonry-row-gap")).toBe("10px");
    expect(grid?.style.getPropertyValue("--masonry-col-gap")).toBe("12px");
  });

  it("renders items with inferred types, indexes, and stable keys", () => {
    const items = [
      { id: "alpha", name: "Alpha" },
      { id: "beta", name: "Beta" },
    ];
    const gallery = (entries: typeof items) => (
      <Masonry
        items={entries}
        getKey={(item) => item.id}
        renderItem={(item, index) => <span>{`${index + 1}. ${item.name}`}</span>}
      >
        Fallback
      </Masonry>
    );
    expect(readMarkup(gallery(items)).querySelectorAll(".bh-masonry-item")).toHaveLength(2);
    const { rerender } = render(gallery(items));
    const alpha = screen.getByText("1. Alpha").parentElement;
    rerender(gallery([...items].reverse()));
    expect(screen.getByText("2. Alpha").parentElement).toBe(alpha);
    expect(screen.queryByText("Fallback")).toBeNull();
  });

  it("limits server and client rendering to the virtual window and relayouts at a new scroll position", () => {
    const ref = React.createRef<MasonryHandle>();
    const onLayout = vi.fn();
    const items = Array.from({ length: 100 }, (_, index) => `Card ${index}`);
    const gallery = (
      <Masonry
        ref={ref}
        items={items}
        renderItem={(item) => item}
        columns={2}
        gap="0px"
        dir="rtl"
        virtual
        overscan={0}
        estimatedItemHeight={100}
        contentVisibility
        onLayout={onLayout}
      />
    );
    const markup = readMarkup(gallery);
    const serverGrid = markup.querySelector<HTMLElement>(".bh-masonry");
    expect(serverGrid?.dataset.masonryMode).toBe("virtual");
    expect(serverGrid?.dataset.masonryContentVisibility).toBeUndefined();
    expect(serverGrid?.style.blockSize).toBe("5000px");
    expect(serverGrid?.querySelectorAll(".bh-masonry-item")).toHaveLength(20);
    expect(serverGrid?.querySelector<HTMLElement>(".bh-masonry-item")?.style.transform).toBe(
      "translate3d(480px, 0px, 0)",
    );

    const { container, rerender } = render(gallery);
    const grid = container.querySelector<HTMLElement>(".bh-masonry") as HTMLElement;
    expect(grid.querySelectorAll(".bh-masonry-item").length).toBeLessThan(items.length);
    expect(screen.queryByText("Card 99")).toBeNull();
    vi.spyOn(grid, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -4200, 800, 5000));
    act(() => ref.current?.relayout());
    expect(screen.getByText("Card 99")).toBeTruthy();
    expect(screen.queryByText("Card 0")).toBeNull();
    expect(onLayout).toHaveBeenLastCalledWith({
      mode: "virtual",
      itemCount: items.length,
      columnCount: 2,
      renderedCount: grid.childElementCount,
      totalHeight: 5000,
    });

    rerender(
      <Masonry contentVisibility intrinsicSize="auto 200px">
        <article>Child</article>
      </Masonry>,
    );
    const regularGrid = container.querySelector<HTMLElement>(".bh-masonry");
    expect(regularGrid?.dataset.masonryMode).toBe("js");
    expect(regularGrid?.dataset.masonryContentVisibility).toBe("auto");
    expect(regularGrid?.style.getPropertyValue("--masonry-intrinsic-size")).toBe("auto 200px");
    expect(screen.getByText("Child")).toBeTruthy();
  });

  it("refreshes the nonvirtual engine through its handle", async () => {
    const ref = React.createRef<MasonryHandle>();
    const onLayout = vi.fn();
    render(
      <Masonry ref={ref} native="off" onLayout={onLayout}>
        <article>Child</article>
      </Masonry>,
    );
    await waitFor(() => expect(onLayout).toHaveBeenCalledWith({ columnCount: 1, itemCount: 1, mode: "js" }));
    onLayout.mockClear();
    act(() => ref.current?.relayout());
    await waitFor(() => expect(onLayout).toHaveBeenCalledTimes(1));
  });

  it("observes a sentinel only while more items can be loaded", () => {
    const observers = mockIntersectionObserver();
    const onReachEnd = vi.fn();
    const scroller = document.createElement("section");
    const gallery = (loading: boolean, hasMore: boolean, items = [1]) => (
      <Masonry
        items={items}
        renderItem={(item) => `Card ${item}`}
        sentinel={<span>More cards</span>}
        scrollContainer={scroller}
        reachEndMargin="40px"
        onReachEnd={onReachEnd}
        loading={loading}
        hasMore={hasMore}
      />
    );
    const markup = readMarkup(gallery(true, true));
    expect(markup.querySelector(".bh-masonry-sentinel")?.getAttribute("aria-busy")).toBe("true");
    const { rerender, unmount } = render(gallery(true, true));
    const sentinel = screen.getByText("More cards").parentElement as HTMLElement;
    expect(sentinel.closest(".bh-masonry")).toBeNull();
    expect(observers).toHaveLength(0);

    rerender(gallery(false, true));
    expect(sentinel.hasAttribute("aria-busy")).toBe(false);
    expect(observers[0].options).toEqual({ root: scroller, rootMargin: "40px" });
    expect(observers[0].observe).toHaveBeenCalledWith(sentinel);
    observers[0].intersect(sentinel);
    observers[0].intersect(sentinel);
    expect(onReachEnd).toHaveBeenCalledTimes(1);

    rerender(gallery(false, true, [1, 2]));
    expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
    observers[1].intersect(sentinel);
    expect(onReachEnd).toHaveBeenCalledTimes(2);
    rerender(gallery(false, false, [1, 2]));
    expect(observers[1].disconnect).toHaveBeenCalledTimes(1);
    observers[1].intersect(sentinel, false);
    observers[1].intersect(sentinel);
    expect(onReachEnd).toHaveBeenCalledTimes(2);
    expect(observers).toHaveLength(2);
    expect(within(sentinel).getByText("More cards")).toBeTruthy();

    rerender(gallery(false, true, [1, 2]));
    unmount();
    expect(observers[2].disconnect).toHaveBeenCalledTimes(1);
  });
});

describe("MasonryImage", () => {
  it("server-renders eager sources and reserves space for lazy images", () => {
    const props = { src: "/card.jpg", srcSet: "/card.jpg 400w", sizes: "100vw", alt: "Card", width: 400, height: 300 };
    const lazy = readMarkup(<MasonryImage {...props} className="cover" />);
    const wrapper = lazy.querySelector<HTMLElement>(".bh-masonry-image.cover.pending");
    expect(wrapper?.style.aspectRatio).toBe("400 / 300");
    expect(wrapper?.querySelector("img")?.hasAttribute("src")).toBe(false);
    expect(wrapper?.querySelector("img")?.hasAttribute("srcset")).toBe(false);
    expect(wrapper?.querySelector("img")?.getAttribute("loading")).toBe("lazy");
    const eager = readMarkup(<MasonryImage {...props} eager fetchPriority="high" aspectRatio="1 / 1" />);
    const image = eager.querySelector("img");
    expect(image?.parentElement?.style.aspectRatio).toBe("1 / 1");
    expect(image?.getAttribute("src")).toBe(props.src);
    expect(image?.getAttribute("srcset")).toBe(props.srcSet);
    expect(image?.getAttribute("sizes")).toBe(props.sizes);
    expect(image?.getAttribute("fetchpriority")).toBe("high");
    expect(image?.getAttribute("loading")).toBe("eager");
  });

  it("loads near the viewport and resets the placeholder when the source changes", () => {
    const observers = mockIntersectionObserver();
    const onLoad = vi.fn();
    const onError = vi.fn();
    const props = { alt: "Card", onLoad, onError, rootMargin: "50px", srcSet: "/card.jpg 400w", sizes: "100vw" };
    const { rerender } = render(<MasonryImage {...props} src="/card.jpg" />);
    const image = screen.getByAltText("Card");
    const wrapper = image.parentElement as HTMLElement;
    expect(image.hasAttribute("src")).toBe(false);
    expect(observers[0].options?.rootMargin).toBe("50px");
    expect(observers[0].observe).toHaveBeenCalledWith(wrapper);
    observers[0].intersect(wrapper);
    expect(observers[0].unobserve).toHaveBeenCalledWith(wrapper);
    expect(image.getAttribute("src")).toBe("/card.jpg");
    expect(image.getAttribute("srcset")).toBe(props.srcSet);

    fireEvent.load(image);
    fireEvent.load(image);
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(image.classList.contains("loaded")).toBe(true);
    expect(wrapper.classList.contains("pending")).toBe(false);

    rerender(<MasonryImage {...props} src="/missing.jpg" srcSet={undefined} />);
    const replacement = screen.getByAltText("Card");
    expect(wrapper.classList.contains("pending")).toBe(true);
    expect(replacement.classList.contains("loaded")).toBe(false);
    expect(replacement.getAttribute("src")).toBe("/missing.jpg");
    fireEvent.error(replacement);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(wrapper.classList.contains("pending")).toBe(false);
  });
});
