import { observeLazyImage } from "@blueheartsworkshop/masonry";
import { computed, defineComponent, h, type PropType, shallowRef, watch, watchPostEffect } from "vue";
import "@blueheartsworkshop/masonry/styles.css";

export const MasonryImage = defineComponent({
  name: "BhMasonryImage",
  props: {
    src: { type: String, required: true },
    alt: { type: String, required: true },
    width: Number,
    height: Number,
    aspectRatio: String,
    eager: Boolean,
    fetchpriority: String as PropType<"high" | "low" | "auto">,
    rootMargin: { type: String, default: "200px 0px" },
    sizes: String,
    srcset: String,
  },
  emits: ["load", "error"],
  setup(props, { emit }) {
    const wrapper = shallowRef<HTMLDivElement | null>(null);
    const image = shallowRef<HTMLImageElement | null>(null);
    const nearViewport = shallowRef(false);
    const ready = computed(() => props.eager || nearViewport.value);
    const source = computed(() => ({ key: Symbol(), src: props.src, srcset: props.srcset, sizes: props.sizes }));
    const settled = shallowRef<{ source: typeof source.value; loaded: boolean }>();

    function settle(request: typeof source.value, loaded: boolean): void {
      if (settled.value?.source === request && settled.value.loaded === loaded) return;
      settled.value = { source: request, loaded };
      emit(loaded ? "load" : "error");
    }

    watchPostEffect((onCleanup) => {
      if (wrapper.value && !ready.value) {
        onCleanup(
          observeLazyImage(
            wrapper.value,
            () => {
              nearViewport.value = true;
            },
            { rootMargin: props.rootMargin },
          ),
        );
      }
    });

    // A cached eager image can finish loading before hydration attaches its handlers.
    watch(
      [ready, image, source],
      ([canLoad, node, request]) => {
        if (canLoad && node?.complete && node.naturalWidth > 0) settle(request, true);
      },
      { flush: "post" },
    );

    return () => {
      const request = source.value;
      const current = settled.value?.source === request ? settled.value : undefined;
      const { alt, width, height, eager, fetchpriority, aspectRatio } = props;
      const ratio = aspectRatio ?? (width && height ? `${width} / ${height}` : undefined);
      return h(
        "div",
        { ref: wrapper, class: ["bh-masonry-image", { pending: !current }], style: { aspectRatio: ratio } },
        [
          h("img", {
            key: request.key,
            ref: image,
            src: ready.value ? request.src : undefined,
            srcset: ready.value ? request.srcset : undefined,
            sizes: request.sizes,
            alt,
            width,
            height,
            fetchpriority,
            loading: eager ? "eager" : "lazy",
            decoding: "async",
            class: { loaded: current?.loaded },
            onLoad: (event: Event) => {
              if (event.currentTarget === image.value) settle(request, true);
            },
            onError: (event: Event) => {
              if (event.currentTarget === image.value) settle(request, false);
            },
          }),
        ],
      );
    };
  },
});
