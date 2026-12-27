import { existsSync } from "node:fs";
import { performance } from "node:perf_hooks";

const entry = new URL("../packages/core/dist/index.js", import.meta.url);
if (!existsSync(entry)) {
  console.error("packages/core/dist/index.js is missing. Run `pnpm build` first.");
  process.exit(1);
}
const { computeMasonryOffsets } = await import(entry.href);

const itemCounts = [100, 1000, 10000];
const columnCounts = [2, 4, 6];
const rowGap = 16;
const warmup = 200;
const samples = 500;
// Each sample repeats the call so that short runs stay well above the timer resolution.
const itemsPerSample = 100_000;

// mulberry32: a small seeded generator, so every run measures the same heights.
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function percentile(sorted, ratio) {
  return sorted[Math.max(0, Math.ceil(sorted.length * ratio) - 1)];
}

let sink = 0;

function measure(heights, columns) {
  const batch = Math.max(1, Math.round(itemsPerSample / heights.length));
  const run = () => {
    const start = performance.now();
    for (let call = 0; call < batch; call++) {
      const offsets = computeMasonryOffsets(heights, columns, rowGap);
      sink += offsets[offsets.length - 1];
    }
    return (performance.now() - start) / batch;
  };

  for (let index = 0; index < warmup; index++) run();
  const times = Array.from({ length: samples }, run).sort((a, b) => a - b);
  const median = percentile(times, 0.5);
  return { median, p95: percentile(times, 0.95), ops: 1000 / median };
}

console.log(`Node ${process.version} · ${process.platform} ${process.arch}\n`);
console.log("| Items | Columns | Median (ms) | p95 (ms) | Ops/sec |");
console.log("| ----: | ------: | ----------: | -------: | ------: |");

for (const count of itemCounts) {
  const next = random(count);
  const heights = Array.from({ length: count }, () => 120 + Math.floor(next() * 301));
  for (const columns of columnCounts) {
    const { median, p95, ops } = measure(heights, columns);
    console.log(
      `| ${count} | ${columns} | ${median.toFixed(4)} | ${p95.toFixed(4)} | ${Math.round(ops).toLocaleString("en-US")} |`,
    );
  }
}

// Reading the results keeps the engine from discarding the measured calls.
if (!Number.isFinite(sink)) process.exitCode = 1;
