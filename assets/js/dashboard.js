/* Afro Continental — staff dashboard */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const C = window.AFRO;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => "$" + Number(n || 0).toFixed(2);
  const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: true, storageKey: "afro-dash-auth" } });
  const RANK = { staff: 1, manager: 2, owner: 3 };
  // Usernames (no "@") are stored as <name>@afro-staff.invalid, a reserved domain that can never receive mail.
  const STAFF_DOMAIN = "afro-staff.invalid";
  // Protected logins: shown with a fixed title and locked on the Team page (role, access, password and removal can't be changed).
  const PROTECTED = { "dave@techbydave.com": "UX designer" };
  const protectedTitle = email => PROTECTED[(email || "").toLowerCase()];
  // Sign-in usernames for logins that keep a real email (so "Forgot password" still works).
  const ALIASES = { dave: "dave@techbydave.com", admin: "admin@afrocontinental.online" };
  const toEmail = v => { v = String(v || "").trim().toLowerCase(); if (v.includes("@")) return v; const u = v.replace(/[^a-z0-9._-]/g, ""); return ALIASES[u] || u + "@" + STAFF_DOMAIN; };
  const isUsername = e => String(e || "").toLowerCase().endsWith("@" + STAFF_DOMAIN);
  const aliasOf = e => Object.keys(ALIASES).find(k => ALIASES[k] === String(e || "").toLowerCase());
  const display = e => (isUsername(e) ? e.split("@")[0] : aliasOf(e) || e);

  const S = { user: null, role: null, me: null, cats: [], items: [], settings: {}, msgs: [], range: 30, msgFilter: "all", charts: {} };
  const can = min => (RANK[S.role] || 0) >= RANK[min];

  /* ---------- UI helpers ---------- */
  let tT;
  function toast(msg, err) {
    const t = $("#toast"); t.textContent = msg; t.className = "toast show" + (err ? " err" : "");
    clearTimeout(tT); tT = setTimeout(() => (t.className = "toast"), 2600);
  }
  function show(id) { ["authView", "noAccessView", "appView"].forEach(v => ($("#" + v).hidden = v !== id)); }
  function note(el, msg, ok) { el.textContent = msg; el.className = "note " + (ok === undefined ? "" : ok ? "ok" : "err"); }

  /* ---------- Auth ---------- */
  $("#authForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target)); const email = toEmail(f.email), password = f.password;
    const n = $("#authNote"); note(n, "Signing in…");
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return note(n, error.message === "Invalid login credentials" ? "Wrong username/email or password." : error.message, false);
  });
  $("#forgotBtn").addEventListener("click", async () => {
    const raw = $("#authForm [name=email]").value.trim();
    if (!raw) return note($("#authNote"), "Type your email first, then tap Forgot password.", false);
    const email = toEmail(raw);
    if (isUsername(email)) return note($("#authNote"), "Usernames can't reset by email. Ask the owner to set a new password for you in Team logins.", false);
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split("#")[0] });
    note($("#authNote"), error ? error.message : "Password reset link sent. Check your email.", !error);
  });
  const signOut = async () => { await sb.auth.signOut(); location.reload(); };
  $("#signOut").addEventListener("click", signOut);
  $("#noAccessOut").addEventListener("click", signOut);

  sb.auth.onAuthStateChange(async (ev, session) => {
    if (ev === "PASSWORD_RECOVERY") {
      const pw = prompt("Choose a new password (at least 8 characters):");
      if (pw && pw.length >= 8) { const { error } = await sb.auth.updateUser({ password: pw }); toast(error ? error.message : "Password updated", !!error); }
    }
    if (ev === "SIGNED_IN" && !S.user) setTimeout(() => boot(session), 0);
    if (ev === "SIGNED_OUT") { S.user = null; show("authView"); }
  });

  let booting = false;
  async function boot(session) {
    if (!session) return show("authView");
    if (booting || S.user) return; booting = true;
    S.user = session.user;
    const { data: role } = await sb.rpc("afro_role");
    if (!role) { $("#noAccessEmail").textContent = display(S.user.email); return show("noAccessView"); }
    S.role = role;
    const { data: me } = await sb.from("afro_staff").select("*").ilike("email", S.user.email).maybeSingle();
    S.me = me || { email: S.user.email };
    $("#meName").textContent = S.me.name || display(S.user.email).split("@")[0];
    $("#meRole").textContent = protectedTitle(S.user.email) || role;
    $$("[data-min]").forEach(el => (el.hidden = !can(el.dataset.min)));
    $("#dashLink").textContent = location.href.split("#")[0];
    show("appView");
    await Promise.all([loadMenu(), loadSettings()]);
    if (can("manager")) { loadStats(); loadMessages(); }
    else { $("#kpis").innerHTML = ""; $(".grid2", $("#v-overview")).hidden = true; $("#visitsNote").textContent = "Website stats are visible to managers and the owner."; renderSoldOut(); }
    const v = location.hash.slice(1); if (v && $("#v-" + v) && !$(`.side nav [data-view="${v}"]`).hidden) go(v);
  }

  /* ---------- Navigation ---------- */
  const TITLES = { overview: "Overview", menu: "Menu & prices", messages: "Messages", downloads: "Flyers & business cards", settings: "Hours & info", team: "Team logins" };
  function go(v) {
    $$(".view").forEach(s => (s.hidden = s.id !== "v-" + v));
    $$(".side nav button").forEach(b => b.classList.toggle("active", b.dataset.view === v));
    $("#viewTitle").textContent = TITLES[v]; history.replaceState(null, "", "#" + v);
    $("#side").classList.remove("open");
    if (v === "team") loadTeam();
    if (v === "messages" && !can("manager")) { $("#msgList").innerHTML = ""; $("#msgStaffNote").hidden = false; }
    if (v === "downloads") renderBC();
  }
  $$(".side nav button").forEach(b => b.addEventListener("click", () => go(b.dataset.view)));
  $("#burger").addEventListener("click", () => $("#side").classList.toggle("open"));

  /* ---------- Overview ---------- */
  $$("#rangeSeg button").forEach(b => b.addEventListener("click", () => {
    $$("#rangeSeg button").forEach(x => x.classList.toggle("active", x === b)); S.range = +b.dataset.d; loadStats();
  }));
  async function loadStats() {
    const { data, error } = await sb.rpc("afro_visit_stats", { days: S.range });
    if (error) { $("#visitsNote").textContent = "Couldn't load visits: " + error.message; return; }
    const out = S.items.filter(i => !i.in_stock && !i.hidden).length;
    const unread = S.msgs.filter(m => !m.is_read).length;
    $("#kpis").innerHTML = [
      ["gold", data.today, "Visits today"], ["", data.total, `Visits (${S.range} days)`], ["", data.unique, "Unique visitors"],
      ["", data.all_time, "All-time visits"], ["", out, "Dishes sold out"], ["", unread, "Unread messages"]
    ].map(([c, v, l]) => `<div class="kpi ${c}"><b>${Number(v || 0).toLocaleString()}</b><span>${l}</span></div>`).join("");
    const labels = data.daily.map(d => new Date(d.day + "T12:00").toLocaleDateString("en-CA", { month: "short", day: "numeric" }));
    const vals = data.daily.map(d => d.visits);
    drawChart("visitsChart", { type: "line", data: { labels, datasets: [{ data: vals, borderColor: "#C4572A", backgroundColor: "rgba(242,169,0,.18)", fill: true, tension: .35, pointRadius: S.range > 30 ? 0 : 3, pointBackgroundColor: "#C4572A", borderWidth: 2.5 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#F1E8D8" } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } } } } });
    const dev = data.devices.length ? data.devices : [{ device: "No visits yet", n: 1 }];
    drawChart("deviceChart", { type: "doughnut", data: { labels: dev.map(d => d.device), datasets: [{ data: dev.map(d => d.n), backgroundColor: ["#C4572A", "#F2A900", "#0B7A4B", "#1B0F0A", "#C8102E"], borderWidth: 0 }] },
      options: { maintainAspectRatio: false, cutout: "62%", plugins: { legend: { position: "bottom" } } } });
    const max = Math.max(1, ...data.referrers.map(r => r.n));
    $("#refList").innerHTML = data.referrers.length ? data.referrers.map(r => `<li><span>${esc(r.referrer)}</span><b>${r.n}</b><div class="b"><span style="width:${(r.n / max) * 100}%"></span></div></li>`).join("") : `<li class="muted">No visits yet. Share the website link!</li>`;
    $("#visitsNote").textContent = "A visit is counted once per browser session. Visits from browsers signed in to this dashboard aren't counted.";
    renderSoldOut();
  }
  function drawChart(id, cfg) {
    if (!window.Chart) return;
    Chart.defaults.font.family = "DM Sans"; Chart.defaults.color = "#7A6452";
    S.charts[id]?.destroy(); S.charts[id] = new Chart($("#" + id), cfg);
  }
  function renderSoldOut() {
    const out = S.items.filter(i => !i.in_stock && !i.hidden);
    $("#soldOutList").innerHTML = out.length ? out.map(i => `<button class="chip" data-restock="${i.id}" title="Tap to mark back in stock">${esc(i.name)} ✕</button>`).join("") : `<span class="chip ok">Everything is in stock</span>`;
  }
  $("#soldOutList").addEventListener("click", e => { const b = e.target.closest("[data-restock]"); if (b) setStock(b.dataset.restock, true); });

  /* ---------- Menu ---------- */
  async function loadMenu() {
    const [c, i] = await Promise.all([sb.from("afro_categories").select("*").order("sort"), sb.from("afro_menu_items").select("*").order("sort")]);
    S.cats = c.data || []; S.items = i.data || [];
    $("#mCat").innerHTML = `<option value="all">All categories</option>` + S.cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
    $("#itemCat").innerHTML = S.cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
    $("#menuHint").textContent = can("manager") ? "Change a price or name and it saves automatically. Tap a photo to upload a new one. Changes show on the website instantly."
      : "Flip the switch when a dish runs out, and flip it back when the next pot is ready. Managers can change prices and photos.";
    renderMenu();
  }
  function renderMenu() {
    const q = $("#mSearch").value.trim().toLowerCase(), cat = $("#mCat").value || "all", m = can("manager");
    let html = "";
    S.cats.filter(c => cat === "all" || String(c.id) === cat).forEach(c => {
      const its = S.items.filter(i => i.category_id === c.id && (!q || i.name.toLowerCase().includes(q)));
      if (!its.length) return;
      html += `<h4 class="mcat">${esc(c.name)}</h4>` + its.map(i => `
        <div class="mrow ${i.in_stock ? "" : "out"}" data-id="${i.id}">
          <button class="ph" data-photo ${m ? "" : "disabled"} title="${m ? "Upload photo" : ""}">${i.image_url ? `<img src="${esc(i.image_url)}" alt="">` : "No photo"}</button>
          <div class="nm"><input data-f="name" value="${esc(i.name)}" ${m ? "" : "disabled"} aria-label="Dish name"><textarea data-f="description" rows="1" ${m ? "" : "disabled"} aria-label="Description">${esc(i.description || "")}</textarea></div>
          <label class="price-in"><span>$</span><input data-f="price" type="number" step="0.01" min="0" value="${Number(i.price).toFixed(2)}" ${m ? "" : "disabled"} aria-label="Price"></label>
          <div class="stock"><label class="tog"><input type="checkbox" data-stock ${i.in_stock ? "checked" : ""} aria-label="In stock"><span></span></label><span class="lbl ${i.in_stock ? "in" : "outl"}">${i.in_stock ? "In stock" : "Sold out"}</span></div>
          <div class="acts">
            <button class="icon opt-btn ${optCount(i) ? "has" : ""}" data-opts title="Options & add-ons">☰${optCount(i) ? `<b>${optCount(i)}</b>` : ""}${optOut(i) ? `<i class="dot" title="Some options sold out"></i>` : ""}</button>
            <button class="icon ${i.featured ? "on" : ""}" data-toggle="featured" title="Show in 'Most loved' on homepage" ${m ? "" : "disabled"}>★</button>
            <button class="icon ${i.hidden ? "on" : ""}" data-toggle="hidden" title="${i.hidden ? "Hidden from website" : "Hide from website"}" ${m ? "" : "disabled"}>${i.hidden ? "◌" : "◉"}</button>
            <button class="icon" data-del title="Delete dish" ${m ? "" : "disabled"}>🗑</button>
          </div>
        </div>`).join("");
    });
    $("#menuList").innerHTML = html || `<div class="empty">No dishes match.</div>`;
  }
  $("#mSearch").addEventListener("input", renderMenu);
  $("#mCat").addEventListener("change", renderMenu);

  const rowOf = el => el.closest(".mrow");
  const itemOf = el => S.items.find(i => i.id === rowOf(el).dataset.id);
  function flash(row, cls) { row.classList.remove("saving", "saved"); row.classList.add(cls); if (cls === "saved") setTimeout(() => row.classList.remove("saved"), 900); }

  async function updateItem(id, patch, row) {
    if (row) flash(row, "saving");
    const { error } = await sb.from("afro_menu_items").update(patch).eq("id", id);
    if (error) { toast("Couldn't save: " + error.message, true); if (row) row.classList.remove("saving"); return false; }
    Object.assign(S.items.find(i => i.id === id), patch); if (row) flash(row, "saved"); return true;
  }
  async function setStock(id, val) {
    const { error } = await sb.rpc("afro_set_stock", { item: id, available: val });
    if (error) return toast("Couldn't update: " + error.message, true);
    const it = S.items.find(i => i.id === id); it.in_stock = val;
    toast(`${it.name} is ${val ? "back in stock" : "marked sold out"}`);
    renderMenu(); renderSoldOut();
  }

  const saveTimers = {};
  $("#menuList").addEventListener("input", e => {
    const f = e.target.dataset.f; if (!f) return;
    const it = itemOf(e.target), row = rowOf(e.target), key = it.id + f;
    clearTimeout(saveTimers[key]);
    saveTimers[key] = setTimeout(() => {
      let v = e.target.value;
      if (f === "price") { v = Math.round(parseFloat(v) * 100) / 100; if (isNaN(v) || v < 0) return toast("Enter a valid price", true); }
      if (f === "name" && !v.trim()) return toast("Name can't be empty", true);
      updateItem(it.id, { [f]: v }, row).then(ok => ok && f === "price" && toast(`${it.name} is now ${money(v)}`));
    }, 700);
  });
  $("#menuList").addEventListener("change", e => {
    if (e.target.matches("[data-stock]")) setStock(itemOf(e.target).id, e.target.checked);
  });
  $("#menuList").addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t || t.disabled) return;
    const it = itemOf(t), row = rowOf(t);
    if (t.hasAttribute("data-opts")) return openOptions(it);
    if (t.dataset.toggle) { const k = t.dataset.toggle; if (await updateItem(it.id, { [k]: !it[k] }, row)) renderMenu(); }
    if (t.hasAttribute("data-del")) {
      if (!confirm(`Delete "${it.name}" from the menu? This can't be undone. (Tip: use the eye button to hide it instead.)`)) return;
      const { error } = await sb.from("afro_menu_items").delete().eq("id", it.id);
      if (error) return toast(error.message, true);
      S.items = S.items.filter(i => i.id !== it.id); renderMenu(); toast("Dish deleted");
    }
    if (t.hasAttribute("data-photo")) { photoTarget = it.id; $("#photoInput").value = ""; $("#photoInput").click(); }
  });
  $("#allInStock").addEventListener("click", async () => {
    const out = S.items.filter(i => !i.in_stock); if (!out.length) return toast("Everything is already in stock");
    for (const i of out) await sb.rpc("afro_set_stock", { item: i.id, available: true });
    out.forEach(i => (i.in_stock = true)); renderMenu(); renderSoldOut(); toast(`${out.length} dishes back in stock`);
  });

  /* Options editor */
  const optCount = i => (Array.isArray(i.options) ? i.options.length : 0);
  const optOut = i => (Array.isArray(i.options) ? i.options.some(g => (g.choices || []).some(c => c.available === false)) : false);
  let optItem = null, draft = [];
  function openOptions(it) {
    optItem = it; draft = JSON.parse(JSON.stringify(Array.isArray(it.options) ? it.options : []));
    $("#optTitle").textContent = it.name;
    $("#optSub").textContent = can("manager") ? "Choices customers pick on this dish (meat, soup, add-ons…). Prices are added to the dish price." : "Untick anything you've run out of. It shows as sold out on the website straight away.";
    ["optAddGroup", "optSave", "optCancel"].forEach(id => ($("#" + id).hidden = !can("manager")));
    renderOpts(); $("#optDlg").showModal();
  }
  function renderOpts() {
    const m = can("manager");
    $("#optBody").innerHTML = draft.length ? draft.map((g, gi) => `
      <div class="og" data-g="${gi}">
        <div class="og-top">
          ${m ? `<input class="og-name" data-k="name" value="${esc(g.name)}" placeholder="Group name, e.g. Choose your meat">` : `<b>${esc(g.name)}</b>`}
          ${m ? `<label class="chk"><input type="checkbox" data-k="required" ${g.required ? "checked" : ""}> Required</label>
          <label class="maxl">Max picks <input type="number" min="1" max="20" data-k="max" value="${g.max || 1}"></label>
          <button class="icon" data-delg title="Delete this group">🗑</button>` : `<span class="muted small">${g.required ? "Required" : "Optional"}</span>`}
        </div>
        <div class="oc-list">
          ${(g.choices || []).map((c, ci) => `
            <div class="oc ${c.available === false ? "off" : ""}" data-c="${ci}">
              <label class="tog small" title="Available"><input type="checkbox" data-k="available" ${c.available === false ? "" : "checked"}><span></span></label>
              ${m ? `<input class="oc-name" data-k="name" value="${esc(c.name)}" placeholder="Choice name">
              <label class="price-in sm"><span>+$</span><input data-k="price" type="number" step="0.01" min="0" value="${Number(c.price || 0).toFixed(2)}"></label>
              <button class="icon" data-delc title="Remove choice">✕</button>` : `<span class="oc-name ro">${esc(c.name)}</span><span class="muted small">${c.price ? "+" + money(c.price) : ""}</span>`}
            </div>`).join("")}
        </div>
        ${m ? `<button class="link" data-addc type="button">+ Add choice</button>` : ""}
      </div>`).join("") : `<div class="empty">No options yet.${m ? " Tap <b>+ Add option group</b> to add choices like meat, soup or drinks." : ""}</div>`;
  }
  $("#optBody").addEventListener("input", e => {
    const k = e.target.dataset.k; if (!k) return;
    const gi = +e.target.closest(".og").dataset.g, ce = e.target.closest(".oc");
    const tgt = ce ? draft[gi].choices[+ce.dataset.c] : draft[gi];
    if (k === "available" || k === "required") tgt[k] = e.target.checked;
    else if (k === "price") tgt.price = Math.max(0, Math.round((parseFloat(e.target.value) || 0) * 100) / 100);
    else if (k === "max") tgt.max = Math.max(1, parseInt(e.target.value) || 1);
    else tgt[k] = e.target.value;
    if (k === "required") tgt.min = tgt.required ? 1 : 0;
    if (ce && k === "available") ce.classList.toggle("off", !e.target.checked);
  });
  $("#optBody").addEventListener("change", async e => {
    if (can("manager") || e.target.dataset.k !== "available") return;
    // Staff: availability saves instantly through a restricted function
    const gi = +e.target.closest(".og").dataset.g, ci = +e.target.closest(".oc").dataset.c;
    const { error } = await sb.rpc("afro_set_option_available", { item: optItem.id, g: gi, c: ci, available: e.target.checked });
    if (error) { e.target.checked = !e.target.checked; return toast("Couldn't update: " + error.message, true); }
    optItem.options[gi].choices[ci].available = e.target.checked;
    toast(`${optItem.options[gi].choices[ci].name} ${e.target.checked ? "is back" : "marked sold out"}`); renderMenu();
  });
  $("#optBody").addEventListener("click", e => {
    const og = e.target.closest(".og"); if (!og) return; const gi = +og.dataset.g;
    if (e.target.closest("[data-delg]")) { if (confirm(`Delete the "${draft[gi].name}" group?`)) { draft.splice(gi, 1); renderOpts(); } }
    if (e.target.closest("[data-delc]")) { draft[gi].choices.splice(+e.target.closest(".oc").dataset.c, 1); renderOpts(); }
    if (e.target.closest("[data-addc]")) { draft[gi].choices.push({ name: "", price: 0, available: true }); renderOpts(); $$(`.og[data-g="${gi}"] .oc-name`).pop()?.focus(); }
  });
  $("#optAddGroup").addEventListener("click", () => { draft.push({ name: "Choose your …", required: false, min: 0, max: 1, choices: [{ name: "", price: 0, available: true }] }); renderOpts(); $$(".og-name").pop()?.select(); });
  const closeOpts = () => $("#optDlg").close();
  $("#optClose").addEventListener("click", closeOpts); $("#optCancel").addEventListener("click", closeOpts);
  $("#optSave").addEventListener("click", async () => {
    const clean = draft.map(g => ({ ...g, name: String(g.name || "").trim(), choices: (g.choices || []).map(c => ({ ...c, name: String(c.name || "").trim() })).filter(c => c.name) })).filter(g => g.name && g.choices.length);
    clean.forEach(g => { g.max = Math.min(g.max || 1, g.choices.length); g.min = g.required ? 1 : 0; });
    if (await updateItem(optItem.id, { options: clean })) { toast(`Options saved for ${optItem.name}`); closeOpts(); renderMenu(); }
  });

  /* Add dish */
  $("#addItemBtn").addEventListener("click", () => { $("#itemForm").reset(); $("#itemDlg").showModal(); });
  $("#itemDlg").addEventListener("close", async () => {
    if ($("#itemDlg").returnValue !== "ok") return;
    const f = Object.fromEntries(new FormData($("#itemForm")));
    const row = { name: f.name.trim(), category_id: +f.category_id, description: f.description, price: +f.price, sort: 999 };
    const { data, error } = await sb.from("afro_menu_items").insert(row).select().single();
    if (error) return toast(error.message, true);
    S.items.push(data); renderMenu(); toast(`${data.name} added. Tap its photo box to add a picture.`);
  });

  /* Photos */
  let photoTarget = null;
  async function compress(file, max = 1400) {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return new Promise(r => c.toBlob(r, "image/jpeg", .85));
  }
  async function uploadPhoto(id, blob) {
    const path = `items/${id}-${Date.now()}.jpg`;
    const { error } = await sb.storage.from(C.BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" });
    if (error) throw error;
    return sb.storage.from(C.BUCKET).getPublicUrl(path).data.publicUrl;
  }
  $("#photoInput").addEventListener("change", async e => {
    const file = e.target.files[0]; if (!file || !photoTarget) return;
    if (!file.type.startsWith("image/")) return toast("Please choose a photo", true);
    toast("Uploading photo…");
    try {
      const url = await uploadPhoto(photoTarget, await compress(file));
      await updateItem(photoTarget, { image_url: url }); renderMenu(); toast("Photo updated on the website");
    } catch (err) { toast("Upload failed: " + err.message, true); }
  });

  /* ---------- Messages ---------- */
  async function loadMessages() {
    const { data, error } = await sb.from("afro_messages").select("*").order("created_at", { ascending: false }).limit(300);
    if (error) return;
    S.msgs = data; renderMessages();
  }
  function renderMessages() {
    const unread = S.msgs.filter(m => !m.is_read).length;
    $("#unreadPill").hidden = !unread; $("#unreadPill").textContent = unread;
    const f = S.msgFilter;
    const list = S.msgs.filter(m => f === "all" || (f === "unread" ? !m.is_read : m.kind === f));
    $("#msgList").innerHTML = list.length ? list.map(m => {
      const when = new Date(m.created_at).toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short" });
      const isEmail = /@/.test(m.email || ""), phone = m.phone || (!isEmail && m.email) || "";
      const subj = encodeURIComponent(m.kind === "catering" ? "Your Afro Continental party tray request" : "Re: your message to Afro Continental");
      return `<article class="msg ${m.is_read ? "" : "unread"}" data-id="${m.id}">
        <header><div><b>${esc(m.name)}</b> <span class="tag ${m.kind}">${m.kind === "catering" ? "Party tray" : "Message"}</span></div><span class="muted small">${when}</span></header>
        <div class="meta">${m.email && isEmail ? `<span>✉ ${esc(m.email)}</span>` : ""}${phone ? `<span>☎ ${esc(phone)}</span>` : ""}${m.event_date ? `<span>📅 ${esc(m.event_date)}</span>` : ""}${m.guests ? `<span>👥 ${m.guests} guests</span>` : ""}</div>
        ${m.message ? `<p>${esc(m.message)}</p>` : ""}
        <div class="row">
          ${isEmail ? `<a class="btn primary" href="mailto:${esc(m.email)}?subject=${subj}">Reply by email</a>` : ""}
          ${phone ? `<a class="btn" href="tel:${esc(phone.replace(/[^\d+]/g, ""))}">Call</a>` : ""}
          <button class="btn" data-read>${m.is_read ? "Mark unread" : "Mark as done"}</button>
          <button class="btn danger" data-delmsg>Delete</button>
        </div></article>`;
    }).join("") : `<div class="empty">No messages here yet. Requests from the website's party tray and contact forms land here.</div>`;
  }
  $$("#msgSeg button").forEach(b => b.addEventListener("click", () => { $$("#msgSeg button").forEach(x => x.classList.toggle("active", x === b)); S.msgFilter = b.dataset.k; renderMessages(); }));
  $("#msgList").addEventListener("click", async e => {
    const card = e.target.closest(".msg"); if (!card) return; const m = S.msgs.find(x => String(x.id) === card.dataset.id);
    if (e.target.closest("[data-read]")) { const { error } = await sb.from("afro_messages").update({ is_read: !m.is_read }).eq("id", m.id); if (!error) { m.is_read = !m.is_read; renderMessages(); } }
    if (e.target.closest("[data-delmsg]") && confirm("Delete this message?")) { const { error } = await sb.from("afro_messages").delete().eq("id", m.id); if (!error) { S.msgs = S.msgs.filter(x => x !== m); renderMessages(); } }
  });

  /* ---------- Settings ---------- */
  async function loadSettings() {
    const { data } = await sb.from("afro_settings").select("*");
    (data || []).forEach(r => (S.settings[r.key] = r.value));
    const info = S.settings.info || {};
    $$("#infoForm > label input").forEach(i => (i.value = info[i.name] || ""));
    let links = Array.isArray(info.links) ? info.links : [["instagram", "Instagram"], ["facebook", "Facebook"], ["tiktok", "TikTok"]].filter(([k]) => info[k]).map(([k, l]) => ({ label: l, url: info[k] }));
    $("#linksList").innerHTML = ""; links.forEach(addLinkRow);
    const hrs = S.settings.hours || {};
    $("#hoursForm").innerHTML = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(d => `<label class="hours-row"><span>${d}</span><input name="${d}" value="${esc(hrs[d] || "")}"></label>`).join("") + `<button class="btn primary" type="submit">Save hours</button><p class="note" id="hoursNote"></p>`;
    const ann = S.settings.announcement || {};
    $("#annForm [name=on]").checked = !!ann.on; $("#annForm [name=text]").value = ann.text || "";
    const bc = $("#bcForm");
    bc.name.value = S.me?.name || ""; bc.title.value = protectedTitle(S.user.email) || (S.role === "owner" ? "Owner" : S.role === "manager" ? "Manager" : "");
    bc.phone.value = info.phone || ""; bc.email.value = info.email || ""; bc.web.value = /github\.io$/.test(location.hostname) ? "afrocontinental.online" : (location.hostname || "afrocontinental.online");
  }
  async function saveSetting(key, value, noteEl) {
    const { error } = await sb.from("afro_settings").upsert({ key, value, updated_at: new Date().toISOString() });
    if (noteEl) note(noteEl, error ? error.message : "Saved. The website is updated.", !error);
    if (!error) S.settings[key] = value; return !error;
  }
  function addLinkRow(l = {}) {
    const row = document.createElement("div"); row.className = "link-row";
    row.innerHTML = `<input class="l-label" placeholder="Name, e.g. Instagram" maxlength="40" value="${esc(l.label || "")}"><input class="l-url" placeholder="https://…" value="${esc(l.url || "")}"><button type="button" class="icon" title="Remove link" aria-label="Remove link">✕</button>`;
    $("button", row).addEventListener("click", () => row.remove());
    $("#linksList").appendChild(row); return row;
  }
  $("#addLinkBtn").addEventListener("click", () => $(".l-label", addLinkRow()).focus());
  $("#infoForm").addEventListener("submit", e => {
    e.preventDefault();
    const base = {}; $$("#infoForm > label input").forEach(i => (base[i.name] = i.value.trim()));
    let bad = false;
    const links = $$("#linksList .link-row").map(r => {
      const label = $(".l-label", r).value.trim(); let url = $(".l-url", r).value.trim();
      if (!label && !url) return null;
      if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;
      if (!label || !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(url)) { bad = true; r.classList.add("err"); return null; }
      r.classList.remove("err"); return { label, url };
    }).filter(Boolean);
    if (bad) return note($("#infoNote"), "Each link needs a name and a web address.", false);
    const v = { ...(S.settings.info || {}), ...base, links };
    delete v.instagram; delete v.facebook; delete v.tiktok;
    saveSetting("info", v, $("#infoNote"));
  });
  $("#hoursForm").addEventListener("submit", e => { e.preventDefault(); saveSetting("hours", Object.fromEntries(new FormData(e.target)), $("#hoursNote")); });
  $("#annForm").addEventListener("submit", e => { e.preventDefault(); const f = new FormData(e.target); saveSetting("announcement", { on: f.get("on") === "on", text: f.get("text") }, $("#annNote")); });

  /* ---------- Team ---------- */
  async function loadTeam() {
    if (!can("owner")) return;
    const { data, error } = await sb.from("afro_staff").select("*").order("created_at");
    if (error) return toast(error.message, true);
    $("#teamTable").innerHTML = `<tr><th>Name</th><th>Email</th><th>Role</th><th>Access</th><th></th></tr>` + data.map(s => {
      const self = s.email.toLowerCase() === S.user.email.toLowerCase();
      const locked = protectedTitle(s.email);
      if (locked) return `<tr data-email="${esc(s.email)}" class="locked"><td>${esc(s.name || "")}</td><td>${esc(display(s.email))}${aliasOf(s.email) ? ` <span class="muted small">(username)</span>` : ""}</td>
        <td><span class="pill-role">${esc(locked)}</span></td><td><span class="muted small">Always on</span></td>
        <td class="acts-cell"><span class="muted small">🔒 ${self ? "You · " : ""}Can't be changed</span></td></tr>`;
      return `<tr data-email="${esc(s.email)}"><td>${esc(s.name || "")}</td><td>${esc(display(s.email))}${isUsername(s.email) || aliasOf(s.email) ? ` <span class="muted small">(username)</span>` : ""}</td>
        <td><select data-role ${self ? "disabled" : ""}>${["staff", "manager", "owner"].map(r => `<option ${r === s.role ? "selected" : ""}>${r}</option>`).join("")}</select></td>
        <td><label class="tog"><input type="checkbox" data-active ${s.active ? "checked" : ""} ${self ? "disabled" : ""}><span></span></label></td>
        <td class="acts-cell"><button class="btn" data-pw>New password</button>${self ? ` <span class="muted small">You</span>` : ` <button class="btn danger" data-rm>Remove</button>`}</td></tr>`;
    }).join("");
  }
  $("#teamTable").addEventListener("change", async e => {
    const email = e.target.closest("tr").dataset.email;
    if (protectedTitle(email)) return loadTeam();
    const patch = e.target.matches("[data-role]") ? { role: e.target.value } : { active: e.target.checked };
    const { error } = await sb.from("afro_staff").update(patch).eq("email", email);
    toast(error ? error.message : "Team updated", !!error);
  });
  async function staffAdmin(body) {
    const { data, error } = await sb.functions.invoke("afro-staff-admin", { body });
    if (error) { let m = error.message; try { m = (await error.context.json()).error || m; } catch {} throw new Error(m); }
    if (data?.error) throw new Error(data.error); return data;
  }
  $("#teamTable").addEventListener("click", async e => {
    const tr = e.target.closest("tr"); if (!tr) return; const email = tr.dataset.email;
    if (protectedTitle(email)) return;
    if (e.target.matches("[data-pw]")) {
      const pw = prompt(`New password for ${display(email)} (at least 6 characters):`); if (!pw) return;
      if (pw.length < 6) return toast("Password must be at least 6 characters", true);
      try { await staffAdmin({ action: "set_password", email, password: pw }); toast(`Password updated for ${display(email)}`); } catch (err) { toast(err.message, true); }
    }
    if (e.target.matches("[data-rm]")) {
      if (!confirm(`Remove ${display(email)}? Their login is deleted and they lose access right away.`)) return;
      try { await staffAdmin({ action: "delete", email }); toast("Removed"); } catch (err) { toast(err.message, true); }
      loadTeam();
    }
  });
  $("#teamForm").addEventListener("submit", async e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
    note($("#teamNote"), "Creating login…");
    try {
      await staffAdmin({ action: "create", email: toEmail(f.email), name: f.name, role: f.role, password: f.password });
      note($("#teamNote"), `Done. ${f.email.trim()} can now sign in with that password.`, true); e.target.reset(); loadTeam();
    } catch (err) { note($("#teamNote"), err.message, false); }
  });

  /* ---------- Business cards & flyers ---------- */
  const LOGO = new URL("../assets/img/logo-mark.svg", location.href).href;
  const KENTE = "repeating-linear-gradient(90deg,#F2A900 0 14px,#1B0F0A 14px 16px,#C8102E 16px 22px,#1B0F0A 22px 24px,#0B7A4B 24px 32px,#1B0F0A 32px 34px)";
  function cardFront(d) {
    return `<div style="display:flex;justify-content:space-between;align-items:flex-start"><img src="${LOGO}" style="width:42px;height:42px"><div style="font-family:Fraunces,serif;font-weight:900;font-size:13px;line-height:1;text-align:right;color:#F2A900">AFRO<br>CONTINENTAL</div></div>
      <div><div style="font-family:Fraunces,serif;font-weight:900;font-size:19px;line-height:1.1">${esc(d.name || "Your Name")}</div><div style="font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#F2A900;margin:2px 0 8px">${esc(d.title || "")}</div>
      <div style="font-size:10.5px;line-height:1.5;opacity:.9">${d.phone ? "☎ " + esc(d.phone) + "<br>" : ""}${d.email ? "✉ " + esc(d.email) + "<br>" : ""}${esc((S.settings.info || {}).address || "")}</div></div>
      <div style="position:absolute;left:0;right:0;bottom:0;height:6px;background:${KENTE}"></div>`;
  }
  function cardBack(d) {
    return `<div style="position:absolute;left:0;right:0;top:0;height:6px;background:${KENTE}"></div><div><img src="${LOGO}" style="width:54px;height:54px;margin:0 auto 6px;display:block"><div style="font-family:Fraunces,serif;font-weight:900;font-size:18px;color:#1B0F0A">Afro Continental</div><div style="font-size:10px;color:#7A6452;margin-top:2px">Authentic Ghanaian &amp; West African kitchen</div><div style="font-size:10px;color:#C4572A;font-weight:700;margin-top:6px">${esc(d.web || "")}</div></div>`;
  }
  function renderBC() { const d = Object.fromEntries(new FormData($("#bcForm"))); $("#bcFront").innerHTML = cardFront(d); $("#bcBack").innerHTML = cardBack(d); }
  $("#bcForm").addEventListener("input", renderBC);
  function printDoc(title, body, css) {
    const w = window.open("", "_blank"); if (!w) return toast("Allow pop-ups to download", true);
    w.document.write(`<!DOCTYPE html><html><head><title>${esc(title)}</title><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,900&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet"><style>@page{size:letter;margin:0}*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:"DM Sans",sans-serif}${css}</style></head><body>${body}<script>document.fonts.ready.then(()=>setTimeout(()=>print(),400))<\/script></body></html>`);
    w.document.close();
  }
  $("#bcPrint").addEventListener("click", () => {
    const d = Object.fromEntries(new FormData($("#bcForm")));
    const cell = (inner, cls) => `<div class="c ${cls}">${inner}</div>`;
    const sheet = (html, cls) => `<div class="sheet">${Array.from({ length: 10 }, () => cell(html, cls)).join("")}</div>`;
    printDoc("Business cards — " + (d.name || "Afro Continental"), sheet(cardFront(d), "f") + sheet(cardBack(d), "b"),
      `.sheet{width:8.5in;height:11in;padding:.5in .75in;display:grid;grid-template-columns:3.5in 3.5in;grid-auto-rows:2in;page-break-after:always}
       .c{position:relative;overflow:hidden;outline:1px dashed #ccc}.c.f{background:#1B0F0A;color:#FFF8EA;padding:.2in .22in;display:flex;flex-direction:column;justify-content:space-between}.c.b{background:#FFF8EA;display:grid;place-items:center;text-align:center}
       @media print{.c{outline:none}}`);
  });
  $("#flPrint").addEventListener("click", () => {
    const f = Object.fromEntries(new FormData($("#flForm")));
    const info = S.settings.info || {};
    const feat = S.items.filter(i => i.featured && !i.hidden).slice(0, 6);
    const items = feat.map(i => `<div class="it">${i.image_url ? `<img src="${esc(i.image_url)}">` : ""}<b>${esc(i.name)}</b><span>${money(i.price)}</span></div>`).join("");
    printDoc("Afro Continental flyer", `<div class="fl"><div class="k"></div><header><img src="${LOGO}"><div><small>AFRO CONTINENTAL</small><h1>${esc(f.h)}</h1><p>${esc(f.s)}</p></div></header>
      <div class="grid">${items}</div><div class="badge">${esc(f.o)}</div>
      <footer><div><b>${esc(info.address || "")}</b><br>Order pickup or delivery on Uber Eats</div><div class="ph">${esc(info.phone || "")}</div></footer><div class="k"></div></div>`,
      `.fl{width:8.5in;height:11in;background:#1B0F0A;color:#FFF8EA;display:flex;flex-direction:column}.k{height:.22in;background:${KENTE}}
       header{display:flex;gap:.3in;align-items:center;padding:.45in .55in .25in}header img{width:1.3in;height:1.3in}header small{letter-spacing:.3em;color:#F2A900;font-weight:700}
       h1{font-family:Fraunces,serif;font-weight:900;font-size:58px;line-height:.95;margin:4px 0 8px}header p{font-size:16px;opacity:.85}
       .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.18in;padding:.1in .55in;flex:1;align-content:start}
       .it{background:#2A1810;border-radius:14px;overflow:hidden;display:flex;flex-direction:column}.it img{width:100%;height:1.45in;object-fit:cover}.it b{font-family:Fraunces,serif;font-size:15px;padding:8px 10px 0;line-height:1.1}.it span{padding:2px 10px 10px;color:#F2A900;font-weight:700}
       .badge{margin:.2in .55in;background:#F2A900;color:#1B0F0A;font-family:Fraunces,serif;font-weight:900;font-size:22px;text-align:center;padding:.16in;border-radius:14px}
       footer{display:flex;justify-content:space-between;align-items:center;padding:.15in .55in .35in;font-size:14px}.ph{font-family:Fraunces,serif;font-weight:900;font-size:34px;color:#F2A900}`);
  });

  /* ---------- Start ---------- */
  sb.auth.getSession().then(({ data }) => boot(data.session));
})();
