// @vitest-environment node

import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-svelte";
import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { expect, it } from "vitest";

it("renders both components on the server without browser globals", () => {
  expect(typeof window).toBe("undefined");
  expect(typeof ResizeObserver).toBe("undefined");
  const children = createRawSnippet(() => ({ render: () => "<article>Server card</article>" }));

  const { body: grid } = render(Masonry, { props: { children } });
  expect(grid).toContain('class="bh-masonry-wrapper"');
  expect(grid).toContain('class="bh-masonry"');
  expect(grid).toContain("<article>Server card</article>");

  const { body: image } = render(MasonryImage, {
    props: { src: "/photo.jpg", alt: "Mountain", width: 480, height: 270 },
  });
  expect(image).toContain("aspect-ratio: 480 / 270");
  expect(image).toContain('alt="Mountain"');
  expect(image).not.toContain('src="/photo.jpg"');

  const item = createRawSnippet<[unknown, number]>((value) => ({ render: () => `<article>${value()}</article>` }));
  const { body: virtualGrid } = render(Masonry, {
    props: {
      items: Array.from({ length: 30 }, (_, index) => `Virtual ${index}`),
      item,
      virtual: true,
      columns: 3,
      estimatedItemHeight: 200,
      overscan: 100,
    },
  });
  expect(virtualGrid).toContain('data-masonry-mode="virtual"');
  expect(virtualGrid).toContain("translate3d(");
  expect(virtualGrid).toContain("Virtual 0");
  expect(virtualGrid).not.toContain("Virtual 29");

  const { body: cvGrid } = render(Masonry, {
    props: {
      items: ["A", "B"],
      item,
      contentVisibility: true,
      estimatedItemHeight: 300,
    },
  });
  expect(cvGrid).toContain('data-masonry-content-visibility="auto"');
  expect(cvGrid).toContain("--masonry-intrinsic-size: auto none auto 300px");
});
