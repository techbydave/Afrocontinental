import json, html, asyncio
from playwright.async_api import async_playwright

D = "/home/claude/work/print/"
OUT = "/home/claude/afrocontinental/downloads/"
import os, re
_fb = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "js", "menu-fallback.js")).read()
MENU = json.loads(_fb[_fb.index("{"):_fb.rindex("}") + 1])
e = html.escape
import urllib.parse as _up
def kente_uri(w=816, h=20):
    seq=[("#F2A900",26),("#1B0F0A",4),("#C8102E",12),("#1B0F0A",4),("#0B7A4B",16),("#1B0F0A",4)]
    x=0; rects=[]
    while x<w:
        for c,sw in seq:
            if x>=w: break
            rects.append(f'<rect x="{x}" y="0" width="{sw}" height="{h}" fill="{c}"/>'); x+=sw
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="none">'+"".join(rects)+'</svg>'
    return "url(\"data:image/svg+xml;utf8,"+_up.quote(svg)+"\")"
KENTE_IMG = kente_uri()

ADDR, PHONE, SITE = "849 Albion Rd, Etobicoke, ON M9V 1H2", "416-519-6740", "afrocontinental.online"

FONTS = """
@font-face{font-family:F;font-weight:700;src:url(fraunces-latin-700-normal.woff2)}
@font-face{font-family:F;font-weight:900;src:url(fraunces-latin-900-normal.woff2)}
@font-face{font-family:F;font-weight:500;font-style:italic;src:url(fraunces-latin-500-italic.woff2)}
@font-face{font-family:S;font-weight:400;src:url(dm-sans-latin-400-normal.woff2)}
@font-face{font-family:S;font-weight:500;src:url(dm-sans-latin-500-normal.woff2)}
@font-face{font-family:S;font-weight:700;src:url(dm-sans-latin-700-normal.woff2)}
@page{size:letter;margin:0}
*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:S;color:#1B0F0A}
"""
KENTE = "repeating-linear-gradient(90deg,#F2A900 0 26px,#1B0F0A 26px 30px,#C8102E 30px 42px,#1B0F0A 42px 46px,#0B7A4B 46px 62px,#1B0F0A 62px 66px)"
price = lambda p: f"${p:.2f}"

# ---------- MENU (2 pages) ----------
CATS = sorted(MENU["categories"], key=lambda c: c["sort"])
def items(c): return sorted([i for i in MENU["items"] if i["category_id"] == c["id"] and not i.get("hidden")], key=lambda i: i["sort"])
def short(c, name, n):
    pre = {re.split(r"(?i) with ", i["name"], maxsplit=1)[0].lower() for i in items(c)}
    m = re.match(r"(?i)^.+? with (.+)$", name)
    return (m.group(1)[0].upper() + m.group(1)[1:]) if (m and n > 1 and len(pre) == 1) else name
TITLES = {"White Rice with Tomato Stew": "Rice & tomato stew", "White Rice with Spinach Stew": "Rice & spinach stew", "White Rice and Soup": "Rice & soup", "Plantain and Beans": "Plantain & beans", "Rice Ball": "Rice ball (emutuo)"}
def cat_html(c, descs=False):
    its = items(c)
    if not its: return ""
    shared = its[0]["description"] if len({i["description"] for i in its}) == 1 and len(its) > 1 else ""
    rows = "".join(f'<div class="it"><div><b>{e(short(c, i["name"], len(its)))}</b>' + (f'<span>{e(i["description"])}</span>' if descs and not shared and i["description"] else "") + f'</div><i></i><em>{price(i["price"])}</em></div>' for i in its)
    return f'<section class="cat"><h2>{e(TITLES.get(c["name"], c["name"]))}</h2>' + (f'<p class="cd">{e(shared)}</p>' if shared else "") + rows + "</section>"
REST = ("Traditional Dishes", "Fried Dishes", "Rice Dishes", "Sides", "Add-Ons", "Party Trays", "Beverages")
p1 = [c for c in CATS if c["name"] not in REST]
p2 = [c for c in CATS if c["name"] in REST]
menu_html = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{FONTS}
.page{{width:8.5in;height:11in;background:#FFF8EA;position:relative;overflow:hidden;page-break-after:always;padding:.55in .6in .5in}}
.k{{position:absolute;left:0;right:0;height:.16in;background:{KENTE_IMG} 0 0/100% 100% no-repeat}} .k.t{{top:0}} .k.b{{bottom:0}}
header{{display:flex;align-items:center;gap:18px;margin-bottom:6px}} header img{{width:78px}}
h1{{font-family:F;font-weight:900;font-size:44px;line-height:.9;letter-spacing:-.02em}}
h1 em{{font-style:italic;font-weight:500;color:#C4572A}}
.tag{{font-size:12px;color:#7A6452;letter-spacing:.18em;text-transform:uppercase;font-weight:700;margin-top:6px}}
.info{{display:flex;justify-content:space-between;border-top:2px solid #1B0F0A;border-bottom:2px solid #1B0F0A;padding:7px 0;margin:14px 0 18px;font-size:12px;font-weight:700}}
.cols{{columns:2;column-gap:.4in}}
.cat{{break-inside:avoid;margin-bottom:26px}}
.page1 .cols{{columns:3;column-gap:.3in}} .page1 .it b{{font-size:12.4px}} .page1 .it{{margin-bottom:4.6px}} .page1 .cat h2{{font-size:16px;margin-bottom:3px}} .page1 .it em{{font-size:12.5px}} .page1 .cat{{margin-bottom:12px}}
.cd{{font-size:9.6px;color:#7A6452;font-style:italic;line-height:1.3;margin-bottom:5px}}
.page2 .it b{{font-size:12px}} .page2 .it{{margin-bottom:5px}} .page2 .it em{{font-size:12.5px}} .page2 .cat h2{{font-size:16px}} .page2 .cat{{margin-bottom:14px}}
.cat h2{{font-family:F;font-weight:900;font-size:20px;color:#C4572A;text-transform:uppercase;letter-spacing:.03em;margin-bottom:8px;display:flex;gap:8px;align-items:center}}
.cat h2::after{{content:"";flex:1;border-top:2px dashed #C4572A}}
.it{{display:flex;align-items:baseline;gap:6px;margin-bottom:7px;break-inside:avoid}}
.it b{{font-size:13px;display:block}} .it span{{font-size:10.5px;color:#7A6452;line-height:1.3;display:block}}
.it i{{flex:1;border-bottom:1.5px dotted #C9B597;min-width:14px;transform:translateY(-4px)}}
.it em{{font-style:normal;font-family:F;font-weight:900;font-size:14px}}
.page2 .cols{{columns:3;column-gap:.3in;column-fill:balance}} .page2 .cat{{break-inside:auto}} .page2 .cat h2{{break-after:avoid}} .page2 .it span{{display:none}}
.foot{{position:absolute;left:.6in;right:.6in;bottom:.38in;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#7A6452}}
.foot img{{width:62px}}
.cta{{position:absolute;left:.6in;right:.6in;bottom:.85in;background:#1B0F0A;color:#FFF8EA;border-radius:16px;padding:16px 22px;display:flex;align-items:center;gap:18px;font-size:14px}}
.cta b{{font-size:22px!important}}
.cta b{{font-family:F;font-size:18px;color:#F2A900;display:block}}
.cta img{{width:70px;background:#fff;padding:4px;border-radius:6px}}
</style></head><body>
<div class="page page1"><div class="k t"></div>
 <header><img src="logo-mark.svg"><div><h1>Afro Continental</h1><p class="tag">Authentic Ghanaian &amp; West African kitchen</p></div></header>
 <div class="info"><span>{ADDR}</span><span>{PHONE}</span><span>Tue–Thu 11–9 · Fri 12–9 · Sat 11–9 · Sun 12–8 · Mon closed</span></div>
 <div class="cols">{''.join(cat_html(c) for c in p1)}</div>
 <div class="foot"><span>Prices in CAD, taxes extra. Prices may change; see the live menu online.</span><span>1 / 2</span></div>
<div class="k b"></div></div>
<div class="page page2"><div class="k t"></div>
 <header><img src="logo-mark.svg"><div><h1>Specials, <em>sides</em> &amp; drinks</h1></div></header>
 <div class="info"><span>Make it a feast</span><span>{PHONE}</span><span>Order pickup or delivery on Uber Eats</span></div>
 <div class="cols">{''.join(cat_html(c) for c in p2)}</div>
  <div class="cta"><img src="qr.svg"><div><b>Menu, options &amp; party trays</b>Scan to see every dish with its options, and to request a party tray.</div></div>
 <div class="foot"><span>{SITE}</span><span>2 / 2</span></div>
<div class="k b"></div></div>
</body></html>"""

# ---------- FLYER ----------
P = {i["name"]: i["price"] for i in MENU["items"] if not i.get("hidden")}
sig = [("Waakye & chicken", P["Waakye with chicken"]), ("Jollof & chicken", P["Jollof with chicken"]), ("Fufu & light soup", P["Fufu with light soup"]), ("Banku & okro stew", P["Banku with okro stew"]), ("Kelewele", P["Kelewele"]), ("Fried yam & chicken", P["Fried yam with baked chicken"])]
sig_html = "".join(f'<div class="d"><span>0{i+1}</span><b>{e(n)}</b><em>{price(p)}</em></div>' for i, (n, p) in enumerate(sig))
flyer_html = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{FONTS}
.fl{{width:8.5in;height:11in;background:#1B0F0A;color:#FFF8EA;position:relative;overflow:hidden;padding:.6in .6in .5in}}
.k{{position:absolute;left:0;right:0;height:.22in;background:{KENTE_IMG} 0 0/100% 100% no-repeat}} .k.t{{top:0}} .k.b{{bottom:0}}
.top{{display:flex;align-items:center;gap:14px;position:relative}} .top img{{width:70px}}
.top b{{font-family:F;font-weight:900;font-size:22px;line-height:.95;color:#F2A900}}
h1{{font-family:F;font-weight:900;font-size:104px;line-height:.86;letter-spacing:-.04em;margin:.45in 0 .2in;position:relative}}
h1 em{{font-style:italic;font-weight:500;color:#F2A900}}
.sub{{font-size:19px;max-width:5.6in;opacity:.9;position:relative}}
.rating{{display:inline-flex;gap:10px;align-items:center;margin-top:16px;background:rgba(255,248,234,.08);padding:8px 16px;border-radius:99px;font-size:14px}}
.rating b{{font-family:F;font-size:22px;color:#F2A900}}
.dishes{{display:grid;grid-template-columns:1fr 1fr;gap:10px 28px;margin-top:.4in}}
.d{{display:flex;align-items:baseline;gap:10px;border-bottom:1px solid rgba(255,248,234,.18);padding:10px 0}}
.d span{{font-family:F;font-weight:900;color:#C4572A;font-size:16px}} .d b{{font-family:F;font-size:21px;flex:1}} .d em{{font-style:normal;font-weight:700;color:#F2A900;font-size:18px}}
.band{{margin-top:.35in;background:#F2A900;color:#1B0F0A;border-radius:18px;padding:18px 22px;display:flex;justify-content:space-between;align-items:center}}
.band b{{font-family:F;font-weight:900;font-size:27px;line-height:1.05}} .band span{{font-size:13px;font-weight:700}}
.bot{{position:absolute;left:.6in;right:.6in;bottom:.5in;display:flex;justify-content:space-between;align-items:flex-end}}
.bot .ph{{font-family:F;font-weight:900;font-size:44px;color:#F2A900;line-height:1}} .bot p{{font-size:14px;margin-top:6px}}
.qr{{text-align:center;font-size:11px;font-weight:700}} .qr img{{width:1.25in;background:#fff;padding:6px;border-radius:10px;margin-bottom:5px}}
</style></head><body><div class="fl"><div class="k t"></div>
<div class="top"><img src="logo-mark.svg"><b>AFRO<br>CONTINENTAL</b></div>
<h1>A taste<br>of <em>home.</em></h1>
<p class="sub">Authentic Ghanaian &amp; West African food, cooked fresh every day on Albion Road.</p>
<div class="rating"><b>4.7★</b> from 4,000+ ratings on Uber Eats</div>
<div class="dishes">{sig_html}</div>
<div class="band"><div><b>Party trays &amp; catering</b><br><span>Birthdays · church events · office lunches · order 48 hrs ahead</span></div><b>from {price(min(i["price"] for i in MENU["items"] if i["category_id"] == next(c["id"] for c in CATS if c["name"] == "Party Trays") and not i.get("hidden"))).replace(".00", "")}</b></div>
<div class="bot"><div><div class="ph">{PHONE}</div><p>{ADDR}<br>Tue–Sat 11 AM – 9 PM · Sun 12 – 8 PM · Mon closed</p></div><div class="qr"><img src="qr.svg"><br>Scan for the menu</div></div>
<div class="k b"></div></div></body></html>"""

# ---------- BUSINESS CARDS (10-up, fronts then backs) ----------
front = f"""<div class="c f"><div class="row"><img src="logo-mark.svg"><div class="nm">AFRO<br>CONTINENTAL</div></div>
<div><div class="t">Taste of home.</div><div class="l">{ADDR}<br>☎ {PHONE}<br>{SITE}</div></div><div class="kk"></div></div>"""
back = f"""<div class="c b"><div class="kk top"></div><div class="bw"><img src="qr.svg" class="q"><div><b>Scan for our menu</b><span>Waakye · Jollof · Fufu · Banku · Kelewele</span><span class="o">Order on Uber Eats · Party trays</span></div></div></div>"""
cards_html = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{FONTS}
.sheet{{width:8.5in;height:11in;padding:.5in .75in;display:grid;grid-template-columns:3.5in 3.5in;grid-auto-rows:2in;page-break-after:always}}
.c{{position:relative;overflow:hidden;outline:.5px dashed #bbb}}
.f{{background:#1B0F0A;color:#FFF8EA;padding:.2in .22in .26in;display:flex;flex-direction:column;justify-content:space-between}}
.row{{display:flex;align-items:center;gap:10px}} .row img{{width:44px}} .nm{{font-family:F;font-weight:900;font-size:15px;line-height:.95;color:#F2A900}}
.t{{font-family:F;font-weight:900;font-size:20px}} .l{{font-size:9.5px;line-height:1.5;opacity:.85;margin-top:3px}}
.kk{{position:absolute;left:0;right:0;bottom:0;height:7px;background:{KENTE_IMG} 0 0/100% 100% no-repeat}} .kk.top{{top:0;bottom:auto}}
.b{{background:#FFF8EA;display:grid;place-items:center}}
.bw{{display:flex;gap:14px;align-items:center;padding:0 .22in}} .q{{width:1.05in}}
.bw b{{font-family:F;font-weight:900;font-size:16px;display:block}} .bw span{{display:block;font-size:9.5px;color:#7A6452;margin-top:4px}} .bw .o{{color:#C4572A;font-weight:700}}
</style></head><body><div class="sheet">{front*10}</div><div class="sheet">{back*10}</div></body></html>"""

for name, doc in [("menu", menu_html), ("flyer", flyer_html), ("cards", cards_html)]:
    open(D + name + ".html", "w").write(doc)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        pg = await b.new_page()
        for src, dst in [("menu", "afro-continental-menu.pdf"), ("flyer", "afro-continental-flyer.pdf"), ("cards", "afro-continental-business-cards.pdf")]:
            await pg.goto("file://" + D + src + ".html"); await pg.wait_for_timeout(400)
            await pg.pdf(path=OUT + dst, format="Letter", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
            await pg.set_viewport_size({"width": 816, "height": 1056})
            await pg.screenshot(path=D + src + ".png", full_page=True)
        await b.close()
asyncio.run(main())
print("ok")
