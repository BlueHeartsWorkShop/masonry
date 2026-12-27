import "@blueheartsworkshop/masonry/styles.css";
import { BhMasonryElement } from "./masonry-element.js";
import { BhMasonryImageElement } from "./masonry-image-element.js";

export * from "@blueheartsworkshop/masonry";
export { BhMasonryElement, BhMasonryImageElement };

declare global {
  interface HTMLElementTagNameMap {
    "bh-masonry": BhMasonryElement;
    "bh-masonry-image": BhMasonryImageElement;
  }
}

export function registerMasonryElements(): void {
  if (typeof customElements === "undefined") return;
  if (!customElements.get("bh-masonry")) customElements.define("bh-masonry", BhMasonryElement);
  if (!customElements.get("bh-masonry-image")) customElements.define("bh-masonry-image", BhMasonryImageElement);
}

registerMasonryElements();
