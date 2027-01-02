// Match the website menu to the Uber Eats menu (read Jan 2, 2027). Run on afrocontinental.online/dashboard/ while signed in:
//   await AFRO_UBER_MATCH(sb, { dryRun: true })   then   await AFRO_UBER_MATCH(sb, { dryRun: false })
// Only adds choices, corrects surcharges and unhides Grilled Tilapia. Nothing that is website-only is removed.
window.AFRO_UBER_MATCH = async function (sb, { dryRun = true } = {}) {
  const log = [], plan = [];
  const must = (r, what) => { if (r.error) throw new Error(what + ": " + r.error.message); return r.data; };
  const items = must(await sb.from("afro_menu_items").select("*"), "items");
  const SET = {
    "Jollof rice": { add: [["Choffi (turkey tail)", 2]] },
    "Fried rice": { add: [["Choffi (turkey tail)", 2], ["Beef suya", 4], ["Peppered goat", 5.99]], patch: { description: "Savoury fried rice with mixed vegetables, served with coleslaw." } },
    "Waakye": { patch: { description: "Rice and black-eyed beans with stew, spaghetti, shito and gari, served with coleslaw." } },
    "White rice and spinach stew": { add: [["Choffi (turkey tail)", 1]] },
    "White rice and soup": { add: [["Tilapia light soup", 3]], patch: { description: "White rice with your choice of soup." } },
    "Fufu": { add: [["Tilapia light soup", 4.25]] },
    "Konkonte": { add: [["Tilapia light soup", 4.25]], patch: { description: "Cassava flour konkonte in your choice of soup." } },
    "Rice ball (emutuo)": { add: [["Tilapia light soup", 4.25]], patch: { description: "Steamed rice ball in your choice of soup." } },
    "Banku": { group: "Choose your stew, soup or fish", add: [["Fried tilapia", 5], ["Grilled tilapia", 7], ["Red snapper, peppers and shito", 7], ["Grilled red snapper", 7]], patch: { description: "Smooth corn and cassava dough with your choice of stew, soup or fish." } },
    "Cooked yam": { add: [["Beef", 1]] },
    "Half Yam Half Plantain with Pepper/Shito": { price: [["Banga Mary Fish", 2], ["Fried Tilapia", 5], ["Red Snapper", 6], ["Grilled Tilapia", 6], ["Grilled Red Snapper", 7]] },
    "Soup": { price: [["Nari (wrewre) soup with goat meat, fish and cowfoot", 2], ["Nari (wrewre) soup with chicken", 2]] },
    "Jollof party tray": { price: [["Large", 80]], patch: { description: "A party tray of jollof rice and chicken with salad. Please order 48 hours ahead." } },
    "Grilled Tilapia": { patch: { hidden: false, in_stock: true, description: "Served with a side of red pepper." } },
    "Whiting fish (banga mary)": { patch: { description: "Fried fish filet, 3 pieces." } },
  };
  for (const [name, s] of Object.entries(SET)) {
    const hit = items.filter(i => i.name === name);
    if (hit.length !== 1) throw new Error(hit.length + " rows named " + name);
    const it = hit[0], patch = {}, notes = [];
    for (const [k, v] of Object.entries(s.patch || {})) if (it[k] !== v) { patch[k] = v; notes.push(k + " -> " + v); }
    if (s.add || s.price || s.group) {
      const opts = JSON.parse(JSON.stringify(it.options)), g = opts[0];
      if (s.group && g.name !== s.group) { g.name = s.group; notes.push("group -> " + s.group); }
      for (const [n, p] of s.add || []) if (!g.choices.some(c => c.name.toLowerCase() === n.toLowerCase())) { g.choices.push({ name: n, price: p, available: true }); notes.push(`add ${n} +$${p}`); }
      for (const [n, p] of s.price || []) {
        const c = g.choices.find(c => c.name === n); if (!c) throw new Error(name + " has no " + n);
        if (c.price !== p) { notes.push(`${n} +$${c.price} -> +$${p}`); c.price = p; }
      }
      if (notes.length) { g.choices.sort((a, b) => a.price - b.price); patch.options = opts; }
    }
    if (notes.length) { plan.push([it, patch]); log.push("~ " + name + ": " + notes.join("; ")); }
  }
  if (!dryRun) for (const [it, patch] of plan) {
    const r = must(await sb.from("afro_menu_items").update(patch).eq("id", it.id).select("id"), it.name);
    if (r.length !== 1) throw new Error("Not saved (signed in?): " + it.name);
  }
  return (dryRun ? "[dry run]\n" : "[saved]\n") + log.join("\n");
};
