// Renders the seed brand films (looping, muted MP4 + poster JPG). Scenes live in
// scripts/films/people.html: original motion graphics in each brand's visual
// language with stylised people walking / running / boxing (no photos, no stock).
//
//   node scripts/render-brand-films.mjs            # all films
//   node scripts/render-brand-films.mjs tyn-oyu    # one film (add --mobile or --desktop for one cut)
//
// Needs Playwright (Chromium) and ffmpeg with libx264. Output: public/media/video/
//   <film>.mp4         1920×1080 desktop cut
//   <film>-mobile.mp4  720×1280 vertical cut
//   <film>.jpg         poster (first frame = last frame, so the loop and poster match)
// These are placeholders for real campaign footage: upload new films in /admin → Homepage.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = new URL("../", import.meta.url).pathname;
const out = join(root, "public/media/video");
// film → scene page. people.html: original motion graphics with stylised people (no photos, no stock).
const FILMS = {
  "tyn-walk": "people.html", "tyn-night": "people.html", "tyn-oyu": "people.html", "tyn-partners": "people.html",
  "pa-run": "people.html", "pa-box": "people.html", "pa-sprint": "people.html", "pa-partners": "people.html",
};
const FPS = 25;
const CUTS = [
  { suffix: "", w: 1920, h: 1080, crf: 25 },
  { suffix: "-mobile", w: 720, h: 1280, crf: 26 },
];

const args = process.argv.slice(2);
const mobileOnly = args.includes("--mobile");
const desktopOnly = args.includes("--desktop");
const only = args.filter((a) => !a.startsWith("--"));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const film of Object.keys(FILMS).filter((f) => !only.length || only.includes(f))) {
  for (const cut of CUTS.filter((c) => (mobileOnly ? c.suffix : desktopOnly ? !c.suffix : true))) {
    const page = await browser.newPage({ viewport: { width: cut.w, height: cut.h }, deviceScaleFactor: 1 });
    await page.goto(`file://${join(root, "scripts/films", FILMS[film])}?film=${film}&w=${cut.w}&h=${cut.h}`);
    await page.evaluate(() => window.__ready);
    const T = await page.evaluate(() => window.__T);
    const frames = Math.round(T * FPS);
    const dir = mkdtempSync(join(tmpdir(), `film-${film}-`));
    for (let f = 0; f < frames; f++) {
      await page.evaluate(([t, i]) => window.__frame(t, i), [f / FPS, f]);
      await page.screenshot({ path: join(dir, `f${String(f).padStart(4, "0")}.jpg`), type: "jpeg", quality: 92 });
    }
    await page.close();
    const mp4 = join(out, `${film}${cut.suffix}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "f%04d.jpg"),
      "-c:v", "libx264", "-preset", "slow", "-crf", String(cut.crf), "-profile:v", "high", "-pix_fmt", "yuv420p",
      "-movflags", "+faststart", "-an", mp4]);
    if (!cut.suffix) {
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(dir, "f0000.jpg"), "-vf", "scale=1600:-2", "-q:v", "4", join(out, `${film}.jpg`)]);
    }
    rmSync(dir, { recursive: true, force: true });
    console.log(`${film}${cut.suffix}: ${frames} frames → ${mp4.replace(root, "")}`);
  }
}
await browser.close();
