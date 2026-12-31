// Menu fixes from Kwabi's notes (Dec 31, 2026). Run in the browser on afrocontinental.online/dashboard/ while signed in:
//   await AFRO_MENU_FIX(sb, { dryRun: true })   then   await AFRO_MENU_FIX(sb, { dryRun: false })
// 1. Half Yam Half Plantain: $21
// 2. Nari (wrewre) soup back on Fufu, Konkonte and Rice ball (+$2, same as Banku with Nari)
// 3. "Fufu only" back on the menu (the hidden Fufu Ball add-on, $6), and the Konkonte Ball add-on back too
// 4. Fried and grilled tilapia on Fried yam
window.AFRO_MENU_FIX = async function (sb, { dryRun = true } = {}) {
  const log = [];
  const must = (r, what) => { if (r.error) throw new Error(what + ": " + r.error.message); return r.data; };
  const items = must(await sb.from("afro_menu_items").select("*"), "items");
  const find = n => { const it = items.find(i => i.name === n); if (!it) throw new Error("Not found: " + n); return it; };
  const ch = (name, price = 0) => ({ name, price, available: true });
  const save = async (it, patch, what) => { log.push("~ " + it.name + ": " + what); if (!dryRun) must(await sb.from("afro_menu_items").update(patch).eq("id", it.id), it.name); };

  const hyhp = find("Half Yam Half Plantain with Pepper/Shito");
  if (hyhp.price !== 21) await save(hyhp, { price: 21 }, `price ${hyhp.price} -> 21`);

  const NARI = [ch("Nari (wrewre) soup with goat meat, fish and cowfoot", 2), ch("Nari (wrewre) soup with chicken", 2)];
  for (const n of ["Fufu", "Konkonte", "Rice ball (emutuo)"]) {
    const it = find(n);
    const opts = JSON.parse(JSON.stringify(it.options || []));
    const g = opts.find(o => /soup/i.test(o.name));
    if (!g) throw new Error("No soup choice on " + n);
    const add = NARI.filter(c => !g.choices.some(x => x.name === c.name));
    if (!add.length) continue;
    g.choices.push(...add);
    const description = (it.description || "").replace("Any soup except Nari soup and tilapia light soup.", "Any soup except tilapia light soup.");
    await save(it, { options: opts, description }, "add " + add.map(c => c.name + " +$" + c.price).join(", "));
  }

  const fy = find("Fried yam");
  { const opts = JSON.parse(JSON.stringify(fy.options));
    const g = opts[0];
    const add = [ch("Fried tilapia", 5), ch("Grilled tilapia", 6)].filter(c => !g.choices.some(x => x.name.toLowerCase() === c.name.toLowerCase()));
    if (add.length) {
      g.choices.push(...add);
      g.choices.sort((a, b) => a.price - b.price);
      await save(fy, { options: opts }, "add " + add.map(c => c.name + " +$" + c.price).join(", "));
    } }

  const fufuBall = find("Fufu Ball");
  await save(fufuBall, { hidden: false, in_stock: true, name: "Fufu only", description: "Plantain fufu on its own, no soup." }, "unhide, rename to Fufu only");
  const konBall = find("Konkonte Ball");
  if (konBall.hidden) await save(konBall, { hidden: false, in_stock: true }, "unhide");

  console.log((dryRun ? "[dry run]\n" : "") + log.join("\n"));
  return log;
};
