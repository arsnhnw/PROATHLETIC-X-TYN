// Generates SEED product images (technical garment flats) as SVG files.
// PROATHLETIC has no photography yet and TYN needs a few non-tee pieces, so the
// demo catalog uses these flats. Replace them with real photos from /admin.
//
//   node scripts/generate-product-art.mjs
//
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { products } from "./seed-source.mjs";

const SEED_ART = products.filter((p) => p.art).map((p) => ({ brand: p.brand, slug: p.slug, kind: p.art.kind, accent: p.art.accent, print: p.art.print, colors: p.art.colors }));

const ROOT = new URL("../public/media/", import.meta.url).pathname;

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex).map((c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt))));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}
function isDark(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

// ---- Garment silhouettes (800 x 1000 canvas) --------------------------------
const SHAPES = {
  tee: {
    body: "M300 190 Q400 240 500 190 L612 214 L724 330 L652 404 L592 352 L592 832 Q400 850 208 832 L208 352 L148 404 L76 330 L188 214 Z",
    trims: (c) => `<path d="M300 190 Q400 262 500 190 Q400 238 300 190 Z" fill="${shade(c, -0.25)}"/>
      <path d="M300 190 Q400 250 500 190" fill="none" stroke="${shade(c, -0.35)}" stroke-width="3"/>`,
    seams: "M222 206 L210 352 M578 206 L590 352 M84 338 L154 394 M716 338 L646 394 M212 806 Q400 824 588 806",
    chest: [515, 300],
    back: [400, 380],
  },
  longsleeve: {
    body: "M300 190 Q400 240 500 190 L612 214 L700 330 L742 780 L676 796 L604 420 L596 832 Q400 850 204 832 L196 420 L124 796 L58 780 L100 330 L188 214 Z",
    trims: (c) => `<path d="M300 190 Q400 262 500 190 Q400 238 300 190 Z" fill="${shade(c, -0.25)}"/>
      <path d="M58 780 L124 796 L118 830 L54 816 Z M742 780 L676 796 L682 830 L746 816 Z" fill="${shade(c, -0.2)}"/>`,
    seams: "M222 206 L200 420 M578 206 L600 420 M206 806 Q400 824 594 806",
    chest: [515, 300],
    back: [400, 380],
  },
  tank: {
    body: "M290 170 Q400 262 510 170 L560 174 Q566 300 622 360 L622 842 Q400 860 178 842 L178 360 Q234 300 240 174 Z",
    trims: (c) => `<path d="M290 170 Q400 262 510 170 L510 182 Q400 276 290 182 Z" fill="${shade(c, -0.22)}"/>`,
    seams: "M180 816 Q400 834 620 816 M248 180 Q244 300 190 356 M552 180 Q556 300 610 356",
    chest: [400, 380],
    back: [400, 420],
  },
  hoodie: {
    body: "M285 200 L190 225 L110 330 L66 790 L138 806 L200 430 L204 840 Q400 858 596 840 L600 430 L662 806 L734 790 L690 330 L610 225 L515 200 Z",
    trims: (c) => `<path d="M285 205 Q276 86 400 74 Q524 86 515 205 Q470 262 400 268 Q330 262 285 205 Z" fill="${shade(c, 0.04)}"/>
      <path d="M318 206 Q326 120 400 112 Q474 120 482 206 Q442 242 400 246 Q358 242 318 206 Z" fill="${shade(c, -0.38)}"/>
      <path d="M372 244 L366 392 M428 244 L434 392" stroke="${shade(c, 0.3)}" stroke-width="7" stroke-linecap="round"/>
      <path d="M204 800 Q400 818 596 800 L596 842 Q400 860 204 842 Z M66 790 L138 806 L134 846 L60 830 Z M734 790 L662 806 L666 846 L740 830 Z" fill="${shade(c, -0.18)}"/>
      <path d="M276 630 L524 630 L566 770 L234 770 Z" fill="none" stroke="${shade(c, -0.3)}" stroke-width="3"/>`,
    seams: "M228 216 L200 430 M572 216 L600 430",
    chest: [400, 360],
    back: [400, 420],
  },
  jacket: {
    body: "M300 180 L190 225 L110 330 L66 790 L138 806 L200 430 L204 840 Q400 858 596 840 L600 430 L662 806 L734 790 L690 330 L610 225 L500 180 Z",
    trims: (c) => `<path d="M300 180 Q400 210 500 180 L500 128 Q400 150 300 128 Z" fill="${shade(c, -0.15)}"/>
      <path d="M400 150 L400 842" stroke="${shade(c, -0.45)}" stroke-width="6"/>
      <rect x="392" y="196" width="16" height="34" rx="3" fill="${shade(c, 0.35)}"/>
      <path d="M250 560 L330 540 M550 560 L470 540" stroke="${shade(c, -0.35)}" stroke-width="4" stroke-linecap="round"/>
      <path d="M204 800 Q400 818 596 800 L596 842 Q400 860 204 842 Z" fill="${shade(c, -0.2)}"/>`,
    seams: "M228 216 L200 430 M572 216 L600 430 M66 790 L138 806 M734 790 L662 806",
    chest: [520, 300],
    back: [400, 420],
  },
  crewneck: {
    body: "M300 196 Q400 240 500 196 L612 222 L690 330 L734 790 L662 806 L600 430 L596 840 Q400 858 204 840 L200 430 L138 806 L66 790 L110 330 L188 222 Z",
    trims: (c) => `<path d="M300 196 Q400 268 500 196 Q400 240 300 196 Z" fill="${shade(c, -0.22)}"/>
      <path d="M204 800 Q400 818 596 800 L596 842 Q400 860 204 842 Z M66 790 L138 806 L134 846 L60 830 Z M734 790 L662 806 L666 846 L740 830 Z" fill="${shade(c, -0.18)}"/>`,
    seams: "M228 214 L200 430 M572 214 L600 430",
    chest: [400, 380],
    back: [400, 420],
  },
  shorts: {
    body: "M198 240 L602 240 L648 712 L432 732 L400 430 L368 732 L152 712 Z",
    trims: (c) => `<path d="M198 240 L602 240 L606 300 L194 300 Z" fill="${shade(c, -0.2)}"/>
      <path d="M380 300 L372 360 M420 300 L428 360" stroke="${shade(c, 0.4)}" stroke-width="6" stroke-linecap="round"/>`,
    seams: "M170 690 L640 690 M400 300 L400 430",
    chest: [540, 640],
    back: [400, 420],
  },
  joggers: {
    body: "M232 140 L568 140 L604 860 L452 868 L405 372 L395 372 L348 868 L196 860 Z",
    trims: (c) => `<path d="M232 140 L568 140 L572 206 L228 206 Z M196 860 L348 868 L346 912 L194 904 Z M604 860 L452 868 L454 912 L606 904 Z" fill="${shade(c, -0.2)}"/>
      <path d="M384 206 L376 270 M416 206 L424 270" stroke="${shade(c, 0.4)}" stroke-width="6" stroke-linecap="round"/>`,
    seams: "M400 206 L400 372 M240 260 Q280 330 250 400 M560 260 Q520 330 550 400",
    chest: [270, 300],
    back: [400, 420],
  },
  widepants: {
    body: "M236 140 L564 140 L640 900 L452 906 L405 372 L395 372 L348 906 L160 900 Z",
    trims: (c) => `<path d="M236 140 L564 140 L568 200 L232 200 Z" fill="${shade(c, -0.2)}"/>
      <rect x="250" y="280" width="90" height="96" fill="none" stroke="${shade(c, -0.3)}" stroke-width="3"/>`,
    seams: "M400 200 L400 372 M196 520 L380 520 M420 520 L604 520 M166 870 L346 876 M454 876 L634 870",
    chest: [600, 260],
    back: [400, 420],
  },
  leggings: {
    body: "M262 140 L538 140 L562 420 L522 900 L440 904 L405 380 L395 380 L360 904 L278 900 L238 420 Z",
    trims: (c) => `<path d="M262 140 L538 140 L544 214 L256 214 Z" fill="${shade(c, -0.18)}"/>`,
    seams: "M300 214 Q330 560 318 900 M500 214 Q470 560 482 900",
    chest: [460, 820],
    back: [400, 300],
  },
  bra: {
    body: "M226 340 Q258 252 300 196 L332 196 Q362 300 400 312 Q438 300 468 196 L500 196 Q542 252 574 340 L582 530 Q400 556 218 530 Z",
    trims: (c) => `<path d="M220 470 Q400 494 580 470 L582 530 Q400 556 218 530 Z" fill="${shade(c, -0.22)}"/>`,
    seams: "M300 196 Q360 330 400 330 Q440 330 500 196",
    chest: [400, 508],
    back: [400, 420],
  },
  cap: {
    body: "M210 560 Q214 270 400 252 Q586 270 590 560 Z",
    trims: (c) => `<path d="M180 560 Q400 520 640 560 Q720 600 650 646 Q430 604 190 606 Q140 590 180 560 Z" fill="${shade(c, -0.15)}"/>
      <circle cx="400" cy="256" r="16" fill="${shade(c, -0.2)}"/>
      <path d="M400 256 L400 560 M300 270 Q280 400 300 556 M500 270 Q520 400 500 556" stroke="${shade(c, -0.28)}" stroke-width="3" fill="none"/>`,
    seams: "M220 530 Q400 500 580 530",
    chest: [400, 440],
    back: [400, 440],
  },
  gloves: {
    body: "M300 300 Q300 172 424 166 Q566 168 584 300 L592 520 Q592 604 520 624 L520 640 L322 640 L322 622 Q282 584 292 500 Z",
    trims: (c, a) => `<path d="M294 420 Q226 430 236 520 Q248 586 324 582" fill="${c}" stroke="${shade(c, -0.3)}" stroke-width="3"/>
      <path d="M314 640 L528 640 L536 790 L306 790 Z" fill="${a}"/>
      <path d="M306 700 L536 700" stroke="${shade(a, -0.3)}" stroke-width="3"/>`,
    seams: "M330 300 Q440 260 560 300",
    chest: [440, 420],
    back: [440, 420],
  },
  tote: {
    body: "M190 330 L610 330 L630 860 L170 860 Z",
    trims: (c) => `<path d="M290 330 Q290 150 400 150 Q510 150 510 330" fill="none" stroke="${shade(c, -0.2)}" stroke-width="26"/>`,
    seams: "M196 360 L604 360",
    chest: [400, 600],
    back: [400, 600],
  },
  duffel: {
    body: "M140 430 Q140 380 200 380 L600 380 Q660 380 660 430 L660 760 Q660 800 620 800 L180 800 Q140 800 140 760 Z",
    trims: (c, a) => `<path d="M300 380 Q300 250 400 250 Q500 250 500 380" fill="none" stroke="${shade(c, -0.25)}" stroke-width="22"/>
      <path d="M140 470 L660 470" stroke="${a}" stroke-width="10"/>`,
    seams: "M180 440 L620 440 M400 470 L400 800",
    chest: [400, 640],
    back: [400, 640],
  },
};

// Kazakh "qoshqar muiz" (ram's horn) motif, used on TYN prints
const ram = (x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round">
  <path d="M0 40 L0 6 M0 10 C0 -16 22 -30 40 -26 C58 -22 62 -2 50 8 C40 16 28 8 32 -2 M0 10 C0 -16 -22 -30 -40 -26 C-58 -22 -62 -2 -50 8 C-40 16 -28 8 -32 -2"/></g>`;

function mark(brand, garmentColor, accent, side, kind, print) {
  const dark = isDark(garmentColor);
  const ink = brand === "proathletic" ? (garmentColor.toLowerCase() === "#c6ff00" ? "#111111" : dark ? accent : "#111111") : dark ? "#efe6d4" : "#22302f";
  const [cx, cy] = SHAPES[kind][side === "front" ? "chest" : "back"];
  if (brand === "proathletic") {
    if (side === "front") {
      return `<g transform="translate(${cx} ${cy}) skewX(-12)"><rect x="-26" y="-14" width="10" height="28" fill="${ink}"/><text x="-10" y="11" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="30" fill="${ink}">PA</text></g>`;
    }
    const txt = print || "PROATHLETIC";
    return `<g transform="translate(${cx} ${cy}) skewX(-12)"><text text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${Math.min(64, 640 / txt.length)}" letter-spacing="2" fill="${ink}">${txt}</text>
      <rect x="-120" y="22" width="240" height="8" fill="${ink === "#111111" ? "#111111" : accent}"/></g>`;
  }
  if (side === "front") {
    return `<text x="${cx}" y="${cy}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="22" letter-spacing="3" fill="${ink}">TYN</text>`;
  }
  const txt = print || "TYN";
  return `${ram(cx, cy - 70, 1.3, ink)}<text x="${cx}" y="${cy + 30}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${Math.min(60, 560 / txt.length)}" letter-spacing="4" fill="${ink}">${txt}</text>
    <text x="${cx}" y="${cy + 66}" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" letter-spacing="6" fill="${ink}">ALMATY · EST. 2024</text>`;
}

function render({ brand, kind, color, accent = "#c6ff00", side = "front", print }) {
  const shape = SHAPES[kind];
  const bg = brand === "proathletic" ? "#e7e7e5" : "#ece5d8";
  const floor = brand === "proathletic" ? "#d9d9d6" : "#e2d9c9";
  const outline = shade(color, -0.42);
  const gid = `g${Math.random().toString(36).slice(2, 8)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
<radialGradient id="${gid}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
<rect width="800" height="1000" fill="${bg}"/>
<rect y="880" width="800" height="120" fill="${floor}" opacity=".5"/>
<ellipse cx="400" cy="935" rx="300" ry="26" fill="url(#${gid}s)"/>
<path d="${shape.body}" fill="${color}" stroke="${outline}" stroke-width="3" stroke-linejoin="round"/>
${shape.trims(color, accent)}
<path d="${shape.seams}" fill="none" stroke="${outline}" stroke-width="2.5" stroke-dasharray="7 6" opacity=".7"/>
<path d="${shape.body}" fill="url(#${gid})"/>
${mark(brand, color, accent, side, kind, print)}
</svg>`;
}

let count = 0;
for (const item of SEED_ART) {
  const dir = join(ROOT, item.brand === "proathletic" ? "pa" : "tyn");
  mkdirSync(dir, { recursive: true });
  for (const c of item.colors) {
    for (const side of ["front", "back"]) {
      const file = join(dir, `${item.slug}-${c.key}-${side}.svg`);
      writeFileSync(file, render({ brand: item.brand, kind: item.kind, color: c.hex, accent: item.accent, side, print: item.print }));
      count++;
    }
  }
}

// ---- PROATHLETIC campaign art (1600 x 900) ---------------------------------
function garment(kind, color, x, y, s, rot = 0, accent = "#c6ff00", side = "front", print) {
  const sh = SHAPES[kind];
  const outline = shade(color, -0.45);
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s}) translate(-400 -500)">
    <path d="${sh.body}" fill="${color}" stroke="${outline}" stroke-width="3"/>${sh.trims(color, accent)}
    <path d="${sh.seams}" fill="none" stroke="${outline}" stroke-width="2.5" stroke-dasharray="7 6" opacity=".7"/>
    ${mark("proathletic", color, accent, side, kind, print)}</g>`;
}
function speedLines(col, n, seed, y0 = 0, y1 = 900) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const y = y0 + ((seed * (i + 3) * 97) % (y1 - y0));
    const x = (seed * (i + 7) * 131) % 1600;
    const w = 120 + ((seed * (i + 1) * 53) % 420);
    out += `<rect x="${x}" y="${y}" width="${w}" height="${2 + (i % 3)}" fill="${col}" opacity="${0.15 + (i % 4) * 0.08}"/>`;
  }
  return out;
}
const grid = (col) => `<pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0 L0 0 0 40" fill="none" stroke="${col}" stroke-width="1" opacity=".08"/></pattern><rect width="1600" height="900" fill="url(#grid)"/>`;
const scenes = {
  "campaign-hero": `<rect width="1600" height="900" fill="#0d0d0d"/>${grid("#fff")}
    <path d="M820 0 L1100 0 L700 900 L420 900 Z" fill="#c6ff00"/>
    <path d="M1160 0 L1210 0 L810 900 L760 900 Z" fill="#c6ff00" opacity=".35"/>
    ${speedLines("#ffffff", 26, 7)}
    ${garment("hoodie", "#1b1b1b", 1080, 470, 0.92, -4, "#c6ff00", "back", "FIGHT CAMP")}
    ${garment("gloves", "#141414", 1420, 640, 0.55, 14, "#c6ff00")}
    ${garment("shorts", "#f3f3f1", 760, 700, 0.5, -10, "#c6ff00")}`,
  "campaign-velocity": `<rect width="1600" height="900" fill="#161718"/>${grid("#fff")}
    ${speedLines("#c6ff00", 34, 11)}
    <circle cx="1140" cy="450" r="330" fill="none" stroke="#c6ff00" stroke-width="2" opacity=".5"/>
    <circle cx="1140" cy="450" r="250" fill="none" stroke="#fff" stroke-width="1" opacity=".2"/>
    ${garment("tee", "#c6ff00", 1060, 420, 0.8, -6, "#111111", "back", "VELOCITY")}
    ${garment("shorts", "#141414", 1360, 640, 0.55, 8)}`,
  "campaign-neon": `<rect width="1600" height="900" fill="#ff5b1f"/>
    <path d="M0 640 L1600 300 L1600 900 L0 900 Z" fill="#111"/>
    <path d="M0 610 L1600 270 L1600 300 L0 640 Z" fill="#c6ff00"/>
    ${speedLines("#111111", 18, 5, 0, 300)}
    ${garment("jacket", "#c6ff00", 1120, 470, 0.85, 4, "#ff5b1f", "back", "NEON PROTOCOL")}
    ${garment("tee", "#111111", 1440, 560, 0.5, -10, "#ff5b1f", "front")}`,
  "campaign-iron": `<rect width="1600" height="900" fill="#1d1e20"/>${grid("#fff")}
    <rect x="980" y="0" width="16" height="900" fill="#c6ff00"/>
    ${garment("tank", "#141414", 760, 470, 0.8, -3, "#c6ff00", "back", "IRON")}
    ${garment("leggings", "#c6ff00", 1250, 480, 0.72, 5)}`,
  "campaign-recovery": `<rect width="1600" height="900" fill="#d9d8d3"/>
    <rect x="0" y="640" width="1600" height="260" fill="#cfcdc6"/>
    ${garment("crewneck", "#a3a5a8", 620, 450, 0.8, -4, "#111111", "back", "RECOVER")}
    ${garment("joggers", "#141414", 1080, 480, 0.75, 3)}`,
};
for (const [name, body] of Object.entries(scenes)) {
  writeFileSync(join(ROOT, "pa", `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" preserveAspectRatio="xMidYMid slice"><defs></defs>${body}</svg>`);
  count++;
}
console.log(`generated ${count} seed images`);
