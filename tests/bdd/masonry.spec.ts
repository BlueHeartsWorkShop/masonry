import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import { shouldUseNativeMasonry } from "../../src/lib/core/detect.js";
import { computeMasonryOffsets } from "../../src/lib/core/engine.js";
import { observeLazyImage } from "../../src/lib/core/lazy-image.js";
import { ScrollPreserver, type Snapshot } from "../../src/lib/core/scroll.js";
import type { NativeMasonryMode } from "../../src/lib/core/types.js";

const feature = await loadFeature("tests/bdd/masonry.feature");

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  AfterEachScenario(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  Scenario("Packing items into columns", ({ Given, When, Then }) => {
    let heights: number[] = [];
    let offsets: number[] = [];

    Given("item heights 100, 50, 10 and 40 in two columns with a 10px row gap", () => {
      heights = [100, 50, 10, 40];
    });
    When("the masonry offsets are computed", () => {
      offsets = computeMasonryOffsets(heights, 2, 10);
    });
    Then("only the fourth item is pulled up by 50px", () => {
      expect(offsets).toEqual([0, 0, 0, -50]);
    });
  });

  Scenario("Keeping the scroll anchor in place", ({ Given, When, Then, And }) => {
    const container = document.createElement("div");
    const card = document.createElement("div");
    let preserver: ScrollPreserver;
    let snapshot: Snapshot;
    let cardTop = -10;
    let delta = 0;

    Given("a scrolled container with a card crossing its top edge", () => {
      container.append(card);
      document.body.append(container);
      container.scrollTop = 50;
      Object.defineProperty(container, "clientHeight", { value: 100 });
      vi.spyOn(container, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 100));
      vi.spyOn(card, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, cardTop, 50, 60));
      preserver = new ScrollPreserver(container);
      snapshot = preserver.capture([card]);
    });
    When("content above the card grows by 20px", () => {
      cardTop += 20;
      delta = preserver.restore(snapshot);
    });
    Then("the container scrolls by 20px", () => {
      expect(delta).toBe(20);
      expect(container.scrollTop).toBe(70);
    });
    And("the card keeps its position in the viewport", () => {
      // jsdom does not move rects on scroll, so apply the reported correction by hand.
      expect(cardTop - delta).toBe(snapshot.beforeTop);
    });
  });

  Scenario("Resolving the native masonry mode", ({ Given, When, Then, And }) => {
    const modes: NativeMasonryMode[] = ["auto", "force", "off"];
    let resolved: boolean[] = [];

    Given("a browser that supports CSS Grid Lanes", () => {
      vi.stubGlobal("CSS", { supports: (_property: string, value: string) => value === "grid-lanes" });
    });
    When("the modes auto, force and off are resolved", () => {
      resolved = modes.map((mode) => shouldUseNativeMasonry(mode));
    });
    Then("auto and force use native layout while off does not", () => {
      expect(resolved).toEqual([true, true, false]);
    });
    And("every mode uses JavaScript when support is missing", () => {
      vi.stubGlobal("CSS", { supports: () => false });
      expect(modes.map((mode) => shouldUseNativeMasonry(mode))).toEqual([false, false, false]);
    });
  });

  Scenario("Sharing the lazy image observer", ({ Given, When, Then }) => {
    const first = document.createElement("img");
    const second = document.createElement("img");
    const firstEnter = vi.fn();
    const secondEnter = vi.fn();
    const observe = vi.fn();
    const disconnect = vi.fn();
    const construct = vi.fn();
    let deliver: (entries: { target: Element; isIntersecting: boolean }[]) => void = () => {};
    let releaseSecond: () => void = () => {};

    Given("two images observed with the same options", () => {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          observe = observe;
          unobserve = vi.fn();
          disconnect = disconnect;
          constructor(callback: typeof deliver) {
            construct();
            deliver = callback;
          }
        },
      );
      observeLazyImage(first, firstEnter, { rootMargin: "50px" });
      releaseSecond = observeLazyImage(second, secondEnter, { rootMargin: "50px" });
    });
    Then("a single IntersectionObserver watches both", () => {
      expect(construct).toHaveBeenCalledOnce();
      expect(observe.mock.calls).toEqual([[first], [second]]);
    });
    When("the first image enters the viewport", () => {
      deliver([{ target: first, isIntersecting: true }]);
    });
    Then("only the first callback runs and the observer stays connected", () => {
      expect(firstEnter).toHaveBeenCalledOnce();
      expect(secondEnter).not.toHaveBeenCalled();
      expect(disconnect).not.toHaveBeenCalled();
    });
    When("the second image is released", () => {
      releaseSecond();
    });
    Then("the observer is disconnected", () => {
      expect(disconnect).toHaveBeenCalledOnce();
    });
  });
});
