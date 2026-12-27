import assert from "node:assert/strict";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, createSSRApp, h, nextTick, ref, type VNode } from "vue";
import { Masonry, MasonryImage } from "./index.js";

const unmounts: Array<() => void> = [];

function mount(render: () => VNode): HTMLDivElement {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({ render });
  app.mount(root);
  unmounts.push(() => {
    app.unmount();
    root.remove();
  });
  return root;
}

function mockIntersections() {
  class Observer {
    static instances: Observer[] = [];
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();

    constructor(
      private callback: IntersectionObserverCallback,
      readonly options: IntersectionObserverInit,
    ) {
      Observer.instances.push(this);
    }

    enter(target: Element, isIntersecting = true): void {
      this.callback([{ target, isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  return Observer.instances;
}

afterEach(() => {
  for (const unmount of unmounts.splice(0)) unmount();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Masonry", () => {
  it("renders default slot children directly in the grid and forwards wrapper attributes", () => {
    const root = mount(() =>
      h(
        Masonry,
        { class: "gallery", dir: "rtl", native: "off", columns: 2, gap: "8px", rowGap: "12px" },
        {
          default: () => h("article", "Card"),
        },
      ),
    );
    const wrapper = root.querySelector<HTMLElement>(".bh-masonry-wrapper");
    const grid = root.querySelector<HTMLElement>(".bh-masonry");
    expect(wrapper?.classList.contains("gallery")).toBe(true);
    expect(wrapper?.dir).toBe("rtl");
    expect(grid?.firstElementChild?.tagName).toBe("ARTICLE");
    expect(grid?.dataset.masonryMode).toBe("js");
    expect(grid?.style.getPropertyValue("--masonry-columns")).toBe("repeat(2, minmax(0, 1fr))");
    expect(grid?.style.getPropertyValue("--masonry-gap")).toBe("8px");
    expect(grid?.style.getPropertyValue("--masonry-row-gap")).toBe("12px");
    expect(root.querySelector(".bh-masonry-sentinel")).toBeNull();
  });

  it("passes items and indexes to the item slot and retains keyed DOM during a reorder", async () => {
    const items = ref(["a", "b"]);
    const root = mount(() =>
      h(
        Masonry,
        { items: items.value, itemKey: (item) => String(item) },
        {
          item: ({ item, index }: { item: unknown; index: number }) => h("span", `${index}: ${item}`),
          default: () => h("span", "Fallback"),
        },
      ),
    );
    const cards = () => [...root.querySelectorAll(".bh-masonry-item")];
    const [first, second] = cards();
    expect(cards().map((node) => node.textContent)).toEqual(["0: a", "1: b"]);
    items.value.reverse();
    await nextTick();
    expect(cards()).toEqual([second, first]);
    expect(cards().map((node) => node.textContent)).toEqual(["0: b", "1: a"]);
  });

  it("uses content visibility outside virtual mode", async () => {
    const virtual = ref(false);
    const root = mount(() =>
      h(
        Masonry,
        { items: ["a"], virtual: virtual.value, contentVisibility: "auto", estimatedItemHeight: 120 },
        { item: () => h("span", "a") },
      ),
    );
    const grid = () => root.querySelector<HTMLElement>(".bh-masonry");
    expect(grid()?.dataset.masonryContentVisibility).toBe("auto");
    expect(grid()?.style.getPropertyValue("--masonry-intrinsic-size")).toBe("auto none auto 120px");
    virtual.value = true;
    await nextTick();
    expect(grid()?.dataset.masonryMode).toBe("virtual");
    expect(grid()?.dataset.masonryContentVisibility).toBeUndefined();
    expect(grid()?.style.getPropertyValue("--masonry-intrinsic-size")).toBe("");
    virtual.value = false;
    await nextTick();
    expect(grid()?.dataset.masonryMode).toBe("js");
    expect(grid()?.dataset.masonryContentVisibility).toBe("auto");
  });

  it("renders and measures a virtual window and recomputes it on relayout", async () => {
    let top = 0;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains("bh-masonry")) return new DOMRect(0, top, 400, 0);
      if (this.classList.contains("bh-masonry-item")) return new DOMRect(0, 0, 200, 80);
      return new DOMRect(0, 0, 400, 120);
    });
    const scrollContainer = document.createElement("div");
    const items = Array.from({ length: 100 }, (_, index) => index);
    const onLayout = vi.fn();
    const masonry = ref<{ relayout: () => void }>();
    const root = mount(() =>
      h(
        Masonry,
        {
          ref: masonry,
          items,
          virtual: true,
          columns: 2,
          gap: "0px",
          overscan: 0,
          estimatedItemHeight: 100,
          scrollContainer,
          onLayout,
        },
        { item: ({ index }: { index: number }) => h("span", String(index)) },
      ),
    );
    await nextTick();
    const grid = root.querySelector<HTMLElement>(".bh-masonry");
    const cards = () => [...root.querySelectorAll<HTMLElement>(".bh-masonry-item")];
    expect(grid?.dataset.masonryMode).toBe("virtual");
    expect(cards().map((node) => node.dataset.masonryIndex)).toEqual(["0", "1", "2", "3"]);
    expect(cards()[1].style.transform).toBe("translate3d(200px, 0px, 0)");
    expect(cards()[2].style.transform).toBe("translate3d(0px, 80px, 0)");
    const totalHeight = Number.parseFloat(grid?.style.blockSize ?? "");
    expect(totalHeight).toBeLessThan(5000);
    expect(onLayout).toHaveBeenLastCalledWith({
      mode: "virtual",
      columnCount: 2,
      itemCount: 100,
      renderedCount: 4,
      totalHeight,
    });

    top = -1000;
    masonry.value?.relayout();
    await nextTick();
    expect(Number(cards()[0].dataset.masonryIndex)).toBeGreaterThan(3);
    expect(cards().length).toBeLessThan(items.length);
  });

  it("exposes relayout for the normal grid", async () => {
    const masonry = ref<{ relayout: () => void }>();
    const onLayout = vi.fn();
    mount(() => h(Masonry, { ref: masonry, onLayout }, { default: () => h("article", "Card") }));
    await vi.waitFor(() =>
      expect(onLayout).toHaveBeenCalledWith(expect.objectContaining({ itemCount: 1, mode: "js" })),
    );
    onLayout.mockClear();
    masonry.value?.relayout();
    await vi.waitFor(() => expect(onLayout).toHaveBeenCalledOnce());
  });

  it("renders a listener-only sentinel and observes it only while idle with more items", async () => {
    const observers = mockIntersections();
    const loading = ref(true);
    const hasMore = ref(true);
    const onReachend = vi.fn();
    const scrollContainer = document.createElement("div");
    const root = mount(() =>
      h(Masonry, {
        loading: loading.value,
        hasMore: hasMore.value,
        onReachend,
        scrollContainer,
        reachEndMargin: "8px",
      }),
    );
    const sentinel = root.querySelector<HTMLElement>(".bh-masonry-sentinel");
    assert(sentinel);
    expect(sentinel.getAttribute("aria-busy")).toBe("true");
    expect(observers).toHaveLength(0);

    loading.value = false;
    await nextTick();
    expect(sentinel.hasAttribute("aria-busy")).toBe(false);
    expect(observers).toHaveLength(1);
    expect(observers[0].options).toEqual({ root: scrollContainer, rootMargin: "8px" });
    expect(observers[0].observe).toHaveBeenCalledWith(sentinel);
    observers[0].enter(sentinel);
    observers[0].enter(sentinel);
    expect(onReachend).toHaveBeenCalledOnce();

    loading.value = true;
    await nextTick();
    expect(observers[0].disconnect).toHaveBeenCalledOnce();
    hasMore.value = false;
    loading.value = false;
    await nextTick();
    expect(observers).toHaveLength(1);
    expect(root.contains(sentinel)).toBe(true);
  });
});

describe("MasonryImage", () => {
  it("loads a lazy image on intersection and resets state when the source changes", async () => {
    const observers = mockIntersections();
    const src = ref("/initial.jpg");
    const onLoad = vi.fn();
    const onError = vi.fn();
    const root = mount(() =>
      h(MasonryImage, {
        src: src.value,
        alt: "Card photo",
        width: 400,
        height: 200,
        rootMargin: "12px",
        fetchpriority: "low",
        srcset: "/large.jpg 800w",
        sizes: "50vw",
        onLoad,
        onError,
      }),
    );
    const wrapper = root.querySelector<HTMLElement>(".bh-masonry-image");
    assert(wrapper);
    const image = wrapper.querySelector("img");
    assert(image);
    expect(wrapper.style.aspectRatio).toBe("400 / 200");
    expect(wrapper.classList.contains("pending")).toBe(true);
    expect(image.hasAttribute("src")).toBe(false);
    expect(image.hasAttribute("srcset")).toBe(false);
    expect(image.getAttribute("sizes")).toBe("50vw");
    expect(image.getAttribute("fetchpriority")).toBe("low");
    expect(observers[0].options.rootMargin).toBe("12px");

    observers[0].enter(wrapper);
    await nextTick();
    expect(image.getAttribute("src")).toBe("/initial.jpg");
    expect(image.getAttribute("srcset")).toBe("/large.jpg 800w");
    expect(observers[0].disconnect).toHaveBeenCalledOnce();
    image.dispatchEvent(new Event("load"));
    image.dispatchEvent(new Event("load"));
    await nextTick();
    expect(onLoad).toHaveBeenCalledOnce();
    expect(image.classList.contains("loaded")).toBe(true);
    expect(wrapper.classList.contains("pending")).toBe(false);

    src.value = "/next.jpg";
    await nextTick();
    const replacement = wrapper.querySelector("img");
    assert(replacement);
    expect(replacement).not.toBe(image);
    expect(replacement.getAttribute("src")).toBe("/next.jpg");
    expect(wrapper.classList.contains("pending")).toBe(true);
    image.dispatchEvent(new Event("error"));
    expect(onError).not.toHaveBeenCalled();
    replacement.dispatchEvent(new Event("error"));
    await nextTick();
    expect(onError).toHaveBeenCalledOnce();
    expect(wrapper.classList.contains("pending")).toBe(false);
    expect(replacement.classList.contains("loaded")).toBe(false);
  });
});

describe("SSR", () => {
  it("renders the default slot and a slot-only sentinel without starting observers", async () => {
    const observers = mockIntersections();
    const onLayout = vi.fn();
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            Masonry,
            { contentVisibility: true, intrinsicSize: "auto 180px", loading: true, onLayout },
            {
              default: () => h("article", "Card"),
              sentinel: () => h("span", "Loading cards"),
            },
          ),
      }),
    );
    expect(html).toContain('data-masonry-content-visibility="auto"');
    expect(html).toContain("--masonry-intrinsic-size:auto 180px");
    expect(html).toContain("<article>Card</article>");
    expect(html).toContain('class="bh-masonry-sentinel" aria-busy="true"');
    expect(html).toContain("<span>Loading cards</span>");
    expect(observers).toHaveLength(0);
    expect(onLayout).not.toHaveBeenCalled();
  });

  it("renders the initial virtual slice using estimated heights", async () => {
    const items = Array.from({ length: 50 }, (_, index) => index);
    const html = await renderToString(
      h(
        Masonry,
        { items, virtual: true, columns: 1, estimatedItemHeight: 200, overscan: 0 },
        { item: ({ index }: { index: number }) => h("span", `Card ${index}`) },
      ),
    );
    expect(html).toContain('data-masonry-mode="virtual"');
    expect(html).toContain("block-size:10784px");
    expect(html).toContain('data-masonry-index="0"');
    expect(html).toContain("<span>Card 0</span>");
    expect(html).not.toContain('data-masonry-index="49"');
  });

  it("renders eager image sources and defers lazy image sources", async () => {
    const props = { src: "/card.jpg", alt: "Card", aspectRatio: "3 / 2", srcset: "/large.jpg 800w" };
    const eager = await renderToString(h(MasonryImage, { ...props, eager: true }));
    const lazy = await renderToString(h(MasonryImage, props));
    expect(eager).toContain('class="bh-masonry-image pending"');
    expect(eager).toContain("aspect-ratio:3 / 2");
    expect(eager).toContain('src="/card.jpg"');
    expect(eager).toContain('srcset="/large.jpg 800w"');
    expect(eager).toContain('loading="eager"');
    expect(lazy).toContain('alt="Card"');
    expect(lazy).toContain('loading="lazy"');
    expect(lazy).not.toMatch(/\bsrc(?:set)?=/);
  });
});
