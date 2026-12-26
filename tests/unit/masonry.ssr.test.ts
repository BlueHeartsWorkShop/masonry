// @vitest-environment node
import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { expect, it } from "vitest";
import { Masonry, MasonryImage } from "../../src/lib/index.js";

it("renders both components on the server without browser globals", () => {
  expect(typeof window).toBe("undefined");
  expect(typeof ResizeObserver).toBe("undefined");
  const children = createRawSnippet(() => ({ render: () => "<article>Server card</article>" }));

  const { body: grid } = render(Masonry, { props: { children } });
  expect(grid).toContain('class="sm-masonry-wrapper"');
  expect(grid).toContain('class="sm-masonry"');
  expect(grid).toContain("<article>Server card</article>");

  const { body: image } = render(MasonryImage, {
    props: { src: "/photo.jpg", alt: "Mountain", width: 480, height: 270 },
  });
  expect(image).toContain("aspect-ratio: 480 / 270");
  expect(image).toContain('alt="Mountain"');
  expect(image).not.toContain('src="/photo.jpg"');
});
