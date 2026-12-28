import { observeLazyImage, resolveAspectRatio } from "@blueheartsworkshop/masonry";

const sourceAttributes = ["src", "srcset", "sizes"];
const imageAttributes = ["alt", "width", "height", "fetchpriority"];
const HTMLElementBase = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);

export class BhMasonryImageElement extends HTMLElementBase {
  static readonly observedAttributes = [
    ...sourceAttributes,
    ...imageAttributes,
    "aspect-ratio",
    "eager",
    "root-margin",
  ];

  private wrapper?: HTMLDivElement;
  private image?: HTMLImageElement;
  private stopObserving?: () => void;
  private nearViewport = false;
  private sourceChanged = true;
  private loaded?: boolean;

  connectedCallback(): void {
    if (!this.wrapper) {
      this.wrapper = this.ownerDocument.createElement("div");
      this.wrapper.className = "bh-masonry-image";
      this.append(this.wrapper);
    }
    this.updateImage();
  }

  disconnectedCallback(): void {
    this.stopObserving?.();
    this.stopObserving = undefined;
    this.detachImageListeners();
  }

  attributeChangedCallback(name: string, previous: string | null, value: string | null): void {
    if (previous === value) return;
    this.sourceChanged ||= sourceAttributes.includes(name);
    if (this.isConnected && this.wrapper) this.updateImage();
  }

  private updateImage(): void {
    const wrapper = this.wrapper;
    if (!wrapper) return;

    if (this.sourceChanged) {
      this.detachImageListeners();
      this.image = this.ownerDocument.createElement("img");
      this.image.decoding = "async";
      this.loaded = undefined;
      this.sourceChanged = false;
      wrapper.classList.add("pending");
      wrapper.replaceChildren(this.image);
    }

    const image = this.image;
    if (!image) return;
    image.addEventListener("load", this.onLoad);
    image.addEventListener("error", this.onError);

    for (const name of [...imageAttributes, "sizes"]) {
      const value = this.getAttribute(name);
      if (value !== null) image.setAttribute(name, value);
      else if (name === "alt") image.alt = "";
      else image.removeAttribute(name);
    }
    const width = Number(this.getAttribute("width"));
    const height = Number(this.getAttribute("height"));
    wrapper.style.aspectRatio = resolveAspectRatio(this.getAttribute("aspect-ratio") ?? undefined, width, height) ?? "";

    const eager = this.hasAttribute("eager") && this.getAttribute("eager") !== "false";
    image.loading = eager ? "eager" : "lazy";

    this.stopObserving?.();
    this.stopObserving = undefined;
    if (eager || this.nearViewport || image.hasAttribute("src") || image.hasAttribute("srcset")) {
      this.activateSource(image);
    } else if (this.hasAttribute("src") || this.hasAttribute("srcset")) {
      this.stopObserving = observeLazyImage(
        wrapper,
        () => {
          this.nearViewport = true;
          this.activateSource(image);
        },
        { rootMargin: this.getAttribute("root-margin") ?? "200px 0px" },
      );
    }
  }

  private activateSource(image: HTMLImageElement): void {
    for (const name of ["srcset", "src"]) {
      const value = this.getAttribute(name);
      if (value !== null && image.getAttribute(name) !== value) image.setAttribute(name, value);
    }
    if (image.complete && image.naturalWidth > 0) {
      queueMicrotask(() => this.settle(image, true));
    }
  }

  private detachImageListeners(): void {
    this.image?.removeEventListener("load", this.onLoad);
    this.image?.removeEventListener("error", this.onError);
  }

  private readonly onLoad = (event: Event): void => this.settle(event.currentTarget, true);
  private readonly onError = (event: Event): void => this.settle(event.currentTarget, false);

  private settle(target: EventTarget | null, loaded: boolean): void {
    const image = this.image;
    if (!this.isConnected || !image || target !== image || this.loaded === loaded) return;
    this.loaded = loaded;
    this.wrapper?.classList.remove("pending");
    image.classList.toggle("loaded", loaded);
    this.dispatchEvent(new CustomEvent(loaded ? "image-load" : "image-error", { bubbles: true, composed: true }));
  }
}
