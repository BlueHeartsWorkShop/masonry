import type { Meta, StoryObj } from "@storybook/svelte-vite";
import MasonryImageStoryHost from "./MasonryImageStoryHost.svelte";

const meta = {
  title: "Components/MasonryImage",
  component: MasonryImageStoryHost,
  tags: ["autodocs"],
  args: {
    title: "Image loading",
    description:
      "The 4 / 3 frame reserves space, shows a shimmer while loading, and fades in the image. Replay loading to see the transition again.",
    aspectRatio: "4 / 3",
    eager: false,
    fetchpriority: "auto",
    rootMargin: "0px",
  },
  argTypes: {
    title: { control: false, table: { disable: true } },
    description: { control: false, table: { disable: true } },
    layout: { control: false, table: { disable: true } },
    aspectRatio: { control: "text" },
    eager: { control: "boolean" },
    fetchpriority: { control: "inline-radio", options: ["auto", "high", "low"] },
    rootMargin: { control: "text" },
  },
} satisfies Meta<typeof MasonryImageStoryHost>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const EagerLcp: Story = {
  name: "Eager LCP",
  args: {
    title: "Eager loading for a hero image",
    description: 'The image gets its source immediately with loading="eager" and fetchpriority="high".',
    eager: true,
    fetchpriority: "high",
  },
};

export const LazyGallery: Story = {
  args: {
    title: "Lazy gallery",
    description: "Scroll the gallery to load images as they enter view. The counter tracks completed image loads.",
    layout: "gallery",
  },
  parameters: { controls: { exclude: ["aspectRatio"] } },
};

export const AspectRatioVariants: Story = {
  args: {
    title: "Aspect ratio variants",
    description: "Compare square, landscape, widescreen, and portrait images at the same column width.",
    layout: "ratios",
  },
  parameters: { controls: { exclude: ["aspectRatio"] } },
};
