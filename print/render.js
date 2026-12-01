// Renders print/flyer-fitlife.html to print files in print/out/.
// Run from the repo root:  node print/render.js   (needs Playwright with Chromium)
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const src = "file://" + path.resolve(__dirname, "flyer-fitlife.html");
const out = path.resolve(__dirname, "out");
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  async function open(query, scale) {
    const page = await browser.newPage({ viewport: { width: 820, height: 1160 }, deviceScaleFactor: scale || 1 });
    await page.goto(src + (query || ""), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    return page;
  }
  // A4 for print shops: 216 x 303 mm (3 mm bleed each side)
  let p = await open("?bleed=1");
  await p.pdf({ path: path.join(out, "KULU-FitLife-flyer-A4-print-shop-3mm-bleed.pdf"), preferCSSPageSize: true, printBackground: true });
  await p.close();
  // A4 trimmed, for office printers
  p = await open("");
  await p.pdf({ path: path.join(out, "KULU-FitLife-flyer-A4.pdf"), preferCSSPageSize: true, printBackground: true });
  await p.close();
  // A5 handout: the same A4 design scaled down to 148 x 210 mm
  p = await open("?a5=1");
  await p.pdf({ path: path.join(out, "KULU-FitLife-flyer-A5.pdf"), preferCSSPageSize: true, printBackground: true });
  await p.close();
  // PNG preview for WhatsApp and socials
  p = await open("", 2);
  await p.locator(".flyer").screenshot({ path: path.join(out, "KULU-FitLife-flyer-preview.png") });
  await p.close();
  await browser.close();
  console.log("done:", fs.readdirSync(out).join(", "));
})();
