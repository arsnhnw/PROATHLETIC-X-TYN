// Verifies every i18n key used in the code exists in the English and Russian
// dictionaries (Kazakh falls back to Russian). Run: node scripts/check-i18n.mjs
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  if (statSync(p).isDirectory()) { if (!["node_modules", ".next", "out", "i18n"].includes(f)) walk(p); }
  else if (/\.(tsx?|mjs)$/.test(f)) files.push(p);
});
["app", "components", "lib"].forEach((d) => walk(join(root, d)));

const PREFIXES = "store|site|order|wa|video|partners|common|nav|cart|news|form|size|search|filter|sort|stock|shop|pdp|badge|card|contact|demo|tyn|pa|landing|co|conf|status|pay|city|ship|ret|faq|404|spec|a";
const re = new RegExp(`["'\`]((?:${PREFIXES})\\.[A-Za-z0-9_.-]+)["'\`]`, "g");
const used = new Set();
for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(re)) used.add(m[1]);
// dynamic keys
const dyn = {
  "size.glove": [0, 1, 2, 3], "faq.q": [1, 2, 3, 4, 5, 6, 7, 8], "faq.a": [1, 2, 3, 4, 5, 6, 7, 8],
  "status.": ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"],
  "pay.": ["unpaid", "pending", "paid", "failed", "refunded"],
  "city.": ["Almaty", "Astana", "Shymkent", "Karaganda", "Aktobe", "Taraz", "Pavlodar", "Ust-Kamenogorsk", "Semey", "Atyrau", "Kostanay", "Kyzylorda", "Aktau", "Oral", "Petropavl", "Turkistan", "Other"],
};
dyn["a.flag."] = ["is_published", "in_collection", "is_bestseller"];
dyn["a.pm."] = ["card", "cash_on_delivery", "bank_transfer", "whatsapp"];
dyn["a.cust."] = ["customers", "subscribers", "messages"];
dyn["store."] = ["all", "collection", "bestsellers", "tyn", "proathletic"];
for (const [p, vals] of Object.entries(dyn)) for (const v of vals) used.add(`${p}${v}`);
for (const v of ["unpaid", "pending", "paid", "failed", "refunded"]) used.add(`pay.${v}.text`);

const load = (l) => {
  const src = [`${l}.ts`, `admin-${l}.ts`].map((f) => readFileSync(join(root, "lib/i18n", f), "utf8")).join("\n");
  return new Set([...src.matchAll(/"([^"\s]+)":\s/g)].map((m) => m[1]));
};
let bad = 0;
for (const l of ["en", "ru"]) {
  const have = load(l);
  const missing = [...used].filter((k) => !have.has(k) && !k.startsWith("spec."));
  if (missing.length) { bad++; console.log(`${l}: ${missing.length} missing\n  ${missing.sort().join("\n  ")}`); }
}
if (process.argv.includes("--list")) console.log([...used].sort().join("\n"));
if (bad) process.exit(1);
console.log(`i18n OK — ${used.size} keys`);
