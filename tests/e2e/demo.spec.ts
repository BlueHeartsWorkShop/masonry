import type { Locator } from "@playwright/test";
import { expect, test } from "@playwright/test";

async function gapBetween(first: Locator, next: Locator): Promise<number> {
  const [above, below] = await Promise.all([first.boundingBox(), next.boundingBox()]);
  if (!above || !below) throw new Error("Expected both cards to have a bounding box");
  return Math.round(below.y - above.y - above.height);
}

test("packs cards after resize, new items, and direction changes", async ({ page }) => {
  await page.goto("/");
  const grid = page.locator(".bh-masonry");
  const cards = grid.locator("article");

  await expect(grid).toHaveAttribute("data-masonry-mode", "js");
  await expect.poll(() => gapBetween(cards.nth(0), cards.nth(3))).toBe(16);
  await expect.poll(() => gapBetween(cards.nth(2), cards.nth(5))).toBe(16);

  await page.getByRole("button", { name: "Expand top card" }).click();
  await expect.poll(() => gapBetween(cards.nth(1), cards.nth(4))).toBe(16);
  await page.getByRole("button", { name: "Append items" }).click();
  await expect(cards).toHaveCount(33);
  await expect.poll(() => gapBetween(cards.nth(29), cards.nth(32))).toBe(16);

  await page.getByLabel("Columns").selectOption({ label: "Auto" });
  await page.getByLabel("Narrow container").check();
  await expect.poll(() => gapBetween(cards.nth(0), cards.nth(2))).toBe(16);
  await page.getByLabel("RTL").check();
  await expect
    .poll(async () => {
      const first = await cards.nth(0).boundingBox();
      const second = await cards.nth(1).boundingBox();
      return first && second && first.x > second.x;
    })
    .toBe(true);
  await expect.poll(() => gapBetween(cards.nth(0), cards.nth(2))).toBe(16);
});

test("loads inline images in and near the viewport", async ({ page }) => {
  await page.goto("/");
  const images = page.getByRole("img", { name: "Abstract mountain landscape" });
  await expect(images.first()).toHaveClass(/loaded/);
  await expect(images.last()).not.toHaveAttribute("src", /.+/);
  await images.last().scrollIntoViewIfNeeded();
  await expect(images.last()).toHaveAttribute("src", /^data:image\/svg\+xml,/);
  await expect(images.last()).toHaveClass(/loaded/);
});

test("preserves the viewport anchor when a card above it expands", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator(".bh-masonry article");
  const topCard = cards.first();
  await expect.poll(() => gapBetween(topCard, cards.nth(3))).toBe(16);
  const initialBox = await topCard.boundingBox();
  if (!initialBox) throw new Error("Expected the top card to have a bounding box");
  const initialHeight = initialBox.height;

  await page.evaluate(() => window.scrollTo(0, 800));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(800);
  expect(await topCard.evaluate((card) => card.getBoundingClientRect().bottom)).toBeLessThan(0);

  // Match the engine's first visible item crossing the top of the viewport.
  const before = await cards.evaluateAll((elements) => {
    const rects = elements.map((element) => element.getBoundingClientRect());
    const index = rects.findIndex(({ top, bottom }) => top <= 0 && bottom > 0);
    if (index < 0) throw new Error("Expected a card crossing the viewport top");
    return { index, y: rects[index].top };
  });

  const expand = page.getByRole("button", { name: "Expand top card" });
  await expect(expand).toBeInViewport();
  // The header is sticky. A DOM click also avoids any Playwright auto-scrolling.
  await expand.evaluate((button) => (button as HTMLButtonElement).click());
  await expect(page.getByRole("button", { name: "Collapse top card" })).toBeVisible();
  await expect.poll(async () => (await topCard.boundingBox())?.height).toBe(initialHeight + 180);
  // The first row grows, so the second column needs a new packing offset.
  await expect.poll(() => gapBetween(cards.nth(1), cards.nth(4))).toBe(16);
  await expect
    .poll(async () => {
      const y = await cards.nth(before.index).evaluate((card) => card.getBoundingClientRect().top);
      return Math.abs(y - before.y);
    })
    .toBeLessThanOrEqual(2);
});

test("switches layout modes when the browser supports native masonry", async ({ page }) => {
  await page.goto("/");
  const grid = page.locator(".bh-masonry");
  const packedCard = grid.locator(".bh-masonry-item").nth(5);
  await expect(packedCard).toHaveCSS("margin-block-start", /^-/);
  const packedMargin = await packedCard.evaluate((card) => getComputedStyle(card).marginBlockStart);

  const supported = await page.evaluate(
    () => CSS.supports("display", "grid-lanes") || CSS.supports("grid-template-rows", "masonry"),
  );
  await page.getByLabel("Native when supported").check();
  await expect(grid).toHaveAttribute("data-masonry-mode", supported ? "native" : "js");
  await expect(packedCard).toHaveCSS("margin-block-start", supported ? "0px" : packedMargin);

  await page.getByLabel("Native when supported").uncheck();
  await expect(grid).toHaveAttribute("data-masonry-mode", "js");
  await expect(packedCard).toHaveCSS("margin-block-start", packedMargin);
});

test("virtualizes a large feed and updates mounted cards on scroll", async ({ page }) => {
  await page.goto("/");
  const grid = page.locator(".bh-masonry");
  const items = grid.locator(".bh-masonry-item");

  await page.getByRole("button", { name: "Load 120 items" }).click();
  await expect(items).toHaveCount(120);

  await page.getByLabel("Virtual mode").check();
  await expect(grid).toHaveAttribute("data-masonry-mode", "virtual");

  const mountedAtTop = await items.count();
  expect(mountedAtTop).toBeGreaterThan(0);
  expect(mountedAtTop).toBeLessThan(60);

  await page.evaluate(() => window.scrollTo(0, 3500));
  await expect
    .poll(async () => {
      const firstIndex = await items.first().getAttribute("data-masonry-index");
      return Number(firstIndex ?? 0);
    })
    .toBeGreaterThan(10);
});

test("applies content-visibility and contain-intrinsic-size when enabled", async ({ page }) => {
  await page.goto("/");
  const grid = page.locator(".bh-masonry");
  const firstItem = grid.locator(".bh-masonry-item").first();

  await page.getByLabel("Content visibility").check();
  await expect(grid).toHaveAttribute("data-masonry-content-visibility", "auto");
  await expect(firstItem).toHaveCSS("content-visibility", "auto");
});
