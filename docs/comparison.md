# Comparison

[한국어](./comparison.ko.md) · [← README](../README.md)

There are several ways to lay out cards of different heights. This page compares `@blueheartsworkshop/masonry` (the multi-framework suite for React, Vue 3, Svelte 5, Web Components, and vanilla JavaScript) with the common alternatives.

## At a glance

| Approach                     | JavaScript               | Where cards go                      | Cards stay in normal flow | Browser support   |
| ---------------------------- | ------------------------ | ----------------------------------- | ------------------------- | ----------------- |
| This library, JS mode        | Measures and sets margin | Item `i` goes to column `i % count` | Yes                       | CSS Grid browsers |
| CSS multi-column             | None                     | Down one column, then the next      | Yes                       | Widely supported  |
| JS absolute positioning      | Measures and positions   | Usually the shortest column         | No                        | Widely supported  |
| Native `display: grid-lanes` | None                     | Chosen by the browser               | Yes                       | Limited           |
| Standard CSS Grid            | None                     | Row by row                          | Yes                       | Widely supported  |

## CSS multi-column

`column-count` or `columns` packs cards without any script. Content fills one column from top to bottom before moving to the next, so reading across the page doesn't follow source order, and appending items can move existing cards to another column.

Choose it for static content where reading order across columns doesn't matter.

## JS absolute positioning

A script measures every card and positions it, usually in the currently shortest column. Columns tend to be better balanced than with this library. Cards leave normal flow, so the script also has to manage the container height and reposition cards after every size change.

Choose it when balanced column heights matter more than keeping a plain Grid layout.

## Native grid-lanes

`display: grid-lanes` lets the browser pack items itself. Browser support is still limited, so it needs a fallback. With `native="auto"`, this library uses native masonry where available and its JavaScript engine elsewhere. See [layout behavior](./behavior.md).

Native placement can differ from JS mode, so the same data may be arranged differently across browsers. Set `native="off"` when you need the same column assignment everywhere.

## Standard CSS Grid

Grid rows share one height, which leaves space under the shorter cards in a row. Choose it when cards have equal heights or aligned rows are what you want.

## When to choose this library

It keeps CSS Grid and DOM order, and pulls each card up with a zero or negative `margin-block-start`. In JS mode it can also preserve the visible scroll position while repacking.

The trade-off is fixed column assignment: in JS mode, a card always stays in column `i % count`. If one column receives several tall cards, the columns can end unevenly. The opt-in `virtual` mode differs: it positions cards absolutely in the shortest column and does not use `preserveScroll`. See [rendering performance](./performance.md) for measurement costs and the [troubleshooting manual](./troubleshooting.md) for mode selection.
