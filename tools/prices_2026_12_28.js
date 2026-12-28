// One-time menu update from the restaurant's price sheet (Dec 28, 2026). Run in the browser console of
// afrocontinental.online/dashboard/ while signed in. Old dishes the sheet replaces are HIDDEN, not deleted,
// so they can be shown again from the dashboard. Re-running it is safe: it skips what's already there.
window.AFRO_PRICE_UPDATE = async function (sb, { dryRun = false } = {}) {
  const log = [];
  const NOT_NARI = "Any soup except Nari soup and tilapia light soup.";
  // [category, description used for each item, [[item name, price], ...]]
  const SHEET = [
    ["Fufu", "Plantain fufu in your choice of soup.", [["Fufu with light soup", 21], ["Fufu with peanut soup", 21], ["Fufu with palmnut soup", 21], ["Fufu with chicken soup", 21], ["Fufu with chicken peanut soup", 21]]],
    ["Banku", "Smooth corn and cassava dough with your choice of stew or soup.", [["Banku with okro stew", 21], ["Banku with chicken soup", 21], ["Banku with light soup", 21], ["Banku with peanut soup", 21], ["Banku with palmnut soup", 21], ["Banku with Nari soup", 23]]],
    ["Konkonte", "Cassava flour konkonte. " + NOT_NARI, [["Konkonte with soup", 21]]],
    ["Rice Ball", "Steamed rice ball (emutuo). " + NOT_NARI, [["Rice ball with soup", 21]]],
    ["Jollof", "Spicy one-pot tomato rice, served with coleslaw and egg.", [["Jollof with chicken", 20], ["Jollof with goat suya", 22], ["Jollof with fried chicken", 20.5], ["Jollof with gizzard", 23], ["Jollof with beef", 20.5], ["Jollof with beef suya", 24], ["Jollof with chicken suya", 21], ["Jollof with peppered goat", 25.99], ["Jollof with fried tilapia", 26], ["Jollof with red snapper", 27], ["Jollof with grilled tilapia", 28], ["Jollof with grilled snapper", 29], ["Jollof with whiting fish", 20]]],
    ["Fried Rice", "Savoury fried rice with mixed vegetables.", [["Fried rice with chicken", 21], ["Fried rice with goat suya", 22], ["Fried rice with chicken suya", 22], ["Fried rice with fried chicken", 21.5]]],
    ["Waakye", "Rice and black-eyed beans with stew, spaghetti, shito and gari.", [["Waakye with beef, fish and cow foot", 21], ["Waakye with chicken", 21], ["Waakye with goat meat only", 23], ["Waakye with choffi (turkey tail)", 21], ["Waakye with fried chicken", 21]]],
    ["White Rice with Tomato Stew", "White rice with tomato stew.", [["White rice and tomato stew with whiting fish", 19], ["White rice and tomato stew with chicken", 19], ["White rice and tomato stew with choffi (turkey tail)", 20]]],
    ["White Rice with Spinach Stew", "White rice with spinach stew.", [["White rice and spinach stew with whiting fish", 20], ["White rice and spinach stew with chicken", 20], ["White rice and spinach stew with beef", 21]]],
    ["White Rice and Soup", NOT_NARI, [["White rice and soup", 18]]],
    ["Plantain and Beans", "Fried plantain with beans stew.", [["Plantain and beans with whiting fish", 21], ["Plantain and beans with chicken", 21], ["Plantain and beans with beef", 22], ["Plantain and beans with choffi (turkey tail)", 22]]],
    ["Cooked Yam", "Boiled yam with spinach stew.", [["Cooked yam with baked chicken", 21], ["Cooked yam with whiting fish", 21]]],
    ["Fried Yam", "Fried yam with peppers and shito.", [["Fried yam with choffi (turkey tail)", 23], ["Fried yam with whiting fish", 23], ["Fried yam with red snapper", 27], ["Fried yam with baked chicken", 21], ["Fried yam with fried chicken", 22], ["Fried yam with grilled red snapper", 28]]],
    ["Diehuo", "", [["Diehuo (regular)", 20], ["Diehuo with goat meat only", 24]]],
  ];
  const TRAYS = [["Jollof tray (small)", 90], ["Jollof tray (large)", 180], ["Waakye tray (small)", 105], ["Waakye tray (large)", 210], ["Fried rice tray (small)", 95], ["Fried rice tray (large)", 190]];
  // Sides on the sheet that already exist: [existing name, new price, new name]
  const SIDE_PRICES = [["Baked Chicken", 7, "Baked chicken only"], ["Jollof", 8, "Jollof only"], ["Fried Yam", 12.99, "Fried yam only"], ["Banga Mary Fish (Whiting fish)", 8, "Whiting fish (banga mary)"],
    ["Fried Rice", 12, "Fried rice only"], ["Spinach Stew", 8, "Spinach stew only"], ["Grilled Red Snapper", 18, "Grilled red snapper"], ["Banku Ball", 6, "Banku ball"], ["Beef", 8, "Beef only"]];
  // Old dishes the sheet replaces (hidden), and where their photo goes.
  const REPLACED = { "Jollof Rice and coleslaw": "Jollof with chicken", "Waakye and coleslaw": "Waakye with beef, fish and cow foot", "Vegetable Fried Rice with coleslaw": "Fried rice with chicken",
    "Emutuo": "Rice ball with soup", "White Rice and Stew": "White rice and tomato stew with chicken", "White rice and soup": null, "Fufu": "Fufu with light soup", "Banku": "Banku with okro stew",
    "Cooked Yam": "Cooked yam with baked chicken", "Konkonte": "Konkonte with soup", "Fried Yam with Peppers and Shito": "Fried yam with choffi (turkey tail)",
    "Fried Plantain and Beans": "Plantain and beans with whiting fish", "Jollof and Chicken with Salad": "Jollof tray (small)" };

  const must = (r, what) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };
  let cats = must(await sb.from("afro_categories").select("*").order("sort"), "categories");
  let items = must(await sb.from("afro_menu_items").select("*").order("sort"), "items");
  const byName = (n, catId) => items.find((i) => i.name.toLowerCase() === n.toLowerCase() && (catId == null || i.category_id === catId));
  const catByName = (n) => cats.find((c) => c.name.toLowerCase() === n.toLowerCase());

  async function ensureCat(name, sort) {
    let c = catByName(name);
    if (!c) {
      log.push(`+ section ${name}`);
      if (!dryRun) { c = must(await sb.from("afro_categories").insert({ name, sort }).select().single(), `add ${name}`); cats.push(c); }
      else c = { id: `new:${name}`, name, sort };
    } else if (c.sort !== sort) { log.push(`~ section ${name} order ${c.sort} -> ${sort}`); if (!dryRun) must(await sb.from("afro_categories").update({ sort }).eq("id", c.id), `sort ${name}`); }
    return c;
  }
  async function ensureItem(catId, name, price, description, sort, extra = {}) {
    const ex = byName(name, typeof catId === "number" ? catId : null);
    if (ex) {
      const patch = {};
      if (Number(ex.price) !== price) patch.price = price;
      if (ex.hidden) patch.hidden = false;
      if (ex.category_id !== catId && typeof catId === "number") patch.category_id = catId;
      if (Object.keys(patch).length) { log.push(`~ ${name}: ${JSON.stringify(patch)}`); if (!dryRun) must(await sb.from("afro_menu_items").update(patch).eq("id", ex.id), name); }
      return ex;
    }
    log.push(`+ ${name} $${price.toFixed(2)}`);
    const row = { category_id: catId, name, price, description, in_stock: true, hidden: false, featured: false, sort, ...extra };
    if (dryRun) return row;
    const r = must(await sb.from("afro_menu_items").insert(row).select().single(), `add ${name}`);
    items.push(r); return r;
  }

  // 1) The sheet's sections first, in its order; leftover dishes, sides, add-ons, trays and drinks after.
  let sort = 0;
  const photos = {};
  for (const [oldName, newName] of Object.entries(REPLACED)) {
    const old = items.find((i) => i.name === oldName);
    if (old?.image_url && newName) photos[newName] = { image_url: old.image_url, featured: !!old.featured };
  }
  for (const [catName, desc, rows] of SHEET) {
    const c = await ensureCat(catName, sort++);
    let s = 0;
    for (const [name, price] of rows) await ensureItem(c.id, name, price, desc, s++, photos[name] || {});
  }
  for (const name of ["Traditional Dishes", "Fried Dishes", "Rice Dishes"]) { const c = catByName(name); if (c) await ensureCat(name, sort++); }
  const sides = await ensureCat("Sides", sort++);
  await ensureCat("Add-Ons", sort++);
  const party = catByName("Party-Sized Dishes") || catByName("Party Trays");
  if (party && party.name !== "Party Trays") { log.push("~ section Party-Sized Dishes -> Party Trays"); if (!dryRun) must(await sb.from("afro_categories").update({ name: "Party Trays" }).eq("id", party.id), "rename trays"); party.name = "Party Trays"; }
  const trays = party ? await ensureCat("Party Trays", sort++) : await ensureCat("Party Trays", sort++);
  await ensureCat("Beverages", sort++);

  // 2) Sides: new prices (and clearer names) on the existing rows, plus salad.
  for (const [oldName, price, newName] of SIDE_PRICES) {
    const it = byName(oldName) || byName(newName);
    if (!it) { await ensureItem(sides.id, newName, price, "", 50); continue; }
    const patch = {};
    if (Number(it.price) !== price) patch.price = price;
    if (it.name !== newName) patch.name = newName;
    if (it.hidden) patch.hidden = false;
    if (Object.keys(patch).length) { log.push(`~ ${oldName}: ${JSON.stringify(patch)}`); if (!dryRun) must(await sb.from("afro_menu_items").update(patch).eq("id", it.id), oldName); }
  }
  await ensureItem(sides.id, "Salad only", 6, "Fresh side salad.", 0);
  // 3) Party trays
  let t = 0;
  for (const [name, price] of TRAYS) await ensureItem(trays.id, name, price, name.startsWith("Jollof") ? "A party tray of jollof rice." : name.startsWith("Waakye") ? "A party tray of waakye." : "A party tray of fried rice.", t++, photos[name] || {});
  // 4) Hide the old dishes the sheet replaces.
  for (const oldName of Object.keys(REPLACED)) {
    const sheetCats = new Set(SHEET.map(([n]) => catByName(n)?.id).filter((x) => x != null));
    const old = items.find((i) => i.name === oldName && !i.hidden && !sheetCats.has(i.category_id));
    if (old) {
      log.push(`- hide ${oldName}`);
      if (!dryRun) must(await sb.from("afro_menu_items").update({ hidden: true, featured: false }).eq("id", old.id), `hide ${oldName}`);
    }
  }
  return log;
};
