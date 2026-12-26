// SEED / DEMO DATA — single source of truth for the demo catalog.
// It feeds: data/seed-catalog.json (storefront fallback when Supabase is not
// configured), supabase/seed.sql (initial rows for a fresh Supabase project)
// and the generated product art. Production content lives in Supabase and is
// managed from /admin.
//
//   node scripts/build-seed.mjs
//

const slugify = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const ONE = ["ONE SIZE"];

// ----------------------------------------------------------------- TYN --
const TC = {
  cream: { key: "cream", name: "Cream", hex: "#ebe4d6" },
  milk: { key: "milk", name: "Milk", hex: "#f3f1ec" },
  white: { key: "white", name: "White", hex: "#f7f7f5" },
  grey: { key: "grey", name: "Light Grey", hex: "#c8c8c6" },
  stone: { key: "stone", name: "Stone", hex: "#b8ad97" },
  charcoal: { key: "charcoal", name: "Charcoal", hex: "#3b3c3e" },
  black: { key: "black", name: "Black", hex: "#1c1c1c" },
  olive: { key: "olive", name: "Olive", hex: "#6b6b4e" },
  khaki: { key: "khaki", name: "Khaki", hex: "#8a8266" },
  brown: { key: "brown", name: "Brown", hex: "#5a4232" },
  navy: { key: "navy", name: "Navy", hex: "#24324a" },
  forest: { key: "forest", name: "Forest", hex: "#344a3a" },
  rust: { key: "rust", name: "Rust", hex: "#a5532f" },
  red: { key: "red", name: "Kyzyl Red", hex: "#a8352a" },
  blue: { key: "blue", name: "Kök Blue", hex: "#1d4fd6" },
  turquoise: { key: "turquoise", name: "Turquoise", hex: "#1f6f78" },
  sky: { key: "sky", name: "Sky", hex: "#7aa7c7" },
  pink: { key: "pink", name: "Dusty Pink", hex: "#d9aeae" },
  sand: { key: "sand", name: "Steppe Sand", hex: "#c9b48f" },
  ink: { key: "ink", name: "Ink", hex: "#22302f" },
  natural: { key: "natural", name: "Natural", hex: "#e4dac6" },
};
const tc = (...keys) => keys.map((k) => TC[k]);
const T = "/media/tyn/";

const tynProducts = [
  // ---- BELGI · Signature graphics (concept sheet 03) ----
  {
    slug: "tynyshtyq-tee", name: "TYNYSHTYQ Tee", category: "t-shirts", collections: ["belgi", "dala"],
    short: "Silence · clarity · balance. Heavyweight oversized tee with a hand-drawn steppe horizon.",
    description: "Tynyshtyq means silence. A quiet graphic for loud cities: a single line of the Tian Shan horizon, a red tamga-style stamp and the TYN mark. Cut boxy and dropped at the shoulder from dense 240 gsm cotton jersey, garment-washed for a lived-in hand.",
    details: ["240 gsm 100% combed cotton", "Boxy oversized fit, dropped shoulder", "Water-based screen print with red stamp detail", "Garment washed — minimal shrinkage", "Designed in Almaty"],
    price: 18900, flags: { featured: true, bestseller: true, new: false },
    colors: tc("cream", "grey", "charcoal", "red"), sizes: SIZES,
    images: ["graphic-tynyshtyq-model", "graphic-tynyshtyq-flat", "graphic-tynyshtyq-detail", "graphic-back-2"],
  },
  {
    slug: "tepe-tendik-tee", name: "TEPE-TEŇDIK Tee", category: "t-shirts", collections: ["belgi", "dala"],
    short: "Balance · people · nature. Washed charcoal tee with mountain line art and back print.",
    description: "Tepe-teňdik — equality, balance. Mountain line art on the chest and a sun-over-steppe circle on the back. Faded charcoal pigment dye makes every piece slightly different.",
    details: ["240 gsm cotton jersey", "Pigment dyed charcoal", "Front & back print", "Relaxed oversized fit"],
    price: 18900, flags: { featured: true, bestseller: false, new: true },
    colors: tc("charcoal", "olive", "cream", "brown"), sizes: SIZES,
    images: ["graphic-tepe-tendik-model", "graphic-tepe-tendik-flat", "graphic-back-3", "graphic-tepe-tendik-detail"],
  },
  {
    slug: "teren-tee", name: "TEREŇ Tee", category: "t-shirts", collections: ["belgi"],
    short: "Deeper · think · bigger. Khaki washed tee with flocked TEREŇ lettering.",
    description: "Tereň means deep. Heavy flock print in ink black on a washed khaki base, with a photographic steppe-lake print across the back.",
    details: ["240 gsm cotton jersey", "Flock front print, photographic back print", "Oversized fit"],
    price: 19900, sale: 15900, flags: { featured: false, bestseller: true, new: false },
    colors: tc("khaki", "stone", "cream", "black"), sizes: SIZES,
    images: ["graphic-teren-model", "graphic-teren-flat", "graphic-teren-detail", "graphic-back-4"],
  },
  {
    slug: "own-pace-tee", name: "OWN PACE Tee", category: "t-shirts", collections: ["belgi"],
    short: "Move at your own pace. Collegiate arch print on jet black.",
    description: "A reminder in varsity type: move at your own pace. Cracked-ink arch lettering with the TYN oval, printed on heavyweight black jersey.",
    details: ["240 gsm cotton jersey", "Cracked plastisol print", "Oversized fit"],
    price: 17900, flags: { featured: true, bestseller: true, new: false },
    colors: tc("black", "grey"), sizes: SIZES,
    images: ["graphic-own-pace-model", "graphic-own-pace-flat", "graphic-own-pace-detail", "graphic-back-1"],
  },
  {
    slug: "quiet-energy-tee", name: "QUIET ENERGY Tee", category: "t-shirts", collections: ["belgi"],
    short: "Calm mind, stronger you. Heather grey with navy arch print.",
    description: "Calm mind, stronger you. Heather grey marl jersey with an arched QUIET ENERGY print up front and a gridded moon-over-mountain graphic on the back.",
    details: ["220 gsm cotton/poly heather", "Front & back print", "Relaxed fit"],
    price: 17900, flags: { featured: false, bestseller: false, new: true },
    colors: tc("grey", "stone", "navy"), sizes: SIZES,
    images: ["graphic-quiet-energy-model", "graphic-quiet-energy-flat", "graphic-quiet-energy-detail", "graphic-back-6"],
  },
  {
    slug: "tyn-social-club-tee", name: "TYN SOCIAL CLUB Tee", category: "t-shirts", collections: ["belgi", "dala"],
    short: "Good people, good places. Brown washed tee with Alatau peak print.",
    description: "For the people you meet on the road. TYN SOCIAL CLUB lettering over the Alatau ridge, printed in bone on a soil-brown washed base.",
    details: ["240 gsm cotton jersey", "Front & back print", "Oversized fit"],
    price: 18900, flags: { featured: true, bestseller: true, new: false },
    colors: tc("brown", "forest", "cream", "black"), sizes: SIZES,
    images: ["graphic-social-club-model", "graphic-social-club-flat", "graphic-social-club-detail", "graphic-back-7", "graphic-back-8"],
  },
  // ---- KÜNDELIKTI · Basic line (concept sheet 01/04) ----
  ...[
    ["classic", "Classic Tee", "Straight fit, hip length. The everyday base layer.", 12900, tc("white", "grey", "charcoal", "black", "brown", "blue"), true],
    ["relaxed", "Relaxed Tee", "Comfort fit with extra volume through the body.", 12900, tc("charcoal", "white", "grey", "black", "brown", "blue"), false],
    ["oversize", "Oversize Tee", "Exaggerated volume and a dropped shoulder.", 14900, tc("olive", "white", "grey", "black", "khaki", "blue"), true],
    ["longline", "Longline Tee", "Extended length below the hip for layering.", 14900, tc("cream", "grey", "charcoal", "brown", "olive", "blue"), false],
    ["heavyweight", "Heavyweight Tee", "Dense structured jersey that holds its shape.", 15900, tc("charcoal", "white", "grey", "black", "olive", "red"), true],
    ["raglan", "Raglan Tee", "Sport raglan sleeve in an everyday cut.", 13900, tc("brown", "white", "grey", "black", "rust"), false],
    ["cropped", "Cropped Tee", "Slightly shortened, boxy silhouette.", 12900, tc("navy", "white", "grey", "charcoal", "olive", "blue"), false],
  ].map(([k, name, short, price, colors, best], i) => ({
    slug: `${k}-tee`, name, category: "t-shirts", collections: ["kundelikti"],
    short,
    description: `${short} Part of the KÜNDELIKTI basic line — everyday essentials for modern life, finished with a ribbed collar, minimal TYN chest logo and clean double-needle hems.`,
    details: ["Ribbed crew collar with woven TYN label", "Minimal TYN chest logo", "Double-needle sleeve and hem finish", "Combed cotton jersey (piqué / dense jersey)"],
    price, flags: { featured: i === 2, bestseller: best, new: i > 4 },
    colors, sizes: SIZES,
    images: [`basic-${k}`, `basic-detail-${(i % 4) + 1}`, "basic-detail-6"],
  })),
  // ---- QURYLYM · Construction line (concept sheet 02/04) ----
  ...[
    ["two-tone", "Two-Tone Cargo Tee", "Contrast colour blocking with flap cargo pockets and D-ring hardware.", 24900, tc("olive", "grey", "black", "navy", "rust"), "Contrast blocks, patch cargo pockets with flaps, D-ring loop. Relaxed fit."],
    ["contrast-stitch", "Contrast Stitch Tee", "Decorative topstitching and a saffron-tipped collar.", 21900, tc("grey", "white", "charcoal", "forest", "rust"), "Decorative seams and colour trim. Expressive silhouette, comfortable fit."],
    ["technical", "Technical Zip Tee", "Zip chest pocket and a drawcord hem in light technical fabric.", 23900, tc("black", "grey", "charcoal", "olive", "navy", "blue"), "Zip chest pocket, adjustable drawcord hem, lightweight technical fabric."],
    ["polo", "Utility Polo", "Pique polo with horizontal seam and a relaxed cut.", 22900, tc("khaki", "cream", "black", "navy", "rust"), "Collar and button placket, horizontal seam, relaxed universal fit."],
    ["insert", "Panel Insert Tee", "Curved side inserts in a contrasting tone.", 19900, tc("grey", "black", "olive", "navy", "charcoal"), "Contrast side inserts, relaxed fit, expressive silhouette."],
    ["qalyp-zip", "QALYP Zip Shirt", "Short-sleeve zip shirt with patch pocket and QALYP print.", 26900, tc("black", "olive", "navy", "stone"), "Full zip, patch chest pocket, minimal QALYP (form) print. Modern utility."],
    ["relief", "Relief Seam Tee", "Vertical relief seams in soft dusty pink.", 19900, tc("pink", "white", "grey", "charcoal"), "Decorative vertical seams, embroidered label, relaxed fit."],
    ["rugby", "Steppe Rugby Shirt", "Colour-block rugby with a contrasting woven collar.", 25900, tc("forest", "stone", "red", "grey"), "Colour blocks, contrast lay-down collar, relaxed fit."],
  ].map(([k, name, short, price, colors, construction], i) => ({
    slug: slugify(name), name, category: ["polo", "qalyp-zip", "rugby"].includes(k) ? "polos-shirts" : "t-shirts", collections: ["qurylym"],
    short,
    description: `${short} QURYLYM — "structure" — is TYN's construction line: modern utility, everyday wear and functional details. ${construction}`,
    details: [construction, "Midweight cotton twill / jersey mix", "Woven TYN label", "Designed in Almaty, Kazakhstan"],
    price, flags: { featured: i < 2, bestseller: i === 5, new: i >= 4 },
    colors, sizes: SIZES,
    images: [`construction-${k}`, `construction-${k}-alt`, `construction-${k}-detail`],
  })),
  // ---- ASYQPA · Slow-life drop (generated flats) ----
  {
    slug: "asyqpa-hoodie", name: "ASYQPA Hoodie", category: "hoodies-sweats", collections: ["asyqpa", "dala"],
    short: "Asyqpa — don't rush. Heavy fleece hoodie with ram's-horn ornament back print.",
    description: "Asyqpa is what grandparents say when you hurry: don't rush. 420 gsm brushed fleece hoodie with a qoshqar müiz (ram's horn) ornament — the Kazakh symbol of prosperity — and ASYQPA lettering on the back.",
    details: ["420 gsm brushed-back fleece", "Double-layer hood, flat drawcords", "Qoshqar müiz ornament back print", "Kangaroo pocket"],
    price: 34900, flags: { featured: true, bestseller: true, new: true },
    colors: tc("cream", "turquoise", "ink"), sizes: SIZES,
    art: { kind: "hoodie", print: "ASYQPA" },
  },
  {
    slug: "qozgal-crewneck", name: "QOZĞAL Crewneck", category: "hoodies-sweats", collections: ["asyqpa"],
    short: "Qozğal — keep moving. Loopback crewneck in steppe tones.",
    description: "Qozğal: move, keep moving. Midweight loopback crewneck with ribbed trims and a back print that pairs the ram's-horn motif with QOZĞAL lettering.",
    details: ["360 gsm cotton loopback", "Ribbed collar, cuffs and hem", "Back print"],
    price: 29900, flags: { featured: false, bestseller: false, new: true },
    colors: tc("sand", "forest", "sky"), sizes: SIZES,
    art: { kind: "crewneck", print: "QOZĞAL" },
  },
  {
    slug: "dala-wide-pants", name: "DALA Wide Pants", category: "pants", collections: ["asyqpa", "dala"],
    short: "Wide-leg cotton twill pants cut for long steppe walks.",
    description: "Dala means steppe. A wide, easy leg in washed cotton twill with a patch back pocket and elastic-back waistband — made to pair with every TYN tee.",
    details: ["Washed cotton twill", "Elastic-back waistband", "Patch back pocket", "Wide straight leg"],
    price: 27900, sale: 22900, flags: { featured: false, bestseller: true, new: false },
    colors: tc("olive", "stone", "charcoal"), sizes: ["S", "M", "L", "XL"],
    art: { kind: "widepants", print: "DALA" },
  },
  {
    slug: "oz-jolym-track-pants", name: "ÖZ JOLYM Track Pants", category: "pants", collections: ["asyqpa"],
    short: "My own road. Relaxed track pants with ribbed cuffs.",
    description: "Öz jolym — my own path. Relaxed fleece track pants with tapered ribbed cuffs and a small ÖZ JOLYM print at the back.",
    details: ["Cotton fleece", "Drawcord waist", "Ribbed cuffs"],
    price: 24900, flags: { featured: false, bestseller: false, new: false },
    colors: tc("navy", "olive", "charcoal"), sizes: ["S", "M", "L", "XL"],
    art: { kind: "joggers", print: "ÖZ JOLYM" },
  },
  {
    slug: "erkin-cap", name: "ERKIN Cap", category: "accessories", collections: ["asyqpa"],
    short: "Erkin — free. Six-panel washed cotton cap.",
    description: "Erkin means free. A low-profile six-panel cap in washed cotton with an embroidered TYN front and ERKIN at the back strap.",
    details: ["Washed cotton twill", "Embroidered front", "Adjustable strap"],
    price: 11900, flags: { featured: false, bestseller: true, new: false },
    colors: tc("turquoise", "cream", "brown"), sizes: ONE,
    art: { kind: "cap", print: "ERKIN" },
  },
  {
    slug: "shanyraq-tote", name: "SHAŇYRAQ Tote", category: "accessories", collections: ["asyqpa", "dala"],
    short: "Heavy canvas tote with the shaňyraq — the crown of the yurt.",
    description: "The shaňyraq crowns the Kazakh yurt and stands for home and family. Heavy 12 oz canvas tote with ornament print and reinforced handles.",
    details: ["12 oz cotton canvas", "Reinforced handles", "Inner pocket"],
    price: 8900, flags: { featured: false, bestseller: false, new: true },
    colors: tc("natural", "ink"), sizes: ONE,
    art: { kind: "tote", print: "SHAŇYRAQ" },
  },
];

// ---------------------------------------------------------- PROATHLETIC --
const PC = {
  black: { key: "black", name: "Black", hex: "#141414" },
  white: { key: "white", name: "White", hex: "#f3f3f1" },
  lime: { key: "lime", name: "Neon Lime", hex: "#c6ff00" },
  charcoal: { key: "charcoal", name: "Charcoal", hex: "#2e3033" },
  grey: { key: "grey", name: "Steel Grey", hex: "#8f9398" },
  orange: { key: "orange", name: "Volt Orange", hex: "#ff5b1f" },
  bone: { key: "bone", name: "Bone", hex: "#e6e1d6" },
  graphite: { key: "graphite", name: "Graphite", hex: "#45484c" },
  marl: { key: "marl", name: "Grey Marl", hex: "#a3a5a8" },
};
const pc = (...keys) => keys.map((k) => PC[k]);
const AP = ["XS", "S", "M", "L", "XL", "XXL"];

const P = (slug, name, kind, category, collections, price, colors, o = {}) => ({
  slug, name, category, collections, price, colors,
  sizes: o.sizes || AP, sale: o.sale, flags: { featured: !!o.featured, bestseller: !!o.best, new: !!o.isNew, limited: !!o.limited },
  short: o.short, description: o.description, details: o.details, specs: o.specs,
  art: { kind, print: o.print, accent: o.accent || "#c6ff00" },
});

const paProducts = [
  P("apex-training-tee", "Apex Training Tee", "tee", "tops", ["iron"], 14900, pc("black", "white", "lime"), {
    best: true, featured: true,
    short: "Lightweight training tee with 4-way stretch and laser-cut ventilation.",
    description: "Built for heavy sessions. The Apex Training Tee uses a lightweight 4-way stretch knit that pulls sweat away from the skin and dries fast, with laser-cut ventilation across the back where heat builds up.",
    details: ["4-way stretch, quick-dry knit", "Laser-cut back ventilation", "Flatlock seams to reduce chafe", "Reflective PA mark"],
    specs: { Fabric: "88% recycled polyester / 12% elastane", Weight: "135 gsm", Fit: "Athletic", Use: "Strength · HIIT" },
  }),
  P("velocity-run-tee", "Velocity Run Tee", "tee", "tops", ["velocity"], 15900, pc("charcoal", "lime", "orange"), {
    isNew: true, print: "VELOCITY",
    short: "Featherweight mesh run tee with reflective back print.",
    description: "Ultralight engineered mesh with zoned ventilation for tempo runs and race day. Reflective VELOCITY print for low-light visibility.",
    details: ["Engineered mesh", "Reflective print", "Drop-tail hem"],
    specs: { Fabric: "100% recycled polyester mesh", Weight: "105 gsm", Fit: "Regular", Use: "Running" },
  }),
  P("vent-muscle-tank", "Vent Muscle Tank", "tank", "tops", ["iron"], 11900, pc("black", "grey", "white"), {
    best: true, print: "IRON",
    short: "Deep-cut muscle tank for maximum range of motion.",
    description: "A deep armhole and dropped back give full shoulder mobility under the bar. Soft cotton-modal blend with a raw-cut hem.",
    details: ["Deep armholes", "Cotton-modal blend", "Raw-cut hem"],
    specs: { Fabric: "60% cotton / 40% modal", Weight: "160 gsm", Fit: "Relaxed", Use: "Strength" },
  }),
  P("aero-long-sleeve", "Aero Long Sleeve", "longsleeve", "tops", ["velocity"], 18900, pc("black", "charcoal"), {
    short: "Thermoregulating long sleeve with thumbholes.",
    description: "A breathable brushed-back long sleeve for cold-morning miles, with thumbholes and a high-visibility back print.",
    details: ["Brushed-back knit", "Thumbholes", "Reflective details"],
    specs: { Fabric: "Recycled polyester / elastane", Weight: "180 gsm", Fit: "Slim", Use: "Running · Training" },
  }),
  P("pulse-crop-tank", "Pulse Crop Tank", "tank", "tops", ["neon-protocol"], 12900, pc("lime", "black"), {
    sale: 9900, isNew: true, limited: true, print: "PULSE",
    short: "Second-skin crop tank from the Neon Protocol drop.",
    description: "Seamless knit crop tank in signature neon lime, cut close to the body for studio and track.",
    details: ["Seamless knit", "Second-skin fit", "Limited Neon Protocol drop"],
    specs: { Fabric: "Nylon / elastane seamless", Weight: "200 gsm", Fit: "Compression", Use: "Training" },
  }),
  P("fight-camp-hoodie", "Fight Camp Hoodie", "hoodie", "hoodies-jackets", ["fight-camp"], 32900, pc("black", "charcoal", "bone"), {
    best: true, featured: true, print: "FIGHT CAMP",
    short: "Heavyweight camp hoodie for warm-ups and walkouts.",
    description: "The hoodie for fight week. 450 gsm brushed fleece, double-layer hood and a boxy cut that layers over training kit. FIGHT CAMP back print.",
    details: ["450 gsm brushed fleece", "Double-layer hood", "Ribbed cuffs and hem", "Back print"],
    specs: { Fabric: "80% cotton / 20% polyester", Weight: "450 gsm", Fit: "Oversized", Use: "Warm-up · Lifestyle" },
  }),
  P("overtime-zip-jacket", "Overtime Zip Jacket", "jacket", "hoodies-jackets", ["velocity", "recovery"], 39900, pc("black", "graphite"), {
    short: "Stretch track jacket with bonded zip pockets.",
    description: "A sleek track jacket in double-knit stretch with bonded zip pockets and a stand-up collar.",
    details: ["Double-knit stretch", "Bonded zip pockets", "Stand-up collar"],
    specs: { Fabric: "Polyester / elastane double-knit", Weight: "280 gsm", Fit: "Athletic", Use: "Travel · Warm-up" },
  }),
  P("recovery-crew", "Recovery Crew", "crewneck", "hoodies-jackets", ["recovery"], 27900, pc("marl", "black", "bone"), {
    print: "RECOVER",
    short: "Soft loopback crew for rest days.",
    description: "Rest is training too. Soft cotton loopback crew with ribbed trims for post-session recovery.",
    details: ["Cotton loopback", "Ribbed trims", "Relaxed fit"],
    specs: { Fabric: "100% cotton loopback", Weight: "380 gsm", Fit: "Relaxed", Use: "Recovery" },
  }),
  P("storm-windbreaker", "Storm Windbreaker", "jacket", "hoodies-jackets", ["neon-protocol", "velocity"], 44900, pc("lime", "black"), {
    limited: true, featured: true, isNew: true, accent: "#ff5b1f", print: "NEON PROTOCOL",
    short: "Packable wind and water-resistant shell. Limited drop.",
    description: "A packable ripstop shell with DWR finish and taped hood, released in limited numbers as part of the Neon Protocol drop.",
    details: ["Ripstop with DWR finish", "Packs into chest pocket", "Reflective trims", "Limited release"],
    specs: { Fabric: "100% nylon ripstop", Weight: "70 gsm", Fit: "Regular", Use: "Running · Outdoor" },
  }),
  P("stride-run-short", "Stride 5\" Run Short", "shorts", "shorts", ["velocity"], 16900, pc("black", "lime", "charcoal"), {
    best: true, featured: true,
    short: "5-inch split run short with phone pocket and liner.",
    description: "A race-ready 5\" short with side splits, built-in liner and a bonded back phone pocket.",
    details: ["5\" inseam", "Built-in brief liner", "Back phone pocket", "Side splits"],
    specs: { Fabric: "Recycled polyester woven", Weight: "90 gsm", Fit: "Regular", Use: "Running" },
  }),
  P("combat-short", "Combat 7\" Short", "shorts", "shorts", ["fight-camp"], 18900, pc("black", "white"), {
    best: true,
    short: "Fight short with stretch gusset and Velcro closure.",
    description: "Cut for kicks and footwork with a stretch crotch gusset, side splits and a Velcro-and-drawcord closure.",
    details: ["Stretch gusset", "Side splits", "Velcro + drawcord closure"],
    specs: { Fabric: "Polyester / spandex", Weight: "120 gsm", Fit: "Regular", Use: "Boxing · MMA" },
  }),
  P("iron-lift-short", "Iron Lift Short", "shorts", "shorts", ["iron"], 15900, pc("charcoal", "black"), {
    sale: 12900,
    short: "Four-way stretch lifting short for deep squats.",
    description: "Four-way stretch woven with a gusseted crotch for deep squats and lunges.",
    details: ["4-way stretch", "Gusseted crotch", "Zip pocket"],
    specs: { Fabric: "Nylon / elastane", Weight: "140 gsm", Fit: "Athletic", Use: "Strength" },
  }),
  P("tempo-jogger", "Tempo Jogger", "joggers", "bottoms", ["recovery"], 26900, pc("black", "charcoal", "marl"), {
    best: true,
    short: "Tapered tech-fleece jogger with zip pockets.",
    description: "A tapered jogger in tech fleece with zip pockets and ribbed cuffs — for the commute, warm-ups and everything between.",
    details: ["Tech fleece", "Zip pockets", "Ribbed cuffs"],
    specs: { Fabric: "Cotton / polyester tech fleece", Weight: "320 gsm", Fit: "Tapered", Use: "Recovery · Lifestyle" },
  }),
  P("tech-track-pant", "Tech Track Pant", "joggers", "bottoms", ["velocity"], 29900, pc("black", "graphite"), {
    isNew: true,
    short: "Lightweight track pant with ankle zips.",
    description: "Lightweight stretch woven track pant with ankle zips so it comes off over spikes and trainers.",
    details: ["Stretch woven", "Ankle zips", "Reflective trims"],
    specs: { Fabric: "Polyester / elastane woven", Weight: "150 gsm", Fit: "Slim", Use: "Warm-up" },
  }),
  P("sculpt-legging", "Sculpt Legging", "leggings", "leggings", ["iron"], 23900, pc("black", "charcoal", "lime"), {
    isNew: true, featured: true,
    short: "High-rise squat-proof legging with sculpt seams.",
    description: "Squat-proof high-rise legging with contour seams and a no-dig waistband.",
    details: ["High rise", "Squat-proof", "Waistband pocket"],
    specs: { Fabric: "Nylon / elastane", Weight: "240 gsm", Fit: "Compression", Use: "Strength · Studio" },
  }),
  P("velocity-run-tight", "Velocity Run Tight", "leggings", "leggings", ["velocity"], 25900, pc("black", "orange"), {
    short: "Full-length run tight with reflective details.",
    description: "Supportive full-length run tight with side drop-in pockets and reflective trims.",
    details: ["Side pockets", "Reflective trims", "Compressive fit"],
    specs: { Fabric: "Recycled nylon / elastane", Weight: "220 gsm", Fit: "Compression", Use: "Running" },
  }),
  P("core-sports-bra", "Core Sports Bra", "bra", "sports-bras", ["iron"], 16900, pc("black", "lime", "white"), {
    isNew: true,
    short: "Medium-support bra with removable pads.",
    description: "Medium-support sports bra with a racer back, removable pads and wide underband.",
    details: ["Medium support", "Removable pads", "Racer back"],
    specs: { Fabric: "Nylon / elastane", Weight: "230 gsm", Fit: "Compression", Use: "Training" },
  }),
  P("impact-sports-bra", "Impact Sports Bra", "bra", "sports-bras", ["neon-protocol"], 18900, pc("black", "orange"), {
    limited: true,
    short: "High-support bra for high-impact sessions.",
    description: "High-support encapsulation bra with adjustable straps for running and plyometrics.",
    details: ["High support", "Adjustable straps", "Moisture-wicking"],
    specs: { Fabric: "Nylon / elastane", Weight: "260 gsm", Fit: "Compression", Use: "Running · HIIT" },
  }),
  P("pro-boxing-gloves", "Pro Boxing Gloves", "gloves", "accessories", ["fight-camp"], 39900, pc("black", "white", "orange"), {
    featured: true, best: true, sizes: ["10 OZ", "12 OZ", "14 OZ", "16 OZ"],
    short: "Multi-layer foam training gloves with lime cuff.",
    description: "Hand-shaped multi-layer foam, premium synthetic leather and a wide hook-and-loop cuff for wrist support in sparring and bag work.",
    details: ["Multi-layer foam", "Premium synthetic leather", "Wide wrist strap"],
    specs: { Material: "Synthetic leather", Padding: "Triple-layer foam", Use: "Bag work · Sparring" },
  }),
  P("performance-cap", "Performance Cap", "cap", "accessories", ["velocity"], 9900, pc("black", "lime"), {
    sizes: ["ONE SIZE"],
    short: "Lightweight perforated run cap.",
    description: "Lightweight laser-perforated run cap with a sweatband and adjustable back.",
    details: ["Laser perforation", "Sweatband", "Adjustable"],
    specs: { Material: "Polyester", Use: "Running" },
  }),
  P("team-duffel", "Team Duffel", "duffel", "accessories", ["fight-camp", "iron"], 29900, pc("black"), {
    sizes: ["ONE SIZE"],
    short: "45L duffel with vented shoe compartment.",
    description: "45-litre duffel with a vented shoe compartment, padded strap and water-resistant base.",
    details: ["45 L capacity", "Vented shoe compartment", "Water-resistant base"],
    specs: { Material: "600D polyester", Capacity: "45 L" },
  }),
  P("neon-protocol-tee", "Neon Protocol Tee", "tee", "tops", ["neon-protocol"], 16900, pc("orange", "black"), {
    limited: true, isNew: true, accent: "#c6ff00", print: "NEON PROTOCOL",
    short: "Limited-run graphic training tee.",
    description: "Limited-run graphic tee from the Neon Protocol drop in volt orange and black.",
    details: ["Quick-dry knit", "Limited release", "Back print"],
    specs: { Fabric: "Recycled polyester", Weight: "140 gsm", Fit: "Regular", Use: "Training" },
  }),
];

// ---------------------------------------------------------------- shared --
export const categories = [
  ...[["t-shirts", "T-Shirts"], ["polos-shirts", "Polos & Shirts"], ["hoodies-sweats", "Hoodies & Sweats"], ["pants", "Pants"], ["accessories", "Accessories"]]
    .map(([slug, name], i) => ({ brand: "tyn", slug, name, position: i })),
  ...[["tops", "Tops & Tanks"], ["hoodies-jackets", "Hoodies & Jackets"], ["shorts", "Shorts"], ["bottoms", "Joggers & Pants"], ["leggings", "Leggings"], ["sports-bras", "Sports Bras"], ["accessories", "Accessories"]]
    .map(([slug, name], i) => ({ brand: "proathletic", slug, name, position: i })),
];

export const collections = [
  { brand: "tyn", slug: "belgi", name: "BELGI", subtitle: "Signature Graphics", description: "Belgi means sign. Six graphic tees that put Kazakh words — silence, balance, depth — onto heavyweight washed cotton.", image: `${T}graphic-tepe-tendik-model.jpg`, position: 0 },
  { brand: "tyn", slug: "kundelikti", name: "KÜNDELIKTI", subtitle: "Basic Line", description: "Everyday essentials for modern life. Seven fits, one obsession with the perfect tee.", image: `${T}basic-detail-6.jpg`, position: 1 },
  { brand: "tyn", slug: "qurylym", name: "QURYLYM", subtitle: "Construction Line", description: "Modern utility, functional details. Colour blocking, cargo pockets, zips and contrast stitching.", image: `${T}construction-two-tone.jpg`, position: 2 },
  { brand: "tyn", slug: "asyqpa", name: "ASYQPA", subtitle: "Slow Life Drop", description: "Asyqpa — don't rush. Heavy fleece, wide pants and accessories for slow mornings.", image: "/media/tyn/asyqpa-hoodie-turquoise-back.svg", position: 3 },
  { brand: "tyn", slug: "dala", name: "DALA", subtitle: "Steppe Capsule", description: "Earth tones from the open steppe — khaki, soil, stone and turquoise sky.", image: `${T}graphic-social-club-model.jpg`, position: 4 },
  { brand: "proathletic", slug: "fight-camp", name: "FIGHT CAMP", subtitle: "Combat", description: "Kit for the ring — gloves, fight shorts and heavyweight camp layers.", image: "/media/pa/fight-camp-hoodie-black-back.svg", position: 0 },
  { brand: "proathletic", slug: "velocity", name: "VELOCITY", subtitle: "Run", description: "Lightweight, reflective, fast-drying. Engineered for speed.", image: "/media/pa/stride-run-short-lime-front.svg", position: 1 },
  { brand: "proathletic", slug: "iron", name: "IRON", subtitle: "Strength", description: "Stretch, support and ventilation for heavy sessions.", image: "/media/pa/apex-training-tee-black-front.svg", position: 2 },
  { brand: "proathletic", slug: "recovery", name: "RECOVERY", subtitle: "Rest Days", description: "Soft fleece and loopback for the days between sessions.", image: "/media/pa/recovery-crew-marl-front.svg", position: 3 },
  { brand: "proathletic", slug: "neon-protocol", name: "NEON PROTOCOL", subtitle: "Limited Drop", description: "A limited release in volt orange and neon lime. Once it's gone, it's gone.", image: "/media/pa/storm-windbreaker-lime-front.svg", position: 4 },
];

const V = "/media/video/";

export const banners = [
  // TYN
  { brand: "tyn", placement: "hero", title: "ÖZ JOLYM", subtitle: "My own road — the AW26 TYN collection. Kazakh words, heavyweight cotton, steppe colours.", cta_label: "Shop new in", cta_href: "/tyn/new-arrivals", secondary_label: "Explore BELGI", secondary_href: "/tyn/collections/belgi", image: `${V}tyn-walk.jpg`, video: `${V}tyn-walk.mp4`, mobile_video: `${V}tyn-walk-mobile.mp4`, position: 0 },
  { brand: "tyn", placement: "campaign", title: "TYN GRAPHIC LANGUAGE", subtitle: "QOZĞAL · ASYQPA · ERKIN · BÄRIBIR — the words we live by, drawn by Almaty illustrators.", cta_label: "Shop the ASYQPA drop", cta_href: "/tyn/collections/asyqpa", image: `${T}graphics-sheet.jpg`, position: 0 },
  { brand: "tyn", placement: "promo", title: "Construction Line", subtitle: "Utility tees with pockets, zips and contrast seams.", cta_label: "Shop QURYLYM", cta_href: "/tyn/collections/qurylym", image: `${T}sheet-construction.jpg`, position: 0 },
  { brand: "tyn", placement: "promo", title: "Everyday Essentials", subtitle: "Seven fits of the perfect tee.", cta_label: "Shop KÜNDELIKTI", cta_href: "/tyn/collections/kundelikti", image: `${T}sheet-basic.jpg`, position: 1 },
  { brand: "tyn", placement: "story", title: "Born in Almaty", subtitle: "Тың — fresh, untouched ground, like the open steppe. We design clothes for people who carry the steppe inside them, wherever the city takes them.", cta_label: "Our story", cta_href: "/tyn/about", image: `${T}sheet-graphic.jpg`, position: 0 },
  // Brand films (placement "video"). Seed films are original motion graphics with stylised people
  // (scripts/render-brand-films.mjs) — replace them with real campaign footage in /admin → Homepage.
  { brand: "tyn", placement: "video", title: "STREETS OF ALMATY", subtitle: "An everyday uniform for the city — heavyweight cotton, relaxed fits, steppe colours.", cta_label: "Shop KÜNDELIKTI", cta_href: "/tyn/collections/kundelikti", secondary_label: null, secondary_href: null, image: `${V}tyn-night.jpg`, video: `${V}tyn-night.mp4`, mobile_video: `${V}tyn-night-mobile.mp4`, position: 0 },
  { brand: "tyn", placement: "partners", title: "Partners background", subtitle: null, cta_label: null, cta_href: null, secondary_label: null, secondary_href: null, image: `${V}tyn-partners.jpg`, video: `${V}tyn-partners.mp4`, mobile_video: `${V}tyn-partners-mobile.mp4`, position: 0 },
  { brand: "tyn", placement: "video", title: "WORN WITH MEANING", subtitle: "Qoshqar müiz, shanyraq, tumar — Kazakh ornament as a living design language.", cta_label: "Our story", cta_href: "/tyn/about", secondary_label: null, secondary_href: null, image: `${V}tyn-oyu.jpg`, video: `${V}tyn-oyu.mp4`, mobile_video: `${V}tyn-oyu-mobile.mp4`, position: 1 },
  // PROATHLETIC
  { brand: "proathletic", placement: "hero", title: "BUILT FOR THE FIGHT", subtitle: "FIGHT CAMP — heavyweight layers, fight shorts and pro gloves.", cta_label: "Shop Fight Camp", cta_href: "/proathletic/collections/fight-camp", secondary_label: "Shop new", secondary_href: "/proathletic/new-arrivals", image: `${V}pa-run.jpg`, video: `${V}pa-run.mp4`, mobile_video: `${V}pa-run-mobile.mp4`, position: 0 },
  { brand: "proathletic", placement: "hero", title: "SPEED IS A SKILL", subtitle: "VELOCITY — featherweight run kit, engineered to move.", cta_label: "Shop Velocity", cta_href: "/proathletic/collections/velocity", image: "/media/pa/campaign-velocity.svg", position: 1 },
  { brand: "proathletic", placement: "campaign", title: "NEON PROTOCOL", subtitle: "Limited drop. Volt orange × neon lime. Limited quantities — no restocks.", cta_label: "Shop the drop", cta_href: "/proathletic/collections/neon-protocol", image: "/media/pa/campaign-neon.svg", position: 0 },
  { brand: "proathletic", placement: "promo", title: "Train Heavy", subtitle: "IRON strength collection", cta_label: "Shop Iron", cta_href: "/proathletic/collections/iron", image: "/media/pa/campaign-iron.svg", position: 0 },
  { brand: "proathletic", placement: "promo", title: "Recover Right", subtitle: "Fleece & loopback for rest days", cta_label: "Shop Recovery", cta_href: "/proathletic/collections/recovery", image: "/media/pa/campaign-recovery.svg", position: 1 },
  { brand: "proathletic", placement: "video", title: "DISCIPLINE IS DAILY", subtitle: "IRON — strength kit for the reps nobody sees.", cta_label: "Shop Iron", cta_href: "/proathletic/collections/iron", secondary_label: null, secondary_href: null, image: `${V}pa-box.jpg`, video: `${V}pa-box.mp4`, mobile_video: `${V}pa-box-mobile.mp4`, position: 0 },
  { brand: "proathletic", placement: "partners", title: "Partners background", subtitle: null, cta_label: null, cta_href: null, secondary_label: null, secondary_href: null, image: `${V}pa-partners.jpg`, video: `${V}pa-partners.mp4`, mobile_video: `${V}pa-partners-mobile.mp4`, position: 0 },
  { brand: "proathletic", placement: "video", title: "MOVE WITH INTENT", subtitle: "VELOCITY — featherweight run kit, engineered for speed.", cta_label: "Shop Velocity", cta_href: "/proathletic/collections/velocity", secondary_label: null, secondary_href: null, image: `${V}pa-sprint.jpg`, video: `${V}pa-sprint.mp4`, mobile_video: `${V}pa-sprint-mobile.mp4`, position: 1 },
];

// PLACEHOLDER partners only — no real partnerships are implied. They are flagged
// is_placeholder (the storefront labels them) and are meant to be replaced or
// deleted in /admin → Partners.
export const partners = [
  { name: "Placeholder Partner 01", logo: "/media/partners/placeholder-01.svg", website_url: null, description: "Placeholder — add your partner in /admin → Partners.", brands: ["tyn", "proathletic"], position: 0 },
  { name: "Placeholder Partner 02", logo: "/media/partners/placeholder-02.svg", website_url: null, description: "Placeholder — add your partner in /admin → Partners.", brands: ["tyn"], position: 1 },
  { name: "Placeholder Partner 03", logo: "/media/partners/placeholder-03.svg", website_url: null, description: "Placeholder — add your partner in /admin → Partners.", brands: ["proathletic"], position: 2 },
  { name: "Placeholder Partner 04", logo: "/media/partners/placeholder-04.svg", website_url: null, description: "Placeholder — add your partner in /admin → Partners.", brands: ["tyn", "proathletic"], position: 3 },
  { name: "Placeholder Partner 05", logo: "/media/partners/placeholder-05.svg", website_url: null, description: "Placeholder — add your partner in /admin → Partners.", brands: ["tyn", "proathletic"], position: 4 },
];

export const settings = [
  {
    brand: "tyn", store_name: "TYN", tagline: "Kazakh heritage × modern streetwear",
    announcements: ["Free delivery across Kazakhstan on orders over 30 000 ₸", "New: ASYQPA slow-life drop", "Designed in Almaty · Made for the world"],
    contact_email: "hello@tyn.kz", phone: "+7 700 000 00 00", address: "Almaty, Kazakhstan", instagram: "https://www.instagram.com/pro.tyn.kz",
    currency: "KZT", shipping_flat: 2000, free_shipping_threshold: 30000, tax_rate: 0, tax_included: true,
    sections: { hero: true, marquee: true, collections: true, new_arrivals: true, campaign: true, bestsellers: true, story: true, promo: true, newsletter: true, video: true, partners: true },
  },
  {
    brand: "proathletic", store_name: "PROATHLETIC", tagline: "Performance apparel for athletes who train with intent",
    announcements: ["Free delivery on orders over 30 000 ₸", "NEON PROTOCOL — limited drop now live", "30-day returns on unworn kit"],
    contact_email: "team@proathletic.kz", phone: "+7 700 000 00 01", address: "Almaty, Kazakhstan", instagram: "https://www.instagram.com/pro.tyn.kz",
    currency: "KZT", shipping_flat: 2000, free_shipping_threshold: 30000, tax_rate: 0, tax_included: true,
    sections: { hero: true, marquee: true, collections: true, new_arrivals: true, campaign: true, bestsellers: true, story: true, promo: true, newsletter: true, video: true, partners: true },
  },
];

/** One row for the whole site: main video, WhatsApp number (set it in /admin → Site), contacts. */
export const site = {
  hero_video_url: "/media/video/pa-run.mp4", hero_mobile_video_url: "/media/video/pa-run-mobile.mp4", hero_poster_url: "/media/video/pa-run.jpg",
  whatsapp_number: null, contact_email: "hello@tyn.kz", phone: "+7 700 000 00 00", address: "Almaty, Kazakhstan",
  instagram: "https://www.instagram.com/pro.tyn.kz", tiktok: null, youtube: null,
};

// ------------------------------------------------------------ build rows --
function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return Math.abs(h);
}
function skuPart(s) {
  return s.normalize("NFD").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 4);
}

function build(brand, list, idx0) {
  return list.map((p, i) => {
    const prefix = brand === "tyn" ? "TYN" : "PA";
    const images = p.art
      ? p.colors.flatMap((c) => [
          { url: `/media/${brand === "tyn" ? "tyn" : "pa"}/${p.slug}-${c.key}-front.svg`, alt: `${p.name} in ${c.name} — front`, color: c.name },
          { url: `/media/${brand === "tyn" ? "tyn" : "pa"}/${p.slug}-${c.key}-back.svg`, alt: `${p.name} in ${c.name} — back`, color: c.name },
        ])
      : p.images.map((n, k) => ({ url: `${T}${n}.jpg`, alt: `${p.name} — view ${k + 1}`, color: k < 2 ? p.colors[0].name : null }));
    const variants = p.colors.flatMap((c) =>
      p.sizes.map((s) => {
        const h = hash(`${p.slug}|${c.key}|${s}`);
        const stock = h % 9 === 0 ? 0 : h % 5 === 0 ? (h % 3) + 1 : (h % 22) + 4;
        return { sku: `${prefix}-${skuPart(p.slug)}${String(idx0 + i).padStart(2, "0")}-${skuPart(c.key)}-${s.replace(/\s/g, "")}`, color: c.name, color_hex: c.hex, size: s, stock };
      }),
    );
    const day = new Date(Date.UTC(2026, 10, 20) - (i * 3 + (p.flags.new ? 0 : 40)) * 86400000).toISOString();
    return {
      brand, slug: p.slug, name: p.name, category: p.category, collections: p.collections,
      short_description: p.short, description: p.description, details: p.details || [], specs: p.specs || {},
      price: p.price, sale_price: p.sale ?? null,
      is_featured: p.flags.featured, is_bestseller: p.flags.bestseller, is_new: p.flags.new, is_limited: !!p.flags.limited, is_published: true,
      created_at: day, position: i, images, variants, art: p.art ? { ...p.art, colors: p.colors } : null,
    };
  });
}

export const products = [...build("tyn", tynProducts, 1), ...build("proathletic", paProducts, 1)];
