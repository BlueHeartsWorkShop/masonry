<script lang="ts">
import { Masonry, MasonryImage } from "@blueheartsworkshop/masonry-svelte";

const heights = [220, 305, 165, 275, 195, 335, 235, 170];
const colors = ["#326c68", "#575b97", "#a95741", "#316486"];

function createCards(start: number, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const id = start + index;
    const color = colors[id % colors.length];
    const artwork = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270"><path fill="${color}" d="M0 0h480v270H0z"/><circle cx="350" cy="75" r="42" fill="#f3c88f"/><path fill="#ffffff" fill-opacity=".25" d="m0 240 135-140 95 95 70-70 180 145H0z"/></svg>`;
    return {
      id,
      height: heights[id % heights.length],
      image: id % 4 === 2 ? `data:image/svg+xml,${encodeURIComponent(artwork)}` : undefined,
    };
  });
}

let cards = $state(createCards(0, 24));
let columns = $state<number | undefined>(3);
let compact = $state(false);
let rtl = $state(false);
let useNative = $state(false);
let virtual = $state(false);
let contentVisibility = $state(false);
let expanded = $state(false);

function appendCards(): void {
  cards = [...cards, ...createCards(cards.length, 9)];
}

function loadLargeFeed(): void {
  cards = createCards(0, 120);
}
</script>

<main>
  <header>
    <h1>Svelte Masonry</h1>
    <div class="controls">
      <label>
        Columns
        <select bind:value={columns}>
          <option value={undefined}>Auto</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
          <option value={4}>4</option>
        </select>
      </label>
      <label><input type="checkbox" bind:checked={compact} /> Narrow container</label>
      <label><input type="checkbox" bind:checked={rtl} /> RTL</label>
      <label><input type="checkbox" bind:checked={useNative} /> Native when supported</label>
      <label><input type="checkbox" bind:checked={virtual} /> Virtual mode</label>
      <label><input type="checkbox" bind:checked={contentVisibility} /> Content visibility</label>
      <button onclick={() => { expanded = !expanded; }}>
        {expanded ? 'Collapse' : 'Expand'} top card
      </button>
      <button onclick={appendCards}>Append items</button>
      <button onclick={loadLargeFeed}>Load 120 items</button>
    </div>
  </header>

  <section class={{ compact }} aria-label="Masonry cards">
    <Masonry
      items={cards}
      key={(card) => card.id}
      {columns}
      minColumnWidth="13rem"
      gap="16px"
      native={useNative ? 'auto' : 'off'}
      {virtual}
      overscan={200}
      estimatedItemHeight={240}
      {contentVisibility}
      dir={rtl ? 'rtl' : 'ltr'}
    >
      {#snippet item(card)}
        <article style:min-block-size={`${card.height + (card.id === 0 && expanded ? 180 : 0)}px`}>
          {#if card.image}
            <MasonryImage src={card.image} alt="Abstract mountain landscape" width={480} height={270} />
          {/if}
          <h2>Card {card.id + 1}</h2>
        </article>
      {/snippet}
    </Masonry>
  </section>
</main>

<style>
  :global(body) {
    margin: 0;
    color: #263239;
    background: #eef1f0;
    font: 1rem/1.5 system-ui, sans-serif;
  }

  main {
    max-inline-size: 72rem;
    margin-inline: auto;
    padding-inline: clamp(1rem, 4vw, 3rem);
    padding-block-end: 3rem;
  }

  header {
    position: sticky;
    inset-block-start: 0;
    z-index: 1;
    padding-block: 1rem;
    background: #eef1f0;
    overflow-anchor: none;
  }

  h1 {
    margin-block: 0 0.75rem;
    font-size: 1.75rem;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1rem;
  }

  button, select {
    padding: 0.25rem 0.5rem;
    font: inherit;
  }

  section.compact {
    max-inline-size: 34rem;
  }

  article {
    box-sizing: border-box;
    overflow: hidden;
    border: 1px solid #d0dbd7;
    border-radius: 0.75rem;
    background: white;
  }

  h2 {
    margin: 1rem;
    font-size: 1.125rem;
  }
</style>
