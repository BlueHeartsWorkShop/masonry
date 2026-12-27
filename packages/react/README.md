# @blueheartsworkshop/masonry-react

Responsive masonry components (`Masonry`, `MasonryImage`) for React 18/19 powered by `@blueheartsworkshop/masonry`.

## Install

```bash
pnpm add @blueheartsworkshop/masonry-react
```

## Quick Start

```tsx
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-react";

export function Gallery({ items }: { items: { id: string; src: string; alt: string }[] }) {
  return (
    <Masonry
      items={items}
      getKey={(item) => item.id}
      minColumnWidth="16rem"
      gap="1rem"
      renderItem={(item) => <MasonryImage src={item.src} alt={item.alt} />}
    />
  );
}
```

See the [monorepo README](https://github.com/BlueHeartsWorkShop/masonry#readme) for full documentation.
