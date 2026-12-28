import html, asyncio
from playwright.async_api import async_playwright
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

D = "/home/claude/work/print/"
OUT = "/home/claude/afrocontinental/downloads/afro-continental-booklet-menu.pdf"

def p(x): return f"${x:.2f}"
def ch(lst):
    out = []
    for c in lst:
        if isinstance(c, str): out.append(f"<span>{e(c)}</span>")
        else: out.append(f"<span>{e(c[0])} <i>+{p(c[1])}</i></span>")
    return ' <em class="dot">·</em> '.join(out)
def grp(label, rule, lst): return f'<div class="g"><b>{e(label)}</b> <u>{e(rule)}</u><div class="c">{ch(lst)}</div></div>'
def dish(name, price, desc="", groups=""):
    return f'<div class="d"><div class="dn"><span class="n">{e(name)}</span><span class="l"></span><span class="pr">{price}</span></div>' + (f'<div class="ds">{e(desc)}</div>' if desc else "") + groups + "</div>"
def simple(name, price, note=""):
    return f'<div class="s"><span class="n">{e(name)}{f" <small>{e(note)}</small>" if note else ""}</span><span class="l"></span><span class="pr">{p(price)}</span></div>'

SOUPS_A = ["Peanut (assorted)", "Light / Pepper (assorted)", "Chicken", "Palm Nut (assorted)", "Chicken Peanut", ("Wrewre (Narri) with Chicken", 5), ("Wrewre (Narri) with Goat, Fish & Cow Foot", 5), ("Tilapia Light Soup", 4.25)]
SOUPS_B = ["Palm Nut (assorted)", "Light / Pepper (assorted)", "Okra", "Chicken", "Peanut (assorted)", "Chicken Peanut", ("Nari (Wrewre) with Goat, Fish & Cow Foot", 5), ("Nari (Wrewre) with Chicken", 5), ("Tilapia Light Soup", 3)]
YAM_MEAT = ["Banga Mary Fish", "Baked Chicken", ("Fried Chicken", 1), ("Choffi", 2), ("Fried Tilapia", 7), ("Red Snapper", 8), ("Grilled Tilapia", 8), ("Grilled Red Snapper", 9)]
EGG_PLANT = [("Boiled Egg", 1), ("Plantain", 2)]

import json, re, os
_fb = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "js", "menu-fallback.js")).read()
MENU = json.loads(_fb[_fb.index("{"):_fb.rindex("}") + 1])
CAT = {c["name"]: c["id"] for c in MENU["categories"]}
def items(cat): return sorted([i for i in MENU["items"] if i["category_id"] == CAT[cat] and not i.get("hidden")], key=lambda i: i["sort"])
def short(cat, name):
    m = re.match(r"(?i)^.+? with (.+)$", name)
    if m and len(items(cat)) > 1: return m.group(1)[0].upper() + m.group(1)[1:]
    return name
def sec(cat, title=None, note=None):
    its = items(cat)
    d = note if note is not None else its[0]["description"] if len({i["description"] for i in its}) == 1 else ""
    return f'<div class="sec"><h2>{e(title or cat)}</h2>' + (f'<div class="ds">{e(d)}</div>' if d else "") + "".join(simple(short(cat, i["name"]), i["price"]) for i in its) + "</div>"
def price_of(name): return next(i["price"] for i in MENU["items"] if i["name"] == name and not i.get("hidden"))

rice = sec("Jollof") + sec("Fried Rice") + sec("Waakye")
white = sec("White Rice with Tomato Stew", "Rice & tomato stew") + sec("White Rice with Spinach Stew", "Rice & spinach stew") + sec("White Rice and Soup", "Rice & soup")
swallow = sec("Fufu") + sec("Banku") + sec("Konkonte") + sec("Rice Ball", "Rice ball (emutuo)")
yam = sec("Plantain and Beans", "Plantain & beans") + sec("Cooked Yam") + sec("Fried Yam") + sec("Diehuo")
trad = "".join([
  dish("Fante Fante", p(price_of("Fante Fante")), "Fresh fish stew made with palm oil.",
       grp("Choose", "required", ["Kenkey w/ Tilapia", "Banku w/ Tilapia", ("Kenkey w/ Red Snapper", 2), ("Banku w/ Red Snapper", 2)])),
  dish("Attiekke", p(price_of("Attiekke")), "Fermented, grated cassava steamed light and fluffy, with fresh vegetables.",
       grp("Choose your protein", "required", ["Banga Mary Fish", ("Red Snapper, Peppers & Shito", 2), ("Fried Tilapia", 10.99), ("Grilled Tilapia, Peppers & Shito", 10.99), ("Grilled Red Snapper", 10.99)]) +
       grp("Add-on", "optional", [("Fried Egg", 2)])),
  dish("Half Yam Half Plantain with Pepper & Shito", p(price_of("Half Yam Half Plantain with Pepper/Shito")), "",
       grp("Choose your meat", "required · pick 1", YAM_MEAT)),
  dish("Kelewele & Gizzard", p(price_of("Kelewele and gizzard")), "Spiced fried plantain served with gizzard."),
  dish("Indomie (Sausage)", p(price_of("Indomie (sausage)")), "Indomie noodles stir-fried with sliced sausage."),
])
sides = "".join(simple(i["name"], i["price"]) for i in items("Sides"))
addons = "".join(simple(i["name"], i["price"]) for i in items("Add-Ons"))
trays = "".join(f'<div class="row">{e(i["name"])}<span>{p(i["price"])}</span></div>' for i in items("Party Trays"))
DR = {"Canned Pop": grp("Choose", "pick 1", ["Pepsi", "Coke", "7 UP", "Sprite", "Orange Crush", "Cream Soda", "Ginger Ale", ("Fanta Pineapple", 1), ("Orange Fanta", 1), ("Fuze Iced Tea", .5), ("Dole Pineapple Passion Mango", .5), ("Dole Strawberry Kiwi", .5)]),
      "Tropical Delight Bottle Juices": grp("Choose a flavour", "pick 1", ["Apple", "Guava", "Mango", "Mango Carrot", "Mango Passion", "Pineapple Ginger", "Strawberry Kiwi", "Strawberry Banana", "Guava Pineapple", "Cranberry", "Fruit Punch", "Orange", "Lemonade"])}
drinks_simple = "".join(simple(i["name"], i["price"]) for i in items("Beverages") if i["name"] not in DR)
drinks_groups = "".join(dish(i["name"], p(i["price"]), "", DR[i["name"]]) for i in items("Beverages") if i["name"] in DR)

KENTE = "repeating-linear-gradient(90deg,#F2A900 0 26px,#1B0F0A 26px 30px,#C8102E 30px 42px,#1B0F0A 42px 46px,#0B7A4B 46px 62px,#1B0F0A 62px 66px)"
CSS = f"""
@font-face{{font-family:F;font-weight:700;src:url(fraunces-latin-700-normal.woff2)}}
@font-face{{font-family:F;font-weight:900;src:url(fraunces-latin-900-normal.woff2)}}
@font-face{{font-family:F;font-weight:500;font-style:italic;src:url(fraunces-latin-500-italic.woff2)}}
@font-face{{font-family:S;font-weight:400;src:url(dm-sans-latin-400-normal.woff2)}}
@font-face{{font-family:S;font-weight:500;src:url(dm-sans-latin-500-normal.woff2)}}
@font-face{{font-family:S;font-weight:700;src:url(dm-sans-latin-700-normal.woff2)}}
@page{{size:letter;margin:0}}
*{{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
body{{font-family:S;color:#1B0F0A}}
.pg{{width:8.5in;height:11in;position:relative;overflow:hidden;page-break-after:always;background:#FFF8EA;padding:.62in .5in .55in}}
.k{{position:absolute;left:0;right:0;height:.2in;background:{KENTE_IMG} 0 0/100% 100% no-repeat}} .k.t{{top:0}} .k.b{{bottom:0}}
.k.thin{{height:.09in}}
.head{{display:flex;align-items:baseline;justify-content:space-between;border-bottom:2px solid #1B0F0A;padding-bottom:5px;margin-bottom:12px}}
.head h1{{font-family:F;font-weight:900;font-size:30px;letter-spacing:-.01em}}
.head h1 em{{font-style:italic;font-weight:500;color:#C4572A}}
.head span{{font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#7A6452;font-weight:700}}
.cols{{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 .3in}}
h2{{font-family:F;font-weight:900;font-size:19px;color:#C4572A;text-transform:uppercase;letter-spacing:.04em;display:flex;align-items:center;gap:8px;margin:2px 0 8px}}
h2::after{{content:"";flex:1;border-top:2px dashed #C4572A}}
.d{{margin-bottom:10px;break-inside:avoid}}
.dn,.s{{display:flex;align-items:baseline;gap:6px}}
.dn .n{{font-family:F;font-weight:700;font-size:14.5px}}
.l{{flex:1;border-bottom:1.5px dotted #B9A386;transform:translateY(-3px);min-width:10px}}
.pr{{font-family:F;font-weight:900;font-size:14px;white-space:nowrap}}
.ds{{font-size:10px;color:#6B5544;font-style:italic;margin:1px 0 3px}}
.g{{font-size:9.4px;line-height:1.38;margin-top:2px}}
.g b{{font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:8.4px;color:#1B0F0A}}
.g u{{text-decoration:none;font-size:8.2px;color:#8A5A00;background:#FFF0D6;padding:0 5px;border-radius:6px}}
.g .c{{color:#3a2a1f}} .g .c span{{white-space:nowrap}}
.g i{{font-style:normal;font-weight:700;color:#C4572A}}
.dot{{font-style:normal;color:#C4572A;margin:0 1px}}
.box{{border:1.5px solid #1B0F0A;border-radius:10px;padding:8px 10px;margin-bottom:11px;background:#FFFDF7;break-inside:avoid}}
.bt{{font-family:F;font-weight:700;font-size:14.5px;display:flex;justify-content:space-between;gap:8px}}
.bt span{{font-weight:900}}
.bd{{font-size:10px;color:#6B5544;font-style:italic;margin:1px 0 3px}}
.s{{margin-bottom:5px;font-size:12px}}
.s .n{{font-weight:700}} .s small{{font-weight:400;color:#7A6452;font-size:9.5px;font-style:italic}}
.s .pr{{font-size:12.5px}}
.foot{{position:absolute;left:.5in;right:.5in;bottom:.32in;display:flex;justify-content:space-between;font-size:9px;color:#7A6452}}
/* cover */
.cover{{background:#1B0F0A;color:#FFF8EA;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:.9in .8in}}
.cover>*{{position:relative}} .cover>.k{{position:absolute;width:100%}}
.cover img.logo{{width:1.35in;margin-bottom:.25in}}
.cover .eyb{{letter-spacing:.35em;font-size:12px;font-weight:700;color:#F2A900;margin-bottom:12px}}
.cover h1{{font-family:F;font-weight:900;font-size:82px;line-height:.88;letter-spacing:-.03em}}
.cover .tag{{font-family:F;font-style:italic;font-weight:500;font-size:28px;color:#F2A900;margin:18px 0 6px}}
.cover .sub{{font-size:14px;letter-spacing:.12em;text-transform:uppercase;opacity:.85}}
.orn{{display:flex;align-items:center;gap:12px;margin:.35in 0;color:#F2A900}}
.orn::before,.orn::after{{content:"";width:1.4in;height:1.5px;background:#F2A900}}
.orn i{{width:12px;height:12px;border:2px solid #F2A900;transform:rotate(45deg);display:block}}
.rate{{font-size:14px;opacity:.9}} .rate b{{font-family:F;font-size:26px;color:#F2A900;margin-right:6px}}
.info{{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:.45in;text-align:left;font-size:12.5px;line-height:1.6;padding-top:.32in;width:100%;position:relative}}
.info::before{{content:"";position:absolute;left:0;right:0;top:0;height:10px;background:{KENTE_IMG} 0 0/100% 100% no-repeat}}
.info b{{color:#F2A900;letter-spacing:.14em;font-size:10px;text-transform:uppercase;display:block;margin-bottom:4px}}
.info .ph{{font-family:F;font-weight:900;font-size:22px;color:#FFF8EA}}
/* back */
.tray{{background:#1B0F0A;color:#FFF8EA;border-radius:14px;padding:16px 18px;margin-bottom:16px}}
.tray h2{{color:#F2A900;margin:0 0 6px}} .tray h2::after{{border-top-color:#F2A900}}
.tray .row{{display:flex;justify-content:space-between;align-items:baseline;font-family:F;font-weight:700;font-size:17px}}
.tray .row span{{font-weight:900;color:#F2A900}}
.tray p{{font-size:11px;opacity:.85;margin-top:4px}}
.back{{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:center;border:1.5px solid #1B0F0A;border-radius:14px;padding:14px 16px;margin-top:8px}}
.back img{{width:1.15in}}
.back .ph{{font-family:F;font-weight:900;font-size:24px;color:#C4572A}}
.back p{{font-size:11px;line-height:1.55}}

.sec{{margin-bottom:14px;break-inside:avoid}} .sec .ds{{margin:-3px 0 6px}}
.p2 .s,.p3 .s{{font-size:14.5px;margin-bottom:8px}} .p2 .s .pr,.p3 .s .pr{{font-size:15px}} .p2 h2,.p3 h2{{font-size:20px}} .p2 .ds,.p3 .ds{{font-size:11.5px}}
.p4 .cols3{{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 .22in}}
.p4 .s{{font-size:11.6px;margin-bottom:5.2px}} .p4 .s .pr{{font-size:12px}} .p4 h2{{font-size:16px;margin-bottom:6px}}
.p4 .d{{margin-bottom:8px}} .p4 .dn .n{{font-size:12.5px}} .p4 .pr{{font-size:12.5px}} .p4 .ds{{font-size:9.4px}} .p4 .g{{font-size:8.9px}}
.p4 .tray{{padding:10px 12px;margin-bottom:12px;border-radius:12px}} .p4 .tray h2{{font-size:16px}} .p4 .tray .row{{font-size:12.5px;padding:1px 0}} .p4 .tray p{{font-size:9.4px}}
.p4 .back{{grid-template-columns:1fr;justify-items:center;text-align:center;padding:10px;gap:8px;margin-top:10px}} .p4 .back img{{width:1.05in}} .p4 .back .ph{{font-size:19px}} .p4 .back p{{font-size:9.4px}}
.p2old .dn .n{{font-size:15.5px}} .p2 .pr{{font-size:15px}} .p2 .g{{font-size:10.2px;line-height:1.42}} .p2 .g b{{font-size:9px}} .p2 .ds{{font-size:10.8px}} .p2 .d{{margin-bottom:13px}} .p2 .box{{margin-bottom:14px}} .p2 .bt{{font-size:15.5px}}
.q3 .dn .n,.q3 .bt{{font-size:18px}} .q3 .pr{{font-size:17px}} .q3 .g{{font-size:11.6px;line-height:1.5}} .q3 .g b{{font-size:10px}} .q3 .g u{{font-size:9.5px}} .q3 .ds,.q3 .bd{{font-size:12px}} .q3 .d{{margin-bottom:16px}} .q3 .box{{margin-bottom:18px;padding:12px 14px}}
.q3 .s{{font-size:14.6px;margin-bottom:10.5px}} .q3 .s .pr{{font-size:15px}} .q3 .s small{{font-size:11px}} .q3 h2{{font-size:22px;margin-bottom:12px}}
.q4 .s{{font-size:16px;margin-bottom:13px}} .q4 .s .pr{{font-size:16.5px}} .q4 .s small{{font-size:12px}} .q4 .dn .n{{font-size:18px}} .q4 .pr{{font-size:17px}} .q4 .g{{font-size:12.4px;line-height:1.6}} .q4 .g b{{font-size:10.5px}} .q4 .g u{{font-size:10px}} .q4 .d{{margin-bottom:18px}} .q4 h2{{font-size:22px;margin-bottom:14px}}
.q4 .tray{{padding:22px 24px;margin-bottom:26px}} .q4 .tray .row{{font-size:22px}} .q4 .tray p{{font-size:13px}} .q4 .back{{margin-top:22px;padding:20px 22px}} .q4 .back img{{width:1.4in}} .q4 .back .ph{{font-size:30px}} .q4 .back p{{font-size:13px}}
"""

HTML = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<section class="pg cover"><div class="k t"></div>
  <img class="logo" src="logo-mark.svg">
  <div class="eyb">MENU</div>
  <h1>Afro<br>Continental</h1>
  <div class="tag">A taste of home, served hot.</div>
  <div class="sub">Authentic Ghanaian &amp; West African Kitchen</div>
  <div class="orn"><i></i></div>
  <div class="info">
    <div><b>Visit</b>849 Albion Rd<br>Etobicoke, ON M9V 1H2<br><span class="ph">416-519-6740</span><br>afrocontinental.online</div>
    <div><b>Hours</b>Tue – Thu · 11 AM – 9 PM<br>Fri · 12 – 9 PM<br>Sat · 11 AM – 9 PM<br>Sun · 12 – 8 PM<br>Mon · Closed</div>
  </div>
<div class="k b"></div></section>

<section class="pg p2"><div class="k t"></div>
  <div class="head"><h1>Rice <em>dishes</em></h1><span>Prices in CAD</span></div>
  <div class="cols"><div>{rice}</div><div>{white}</div></div>
  <div class="foot"><span>Afro Continental · 416-519-6740</span><span>2</span></div>
<div class="k b thin"></div></section>

<section class="pg p3"><div class="k t"></div>
  <div class="head"><h1>Fufu, banku <em>&amp;</em> yam</h1><span>Prices in CAD</span></div>
  <div class="cols"><div>{swallow}</div><div>{yam}</div></div>
  <div class="foot"><span>Afro Continental · 416-519-6740</span><span>3</span></div>
<div class="k b thin"></div></section>

<section class="pg p4"><div class="k t"></div>
  <div class="head"><h1>Specials, sides <em>&amp;</em> drinks</h1><span>Prices in CAD</span></div>
  <div class="cols3">
    <div><h2>Traditional &amp; fried</h2>{trad}<h2 style="margin-top:6px">Add-ons</h2>{addons}</div>
    <div><h2>Sides</h2>{sides}</div>
    <div><div class="tray"><h2>Party trays</h2>{trays}<p>Order 48 hours ahead: 416-519-6740 or afrocontinental.online.</p></div>
      <h2>Drinks</h2>{drinks_simple}{drinks_groups}
      <div class="back"><img src="qr.svg"><div><div class="ph">416-519-6740</div><p><b>849 Albion Rd, Etobicoke</b><br>Tue–Thu 11–9 · Fri 12–9 · Sat 11–9 · Sun 12–8 · Mon closed<br>Pickup or delivery on Uber Eats</p></div></div></div>
  </div>
  <div class="foot"><span>Prices in CAD, taxes extra. Menu prices subject to change without notice.</span><span>4</span></div>
<div class="k b"></div></section>
</body></html>"""

open(D + "booklet.html", "w").write(HTML)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        pg = await b.new_page(viewport={"width": 816, "height": 1056})
        await pg.goto("file://" + D + "booklet.html"); await pg.wait_for_timeout(500)
        # overflow check per page
        ov = await pg.evaluate("""[...document.querySelectorAll('.pg')].map((s,i)=>{const r=s.getBoundingClientRect(); const f=s.querySelector('.foot,.info'); let maxB=0; s.querySelectorAll('.cols > div, .cols3 > div, .back, .tray, .sec').forEach(c=>{maxB=Math.max(maxB,c.getBoundingClientRect().bottom-r.top)}); return {page:i+1, contentBottom:Math.round(maxB), limit: Math.round(r.height - 0.55*96)}})""")
        print(ov)
        await pg.pdf(path=OUT, format="Letter", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
        await b.close()
asyncio.run(main())
print("ok")
