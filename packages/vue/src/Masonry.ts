import {
  createMasonry,
  isSameVirtualViewportMetrics,
  type MasonryEngine,
  type MasonryLayoutMetrics,
  type NativeMasonryMode,
  observeSentinel,
  observeVirtualItemHeight,
  observeVirtualViewport,
  readVirtualViewportMetrics,
  resolveColumnGeometry,
  resolveColumnTracks,
  resolveIntrinsicSize,
  type ScrollPreserveStrategy,
  VirtualMasonryController,
  type VirtualViewportMetrics,
} from "@blueheartsworkshop/masonry";
import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  type ObjectDirective,
  onBeforeUpdate,
  type PropType,
  type Slot,
  type SlotsType,
  shallowRef,
  type VNode,
  watch,
  watchPostEffect,
  withDirectives,
} from "vue";
import "@blueheartsworkshop/masonry/styles.css";

type ItemKey = string | number;

export const Masonry = defineComponent({
  name: "BhMasonry",
  props: {
    items: Array as PropType<readonly unknown[]>,
    itemKey: Function as PropType<(item: unknown, index: number) => ItemKey>,
    columns: Number,
    minColumnWidth: String,
    gap: String,
    rowGap: String,
    columnGap: String,
    native: { type: String as PropType<NativeMasonryMode>, default: "auto" },
    preserveScroll: { type: String as PropType<ScrollPreserveStrategy>, default: "anchor" },
    scrollContainer: Object as PropType<HTMLElement | Window | null>,
    observeItemResize: { type: Boolean, default: true },
    dir: String as PropType<"ltr" | "rtl" | "auto">,
    reachEndMargin: { type: String, default: "200px 0px" },
    virtual: Boolean,
    overscan: { type: Number, default: 300 },
    estimatedItemHeight: { type: Number, default: 280 },
    contentVisibility: [Boolean, String] as PropType<boolean | "auto">,
    intrinsicSize: String,
    loading: Boolean,
    hasMore: { type: Boolean, default: true },
  },
  emits: {
    layout: (_metrics: MasonryLayoutMetrics) => true,
    reachend: () => true,
  },
  slots: Object as SlotsType<{
    item?: Slot<{ item: unknown; index: number }>;
    default?: Slot;
    sentinel?: Slot;
  }>,
  setup(props, { slots, emit, expose }) {
    const instance = getCurrentInstance();
    const hasItemSlot = shallowRef(Boolean(slots.item));
    const hasReachEnd = shallowRef(Boolean(instance?.vnode.props?.onReachend));
    onBeforeUpdate(() => {
      hasItemSlot.value = Boolean(slots.item);
      hasReachEnd.value = Boolean(instance?.vnode.props?.onReachend);
    });

    const grid = shallowRef<HTMLDivElement | null>(null);
    const sentinel = shallowRef<HTMLDivElement | null>(null);
    let engine: MasonryEngine | undefined;

    const controller = new VirtualMasonryController();
    const measureVersion = shallowRef(0);
    const viewport = shallowRef<VirtualViewportMetrics>({
      containerWidth: 960,
      rowGap: 16,
      columnGap: 16,
      minColWidth: 256,
      isRtl: false,
      viewportTop: 0,
      viewportHeight: 900,
    });
    const viewportOptions = computed(() => ({
      minColumnWidth: props.minColumnWidth,
      gap: props.gap,
      rowGap: props.rowGap,
      columnGap: props.columnGap,
      dir: props.dir,
      scrollContainer: props.scrollContainer,
    }));
    const keys = computed(() => props.items?.map((item, index) => props.itemKey?.(item, index) ?? index) ?? []);
    const isVirtual = computed(() => Boolean(props.virtual && props.items && hasItemSlot.value));
    const useContentVisibility = computed(
      () => !isVirtual.value && (props.contentVisibility === true || props.contentVisibility === "auto"),
    );
    const columnTracks = computed(() => resolveColumnTracks(props.columns));
    const virtualWindow = computed(() => {
      const { containerWidth, minColWidth, columnGap, rowGap, isRtl, viewportTop, viewportHeight } = viewport.value;
      const geometry = resolveColumnGeometry(containerWidth, props.columns, minColWidth, columnGap);
      void measureVersion.value;
      const window = controller.compute(
        keys.value,
        {
          ...geometry,
          rowGap,
          columnGap,
          estimatedItemHeight: props.estimatedItemHeight,
          overscan: props.overscan,
          rtl: isRtl,
        },
        viewportTop,
        viewportHeight,
      );
      return { ...window, columnCount: geometry.columnCount };
    });

    const measurements = new WeakMap<HTMLElement, { key: ItemKey; stop: () => void }>();
    const measureItem: ObjectDirective<HTMLElement, ItemKey> = {
      mounted(node, { value }) {
        measurements.set(node, {
          key: value,
          stop: observeVirtualItemHeight(node, value, controller, () => {
            measureVersion.value += 1;
          }),
        });
      },
      updated(node, { value }) {
        const entry = measurements.get(node);
        if (entry && Object.is(entry.key, value)) return;
        entry?.stop();
        measurements.set(node, {
          key: value,
          stop: observeVirtualItemHeight(node, value, controller, () => {
            measureVersion.value += 1;
          }),
        });
      },
      beforeUnmount(node) {
        measurements.get(node)?.stop();
        measurements.delete(node);
      },
    };

    watchPostEffect((onCleanup) => {
      const element = grid.value;
      if (!element) return;

      if (isVirtual.value) {
        void props.columns;
        onCleanup(
          observeVirtualViewport(element, viewportOptions.value, (metrics) => {
            if (!isSameVirtualViewportMetrics(viewport.value, metrics)) {
              viewport.value = metrics;
            }
          }),
        );
      } else {
        const masonry = createMasonry(element, {
          native: props.native,
          preserveScroll: props.preserveScroll,
          scrollContainer: props.scrollContainer,
          observeItemResize: props.observeItemResize,
          onLayout: (metrics) => emit("layout", metrics),
        });
        engine = masonry;
        onCleanup(() => {
          masonry.destroy();
          engine = undefined;
        });
      }
    });

    watch(keys, (activeKeys) => controller.prune(new Set(activeKeys)));

    watch(
      [
        keys,
        columnTracks,
        viewportOptions,
        useContentVisibility,
        () => props.intrinsicSize,
        () => props.estimatedItemHeight,
      ],
      () => engine?.scheduleLayout(),
      { flush: "post" },
    );

    watch(
      () => (grid.value && isVirtual.value ? virtualWindow.value : undefined),
      (window) => {
        if (!window) return;
        emit("layout", {
          columnCount: window.columnCount,
          itemCount: keys.value.length,
          mode: "virtual",
          renderedCount: window.items.length,
          totalHeight: window.totalHeight,
        });
      },
      { flush: "post" },
    );

    watch(
      [
        sentinel,
        hasReachEnd,
        () => props.scrollContainer,
        () => props.reachEndMargin,
        () => props.hasMore,
        () => props.loading,
        () => props.items?.length,
      ],
      ([element, listen, scrollContainer, rootMargin, hasMore, loading], _, onCleanup) => {
        if (element && listen) {
          onCleanup(
            observeSentinel(element, { scrollContainer, rootMargin, hasMore, loading }, () => emit("reachend")),
          );
        }
      },
      { flush: "post" },
    );

    function relayout(): void {
      if (isVirtual.value && grid.value) {
        const metrics = readVirtualViewportMetrics(grid.value, viewportOptions.value, viewport.value.containerWidth);
        if (metrics) viewport.value = metrics;
        measureVersion.value += 1;
      } else {
        engine?.refresh();
      }
    }
    expose({ relayout });

    return () => {
      const { items } = props;
      const itemSlot = slots.item;
      const window = isVirtual.value ? virtualWindow.value : undefined;
      let children: VNode[] | undefined;
      if (items && itemSlot) {
        children = window
          ? window.items.map(({ index, width, left, top }) => {
              const key = keys.value[index];
              return withDirectives(
                h(
                  "div",
                  {
                    key,
                    class: "bh-masonry-item",
                    "data-masonry-index": index,
                    style: { width: `${width}px`, transform: `translate3d(${left}px, ${top}px, 0)` },
                  },
                  itemSlot({ item: items[index], index }),
                ),
                [[measureItem, key]],
              );
            })
          : items.map((item, index) =>
              h("div", { key: keys.value[index], class: "bh-masonry-item" }, itemSlot({ item, index })),
            );
      } else {
        children = slots.default?.();
      }

      return h("div", { class: "bh-masonry-wrapper", dir: props.dir }, [
        h(
          "div",
          {
            key: window ? "virtual" : "grid",
            ref: grid,
            class: "bh-masonry",
            "data-masonry-mode": window ? "virtual" : undefined,
            "data-masonry-native": !window && props.native !== "off" ? "true" : undefined,
            "data-masonry-content-visibility": useContentVisibility.value ? "auto" : undefined,
            style: {
              blockSize: window ? `${window.totalHeight}px` : undefined,
              "--masonry-columns": columnTracks.value,
              "--masonry-min-col-width": props.minColumnWidth,
              "--masonry-gap": props.gap,
              "--masonry-row-gap": props.rowGap,
              "--masonry-col-gap": props.columnGap,
              "--masonry-intrinsic-size": resolveIntrinsicSize(
                useContentVisibility.value,
                props.intrinsicSize,
                props.estimatedItemHeight,
              ),
            },
          },
          children,
        ),
        slots.sentinel || hasReachEnd.value
          ? h(
              "div",
              { ref: sentinel, class: "bh-masonry-sentinel", "aria-busy": props.loading ? "true" : undefined },
              slots.sentinel?.(),
            )
          : null,
      ]);
    };
  },
});
