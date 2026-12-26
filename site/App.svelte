<script lang="ts">
import { Masonry, MasonryImage } from "@blueheartsworkshop/svelte-masonry";
import type { MasonryLayoutMetrics } from "@blueheartsworkshop/svelte-masonry/core";
import { flushSync, onMount, tick } from "svelte";
import Docs from "./Docs.svelte";
import { docs } from "./docs";
import { buildExamples, defaults, exampleTabs, highlight } from "./examples";
import { gallery, makeItems } from "./gallery";
import type { Language } from "./i18n";
import { messages } from "./i18n";
import { base, matchRoute, type Route } from "./router";

type Theme = "light" | "system" | "dark";

const github = "https://github.com/BlueHeartsWorkShop/svelte-masonry";
const themeQuery = matchMedia("(prefers-color-scheme: dark)");
const initialCount = 12;
const apiGroups = [
  {
    name: "Masonry",
    rows: [
      ["columns", null],
      ["minColumnWidth", null],
      ["gap", null],
      ["dir", null],
      ["native", "auto"],
      ["preserveScroll", "anchor"],
      ["scrollContainer", "window"],
      ["onlayout", null],
      ["onreachend", null],
      ["virtual", "false"],
      ["overscan", "300"],
      ["estimatedItemHeight", "280"],
      ["contentVisibility", "false"],
      ["intrinsicSize", null],
      ["loading", "false"],
      ["hasMore", "true"],
    ],
  },
  {
    name: "MasonryImage",
    rows: [
      ["src, alt", null],
      ["width, height, aspectRatio", null],
      ["eager", "false"],
    ],
  },
  {
    name: "@blueheartsworkshop/svelte-masonry/core",
    rows: [
      ["createMasonry(element, options?)", null],
      ["computeMasonryOffsets(heights, colCount, rowGap)", null],
      ["VirtualMasonryController", null],
    ],
  },
];

function readPreference(key: string) {
  try {
    return localStorage.getItem(`svelte-masonry:${key}`);
  } catch {
    return null;
  }
}

function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(`svelte-masonry:${key}`, value);
  } catch {
    // Preferences still apply for the current visit.
  }
}

function initialTheme(): Theme {
  const saved = readPreference("theme");
  return saved === "light" || saved === "dark" ? saved : "system";
}

let language = $state<Language>(readPreference("language") === "ko" ? "ko" : "en");
let themeChoice = $state<Theme>(initialTheme());
let systemDark = $state(themeQuery.matches);
const t = $derived(messages[language]);
const theme = $derived(themeChoice === "system" ? (systemDark ? "dark" : "light") : themeChoice);

let route = $state.raw<Route>(matchRoute(location.pathname) ?? { view: "playground" });
const home = $derived(route.view === "playground" ? "#top" : base);
const pageTitle = $derived.by(() => {
  if (route.view === "playground") return "svelte-masonry · Docs & Playground";
  const { slug } = route;
  const doc = docs.find((entry) => entry.slug === slug);
  return `${language === "ko" ? doc?.koTitle : doc?.enTitle} · svelte-masonry`;
});

let settings = $state({ ...defaults });
let items = $state(makeItems(0, initialCount));
let expanded = $state(false);
let viewport = $state<HTMLDivElement>();
let metrics = $state<MasonryLayoutMetrics>();
const columns = $derived(settings.columns === "auto" ? undefined : Number(settings.columns));

let activeTab = $state(0);
const tabButtons: HTMLButtonElement[] = [];
let copyResult = $state<{ code: string; ok: boolean }>();
const examples = $derived(buildExamples(settings));
const copyMessage = $derived(copyResult?.code === examples[activeTab] ? (copyResult.ok ? t.copied : t.copyError) : "");

function scrollToHash() {
  const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
}

function sameRoute(a: Route, b: Route) {
  return a.view === "docs" ? b.view === "docs" && a.slug === b.slug : a.view === b.view;
}

async function followLink(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link?.hasAttribute("href") || link.target || link.hasAttribute("download")) return;

  const url = new URL(link.href);
  const next = url.origin === location.origin ? matchRoute(url.pathname) : undefined;
  if (!next) return;
  const lang = link.dataset.docLang;
  if (lang === "en" || lang === "ko") language = lang;
  // In-page anchors keep the browser's own behavior.
  if (url.hash && sameRoute(route, next)) return;

  event.preventDefault();
  if (url.href !== location.href) history.pushState(null, "", url);
  route = next;
  await tick();
  document.getElementById("main-content")?.focus({ preventScroll: true });
  scrollToHash();
}

onMount(() => {
  // Render synchronously so the browser can restore the scroll position of the previous page.
  const syncRoute = () => {
    const next = matchRoute(location.pathname);
    if (next && !sameRoute(route, next)) flushSync(() => (route = next));
  };
  document.addEventListener("click", followLink);
  window.addEventListener("popstate", syncRoute);
  // Content is rendered on the client, so the browser can't honor the initial hash by itself.
  if (location.hash) scrollToHash();
  return () => {
    document.removeEventListener("click", followLink);
    window.removeEventListener("popstate", syncRoute);
  };
});

$effect(() => {
  document.title = pageTitle;
});

onMount(() => {
  const syncSystem = (event: MediaQueryListEvent) => {
    systemDark = event.matches;
  };
  themeQuery.addEventListener("change", syncSystem);
  return () => themeQuery.removeEventListener("change", syncSystem);
});

$effect(() => {
  document.documentElement.lang = language;
  savePreference("language", language);
});

$effect(() => {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.classList.toggle("light", theme === "light");
  savePreference("theme", themeChoice);
});

function appendItems() {
  items = [...items, ...makeItems(items.length, 6)];
}

function resetPlayground() {
  settings = { ...defaults };
  items = makeItems(0, initialCount);
  expanded = false;
  if (viewport) viewport.scrollTop = 0;
}

function navigateTabs(event: KeyboardEvent, index: number) {
  const last = exampleTabs.length - 1;
  const next = {
    ArrowLeft: index === 0 ? last : index - 1,
    ArrowRight: index === last ? 0 : index + 1,
    Home: 0,
    End: last,
  }[event.key];

  if (next === undefined) return;
  event.preventDefault();
  activeTab = next;
  tabButtons[next]?.focus();
}

function copyLegacy(code: string): boolean {
  const focused = document.activeElement;
  const field = document.createElement("textarea");
  field.value = code;
  field.readOnly = true;
  field.className = "clipboard-field";
  document.body.append(field);
  try {
    field.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  }
}

async function copyCode() {
  const code = examples[activeTab];
  let ok = false;
  try {
    await navigator.clipboard.writeText(code);
    ok = true;
  } catch {
    ok = copyLegacy(code);
  }
  copyResult = { code, ok };
}
</script>

{#snippet mark()}
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M3 3h8v12H3zm10 0h8v7h-8zM3 17h8v4H3zm10-5h8v9h-8z" />
  </svg>
{/snippet}

{#snippet icon(path: string)}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
{/snippet}

<a href="#main-content" class="skip-link">{t.skip}</a>

<header class="site-header" id="top">
  <div class="container header-inner">
    <a class="brand" href={home}>
      <span class="brand-mark">{@render mark()}</span>
      svelte-masonry
    </a>
    <span class="version">v0.1.0</span>

    <nav class="header-nav" aria-label={t.headerNav}>
      <a href={base} aria-current={route.view === 'playground' ? 'page' : undefined}>{t.playground}</a>
      <a href={`${base}docs/`} aria-current={route.view === 'docs' ? 'page' : undefined}>{t.docs}</a>
      <a href={`${base}storybook/?globals=theme:${theme}`}>Storybook {@render icon('M7 17 17 7M7 7h10v10')}</a>
      <a href={github}>GitHub {@render icon('M7 17 17 7M7 7h10v10')}</a>
    </nav>

    <div class="preferences">
      <div class="preference">
        {@render icon('M3 5h12M9 3v2m3 0a15 15 0 0 1-8 11m2-7a13 13 0 0 0 7 6m0 6 4-10 4 10m-7-3h6')}
        <select aria-label={t.language} bind:value={language}>
          <option value="en" lang="en">English</option>
          <option value="ko" lang="ko">한국어</option>
        </select>
      </div>
      <div class="preference">
        {@render icon('M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z')}
        <select aria-label={t.theme} bind:value={themeChoice}>
          <option value="light">{t.themes.light}</option>
          <option value="system">{t.themes.system}</option>
          <option value="dark">{t.themes.dark}</option>
        </select>
      </div>
    </div>
  </div>
</header>

<main class="container" id="main-content" tabindex="-1">
  {#if route.view === 'docs'}
    <Docs slug={route.slug} {language} {base} />
  {:else}
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-content">
      <h1 id="hero-title">{t.heroLead}<br /><em>{t.heroAccent}</em></h1>
      <p>{t.introduction}</p>
      <div class="hero-actions">
        <a class="button primary" href="#playground">{t.tryPlayground} {@render icon('M12 5v14m-6-6 6 6 6-6')}</a>
        <a class="button secondary" href="#api">{t.openApi} {@render icon('M5 12h14m-6-6 6 6-6 6')}</a>
      </div>
    </div>
    <div class="hero-graphic" aria-hidden="true">
      {#each [[0, 9], [3, 2], [4, 5]] as column}
        <div>
          {#each column as index}
            <img src={gallery[index].src} width={gallery[index].width} height={gallery[index].height} alt="" />
          {/each}
        </div>
      {/each}
    </div>
  </section>

  <section class="section" id="playground" aria-labelledby="playground-title">
    <div class="section-heading">
      <h2 id="playground-title">{t.playground}</h2>
      <p>{t.playgroundIntro}</p>
    </div>

    <div class="playground">
      <div class="controls">
        <fieldset>
          <legend>{t.layout}</legend>
          <div class="control-fields">
            <label>
              {t.columns}
              <select bind:value={settings.columns}>
                <option value="auto">{t.auto}</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
              </select>
            </label>
            <label>
              <span class="range-heading">{t.minWidth} <output aria-hidden="true">{settings.minColumnWidth}px</output></span>
              <input type="range" min="120" max="320" step="5" bind:value={settings.minColumnWidth} aria-valuetext={`${settings.minColumnWidth}px`} />
            </label>
            <label>
              <span class="range-heading">{t.gap} <output aria-hidden="true">{settings.gap}px</output></span>
              <input type="range" min="0" max="36" bind:value={settings.gap} aria-valuetext={`${settings.gap}px`} />
            </label>
            <label>
              {t.direction}
              <select bind:value={settings.dir}>
                <option value="ltr">{t.ltr}</option>
                <option value="rtl">{t.rtl}</option>
              </select>
            </label>
            <label>
              {t.native}
              <select bind:value={settings.native}>
                <option value="auto">{t.auto}</option>
                <option value="off">{t.off}</option>
              </select>
            </label>
            <label>
              {t.preserve}
              <select bind:value={settings.preserveScroll}>
                <option value="anchor">{t.anchor}</option>
                <option value="none">{t.none}</option>
              </select>
            </label>
            <label>
              {t.rendering}
              <select
                bind:value={settings.rendering}
                onchange={() => {
                  if (settings.rendering === "virtual" && items.length < 120) {
                    items = makeItems(0, 120);
                  } else if (settings.rendering !== "virtual" && items.length >= 120) {
                    items = makeItems(0, initialCount);
                    if (viewport) viewport.scrollTop = 0;
                  }
                }}
              >
                <option value="standard">{t.standard}</option>
                <option value="content-visibility">{t.contentVisibility}</option>
                <option value="virtual">{t.virtual}</option>
              </select>
            </label>
          </div>
        </fieldset>

        <fieldset class="gallery-actions">
          <legend>{t.actions}</legend>
          <button class="button secondary" type="button" aria-controls="extra-card-content" aria-expanded={expanded} onclick={() => { expanded = !expanded; }}>
            {@render icon(expanded ? 'M12 19V5m-6 6 6-6 6 6' : 'M12 5v14m-6-6 6 6 6-6')}
            {expanded ? t.collapse : t.expand}
          </button>
          <button class="button secondary" type="button" onclick={appendItems}>
            {@render icon('M12 5v14M5 12h14')} {t.append}
          </button>
          <button class="button reset" type="button" onclick={resetPlayground}>
            {@render icon('M3 11a9 9 0 1 1 2 7M3 5v6h6')} {t.reset}
          </button>
        </fieldset>
      </div>

      <div class="preview">
        <div class="preview-header">
          <h3 id="gallery-title">{t.gallery}</h3>
          <dl class="metrics" aria-live="polite" aria-atomic="true" aria-label={metrics ? undefined : t.waiting}>
            <div><dt>{t.mode}</dt><dd class="mode">{metrics?.mode ?? '–'}</dd></div>
            <div><dt>{t.columnCount}</dt><dd>{metrics?.columnCount ?? '–'}</dd></div>
            <div><dt>{t.itemCount}</dt><dd>{metrics?.itemCount ?? '–'}</dd></div>
            {#if metrics?.renderedCount !== undefined}
              <div><dt>{t.renderedCount}</dt><dd>{metrics.renderedCount}</dd></div>
            {/if}
          </dl>
        </div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to focus and scroll the gallery.) -->
        <div class="gallery-viewport" role="region" tabindex="0" aria-labelledby="gallery-title" aria-describedby="gallery-help" bind:this={viewport}>
          {#if viewport}
            <Masonry
              {items}
              key={(card) => card.id}
              {columns}
              minColumnWidth={`${settings.minColumnWidth}px`}
              gap={`${settings.gap}px`}
              dir={settings.dir}
              native={settings.native}
              preserveScroll={settings.preserveScroll}
              virtual={settings.rendering === 'virtual'}
              overscan={240}
              estimatedItemHeight={260}
              contentVisibility={settings.rendering === 'content-visibility'}
              scrollContainer={viewport}
              onlayout={(next) => {
                if (
                  next.columnCount !== metrics?.columnCount ||
                  next.itemCount !== metrics.itemCount ||
                  next.mode !== metrics.mode ||
                  next.renderedCount !== metrics.renderedCount
                ) {
                  metrics = next;
                }
              }}
            >
              {#snippet item(card)}
                <div class="art-card">
                  <figure>
                    <MasonryImage src={card.src} alt="" width={card.width} height={card.height} />
                    <figcaption>{card.title[language]}</figcaption>
                  </figure>
                  {#if card.id === 0}
                    <div class="card-expansion" id="extra-card-content" hidden={!expanded}>
                      <p>{t.expanded}</p>
                    </div>
                  {/if}
                </div>
              {/snippet}
            </Masonry>
          {/if}
        </div>
        <p id="gallery-help" class="gallery-help">{@render icon('M12 11v5m0-8h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z')} {t.galleryHelp}</p>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="examples-title">
    <div class="section-heading">
      <h2 id="examples-title">{t.examples}</h2>
      <p>{t.examplesIntro}</p>
    </div>
    <div class="examples">
      <div class="code-toolbar">
        <div class="tab-list" role="tablist" aria-label={t.tabs}>
          {#each exampleTabs as tab, index}
            <button
              type="button"
              role="tab"
              id={`example-tab-${index}`}
              aria-selected={activeTab === index}
              aria-controls={`example-panel-${index}`}
              tabindex={activeTab === index ? 0 : -1}
              bind:this={tabButtons[index]}
              onclick={() => { activeTab = index; }}
              onkeydown={(event) => navigateTabs(event, index)}
            >{tab.title}</button>
          {/each}
        </div>
        <button class="button copy" type="button" onclick={copyCode}>
          {@render icon('M9 8h10v12H9zM15 8V4H5v12h4')} {t.copy}
        </button>
      </div>

      {#each exampleTabs as tab, index}
        <div id={`example-panel-${index}`} role="tabpanel" aria-labelledby={`example-tab-${index}`} tabindex="0" hidden={activeTab !== index}>
          <div class="filename">{tab.file}</div>
          <pre><code>{#each highlight(examples[index]) as token}{#if token.kind}<span class={token.kind}>{token.value}</span>{:else}{token.value}{/if}{/each}</code></pre>
        </div>
      {/each}
    </div>
    <p class="copy-status" aria-live="polite">{copyMessage}</p>
  </section>

  <section class="section" aria-labelledby="features-title">
    <div class="section-heading"><h2 id="features-title">{t.features}</h2></div>
    <ul class="features">
      {#each t.featureItems as [title, body], index}
        <li>
          <span class="feature-icon">
            {@render icon([
              'M3 4h7v10H3zm11 0h7v5h-7zM3 18h7v2H3zm11-5h7v7h-7z',
              'M12 3v16m-4-7H4v2a8 8 0 0 0 16 0v-2h-4M10 5a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z',
              'm13 2-8 11h6l-1 9 9-12h-6l1-8Z',
              'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 8h.01'
            ][index])}
          </span>
          <h3>{title}</h3>
          <p>{body}</p>
        </li>
      {/each}
    </ul>
  </section>

  <section class="section api-section" id="api" aria-labelledby="api-title">
    <div class="section-heading">
      <h2 id="api-title">{t.api}</h2>
      <p>{t.apiIntro}</p>
      <code class="install">pnpm add @blueheartsworkshop/svelte-masonry</code>
    </div>
    {#each apiGroups as group, index}
      <div class="api-group">
        <h3 id={`api-heading-${index}`}><code>{group.name}</code></h3>
        <div class="table-wrap">
          <table aria-labelledby={`api-heading-${index}`}>
            <thead>
              <tr><th scope="col">{t.entity}</th><th scope="col">{t.defaults}</th><th scope="col">{t.description}</th></tr>
            </thead>
            <tbody>
              {#each group.rows as [name, defaultValue], row}
                <tr>
                  <th scope="row"><code>{name}</code></th>
                  <td>{#if defaultValue}<code>{defaultValue}</code>{:else}{t.unset}{/if}</td>
                  <td>{t.apiGroups[index][row]}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    {/each}
  </section>
  {/if}
</main>

<footer class="site-footer">
  <div class="container footer-inner">
    <a class="brand" href={home}>{@render mark()} svelte-masonry</a>
    <span>{t.footer}</span>
    <a href={github}>GitHub {@render icon('M7 17 17 7M7 7h10v10')}</a>
  </div>
</footer>
