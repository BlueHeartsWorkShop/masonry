import type { LazyImageOptions } from "./types.js";

interface ObserverPool {
  observer: IntersectionObserver;
  targets: Map<Element, Set<() => void>>;
}

const viewportPools = new Map<string, ObserverPool>();
const rootedPools = new WeakMap<Element | Document, Map<string, ObserverPool>>();

export function observeLazyImage(el: Element, onEnter: () => void, options: LazyImageOptions = {}): () => void {
  if (typeof IntersectionObserver === "undefined") {
    onEnter();
    return () => {};
  }

  const root = options.root ?? null;
  const rootMargin = options.rootMargin ?? "0px";
  const thresholds = Array.isArray(options.threshold) ? options.threshold : [options.threshold ?? 0];
  const threshold = [...new Set(thresholds)].sort((a, b) => a - b);
  const key = JSON.stringify([rootMargin.trim().replace(/\s+/g, " "), threshold]);

  let pools = root ? rootedPools.get(root) : viewportPools;
  if (!pools) {
    pools = new Map();
    if (root) rootedPools.set(root, pools);
  }

  let pool = pools.get(key);
  if (!pool) {
    const targets: ObserverPool["targets"] = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const callbacks = targets.get(entry.target);
          if (!entry.isIntersecting || !callbacks) continue;
          for (const callback of [...callbacks]) {
            if (callbacks.has(callback)) callback();
          }
        }
      },
      { root, rootMargin, threshold },
    );
    pool = { observer, targets };
    pools.set(key, pool);
  }

  const { observer, targets } = pool;
  const poolMap = pools;
  let callbacks = targets.get(el);
  if (!callbacks) {
    callbacks = new Set();
    targets.set(el, callbacks);
    observer.observe(el);
  }

  function enter(): void {
    cleanup();
    onEnter();
  }

  function cleanup(): void {
    const current = targets.get(el);
    if (!current?.delete(enter)) return;
    if (current.size === 0) {
      targets.delete(el);
      observer.unobserve(el);
    }
    if (targets.size === 0) {
      observer.disconnect();
      poolMap.delete(key);
    }
  }

  callbacks.add(enter);
  return cleanup;
}
