// Restaurant's changes (Jan 2, 2027): waakye is goat (no beef), Kelewele side $10, Fufu $23, no extra rice on waakye or jollof.
// Run on the dashboard while signed in: await AFRO_MENU_FIX(sb, { dryRun: true }) then false
window.AFRO_MENU_FIX = async function (sb, { dryRun = true } = {}) {
  const must = (r, w) => { if (r.error) throw new Error(w + ": " + r.error.message); return r.data; };
  const items = must(await sb.from("afro_menu_items").select("*"), "items"), log = [], plan = [];
  const find = (n, cat) => { const h = items.filter(i => i.name === n && i.category_id === cat); if (h.length !== 1) throw new Error(h.length + " rows: " + n); return h[0]; };
  for (const [n, cat, price] of [["Kelewele", 4, 10], ["Fufu", 1, 23]]) { const it = find(n, cat); if (it.price !== price) { plan.push([it, { price }]); log.push(`${n}: $${it.price} -> $${price}`); } }
  for (const [n, cat] of [["Waakye", 1], ["Jollof rice", 1], ["Waakye only", 4], ["Jollof only", 4]]) {
    const it = find(n, cat), options = JSON.parse(JSON.stringify(it.options)), notes = [];
    for (const g of options) {
      for (const c of g.choices) if (n === "Waakye" && c.name === "Beef, fish and cow foot") { c.name = "Goat meat, fish and cow foot"; notes.push("beef -> goat meat"); }
      const k = g.choices.filter(c => c.name !== "Rice");
      if (k.length !== g.choices.length) { g.choices = k; g.max = Math.min(g.max, k.length); notes.push("remove extra Rice"); }
    }
    if (notes.length) { plan.push([it, { options }]); log.push(n + ": " + notes.join(", ")); }
  }
  if (!dryRun) for (const [it, patch] of plan) { const r = must(await sb.from("afro_menu_items").update(patch).eq("id", it.id).select("id"), it.name); if (r.length !== 1) throw new Error("Not saved: " + it.name); }
  return (dryRun ? "[dry run]\n" : "[saved]\n") + log.join("\n");
};
