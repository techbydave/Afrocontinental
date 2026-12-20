/* Afro Continental — public site */
(() => {
  document.documentElement.classList.add("js");
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const C = window.AFRO;
  const money = n => "$" + Number(n).toFixed(2);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let sb = null;
  try { sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: false } }); } catch (e) { console.warn("Supabase unavailable", e); }

  const state = { cats: [], items: [], info: { ...C.FALLBACK, uber: C.UBER_EATS }, hours: null, activeCat: "all", q: "" };

  /* ---------- Data ---------- */
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
  async function load() {
    if (sb) {
      try {
        const [c, i, s] = await withTimeout(Promise.all([
          sb.from("afro_categories").select("*").order("sort"),
          sb.from("afro_menu_items").select("*").eq("hidden", false).order("sort"),
          sb.from("afro_settings").select("key,value")
        ]), 5000);
        if (c.error || i.error) throw c.error || i.error;
        state.cats = c.data; state.items = i.data;
        (s.data || []).forEach(r => {
          if (r.key === "info") Object.assign(state.info, r.value);
          if (r.key === "hours") state.hours = r.value;
          if (r.key === "announcement" && r.value?.on && r.value.text) showAnnouncement(r.value.text);
        });
        if (state.items.length) return;
      } catch (e) { console.warn("Live menu failed, using fallback", e); }
    }
    const fb = window.AFRO_FALLBACK_MENU || { categories: [], items: [] };
    state.cats = fb.categories; state.items = fb.items;
  }

  function showAnnouncement(text) {
    const a = $("#announce"); a.textContent = text; a.hidden = false; document.body.classList.add("has-announce");
    setBars();
  }

  /* ---------- Top bars (Brass Awning credit + announcement) ---------- */
  // The fixed header sits under whichever bars are showing.
  function setBars() {
    const h = ["#wcBar", "#announce"].map(s => $(s)).filter(el => el && !el.hidden).reduce((n, el) => n + el.offsetHeight, 0);
    document.documentElement.style.setProperty("--bars", h + "px");
  }
  (() => {
    const bar = $("#wcBar"); if (!bar) return;
    let hidden = false;
    try { hidden = localStorage.getItem("afro-wc-bar") === "hidden"; } catch (e) {}
    if (hidden) bar.hidden = true;
    $("#wcClose")?.addEventListener("click", () => {
      bar.hidden = true; setBars();
      try { localStorage.setItem("afro-wc-bar", "hidden"); } catch (e) {}
    });
    setBars();
    addEventListener("resize", setBars);
  })();

  /* ---------- Render ---------- */
  const catName = id => state.cats.find(c => c.id === id)?.name || "";
  const initials = n => n.split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();

  function renderInfo() {
    const i = state.info;
    $$("[data-uber]").forEach(a => (a.href = i.uber || C.UBER_EATS));
    $("#addr").textContent = i.address;
    const tel = (i.phone || "").replace(/[^\d+]/g, "");
    $("#phoneLink").textContent = i.phone; $("#phoneLink").href = "tel:" + tel;
    $$("[data-call]").forEach(a => (a.href = "tel:" + tel)); $$("[data-phone]").forEach(b => (b.textContent = i.phone));
    $("#dirLink").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(i.address);
    const links = (Array.isArray(i.links) ? i.links : [["instagram", "Instagram"], ["facebook", "Facebook"], ["tiktok", "TikTok"]].filter(([k]) => i[k]).map(([k, l]) => ({ label: l, url: i[k] })))
      .filter(l => l && l.label && /^https?:\/\//i.test(l.url || ""));
    $("#socials").innerHTML = links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("");
    $("#year").textContent = new Date().getFullYear();
    renderHours();
  }

  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function torontoNow() {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", weekday: "long", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
    const g = t => p.find(x => x.type === t)?.value;
    return { day: g("weekday"), mins: (+g("hour") % 24) * 60 + +g("minute") };
  }
  function parseT(t) {
    const m = String(t).trim().match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i); if (!m) return null;
    let h = +m[1]; const mi = +(m[2] || 0); const ap = (m[3] || "").toUpperCase();
    if (ap === "PM" && h < 12) h += 12; if (ap === "AM" && h === 12) h = 0; return h * 60 + mi;
  }
  function renderHours() {
    const hours = state.hours || { Monday: "Closed", Tuesday: "11:00 AM – 9:00 PM", Wednesday: "11:00 AM – 9:00 PM", Thursday: "11:00 AM – 9:00 PM", Friday: "12:00 PM – 9:00 PM", Saturday: "11:00 AM – 9:00 PM", Sunday: "12:00 PM – 8:00 PM" };
    const now = torontoNow();
    const order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    $("#hoursTable").innerHTML = order.map(d => `<tr class="${d === now.day ? "today" : ""}"><td>${d}</td><td>${esc(hours[d] || "Closed")}</td></tr>`).join("");
    const today = hours[now.day] || "Closed";
    const pill = $("#openPill"); let open = false, label = "Closed today";
    if (!/closed/i.test(today)) {
      const [a, b] = today.split(/[–-]/).map(parseT);
      if (a != null && b != null) {
        open = now.mins >= a && now.mins < b;
        label = open ? (b - now.mins <= 45 ? "Closing soon" : "Open now") : (now.mins < a ? "Opens " + today.split(/[–-]/)[0].trim() : "Closed now");
      }
    }
    pill.classList.toggle("open", open); pill.classList.toggle("closed", !open); $("b", pill).textContent = label;
  }

  function renderHero() {
    const withImg = state.items.filter(i => i.image_url);
    const pick = n => (withImg.find(i => i.name.toLowerCase().startsWith(n)) || withImg[0]);
    const set = (id, it) => { if (it) { $(id).src = it.image_url; $(id).alt = it.name; } };
    set("#heroImg1", pick("waakye")); set("#heroImg2", pick("jollof rice")); set("#heroImg3", pick("kelewele"));
    $("#dishCount").dataset.to = state.items.length;
    const party = state.items.find(i => /party|tray/i.test(i.name) || /party/i.test(catName(i.category_id)));
    if (party) $("#partyPrice").textContent = money(party.price);
  }

  function renderSignature() {
    let feat = state.items.filter(i => i.featured);
    if (feat.length < 4) feat = feat.concat(state.items.filter(i => i.image_url && !i.featured)).slice(0, 8);
    $("#sigCards").innerHTML = feat.map((it, n) => `
      <article class="sig-card" data-id="${esc(it.id)}" tabindex="0">
        <div class="ph">${it.image_url ? `<img src="${esc(it.image_url)}" alt="${esc(it.name)}" loading="lazy">` : ""}<span class="num" aria-hidden="true">${String(n + 1).padStart(2, "0")}</span></div>
        <div class="body">
          <h3>${esc(it.name)}</h3>
          <p>${esc(it.description || "")}</p>
          <div class="meta"><span class="price">${money(it.price)}</span>${it.in_stock ? `<span class="badge">${it.rating ? esc(it.rating) + " liked" : "Available"}</span>` : `<span class="badge out">Sold out today</span>`}</div>
        </div>
      </article>`).join("");
  }

  function renderTabs() {
    const tabs = [{ id: "all", name: "All" }, ...state.cats.filter(c => state.items.some(i => i.category_id === c.id))];
    $("#catTabs").innerHTML = tabs.map(t => `<button class="cat-tab ${String(t.id) === String(state.activeCat) ? "active" : ""}" role="tab" data-cat="${t.id}">${esc(t.name)}</button>`).join("");
  }

  function itemHTML(it) {
    return `<div class="item ${it.in_stock ? "" : "sold"}" data-id="${esc(it.id)}" tabindex="0">
      <div class="thumb">${it.image_url ? `<img src="${esc(it.image_url)}" alt="" loading="lazy">` : `<span class="ini">${esc(initials(it.name))}</span>`}</div>
      <div class="info"><h4>${esc(it.name)}</h4><p>${esc(it.description || "")}</p></div>
      <div class="right"><span class="p">${money(it.price)}</span>${it.in_stock ? (it.rating ? `<span class="rate">♥ ${esc(it.rating)}</span>` : "") : `<span class="badge out">Sold out</span>`}</div>
    </div>`;
  }

  function renderMenu() {
    const q = state.q.trim().toLowerCase();
    const cats = state.cats.filter(c => state.activeCat === "all" || String(c.id) === String(state.activeCat));
    let html = "";
    cats.forEach(c => {
      const its = state.items.filter(i => i.category_id === c.id && (!q || (i.name + " " + (i.description || "")).toLowerCase().includes(q)));
      if (its.length) html += `<div class="menu-cat"><h3>${esc(c.name)}</h3><div class="items">${its.map(itemHTML).join("")}</div></div>`;
    });
    $("#menuGrid").innerHTML = html || `<p class="muted">Nothing matches “${esc(state.q)}”. Try “rice”, “fish” or “suya”.</p>`;
    if (window.gsap && !reduceMotion) {
      gsap.from("#menuGrid .item", { y: 24, opacity: 0, duration: .5, stagger: .025, ease: "power2.out", clearProps: "all" });
      window.ScrollTrigger && ScrollTrigger.refresh();
    }
  }

  /* ---------- Reviews ---------- */
  const REVIEWS = [
    ["I eat here everyday literally lol, food is amazing… they make the best soup in the city hands down!", "Princess S."],
    ["Best Kelewele in the GTA. Not soaked in oil, well-spiced, truly a delight.", "Aisha F."],
    ["The best waakye in Canada", "Kimberly K."],
    ["I loved the Fufu and especially the peanut soup. It really tasted like homemade.", "Victor K."],
    ["First time ordering, I've been missing home food for the longest time. It was amazing.", "Kwame F."],
    ["Best jollof in the area!!!", "Emma P."],
    ["Very authentic Ghanaian flavors and taste. Really love it.", "Eleanor T."],
    ["Best banku I have ever had here", "Louis D."],
    ["I love getting the fufu with peanut soup and assorted meat! Soooo good!", "Akua C."],
    ["Simply the best waakye in GTA", "Dee Z."],
    ["Great food, great quantity. Loved it!", "Pelumi A."],
    ["Food is always fresh and presented neatly", "A. J."],
    ["Love the food taste and large portion of the food. Good services.", "Augustina A."],
    ["So tasty and feels like home", "Sandra A."]
  ];
  function renderReviews() {
    const card = ([q, n]) => `<div class="rcard"><div class="stars">★★★★★</div><q>${esc(q)}</q><span>${esc(n)}</span></div>`;
    const half = Math.ceil(REVIEWS.length / 2);
    const a = REVIEWS.slice(0, half), b = REVIEWS.slice(half);
    $("#rev1").innerHTML = [...a, ...a].map(card).join("");
    $("#rev2").innerHTML = [...b, ...b].map(card).join("");
  }

  /* ---------- Modal ---------- */
  function openItem(id) {
    const it = state.items.find(i => String(i.id) === String(id)); if (!it) return;
    const m = $("#itemModal");
    $("#mName").textContent = it.name; $("#mDesc").textContent = it.description || "";
    $("#mCat").textContent = catName(it.category_id);
    $("#mPrice").textContent = money(it.price) + (it.in_stock ? "" : " · Sold out today");
    renderOptions(it);
    const box = $(".modal-img", m);
    if (it.image_url) { $("#mImg").src = it.image_url; $("#mImg").alt = it.name; box.classList.remove("empty"); } else box.classList.add("empty");
    m.showModal();
  }

  /* ---------- Item options ---------- */
  let curItem = null;
  function renderOptions(it) {
    curItem = it;
    const groups = Array.isArray(it.options) ? it.options.filter(g => g && g.choices && g.choices.length) : [];
    $("#mOpts").innerHTML = groups.map((g, gi) => {
      const max = g.max || (g.required ? 1 : g.choices.length);
      const multi = max > 1;
      const rule = g.required ? (max === 1 ? "Required · pick 1" : `Required · pick up to ${max}`) : (max === 1 ? "Optional · pick 1" : `Optional · up to ${max}`);
      return `<fieldset class="opt-group" data-g="${gi}" data-max="${max}" data-req="${g.required ? 1 : 0}">
        <legend><span>${esc(g.name)}</span><em class="${g.required ? "req" : ""}">${rule}</em></legend>
        ${g.choices.map((c, ci) => {
          const off = c.available === false;
          return `<label class="opt ${off ? "off" : ""}"><input type="${multi ? "checkbox" : "radio"}" name="g${gi}" value="${ci}" ${off ? "disabled" : ""}><span class="o-name">${esc(c.name)}</span><span class="o-price">${off ? "Sold out" : c.price ? "+" + money(c.price) : ""}</span></label>`;
        }).join("")}
      </fieldset>`;
    }).join("");
    $("#mTotalWrap").hidden = !groups.length;
    updateTotal();
  }
  function updateTotal() {
    if (!curItem) return;
    const groups = Array.isArray(curItem.options) ? curItem.options.filter(g => g && g.choices && g.choices.length) : [];
    let total = Number(curItem.price) || 0, missing = [];
    $$("#mOpts .opt-group").forEach(fs => {
      const g = groups[+fs.dataset.g]; const max = +fs.dataset.max;
      const picked = $$("input:checked", fs);
      picked.forEach(i => (total += Number(g.choices[+i.value].price) || 0));
      if (max > 1) $$("input[type=checkbox]", fs).forEach(i => { if (!i.checked) i.disabled = picked.length >= max || g.choices[+i.value].available === false; });
      if (fs.dataset.req === "1" && !picked.length) missing.push(g.name.replace(/^Choose your /i, ""));
      fs.classList.toggle("need", fs.dataset.req === "1" && !picked.length);
    });
    $("#mTotal").textContent = money(total);
    $("#mHint").textContent = missing.length ? "Still to choose: " + missing.join(", ") : "Prices as listed on Uber Eats";
  }
  document.addEventListener("change", e => { if (e.target.closest("#mOpts")) updateTotal(); });

  /* ---------- Forms ---------- */
  function bindForm(form, note) {
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      if (!fd.name?.trim()) { note.className = "form-note err"; note.textContent = "Please add your name."; return; }
      if (fd.kind === "contact" && !fd.message?.trim()) { note.className = "form-note err"; note.textContent = "Please write a message."; return; }
      const row = { kind: fd.kind, name: fd.name.trim(), email: fd.email || null, phone: fd.phone || null, message: fd.message || null,
        event_date: fd.event_date || null, guests: fd.guests ? +fd.guests : null };
      const btn = $("button[type=submit]", form); btn.disabled = true; note.className = "form-note"; note.textContent = "Sending…";
      try {
        if (!sb) throw new Error("offline");
        const { error } = await sb.from("afro_messages").insert(row);
        if (error) throw error;
        form.reset(); note.className = "form-note ok";
        note.textContent = fd.kind === "catering" ? "Thank you! We'll call or email you within a day to confirm." : "Message sent. Thank you!";
      } catch (err) {
        console.error(err); note.className = "form-note err";
        note.innerHTML = `Couldn't send right now. Please call us at <a href="tel:${(state.info.phone || "").replace(/\D/g, "")}">${esc(state.info.phone)}</a>.`;
      } finally { btn.disabled = false; }
    });
  }

  /* ---------- Visit tracking ---------- */
  function trackVisit() {
    if (!sb || /localhost|127\.0\.0\.1/.test(location.hostname) || navigator.webdriver) return;
    try { if (localStorage.getItem("afro-dash-auth")) return; } catch {} // staff browsing their own site
    try {
      let sid = sessionStorage.getItem("afro_sid");
      if (sid) return; // count one visit per browser session
      sid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
      sessionStorage.setItem("afro_sid", sid);
      const w = innerWidth, device = /Mobi|Android|iPhone/i.test(navigator.userAgent) || w < 700 ? "Mobile" : w < 1100 ? "Tablet" : "Desktop";
      let ref = ""; try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch {}
      if (ref === location.hostname) ref = "";
      sb.from("afro_visits").insert({ path: location.pathname.slice(0, 300), referrer: ref.slice(0, 500), device, session_id: sid }).then(() => {});
    } catch {}
  }

  /* ---------- Live updates ---------- */
  function subscribeLive() {
    if (!sb) return;
    try {
      sb.channel("afro-menu").on("postgres_changes", { event: "*", schema: "public", table: "afro_menu_items" }, payload => {
        const n = payload.new, i = state.items.findIndex(x => x.id === (n?.id || payload.old?.id));
        if (payload.eventType === "DELETE" || n?.hidden) { if (i > -1) state.items.splice(i, 1); }
        else if (i > -1) state.items[i] = n; else state.items.push(n);
        renderMenu();
      }).subscribe();
    } catch {}
  }

  /* ---------- Motion ---------- */
  function initMotion() {
    document.body.classList.add("loaded");
    if (!window.gsap || reduceMotion) { $$(".reveal-up").forEach(e => (e.style.opacity = 1, e.style.transform = "none")); countUpAll(true); return; }
    gsap.registerPlugin(ScrollTrigger);

    // Smooth scrolling
    let lenis = null;
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    }
    $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
      const id = a.getAttribute("href"); if (id.length < 2) return;
      const t = $(id); if (!t) return; e.preventDefault(); closeNav();
      lenis ? lenis.scrollTo(t, { offset: -70, duration: 1.4 }) : t.scrollIntoView({ behavior: "smooth" });
    }));

    // Hero intro
    const tl = gsap.timeline({ delay: .35 });
    tl.from(".hero-title .split", { yPercent: 115, rotate: 4, duration: 1.1, stagger: .12, ease: "expo.out" })
      .to(".hero .reveal-up", { opacity: 1, y: 0, duration: .8, stagger: .1, ease: "power3.out" }, "-=.7")
      .from(".plate-main", { scale: .6, rotate: -40, opacity: 0, duration: 1.4, ease: "expo.out" }, .3)
      .from(".plate-a, .plate-b", { scale: 0, duration: 1, stagger: .15, ease: "back.out(1.8)" }, .8)
      .from(".hero-ring", { opacity: 0, rotate: -90, duration: 1.6, ease: "expo.out" }, .5)
      .from(".nav", { yPercent: -100, opacity: 0, duration: .8, ease: "power3.out", clearProps: "transform,opacity" }, .4);

    // Hero parallax
    const hs = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
    gsap.to(".plate-main", { yPercent: 18, rotate: 35, ease: "none", scrollTrigger: hs });
    gsap.to(".plate-a", { yPercent: -60, ease: "none", scrollTrigger: hs });
    gsap.to(".plate-b", { yPercent: 70, ease: "none", scrollTrigger: hs });
    gsap.to(".hero-ring", { rotate: 120, ease: "none", scrollTrigger: hs });
    gsap.to(".hero-copy", { yPercent: 25, opacity: .2, ease: "none", scrollTrigger: hs });
    $$(".spice").forEach((s, i) => gsap.to(s, { y: (i % 2 ? -1 : 1) * (120 + i * 40), ease: "none", scrollTrigger: hs }));
    gsap.to(".plate-main img", { rotate: 360, duration: 60, repeat: -1, ease: "none" });

    // Nav hide/show
    let lastY = 0;
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: self => {
      const y = self.scroll(); const nav = $("#nav");
      nav.classList.toggle("scrolled", y > 40);
      nav.classList.toggle("hide", y > 400 && y > lastY && !$("#navLinks").classList.contains("open"));
      lastY = y;
    }});

    // Velocity marquee
    const track = $("#marquee1"); let mx = 0, dir = -1;
    ScrollTrigger.create({ onUpdate: s => { if (s.direction) dir = s.direction === 1 ? -1 : 1; } });
    gsap.ticker.add(() => {
      const half = track.scrollWidth / 2; mx += dir * 1.1; if (mx < -half) mx += half; if (mx > 0) mx -= half;
      gsap.set(track, { x: mx });
    });

    // Story: words light up as you scroll
    const st = $("#storyText");
    st.innerHTML = st.textContent.trim().split(/\s+/).map(w => `<span class="w">${esc(w)}</span>`).join(" ");
    gsap.to("#storyText .w", { opacity: 1, stagger: .1, ease: "none", scrollTrigger: { trigger: st, start: "top 80%", end: "bottom 45%", scrub: true } });
    ScrollTrigger.create({ trigger: ".story-stats", start: "top 85%", once: true, onEnter: () => countUpAll() });

    // Signature: pinned horizontal scroll (desktop)
    const mm = gsap.matchMedia();
    mm.add("(min-width: 981px)", () => {
      const tr = $("#sigTrack");
      const dist = () => tr.scrollWidth - (innerWidth - tr.getBoundingClientRect().left) + 40;
      const tween = gsap.to(tr, { x: () => -Math.max(0, dist()), ease: "none",
        scrollTrigger: { trigger: ".signature", start: "top top", end: () => "+=" + Math.max(600, dist()), pin: ".sig-pin", scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
      $$(".sig-card .ph img").forEach(img => gsap.fromTo(img, { xPercent: -8 }, { xPercent: 8, ease: "none",
        scrollTrigger: { trigger: img.closest(".sig-card"), containerAnimation: tween, start: "left right", end: "right left", scrub: true } }));
      $$(".sig-card").forEach(card => gsap.from(card, { y: 80, rotate: 3, opacity: 0, duration: .8, ease: "power3.out",
        scrollTrigger: { trigger: card, containerAnimation: tween, start: "left 95%", toggleActions: "play none none reverse" } }));
    });

    // Section titles & blocks
    $$(".section-title").forEach(t => gsap.from(t, { y: 60, opacity: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: t, start: "top 95%", once: true } }));
    $$(".cat-form, .contact-form, .map-card, .dl, .ticks li, .hours tr").forEach(el => gsap.from(el, { y: 40, opacity: 0, duration: .8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%" } }));
    gsap.from(".map-card", { rotate: 4, scale: .92, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".map-card", start: "top 85%" } });

    // Reviews: continuous rows
    $$(".review-row").forEach(row => {
      const t = $(".review-track", row), d = +row.dataset.dir;
      const w = () => t.scrollWidth / 2;
      gsap.fromTo(t, { x: d > 0 ? -w() : 0 }, { x: d > 0 ? 0 : -w(), duration: 60, ease: "none", repeat: -1 });
    });

    // Catering background parallax
    gsap.fromTo(".catering", { backgroundPosition: "50% 0%" }, { backgroundPosition: "50% 100%", ease: "none", scrollTrigger: { trigger: ".catering", scrub: true } });

    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh); window.addEventListener("load", refresh); setTimeout(refresh, 1500);
    $$("img").forEach(i => !i.complete && i.addEventListener("load", () => { clearTimeout(window.__afroR); window.__afroR = setTimeout(refresh, 300); }, { once: true }));
  }

  function countUpAll(instant) {
    $$(".count").forEach(el => {
      const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || "";
      const fmt = v => (dec ? v.toFixed(dec) : Math.round(v).toLocaleString()) + suf;
      if (instant || !window.gsap) { el.textContent = fmt(to); return; }
      const o = { v: 0 }; gsap.to(o, { v: to, duration: 2, ease: "power2.out", onUpdate: () => (el.textContent = fmt(o.v)) });
    });
  }

  /* ---------- Nav ---------- */
  function closeNav() { $("#navLinks").classList.remove("open"); $("#nav").classList.remove("menu-open"); $("#burger").setAttribute("aria-expanded", "false"); }
  $("#burger").addEventListener("click", () => {
    const o = $("#navLinks").classList.toggle("open"); $("#nav").classList.toggle("menu-open", o); $("#burger").setAttribute("aria-expanded", String(o));
  });

  /* ---------- Events ---------- */
  document.addEventListener("click", e => {
    const tab = e.target.closest(".cat-tab");
    if (tab) { state.activeCat = tab.dataset.cat; renderTabs(); renderMenu(); return; }
    const card = e.target.closest(".item, .sig-card");
    if (card) return openItem(card.dataset.id);
    if (e.target.matches("[data-close]") || e.target === $("#itemModal")) $("#itemModal").close();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.matches(".item, .sig-card")) openItem(e.target.dataset.id);
  });
  let qT; $("#menuSearch").addEventListener("input", e => { clearTimeout(qT); qT = setTimeout(() => { state.q = e.target.value; renderMenu(); }, 160); });
  bindForm($("#contactForm"), $("#contactNote"));

  /* ---------- Boot ---------- */
  renderReviews();
  const minLoader = new Promise(r => setTimeout(r, 900));
  load().then(async () => {
    renderInfo(); renderHero(); renderSignature(); renderTabs(); renderMenu();
    await minLoader;
    initMotion();
    trackVisit(); subscribeLive();
    setInterval(renderHours, 60000);
  });
})();
