import type { NativeMasonryMode, NativeMasonrySupport } from "./types.js";

export function detectNativeMasonry(): NativeMasonrySupport {
  if (typeof CSS === "undefined" || typeof CSS.supports !== "function") {
    return "none";
  }

  if (CSS.supports("display", "grid-lanes")) return "grid-lanes";
  if (CSS.supports("grid-template-rows", "masonry")) return "masonry";
  return "none";
}

export function shouldUseNativeMasonry(mode: NativeMasonryMode = "auto"): boolean {
  return mode !== "off" && detectNativeMasonry() !== "none";
}
