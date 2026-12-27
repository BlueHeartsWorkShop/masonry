import { observeLazyImage } from "@blueheartsworkshop/masonry";
import * as React from "react";
import "@blueheartsworkshop/masonry/styles.css";

export interface MasonryImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  aspectRatio?: string;
  eager?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  rootMargin?: string;
  sizes?: string;
  srcSet?: string;
  className?: string;
  onLoad?: () => void;
  onError?: () => void;
}

export function MasonryImage({
  src,
  alt,
  width,
  height,
  aspectRatio,
  eager = false,
  fetchPriority,
  rootMargin = "200px 0px",
  sizes,
  srcSet,
  className,
  onLoad,
  onError,
}: MasonryImageProps) {
  const wrapper = React.useRef<HTMLDivElement>(null);
  const image = React.useRef<HTMLImageElement>(null);
  const [nearViewport, setNearViewport] = React.useState(false);
  const source = React.useMemo(() => ({ src, srcSet, sizes }), [src, srcSet, sizes]);
  const lastResult = React.useRef<{ source: typeof source; loaded: boolean } | null>(null);
  const [settled, setSettled] = React.useState<typeof lastResult.current>(null);
  const ready = eager || nearViewport;
  const result = settled?.source === source ? settled : null;
  const ratio = aspectRatio ?? (width && height ? `${width} / ${height}` : undefined);

  React.useEffect(() => {
    if (wrapper.current && !ready) {
      return observeLazyImage(wrapper.current, () => setNearViewport(true), { rootMargin });
    }
  }, [ready, rootMargin]);

  const settle = React.useCallback(
    (node: HTMLImageElement, loaded: boolean) => {
      if (!ready || node !== image.current) return;
      const previous = lastResult.current;
      if (previous?.source === source && previous.loaded === loaded) return;
      const next = { source, loaded };
      lastResult.current = next;
      setSettled(next);
      if (loaded) onLoad?.();
      else onError?.();
    },
    [ready, source, onLoad, onError],
  );

  React.useEffect(() => {
    const node = image.current;
    if (node?.complete && node.naturalWidth > 0) settle(node, true);
  }, [settle]);

  // React 18 uses the lowercase HTML attribute. React 19 recognizes the JSX property.
  const priority = React.version.startsWith("18.") ? { fetchpriority: fetchPriority } : { fetchPriority };

  return (
    <div
      ref={wrapper}
      className={["bh-masonry-image", className, !result && "pending"].filter(Boolean).join(" ")}
      style={{ aspectRatio: ratio }}
    >
      <img
        key={JSON.stringify([src, srcSet, sizes])}
        ref={image}
        {...priority}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        srcSet={ready ? srcSet : undefined}
        src={ready ? src : undefined}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={result?.loaded ? "loaded" : undefined}
        onLoad={(event) => settle(event.currentTarget, true)}
        onError={(event) => settle(event.currentTarget, false)}
      />
    </div>
  );
}
