import type { Preview } from "@storybook/svelte-vite";
import "@blueheartsworkshop/svelte-masonry/styles.css";
import "./theme.css";

function readTheme(url: URL): "light" | "dark" | undefined {
  const direct = url.searchParams.get("theme");
  if (direct === "light" || direct === "dark") return direct;

  const globals = url.searchParams.get("globals")?.split(";");
  if (globals?.includes("theme:dark")) return "dark";
  if (globals?.includes("theme:light")) return "light";
}

function initialTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  const url = new URL(window.location.href);
  const referrer = document.referrer ? new URL(document.referrer) : undefined;
  // The manager forwards globals to the preview, but a direct theme query stays on the manager URL.
  const managerTheme =
    referrer?.origin === url.origin && !referrer.pathname.endsWith("/iframe.html") ? readTheme(referrer) : undefined;
  return readTheme(url) ?? managerTheme ?? "light";
}

function applyTheme(theme: unknown) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

const theme = initialTheme();
if (typeof document !== "undefined") applyTheme(theme);

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Color scheme",
      toolbar: {
        title: "Theme",
        icon: "circlehollow",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme },
  decorators: [
    (story, { globals }) => {
      applyTheme(globals.theme ?? theme);
      return story();
    },
  ],
  parameters: {
    layout: "padded",
    controls: { expanded: true },
  },
};

export default preview;
