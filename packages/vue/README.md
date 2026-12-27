# @blueheartsworkshop/masonry-vue

Responsive masonry components (`Masonry`, `MasonryImage`) for Vue 3.5+ powered by `@blueheartsworkshop/masonry`.

## Install

```bash
pnpm add @blueheartsworkshop/masonry-vue
```

## Quick Start

```vue
<script setup lang="ts">
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-vue";

defineProps<{ items: { id: string; src: string; alt: string }[] }>();
</script>

<template>
  <Masonry :items="items" :item-key="(item) => item.id" min-column-width="16rem" gap="1rem">
    <template #item="{ item }">
      <MasonryImage :src="item.src" :alt="item.alt" />
    </template>
  </Masonry>
</template>
```

See the [monorepo README](https://github.com/BlueHeartsWorkShop/masonry#readme) for full documentation.
