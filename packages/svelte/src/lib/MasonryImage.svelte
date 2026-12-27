<script lang="ts">
import { observeLazyImage } from "@blueheartsworkshop/masonry";
import { untrack } from "svelte";
import "@blueheartsworkshop/masonry/styles.css";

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
  class={['bh-masonry-image', className, { pending: settled?.source !== source }]}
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
