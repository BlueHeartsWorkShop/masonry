import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import gifenc from "gifenc";
import { PNG } from "pngjs";
import { preview } from "vite";

const { applyPalette, GIFEncoder, quantize } = gifenc;

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "docs/images");
mkdirSync(outDir, { recursive: true });

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function encodeGif(pngBuffers, delaysMs, outPath) {
  const gif = GIFEncoder();
  for (let i = 0; i < pngBuffers.length; i += 1) {
    const decoded = PNG.sync.read(pngBuffers[i]);
    const palette = quantize(decoded.data, 256);
    const index = applyPalette(decoded.data, palette);
    gif.writeFrame(index, decoded.width, decoded.height, {
      palette,
      delay: delaysMs[i],
      repeat: 0,
    });
  }
  gif.finish();
  writeFileSync(outPath, Buffer.from(gif.bytes()));
  console.log(`Captured ${outPath.replace(`${root}/`, "")} (${pngBuffers.length} frames)`);
}

function serveStaticDir(dir) {
  return new Promise((resolveServer) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || "/").split("?")[0];
      let filePath = join(dir, reqPath === "/" ? "index.html" : reqPath);
      if (existsSync(filePath) && statSync(filePath).isDirectory()) {
        filePath = join(filePath, "index.html");
      }
      if (!existsSync(filePath)) {
        res.statusCode = 404;
        res.end("Not found");
        return;
      }
      const ext = extname(filePath);
      res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
      res.end(readFileSync(filePath));
    });
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        throw new Error("Failed to bind static server address");
      }
      resolveServer({
        url: `http://127.0.0.1:${address.port}/`,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}

async function waitForMasonryImages(page) {
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll(".sm-masonry img"));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((done) => {
              img.addEventListener("load", done, { once: true });
              img.addEventListener("error", done, { once: true });
            }),
      ),
    );
  });
}

async function main() {
  const siteServer = await preview({
    configFile: join(root, "vite.site.config.ts"),
    preview: { host: "127.0.0.1", port: 0 },
  });

  const siteUrl = siteServer.resolvedUrls.local[0];
  const browser = await chromium.launch();

  try {
    // 1. HiDPI static screenshots of Playground (Light/Dark/RTL/KO) & Docs site
    const hiDpi = await browser.newContext({
      viewport: { width: 1280, height: 840 },
      deviceScaleFactor: 2,
    });
    const page = await hiDpi.newPage();

    async function capturePlayground(filename, { lang, theme, rtl = false }) {
      await page.addInitScript(
        ({ nextLang, nextTheme }) => {
          localStorage.setItem("svelte-masonry:language", nextLang);
          localStorage.setItem("svelte-masonry:theme", nextTheme);
        },
        { nextLang: lang, nextTheme: theme },
      );
      await page.goto(siteUrl, { waitUntil: "networkidle" });
      await page.waitForTimeout(350);

      if (rtl) {
        const dirSelect = page
          .locator("select")
          .filter({ has: page.locator('option[value="rtl"]') })
          .first();
        if (await dirSelect.count()) {
          await dirSelect.selectOption("rtl");
        }
        await page.waitForTimeout(300);
      }

      const playground = page
        .locator("#playground, section")
        .filter({ has: page.locator(".sm-masonry") })
        .first();
      await playground.scrollIntoViewIfNeeded();
      await waitForMasonryImages(page);
      await page.waitForTimeout(250);
      await playground.screenshot({ path: join(outDir, filename) });
      console.log(`Captured docs/images/${filename}`);
    }

    await capturePlayground("playground-light.png", { lang: "en", theme: "light" });
    await capturePlayground("playground-dark.png", { lang: "en", theme: "dark" });
    await capturePlayground("playground-rtl.png", { lang: "en", theme: "light", rtl: true });
    await capturePlayground("playground-ko-light.png", { lang: "ko", theme: "light" });
    await capturePlayground("playground-ko-dark.png", { lang: "ko", theme: "dark" });

    // Integrated Docs site screenshot (/docs/api/)
    await page.addInitScript(() => {
      localStorage.setItem("svelte-masonry:language", "en");
      localStorage.setItem("svelte-masonry:theme", "light");
    });
    await page.goto(`${siteUrl}docs/api/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(350);
    await page.screenshot({ path: join(outDir, "docs-site-light.png") });
    console.log("Captured docs/images/docs-site-light.png");
    await hiDpi.close();

    // 2. Animated GIFs (1x DPI for crisp, lightweight files)
    const gifContext = await browser.newContext({
      viewport: { width: 1120, height: 760 },
      deviceScaleFactor: 1,
    });
    const gifPage = await gifContext.newPage();
    await gifPage.addInitScript(() => {
      localStorage.setItem("svelte-masonry:language", "en");
      localStorage.setItem("svelte-masonry:theme", "light");
    });
    await gifPage.goto(siteUrl, { waitUntil: "networkidle" });
    await gifPage.waitForTimeout(350);

    const playground = gifPage
      .locator("#playground, section")
      .filter({ has: gifPage.locator(".sm-masonry") })
      .first();
    await playground.scrollIntoViewIfNeeded();
    await waitForMasonryImages(gifPage);
    await gifPage.waitForTimeout(250);

    // GIF 1: Scroll anchor preservation
    const viewportEl = playground.locator(".viewport, .gallery-viewport, [style*='overflow']").first();
    await viewportEl.evaluate((el) => {
      el.scrollTop = 240;
    });
    await gifPage.waitForTimeout(300);
    const anchorFrames = [await playground.screenshot()];

    await gifPage.getByRole("button", { name: "Expand first card" }).click();
    await gifPage.waitForTimeout(350);
    anchorFrames.push(await playground.screenshot());

    await gifPage.getByRole("button", { name: "Collapse first card" }).click();
    await gifPage.waitForTimeout(350);
    anchorFrames.push(await playground.screenshot());

    encodeGif(anchorFrames, [1000, 1300, 1000], join(outDir, "behavior-scroll-anchor.gif"));

    // GIF 2: Responsive column / RTL / append packing
    await gifPage.getByRole("button", { name: "Reset playground" }).click();
    await gifPage.waitForTimeout(300);
    const packFrames = [await playground.screenshot()];

    const columnsSelect = gifPage.getByLabel("Columns");
    await columnsSelect.selectOption("3");
    await gifPage.waitForTimeout(300);
    packFrames.push(await playground.screenshot());

    await columnsSelect.selectOption("2");
    await gifPage.waitForTimeout(300);
    packFrames.push(await playground.screenshot());

    await columnsSelect.selectOption("auto");
    const dirSelect = gifPage.getByLabel("Direction");
    await dirSelect.selectOption("rtl");
    await gifPage.waitForTimeout(300);
    packFrames.push(await playground.screenshot());

    await gifPage.getByRole("button", { name: "Reset playground" }).click();
    await gifPage.waitForTimeout(300);
    packFrames.push(await playground.screenshot());

    encodeGif(packFrames, [900, 900, 900, 1100, 900], join(outDir, "behavior-responsive-pack.gif"));
    await gifContext.close();

    // 3. Storybook 11 showcase screenshot
    const storybookDir = join(root, "storybook-static");
    if (existsSync(storybookDir)) {
      const sbServer = await serveStaticDir(storybookDir);
      const sbContext = await browser.newContext({
        viewport: { width: 1280, height: 840 },
        deviceScaleFactor: 2,
      });
      try {
        const sbPage = await sbContext.newPage();
        await sbPage.goto(`${sbServer.url}?path=/story/components-masonry--default`, {
          waitUntil: "networkidle",
        });
        await sbPage.waitForTimeout(1000);
        await sbPage.screenshot({ path: join(outDir, "storybook-showcases.png") });
        console.log("Captured docs/images/storybook-showcases.png");
      } finally {
        await sbContext.close();
        await sbServer.close();
      }
    }
  } finally {
    await browser.close();
    await siteServer.close();
  }
}

await main();
