# Afro Continental — website + staff dashboard

Authentic Ghanaian & West African restaurant · 849 Albion Rd, Etobicoke · 416-519-6740

Built by **Brass Awning** (brassawning.com).

## What's here

| Path | What it is |
|---|---|
| `index.html` | Public website: animated hero, scrolling story, pinned "Most loved" gallery, live menu with sold-out badges, reviews, party-tray quote form, hours (open/closed now), map, downloads |
| `dashboard/` | Staff dashboard (login required) |
| `menu/print.html` | Printable menu that always shows today's prices |
| `downloads/` | Menu PDF, promo flyer PDF, business cards PDF (10 per sheet) |
| `assets/js/config.js` | Supabase URL + publishable key |
| `assets/js/menu-fallback.js` | Offline copy of the menu, used only if the database can't be reached |

## Dashboard features

- **Menu & prices** — edit names, descriptions and prices (auto-saves), flip dishes to *Sold out*, upload food photos (auto-compressed), feature dishes on the homepage, hide or add dishes. Changes appear on the website instantly.
- **Overview** — website visits (today / 7 / 30 / 90 days), unique visitors, devices, where visitors came from, sold-out list.
- **Messages** — party-tray quote requests and contact messages from the website, with reply-by-email / call buttons.
- **Flyers & cards** — download the PDFs, make a personal business card sheet for any team member, and a quick flyer that pulls live prices.
- **Business email** — step-by-step professional email setup (custom domain + Zoho Mail free plan) and an "Open inbox" shortcut.
- **Hours & info** — phone, address, social links, opening hours, and a banner at the top of the website.
- **Team logins** (owner only) — add people by email with a role:
  - **Staff**: mark dishes sold out / back in stock
  - **Manager**: everything except team management
  - **Owner**: everything

New team member flow: owner adds their email → they open `/dashboard/` → **Create account** with that email.

## Backend

Supabase project `afro-continental` (org **webcreator**, ref `nculuqltlpnxfmxhmixn`), tables prefixed `afro_`:
`afro_menu_items`, `afro_categories`, `afro_settings`, `afro_visits`, `afro_messages`, `afro_staff`, storage bucket `afro-photos`.
Row Level Security: the public can read the menu/settings and send messages/visits; only team members can change anything, and only managers/owners can read messages and stats.

## Go live (GitHub Pages)

1. Repo **Settings → Pages → Source: Deploy from a branch → `main` / root**.
2. Site: `https://afrocontinental.online/` · Dashboard: `https://afrocontinental.online/dashboard/` (custom domain via the `CNAME` file; DNS at Namecheap: 4 A records on `@` to GitHub Pages + `www` CNAME to `techbydave.github.io`)
3. Optional custom domain: add it under Pages, then point the domain's DNS at GitHub Pages.
4. Supabase → Authentication → URL Configuration: Site URL is set to the dashboard. If you add a custom domain, update it there too.
