export interface Snapshot {
  anchor: HTMLElement | null;
  beforeTop: number;
  scrollTop: number;
}

type VerticalRect = Pick<DOMRectReadOnly, "top" | "bottom">;

export class ScrollPreserver {
  readonly scrollContainer: HTMLElement | Window | null;

  constructor(container?: HTMLElement | Window | null) {
    this.scrollContainer = container ?? (typeof window === "undefined" ? null : window);
  }

  capture(items: readonly HTMLElement[], rects?: readonly VerticalRect[]): Snapshot {
    const { top, bottom, scrollTop } = this.readViewport();
    let anchor: HTMLElement | null = null;
    let beforeTop = 0;
    let nearestBelow = Infinity;

    for (const [index, item] of items.entries()) {
      const rect = rects?.[index] ?? item.getBoundingClientRect();
      if (rect.bottom <= top || rect.top > bottom) continue;

      if (rect.top <= top) {
        return { anchor: item, beforeTop: rect.top - top, scrollTop };
      }

      const distance = rect.top - top;
      if (distance < nearestBelow) {
        anchor = item;
        beforeTop = distance;
        nearestBelow = distance;
      }
    }

    return { anchor, beforeTop, scrollTop };
  }

  restore({ anchor, beforeTop, scrollTop }: Snapshot): number {
    const container = this.scrollContainer;
    if (!container || scrollTop <= 1 || !anchor?.isConnected) return 0;

    const afterTop = anchor.getBoundingClientRect().top - this.readViewport().top;
    const delta = afterTop - beforeTop;
    if (Math.abs(delta) <= 0.5) return 0;

    if ("scrollY" in container) container.scrollBy(0, delta);
    else container.scrollTop += delta;
    return delta;
  }

  private readViewport(): { top: number; bottom: number; scrollTop: number } {
    const container = this.scrollContainer;
    if (!container) return { top: 0, bottom: 0, scrollTop: 0 };
    if ("scrollY" in container) {
      return { top: 0, bottom: container.innerHeight, scrollTop: container.scrollY };
    }

    const top = container.getBoundingClientRect().top + container.clientTop;
    return { top, bottom: top + container.clientHeight, scrollTop: container.scrollTop };
  }
}
