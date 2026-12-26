import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const direction of ["ltr", "rtl"] as const) {
  test(`has no WCAG A or AA violations in ${direction.toUpperCase()} mode`, async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Card 1", exact: true })).toBeVisible();

    if (direction === "rtl") {
      await page.evaluate(() => {
        document.documentElement.dir = "rtl";
      });
    }
    await expect(page.locator("html")).toHaveCSS("direction", direction);

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(violations).toEqual([]);
  });
}
