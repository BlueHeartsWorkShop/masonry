<script lang="ts">
import { untrack } from "svelte";
import { observeLazyImage } from "../core/lazy-image.js";

interface Props {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  aspectRatio?: string;
  eager?: boolean;
  fetchpriority?: "high" | "low" | "auto";
  rootMargin?: string;
  sizes?: string;
  srcset?: string;
  class?: string;
  onload?: () => void;
  onerror?: () => void;
}

let {
  src,
  alt,
  width,
  height,
  aspectRatio,
  eager = false,
  fetchpriority,
  rootMargin = "200px 0px",
  sizes,
  srcset,
  class: className,
  onload,
  onerror,
}: Props = $props();

let wrapper = $state<HTMLDivElement>();
let image = $state<HTMLImageElement>();
let nearViewport = $state(false);
const source = $derived({ src, srcset, sizes });
let settled = $state.raw<{ source: typeof source; loaded: boolean }>();
const ready = $derived(eager || nearViewport);
const ratio = $derived(aspectRatio ?? (width && height ? `${width} / ${height}` : undefined));

$effect(() => {
  if (!wrapper || ready) return;
  return observeLazyImage(
    wrapper,
    () => {
      nearViewport = true;
    },
    { rootMargin },
  );
});

$effect(() => {
  // An eager image may already be cached by the time hydration attaches its handlers.
  const request = source;
  if (ready && image?.complete && image.naturalWidth > 0) {
    untrack(() => settle(request, true));
  }
});

function settle(request: typeof source, loaded: boolean): void {
  if (settled?.source === request && settled.loaded === loaded) return;
  settled = { source: request, loaded };
  if (loaded) onload?.();
  else onerror?.();
}
</script>

<div
  class={['sm-masonry-image', className, { pending: settled?.source !== source }]}
  bind:this={wrapper}
  style:aspect-ratio={ratio}
>
  {#key source}
    <img
      bind:this={image}
      src={ready ? source.src : undefined}
      srcset={ready ? source.srcset : undefined}
      sizes={source.sizes}
      {alt}
      {width}
      {height}
      {fetchpriority}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      class={{ loaded: settled?.source === source && settled.loaded }}
      onload={(event) => {
        if (event.currentTarget === image) settle(source, true);
      }}
      onerror={(event) => {
        if (event.currentTarget === image) settle(source, false);
      }}
    />
  {/key}
</div>

<style>
  .sm-masonry-image {
    overflow: hidden;
  }

  .pending {
    background: linear-gradient(100deg, #e5e7eb 20%, #f3f4f6 45%, #e5e7eb 70%) 100% / 220% 100%;
    animation: shimmer 1.5s linear infinite;
  }

  img {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
    opacity: 0;
    transition: opacity 200ms ease;
  }

  img.loaded {
    opacity: 1;
  }

  @keyframes shimmer {
    to { background-position: -100% 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    .pending { animation: none; }
    img { transition: none; }
  }
</style>
