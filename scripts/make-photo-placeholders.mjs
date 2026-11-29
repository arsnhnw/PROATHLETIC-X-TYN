// Replaces every product / collection / banner photo in public/media/{tyn,pa}
// with a "Тут может быть ваша фотография" placeholder of the SAME size, format
// and path — so every reference (database, seed, banners) keeps working and
// simply shows the placeholder until a real photo is uploaded in /admin.
//
//   node scripts/make-photo-placeholders.mjs
//
// SVG files are written directly; JPG/PNG are rendered with Playwright (Chromium).
// The brand logo, partner logos and the brand films are not touched.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = new URL("../", import.meta.url).pathname;
const media = join(root, "public/media");

const LINE1 = "Тут может быть";
const LINE2 = "ваша фотография";

const THEMES = {
  tyn: { bg: "#f3ede1", panel: "#faf7f0", line: "#0e6c74", ink: "#1b2524", muted: "#6f7468", accent: "#c4953a", mark: "TYN" },
  paLight: { bg: "#e7e7e5", panel: "#efefed", line: "#0b0b0c", ink: "#0b0b0c", muted: "#5b5f66", accent: "#c6ff00", mark: "PROATHLETIC" },
  paDark: { bg: "#121214", panel: "#1b1c1f", line: "#c6ff00", ink: "#f5f5f3", muted: "#a9adb3", accent: "#c6ff00", mark: "PROATHLETIC" },
};

function svg(w, h, th) {
  const m = Math.min(w, h);
  const pad = Math.round(m * 0.05);
  const wide = w / h > 3; // thin strips: one line of text
  const fs = Math.round(wide ? h * 0.16 : Math.min(m * 0.075, w * 0.07));
  const icon = Math.round(wide ? h * 0.32 : m * 0.16);
  const cx = w / 2;
  const iconY = wide ? h / 2 - icon / 2 : h / 2 - icon - fs * 0.6;
  const iconX = wide ? w / 2 - (fs * 9.2) - icon * 0.7 : cx - icon / 2;
  const textX = wide ? iconX + icon * 1.35 : cx;
  const anchor = wide ? "start" : "middle";
  const t1y = wide ? h / 2 + fs * 0.35 : h / 2 + fs * 0.45;
  const sw = Math.max(1.5, m * 0.004);
  const cam = `<g transform="translate(${iconX} ${iconY}) scale(${icon / 48})" fill="none" stroke="${th.line}" stroke-width="${(sw * 48) / icon * 1.4}" stroke-linejoin="round">
    <path d="M6 14h8l3-5h14l3 5h8a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V16a2 2 0 0 1 2-2z"/>
    <circle cx="24" cy="26" r="8"/><circle cx="37" cy="19" r="1.2" fill="${th.line}"/></g>`;
  const text = wide
    ? `<text x="${textX}" y="${t1y}" text-anchor="${anchor}" font-family="Arial, Helvetica, sans-serif" font-size="${fs}" font-weight="700" fill="${th.ink}">${LINE1} ${LINE2}</text>`
    : `<text x="${textX}" y="${t1y}" text-anchor="${anchor}" font-family="Arial, Helvetica, sans-serif" font-size="${fs}" font-weight="700" fill="${th.ink}">${LINE1}</text>
  <text x="${textX}" y="${t1y + fs * 1.2}" text-anchor="${anchor}" font-family="Arial, Helvetica, sans-serif" font-size="${fs}" font-weight="700" fill="${th.ink}">${LINE2}</text>`;
  const markFs = Math.round(Math.max(10, m * 0.028));
  const mark = wide ? "" : `<text x="${cx}" y="${h - pad - markFs * 0.9}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${markFs}" font-weight="700" letter-spacing="${markFs * 0.3}" fill="${th.muted}">${th.mark}</text>`;
  const bar = wide ? "" : `<rect x="${cx - m * 0.06}" y="${t1y + fs * 1.2 + fs * 0.7}" width="${m * 0.12}" height="${Math.max(2, m * 0.006)}" fill="${th.accent}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${LINE1} ${LINE2}">
<!-- PHOTO PLACEHOLDER (scripts/make-photo-placeholders.mjs). Upload the real photo in /admin. -->
<rect width="${w}" height="${h}" fill="${th.bg}"/>
<rect x="${pad}" y="${pad}" width="${w - pad * 2}" height="${h - pad * 2}" fill="${th.panel}" stroke="${th.line}" stroke-opacity=".35" stroke-width="${sw}" stroke-dasharray="${sw * 6} ${sw * 4}"/>
${cam}
${text}
${bar}
${mark}
</svg>
`;
}

const svgSize = (file) => {
  const vb = readFileSync(file, "utf8").match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
  return vb ? [Math.round(+vb[1]), Math.round(+vb[2])] : [800, 1000];
};
const themeFor = (dir, w, h) => (dir === "tyn" ? THEMES.tyn : w / h > 1.4 ? THEMES.paDark : THEMES.paLight);

const raster = [];
let svgCount = 0;
for (const dir of ["tyn", "pa"]) {
  for (const f of readdirSync(join(media, dir)).sort()) {
    const file = join(media, dir, f);
    if (f.endsWith(".svg")) {
      const [w, h] = svgSize(file);
      writeFileSync(file, svg(w, h, themeFor(dir, w, h)));
      svgCount++;
    } else if (/\.(jpe?g|png)$/i.test(f)) {
      raster.push({ file, dir, type: f.toLowerCase().endsWith(".png") ? "png" : "jpeg" });
    }
  }
}

if (raster.length) {
  const { chromium } = require("playwright");
  // read sizes from the image headers via the browser
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const r of raster) {
    const b64 = readFileSync(r.file).toString("base64");
    await page.setContent(`<img id="i" src="data:image/${r.type};base64,${b64}">`);
    const [w, h] = await page.$eval("#i", async (i) => { await i.decode().catch(() => {}); return [i.naturalWidth || 960, i.naturalHeight || 1200]; });
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<html><body style="margin:0">${svg(w, h, themeFor(r.dir, w, h))}</body></html>`);
    await page.screenshot({ path: r.file, type: r.type, ...(r.type === "jpeg" ? { quality: 82 } : { omitBackground: false }), clip: { x: 0, y: 0, width: w, height: h } });
  }
  await browser.close();
}
console.log(`placeholders: ${svgCount} SVG + ${raster.length} JPG/PNG`);
