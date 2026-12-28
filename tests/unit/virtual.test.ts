import { describe, expect, it } from "vitest";
import {
  computeVirtualLayout,
  resolveColumnGeometry,
  sliceVirtualWindow,
  VirtualMasonryController,
} from "../../packages/core/src/virtual.js";

describe("resolveColumnGeometry", () => {
  it("returns a single zero-width column for non-positive or non-finite widths", () => {
    expect(resolveColumnGeometry(0, undefined, 200, 16)).toEqual({ columnCount: 1, columnWidth: 0 });
    expect(resolveColumnGeometry(-100, 3, 200, 16)).toEqual({ columnCount: 1, columnWidth: 0 });
    expect(resolveColumnGeometry(Number.NaN, 2, 200, 16)).toEqual({ columnCount: 1, columnWidth: 0 });
    expect(resolveColumnGeometry(Number.POSITIVE_INFINITY, 2, 200, 16)).toEqual({ columnCount: 1, columnWidth: 0 });
  });

  it("uses explicit floored column counts and clamps negative gaps", () => {
    expect(resolveColumnGeometry(632, 3.8, 200, 16)).toEqual({ columnCount: 3, columnWidth: 200 });
    expect(resolveColumnGeometry(400, 2, 200, -10)).toEqual({ columnCount: 2, columnWidth: 200 });
    expect(resolveColumnGeometry(400, 2, 200, Number.NaN)).toEqual({ columnCount: 2, columnWidth: 200 });
    expect(resolveColumnGeometry(10, 5, 200, 10)).toEqual({ columnCount: 5, columnWidth: 0 });
  });

  it("derives fluid column counts from minColumnWidth and falls back to 256px", () => {
    // (632 + 16) / (200 + 16) = 3
    expect(resolveColumnGeometry(632, undefined, 200, 16)).toEqual({ columnCount: 3, columnWidth: 200 });
    // Narrow container keeps at least 1 column
    expect(resolveColumnGeometry(100, undefined, 250, 16)).toEqual({ columnCount: 1, columnWidth: 100 });
    // Invalid columns (< 1 or NaN) falls back to fluid calculation
    expect(resolveColumnGeometry(528, 0, 256, 16)).toEqual({ columnCount: 2, columnWidth: 256 });
    expect(resolveColumnGeometry(528, Number.NaN, 0, 16)).toEqual({ columnCount: 2, columnWidth: 256 });
    expect(resolveColumnGeometry(528, undefined, Number.NaN, 16)).toEqual({ columnCount: 2, columnWidth: 256 });
  });
});

describe("computeVirtualLayout", () => {
  it("returns empty layout for zero or negative item counts", () => {
    expect(
      computeVirtualLayout([], {
        itemCount: 0,
        columnCount: 3,
        columnWidth: 200,
        rowGap: 16,
        columnGap: 16,
        estimatedItemHeight: 200,
      }),
    ).toEqual({ items: [], columns: [], totalHeight: 0 });

    expect(
      computeVirtualLayout([100], {
        itemCount: -1,
        columnCount: 2,
        columnWidth: 200,
        rowGap: 10,
        columnGap: 10,
        estimatedItemHeight: 200,
      }),
    ).toEqual({ items: [], columns: [], totalHeight: 0 });
  });

  it("packs items into the shortest column and computes totalHeight without trailing gap", () => {
    const { items, columns, totalHeight } = computeVirtualLayout([100, 50, 80, 40], {
      itemCount: 4,
      columnCount: 2,
      columnWidth: 200,
      rowGap: 10,
      columnGap: 20,
      estimatedItemHeight: 200,
    });

    // Item 0 -> col 0 (top 0, h 100 -> col0=110)
    // Item 1 -> col 1 (top 0, h 50 -> col1=60)
    // Item 2 -> col 1 (shortest: 60 < 110, top 60, h 80 -> col1=150)
    // Item 3 -> col 0 (shortest: 110 < 150, top 110, h 40 -> col0=160)
    expect(items).toEqual([
      { index: 0, column: 0, top: 0, left: 0, width: 200, height: 100 },
      { index: 1, column: 1, top: 0, left: 220, width: 200, height: 50 },
      { index: 2, column: 1, top: 60, left: 220, width: 200, height: 80 },
      { index: 3, column: 0, top: 110, left: 0, width: 200, height: 40 },
    ]);
    expect(columns[0].map((i) => i.index)).toEqual([0, 3]);
    expect(columns[1].map((i) => i.index)).toEqual([1, 2]);
    // Max col height = 160, minus rowGap 10 = 150
    expect(totalHeight).toBe(150);
  });

  it("mirrors physical left offsets in RTL mode", () => {
    const { items } = computeVirtualLayout([100, 100, 100], {
      itemCount: 3,
      columnCount: 3,
      columnWidth: 100,
      rowGap: 10,
      columnGap: 10,
      estimatedItemHeight: 100,
      rtl: true,
    });

    expect(items.map((item) => item.left)).toEqual([220, 110, 0]);
  });

  it("falls back to estimatedItemHeight (or 280) and clamps negative dimensions", () => {
    const { items, totalHeight } = computeVirtualLayout([0, -20, Number.NaN], {
      itemCount: 3,
      columnCount: 0,
      columnWidth: -50,
      rowGap: -10,
      columnGap: -10,
      estimatedItemHeight: 0,
    });

    expect(items).toEqual([
      { index: 0, column: 0, top: 0, left: 0, width: 0, height: 280 },
      { index: 1, column: 0, top: 280, left: 0, width: 0, height: 280 },
      { index: 2, column: 0, top: 560, left: 0, width: 0, height: 280 },
    ]);
    expect(totalHeight).toBe(840);
  });

  it("normalizes NaN, Infinity, and fractional inputs without throwing or propagating NaN", () => {
    expect(
      computeVirtualLayout([100], {
        itemCount: Number.NaN,
        columnCount: 2,
        columnWidth: 200,
        rowGap: 10,
        columnGap: 10,
        estimatedItemHeight: 100,
      }),
    ).toEqual({ items: [], columns: [], totalHeight: 0 });

    expect(
      computeVirtualLayout([100], {
        itemCount: Number.POSITIVE_INFINITY,
        columnCount: 2,
        columnWidth: 200,
        rowGap: 10,
        columnGap: 10,
        estimatedItemHeight: 100,
      }),
    ).toEqual({ items: [], columns: [], totalHeight: 0 });

    const { items, columns, totalHeight } = computeVirtualLayout([100, 120], {
      itemCount: 2.9,
      columnCount: Number.NaN,
      columnWidth: Number.POSITIVE_INFINITY,
      rowGap: Number.NaN,
      columnGap: Number.NEGATIVE_INFINITY,
      estimatedItemHeight: Number.NaN,
    });
    expect(items).toHaveLength(2);
    expect(columns).toHaveLength(1);
    expect(items[0]).toEqual({ index: 0, column: 0, top: 0, left: 0, width: 0, height: 100 });
    expect(items[1]).toEqual({ index: 1, column: 0, top: 100, left: 0, width: 0, height: 120 });
    expect(totalHeight).toBe(220);

    const infCols = computeVirtualLayout([50], {
      itemCount: 1,
      columnCount: Number.POSITIVE_INFINITY,
      columnWidth: Number.NaN,
      rowGap: Number.POSITIVE_INFINITY,
      columnGap: Number.NaN,
      estimatedItemHeight: 50,
    });
    expect(infCols.columns).toHaveLength(1);
    expect(infCols.items[0]).toEqual({ index: 0, column: 0, top: 0, left: 0, width: 0, height: 50 });
    expect(infCols.totalHeight).toBe(50);
  });
});

describe("sliceVirtualWindow", () => {
  it("slices only items intersecting viewport + overscan and preserves source index order", () => {
    const heights = Array.from({ length: 20 }, () => 100);
    const { columns, totalHeight } = computeVirtualLayout(heights, {
      itemCount: 20,
      columnCount: 2,
      columnWidth: 200,
      rowGap: 10,
      columnGap: 10,
      estimatedItemHeight: 100,
    });

    // Each row is 110px tall (10 rows total: top 0, 110, 220, 330, 440, 550, 660, 770, 880, 990)
    // Viewport [330, 550] with overscan 0 -> items with top+height >= 330 and top <= 550
    // Row 2: top 220, bottom 320 (< 330, excluded)
    // Row 3: top 330, bottom 430 (included: 6, 7)
    // Row 4: top 440, bottom 540 (included: 8, 9)
    // Row 5: top 550, bottom 650 (included: 10, 11 because top <= 550)
    // Row 6: top 660 (excluded)
    const win = sliceVirtualWindow(columns, totalHeight, 330, 220, 0);
    expect(win.items.map((item) => item.index)).toEqual([6, 7, 8, 9, 10, 11]);
    expect(win.startIndex).toBe(6);
    expect(win.endIndex).toBe(11);
    expect(win.totalHeight).toBe(totalHeight);

    // Boundary check: item bottom exactly equals minY (row 2 bottom = 320)
    const exactBoundary = sliceVirtualWindow(columns, totalHeight, 320, 10, 0);
    expect(exactBoundary.items.map((item) => item.index)).toEqual([4, 5, 6, 7]);
  });

  it("handles default overscan, negative viewportHeight, and empty results", () => {
    const { columns, totalHeight } = computeVirtualLayout([100, 100], {
      itemCount: 2,
      columnCount: 1,
      columnWidth: 200,
      rowGap: 0,
      columnGap: 0,
      estimatedItemHeight: 100,
    });

    const withDefault = sliceVirtualWindow(columns, totalHeight, 0, 50);
    expect(withDefault.items.map((i) => i.index)).toEqual([0, 1]);

    const empty = sliceVirtualWindow(columns, totalHeight, 2000, -100, -50);
    expect(empty).toEqual({ items: [], totalHeight, startIndex: 0, endIndex: -1 });
  });

  it("normalizes non-finite viewportTop, viewportHeight, and totalHeight", () => {
    const heights = Array.from({ length: 10 }, () => 100);
    const { columns, totalHeight } = computeVirtualLayout(heights, {
      itemCount: 10,
      columnCount: 1,
      columnWidth: 200,
      rowGap: 0,
      columnGap: 0,
      estimatedItemHeight: 100,
    });

    const win = sliceVirtualWindow(columns, Number.NaN, Number.NaN, Number.NaN, 0);
    expect(win.totalHeight).toBe(0);
    expect(win.items.map((item) => item.index)).toEqual([0]);

    const finite = sliceVirtualWindow(columns, totalHeight, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY, 0);
    expect(finite.totalHeight).toBe(totalHeight);
    expect(finite.items.map((item) => item.index)).toEqual([0]);
  });
});

describe("VirtualMasonryController", () => {
  it("caches measured heights with 0.5px hysteresis, prunes stale keys, and recomputes windows", () => {
    const controller = new VirtualMasonryController();
    expect(controller.measure("a", 0)).toBe(false);
    expect(controller.measure("a", -10)).toBe(false);
    expect(controller.measure("a", Number.NaN)).toBe(false);
    expect(controller.getHeight("a")).toBeUndefined();

    expect(controller.measure("a", 120)).toBe(true);
    expect(controller.getHeight("a")).toBe(120);
    expect(controller.measure("a", 120.4)).toBe(false);
    expect(controller.measure("a", 120.5)).toBe(true);
    expect(controller.getHeight("a")).toBe(120.5);

    controller.measure("b", 200);
    controller.measure("c", 150);
    controller.prune(new Set(["a", "c"]));
    expect(controller.getHeight("b")).toBeUndefined();
    expect(controller.getHeight("c")).toBe(150);

    const win = controller.compute(
      ["a", "b", "c"],
      {
        columnCount: 2,
        columnWidth: 200,
        rowGap: 10,
        columnGap: 10,
        estimatedItemHeight: 100,
        overscan: 0,
      },
      0,
      500,
    );
    // a: 120.5, b: estimated 100, c: 150
    expect(win.items.map((item) => item.height)).toEqual([120.5, 100, 150]);

    controller.clear();
    expect(controller.getHeight("a")).toBeUndefined();
  });
});
