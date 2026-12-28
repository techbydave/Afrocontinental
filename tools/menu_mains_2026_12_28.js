// One-time menu clean-up (Dec 28, 2026), run in the browser on afrocontinental.online/dashboard/ while signed in.
// Turns the one-line-per-combo sheet items back into one dish per main with "choose your ..." options and add-ons,
// puts every main dish in one "Main Dishes" section, and removes the duplicates.
// The original dish rows (with their photos) are reused; only the combo rows added earlier today are deleted.
window.AFRO_MAINS_UPDATE = async function (sb, { dryRun = true } = {}) {
  const log = [];
  const must = (r, what) => { if (r.error) throw new Error(what + ": " + r.error.message); return r.data; };
  const cats = must(await sb.from("afro_categories").select("*"), "categories");
  const items = must(await sb.from("afro_menu_items").select("*"), "items");
  const catId = n => cats.find(c => c.name === n)?.id;
  const byName = (n, cat) => items.find(i => i.name === n && (cat == null || i.category_id === cat));
  const ch = (name, price = 0) => ({ name, price, available: true });
  const one = (name, choices) => ({ name, min: 1, max: 1, required: true, choices });
  const keep = (it, idx) => (it?.options || []).filter((_, k) => idx.includes(k));
  const NO_NARI = c => !/nari|wrewre|tilapia/i.test(c.name);
  const soups = it => (it.options?.[0]?.choices || []).filter(NO_NARI).map(c => ch(c.name, 0));

  const RICE = catId("Rice Dishes"), TRAD = catId("Traditional Dishes"), FRIED = catId("Fried Dishes"), TRAYS = catId("Party Trays");
  const SHEET_CATS = ["Fufu", "Banku", "Konkonte", "Rice Ball", "Jollof", "Fried Rice", "Waakye", "White Rice with Tomato Stew", "White Rice with Spinach Stew", "White Rice and Soup", "Plantain and Beans", "Cooked Yam", "Fried Yam", "Diehuo"].map(catId).filter(Boolean);
  if (!RICE) throw new Error("Rice Dishes category not found (already run?)");

  const jol = byName("Jollof Rice and coleslaw"), wak = byName("Waakye and coleslaw"), fr = byName("Vegetable Fried Rice with coleslaw"),
    wrs = byName("White Rice and Stew"), wrsoup = byName("White rice and soup", RICE), fufu = byName("Fufu", TRAD), banku = byName("Banku", TRAD),
    kon = byName("Konkonte", TRAD), emu = byName("Emutuo"), pb = byName("Fried Plantain and Beans"), cy = byName("Cooked Yam", TRAD),
    fy = byName("Fried Yam with Peppers and Shito"), tray = byName("Jollof and Chicken with Salad");
  for (const [n, v] of Object.entries({ jol, wak, fr, wrs, wrsoup, fufu, banku, kon, emu, pb, cy, fy, tray })) if (!v) throw new Error("Missing original dish: " + n);
  const fufuSoups = (fufu.options[0].choices || []).filter(NO_NARI).map(c => ch(c.name, 0));
  const addOnsWhiteRice = keep(wrs, [2, 3]);

  // [row to reuse or null for new, fields]
  const MAINS = [
    [jol, { name: "Jollof rice", price: 20, description: "Spicy one-pot tomato rice, served with coleslaw and egg.", featured: true,
      options: [one("Choose your meat", [ch("Chicken"), ch("Whiting fish"), ch("Fried chicken", .5), ch("Beef", .5), ch("Chicken suya", 1), ch("Goat suya", 2), ch("Gizzard", 3), ch("Beef suya", 4), ch("Peppered goat", 5.99), ch("Fried tilapia", 6), ch("Red snapper", 7), ch("Grilled tilapia", 8), ch("Grilled snapper", 9)]), ...keep(jol, [1, 2])] }],
    [fr, { name: "Fried rice", price: 21, description: "Savoury fried rice with mixed vegetables.", featured: true,
      options: [one("Choose your meat", [ch("Chicken"), ch("Fried chicken", .5), ch("Goat suya", 1), ch("Chicken suya", 1)]), ...keep(fr, [1])] }],
    [wak, { name: "Waakye", price: 21, description: "Rice and black-eyed beans with stew, spaghetti, shito and gari.", featured: true,
      options: [one("Choose your meat", [ch("Beef, fish and cow foot"), ch("Chicken"), ch("Choffi (turkey tail)"), ch("Fried chicken"), ch("Goat meat only", 2)]), ...keep(wak, [1, 2])] }],
    [wrs, { name: "White rice and tomato stew", price: 19, description: "White rice with tomato stew.", featured: false,
      options: [one("Choose your meat", [ch("Whiting fish"), ch("Chicken"), ch("Choffi (turkey tail)", 1)]), ...addOnsWhiteRice] }],
    [null, { name: "White rice and spinach stew", price: 20, description: "White rice with spinach stew.", featured: false,
      options: [one("Choose your meat", [ch("Whiting fish"), ch("Chicken"), ch("Beef", 1)]), ...addOnsWhiteRice] }],
    [wrsoup, { name: "White rice and soup", price: 18, description: "White rice with your choice of soup. Any soup except Nari soup and tilapia light soup.", featured: false,
      options: [one("Choose your soup", soups(wrsoup)), ...keep(wrsoup, [1])] }],
    [fufu, { name: "Fufu", price: 21, description: "Plantain fufu in your choice of soup.", featured: true, options: [one("Choose your soup", fufuSoups)] }],
    [banku, { name: "Banku", price: 21, description: "Smooth corn and cassava dough with your choice of stew or soup.", featured: true,
      options: [one("Choose your stew or soup", [ch("Okro stew (beef, cow foot and fish)"), ch("Chicken soup"), ch("Light soup"), ch("Peanut soup"), ch("Palm nut soup (assorted)"), ch("Nari soup", 2)])] }],
    [kon, { name: "Konkonte", price: 21, description: "Cassava flour konkonte. Any soup except Nari soup and tilapia light soup.", featured: false, options: [one("Choose your soup", soups(kon))] }],
    [emu, { name: "Rice ball (emutuo)", price: 21, description: "Steamed rice ball. Any soup except Nari soup and tilapia light soup.", featured: false, options: [one("Choose your soup", soups(emu))] }],
    [pb, { name: "Plantain and beans", price: 21, description: "Fried plantain with beans stew.", featured: false,
      options: [one("Choose your meat", [ch("Whiting fish"), ch("Chicken"), ch("Beef", 1), ch("Choffi (turkey tail)", 1)])] }],
    [cy, { name: "Cooked yam", price: 21, description: "Boiled yam with spinach stew.", featured: false, options: [one("Choose your meat", [ch("Baked chicken"), ch("Whiting fish")])] }],
    [fy, { name: "Fried yam", price: 21, description: "Fried yam with peppers and shito.", featured: true,
      options: [one("Choose your meat", [ch("Baked chicken"), ch("Fried chicken", 1), ch("Choffi (turkey tail)", 2), ch("Whiting fish", 2), ch("Red snapper", 6), ch("Grilled red snapper", 7)])] }],
    [null, { name: "Diehuo", price: 20, description: "", featured: false, options: [one("Choose", [ch("Regular"), ch("Goat meat only", 4)])] }],
  ];
  const MOVE = [byName("Fante Fante"), byName("Attiekke"), byName("Half Yam Half Plantain with Pepper/Shito"), byName("Kelewele and gizzard"), byName("Indomie (sausage)")].filter(Boolean);

  // Party trays: one dish each with a size choice
  const trayRows = items.filter(i => i.category_id === TRAYS && i.id !== tray.id);
  const wTray = trayRows.find(i => /^waakye tray \(small\)/i.test(i.name)), fTray = trayRows.find(i => /^fried rice tray \(small\)/i.test(i.name));
  const size = large => [one("Choose your size", [ch("Small"), ch("Large", large)])];
  const TRAY_SET = [[tray, { name: "Jollof party tray", price: 90, description: "A party tray of jollof rice. Please order 48 hours ahead.", options: size(90) }],
    [wTray || null, { name: "Waakye party tray", price: 105, description: "A party tray of waakye. Please order 48 hours ahead.", options: size(105) }],
    [fTray || null, { name: "Fried rice party tray", price: 95, description: "A party tray of fried rice. Please order 48 hours ahead.", options: size(95) }]];
  const keepTray = new Set(TRAY_SET.map(t => t[0]?.id).filter(Boolean));

  // 1. Rename "Rice Dishes" to "Main Dishes" and order the sections
  log.push(`~ section "Rice Dishes" -> "Main Dishes"`);
  if (!dryRun) must(await sb.from("afro_categories").update({ name: "Main Dishes", sort: 0 }).eq("id", RICE), "rename");
  const ORDER = [["Sides", 1], ["Add-Ons", 2], ["Party Trays", 3], ["Beverages", 4]];
  for (const [n, s] of ORDER) if (catId(n) && !dryRun) must(await sb.from("afro_categories").update({ sort: s }).eq("id", catId(n)), "sort " + n);

  // 2. Main dishes
  let sort = 0;
  for (const [row, f] of MAINS) {
    const patch = { ...f, category_id: RICE, sort: sort++, hidden: false, in_stock: true };
    if (row) { log.push(`~ ${row.name} -> ${f.name} $${f.price.toFixed(2)} (${f.options.length} option groups)`); if (!dryRun) must(await sb.from("afro_menu_items").update(patch).eq("id", row.id), "update " + f.name); }
    else { log.push(`+ ${f.name} $${f.price.toFixed(2)}`); if (!dryRun) must(await sb.from("afro_menu_items").insert({ ...patch, image_url: null, rating: null }), "insert " + f.name); }
  }
  for (const it of MOVE) { log.push(`> ${it.name} -> Main Dishes`); if (!dryRun) must(await sb.from("afro_menu_items").update({ category_id: RICE, sort: sort++ }).eq("id", it.id), "move " + it.name); }

  // 3. Party trays
  let ts = 0;
  for (const [row, f] of TRAY_SET) {
    const patch = { ...f, category_id: TRAYS, sort: ts++, hidden: false, in_stock: true };
    if (row) { log.push(`~ ${row.name} -> ${f.name} $${f.price} (large +$${f.options[0].choices[1].price})`); if (!dryRun) must(await sb.from("afro_menu_items").update(patch).eq("id", row.id), "tray " + f.name); }
    else { log.push(`+ ${f.name}`); if (!dryRun) must(await sb.from("afro_menu_items").insert({ ...patch, featured: false, image_url: null, rating: null }), "tray " + f.name); }
  }

  // 4. Duplicates: the per-combo rows from earlier today, extra tray rows, and the grilled tilapia side (Tilapia already offers grilled at $17)
  const del = items.filter(i => SHEET_CATS.includes(i.category_id) || (i.category_id === TRAYS && !keepTray.has(i.id)));
  log.push(`- delete ${del.length} duplicate combo rows`);
  if (!dryRun) for (let k = 0; k < del.length; k += 50) must(await sb.from("afro_menu_items").delete().in("id", del.slice(k, k + 50).map(i => i.id)), "delete combos");
  const gt = byName("Grilled Tilapia", catId("Sides")), tl = byName("Tilapia", catId("Sides"));
  if (gt && tl && !gt.hidden) { log.push("- hide side Grilled Tilapia (same as Tilapia, grilled +$1)"); if (!dryRun) must(await sb.from("afro_menu_items").update({ hidden: true }).eq("id", gt.id), "hide grilled tilapia"); }

  // 5. Empty sections
  const emptyCats = [...SHEET_CATS, TRAD, FRIED].filter(Boolean);
  log.push(`- delete ${emptyCats.length} empty sections`);
  if (!dryRun) {
    const left = must(await sb.from("afro_menu_items").select("id,name,category_id").in("category_id", emptyCats), "check empty");
    if (left.length) throw new Error("Sections not empty: " + left.map(i => i.name).join(", "));
    must(await sb.from("afro_categories").delete().in("id", emptyCats), "delete sections");
  }
  return log;
};
