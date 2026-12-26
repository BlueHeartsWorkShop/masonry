import type { Meta, StoryObj } from "@storybook/svelte-vite";
import MasonryStoryHost from "./MasonryStoryHost.svelte";

const meta = {
  title: "Components/Masonry",
  component: MasonryStoryHost,
  tags: ["autodocs"],
  args: {
    title: "Trail collection",
    description: "Mixed-height cards in three columns. Use Controls to change the gap, columns, or content.",
    columns: 3,
    minColumnWidth: "13rem",
    gap: "1rem",
    native: "auto",
    preserveScroll: "anchor",
    dir: "ltr",
    itemCount: 9,
    showImages: true,
    showScrollControls: false,
    enableInfiniteScroll: false,
    narrowContainer: false,
    virtual: false,
    overscan: 300,
    estimatedItemHeight: 280,
    contentVisibility: false,
  },
  argTypes: {
    title: { control: false, table: { disable: true } },
    description: { control: false, table: { disable: true } },
    compareNative: { control: false, table: { disable: true } },
    useChildren: { control: false, table: { disable: true } },
    columns: { control: { type: "number", min: 0, max: 6, step: 1 }, description: "Use 0 for fluid tracks." },
    minColumnWidth: { control: "text", description: "Minimum track width when columns is 0." },
    gap: { control: "text" },
    native: { control: "inline-radio", options: ["auto", "off"] },
    preserveScroll: { control: "inline-radio", options: ["anchor", "none"] },
    dir: { control: "inline-radio", options: ["ltr", "rtl", "auto"] },
    itemCount: { control: { type: "range", min: 1, max: 30, step: 1 } },
    showImages: { control: "boolean" },
    showScrollControls: { control: "boolean" },
    enableInfiniteScroll: { control: "boolean" },
    narrowContainer: { control: "boolean" },
    virtual: { control: "boolean" },
    overscan: { control: { type: "number", min: 0, max: 1000, step: 50 } },
    estimatedItemHeight: { control: { type: "number", min: 100, max: 600, step: 20 } },
    contentVisibility: { control: "boolean" },
  },
} satisfies Meta<typeof MasonryStoryHost>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FluidContainerQueries: Story = {
  args: {
    title: "Fluid container queries",
    description:
      "Toggle narrowContainer to resize the grid. The tracks follow minColumnWidth, and card typography and padding respond to @container masonry.",
    columns: 0,
    minColumnWidth: "14rem",
  },
};

export const ScrollPreservation: Story = {
  args: {
    title: "Scroll preservation",
    description:
      "Jump to the anchor in the inner scroll area, then expand the first card above it. Compare anchor and none in Controls.",
    columns: 2,
    itemCount: 16,
    showImages: false,
    showScrollControls: true,
    native: "off",
  },
};

export const InfiniteScroll: Story = {
  args: {
    title: "Infinite scroll",
    description: "Scroll inside the gallery. The sentinel calls onreachend and appends six cards at a time.",
    columns: 0,
    itemCount: 15,
    enableInfiniteScroll: true,
  },
};

export const RtlLayout: Story = {
  name: "RTL Layout",
  args: {
    title: "Right-to-left layout",
    description: "The first card starts on the right. Cards follow the same source order as the left-to-right story.",
    dir: "rtl",
  },
};

export const NativeProgressiveEnhancement: Story = {
  args: {
    title: "Native progressive enhancement",
    description:
      "Each badge shows the active data-masonry-mode. Auto uses native masonry when the browser supports it and otherwise uses the JavaScript engine.",
    columns: 2,
    itemCount: 6,
    compareNative: true,
  },
};

export const ChildrenSlotMode: Story = {
  args: {
    title: "Children snippet",
    description: "Supply cards directly through a Svelte children snippet. Masonry measures the direct grid children.",
    useChildren: true,
  },
};

export const VirtualizedFeed: Story = {
  args: {
    title: "DOM Virtualization",
    description:
      "Mounts only cards intersecting the scroll viewport plus overscan using absolute translate3d positioning, keeping DOM nodes constant for hundreds of items.",
    columns: 3,
    itemCount: 150,
    virtual: true,
    overscan: 250,
    estimatedItemHeight: 260,
  },
};

export const ContentVisibility: Story = {
  args: {
    title: "Lightweight content-visibility",
    description:
      "Applies CSS content-visibility: auto paired with contain-intrinsic-size so off-screen cards skip paint/layout while preserving normal document flow.",
    columns: 3,
    itemCount: 30,
    contentVisibility: true,
    estimatedItemHeight: 280,
  },
};
