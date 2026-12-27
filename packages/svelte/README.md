# @blueheartsworkshop/masonry-svelte

Responsive masonry components (`Masonry`, `MasonryImage`) for Svelte 5 powered by `@blueheartsworkshop/masonry`.

## Install

```bash
pnpm add @blueheartsworkshop/masonry-svelte
```

## Quick Start

```svelte
<script lang="ts">
  import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-svelte";
  let { items } = $props();
</script>

<Masonry {items} key={(item) => item.id} minColumnWidth="16rem" gap="1rem">
  {#snippet item(card)}
    <MasonryImage src={card.src} alt={card.alt} />
  {/snippet}
</Masonry>
```

See the [monorepo README](https://github.com/BlueHeartsWorkShop/masonry#readme) for full documentation.
