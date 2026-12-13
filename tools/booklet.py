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

rice = "".join([
  dish("Jollof Rice & Coleslaw", "$17", "Served with your choice of meat, coleslaw and egg.",
       grp("Choose your meat", "required · pick 1", ["Baked Chicken", "Banga Mary Fish", ("Beef", .5), ("Chicken Suya", 1), ("Goat Suya", 2), ("Turkey Tail (Choffi)", 3), ("Fried Chicken", 3), ("Gizzard", 6), ("Beef Suya", 6), ("Peppered Goat", 8.99), ("Fried Tilapia", 9), ("Red Snapper", 10), ("Grilled Tilapia", 10), ("Grilled Snapper", 12)]) +
       grp("Add-ons", "up to 3", [("Stew", 1.5), ("Shito", 1.5), ("Rice", 3.5), ("Extra Boiled Egg", 1), ("Plantain", 2)]) +
       grp("Leave off", "up to 2", ["No coleslaw", "No egg", "No onions"])),
  dish("Waakye & Coleslaw", "$18", "Rice and black-eyed beans with stew, spaghetti, shito and gari.",
       grp("Choose your meat", "required · pick 1", ["Baked Chicken", ("Goat, Fish & Cow Foot", 1), ("Turkey Tail (Choffi)", 2), ("Fried Chicken", 3), ("Goat Meat only", 5)]) +
       grp("Add-ons", "up to 2", [("Stew", 1), ("Extra Boiled Egg", 1), ("Plantain", 2), ("Rice", 4)]) +
       grp("Leave off", "any", ["No gari", "No spaghetti", "No shito / hot peppers", "No egg"])),
  dish("Vegetable Fried Rice & Coleslaw", "$17", "Mixed vegetables with a side of fresh salad.",
       grp("Choose your meat", "required · pick 1", ["Baked Chicken", ("Goat Suya", 1), ("Chicken Suya", 1), ("Fried Chicken", 3), ("Choffi", 4), ("Beef Suya", 5), ("Peppered Goat", 9.99)]) +
       grp("Add-on", "pick 1", EGG_PLANT)),
  dish("White Rice & Stew", "$16", "",
       grp("Choose your meat", "required", ["Banga Mary Fish", "Chicken", ("Turkey Tail (Choffi)", 3)]) +
       grp("Choose your stew", "required", ["Tomato Stew", ("Spinach Stew", 2)]) +
       grp("Add-ons", "optional", EGG_PLANT + [("Shito", 1)])),
  dish("White Rice & Soup", "$17", "",
       grp("Choose your soup", "required", SOUPS_B) + grp("Add-on", "pick 1", EGG_PLANT)),
])

trad = "".join([
  '<div class="box"><div class="bt">Fufu · Konkonte · Emutuo <span>$18 each</span></div>'
  '<div class="bd">Plantain fufu, cassava-flour konkonte or steamed rice balls (emutuo), with goat meat, mackerel and cow foot.</div>'
  + grp("Choose your soup", "required · pick 1", SOUPS_A) + "</div>",
  dish("Banku", "$18", "Smooth white corn dough.",
       grp("Choose your side", "required · pick 1", ["Okro Stew (beef, cow foot, fish)", "Chicken Soup", "Light Soup", "Peanut Soup", "Palm Nut Soup (assorted)", ("Wrewre Soup (goat, fish, cow foot)", 2), ("Fried Tilapia", 5), ("Grilled Tilapia", 7), ("Grilled Red Snapper", 7), ("Red Snapper, Peppers & Shito", 7)])),
  dish("Cooked Yam", "$19", "Yam with spinach stew and boiled egg.",
       grp("Choose your meat", "required", ["Baked Chicken", "Banga Mary Fish", ("Beef", 1)])),
  dish("Fante Fante", "$26", "Fresh fish stew made with palm oil.",
       grp("Choose", "required", ["Kenkey w/ Tilapia", "Banku w/ Tilapia", ("Kenkey w/ Red Snapper", 2), ("Banku w/ Red Snapper", 2)])),
  dish("Attiekke", "$24", "Fermented, grated cassava steamed light and fluffy, with fresh vegetables.",
       grp("Choose your protein", "required", ["Banga Mary Fish", ("Red Snapper, Peppers & Shito", 2), ("Fried Tilapia", 10.99), ("Grilled Tilapia, Peppers & Shito", 10.99), ("Grilled Red Snapper", 10.99)]) +
       grp("Add-on", "optional", [("Fried Egg", 2)])),
])

fried = "".join([
  '<div class="box"><div class="bt">Fried Yam with Peppers &amp; Shito <span>$18</span></div>'
  '<div class="bt">Half Yam Half Plantain with Pepper &amp; Shito <span>$18</span></div>'
  + grp("Choose your meat", "required · pick 1", YAM_MEAT) + "</div>",
  dish("Fried Plantain & Beans", "$17", "Fried plantain with beans stew.",
       grp("Choose your meat", "required", ["Banga Mary Fish", "Baked Chicken", ("Beef", 1)])),
  dish("Kelewele & Gizzard", "$20", "Spiced fried plantain served with gizzard."),
  dish("Indomie (Sausage)", "$16", "Indomie noodles stir-fried with sliced sausage."),
])

sides = "".join([
  simple("Kelewele", 7, "with peanuts"), simple("Plantain", 6), simple("Turkey Tail (Choffi)", 10),
  simple("Soup", 15, "choice of soup, see page 2"), simple("Jollof", 7, "+ egg $1 · + rice $3.50"),
  simple("Waakye", 9, "+ egg $1 · + rice $3.50"), simple("Fried Rice", 9), simple("Fried Yam", 9.99),
  simple("Spinach Stew", 7), simple("Beans Stew", 7), simple("Banga Mary Fish", 6),
  simple("Tilapia", 16, "fried · grilled +$1"), simple("Grilled Tilapia", 17), simple("Red Snapper", 16),
  simple("Grilled Red Snapper", 9), simple("Goat Suya", 10), simple("Beef Suya", 12), simple("Chicken Suya", 9),
  simple("Peppered Goat", 18.99), simple("Fried Chicken", 8), simple("Meat Pie", 2.5),
  simple("Ghana Donuts (4)", 2.5), simple("Kenkey", 4.5), simple("Plantain Chips", 4, "regular · ripe spicy"),
])
addons = "".join([simple("Shito Pepper Sauce", 1.5), simple("Tomato Stew", 1.5), simple("Extra Boiled Egg", 1),
  simple("Egg & Meko (red pepper)", 2), simple("Banku Ball", 5), simple("Emutuo Ball", 6),
  simple("Baked Chicken", 6), simple("Beef", 7)])
drinks = "".join([
  simple("Sobolo", 5, "hibiscus"), simple("Malt – Vita Malt", 3), simple("PowerMalt", 3),
  simple("Vita Milk", 5, "regular · chocolate"), simple("Bottled Water", 1.5),
  dish("Canned Pop", "$2", "", grp("Choose", "pick 1", ["Pepsi", "Coke", "7 UP", "Sprite", "Orange Crush", "Cream Soda", "Ginger Ale", ("Fanta Pineapple", 1), ("Orange Fanta", 1), ("Fuze Iced Tea", .5), ("Dole Pineapple Passion Mango", .5), ("Dole Strawberry Kiwi", .5)])),
  dish("Tropical Delight Bottle Juice", "$4", "", grp("Choose a flavour", "pick 1", ["Apple", "Guava", "Mango", "Mango Carrot", "Mango Passion", "Pineapple Ginger", "Strawberry Kiwi", "Strawberry Banana", "Guava Pineapple", "Cranberry", "Fruit Punch", "Orange", "Lemonade"])),
])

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

.p2 .dn .n{{font-size:15.5px}} .p2 .pr{{font-size:15px}} .p2 .g{{font-size:10.2px;line-height:1.42}} .p2 .g b{{font-size:9px}} .p2 .ds{{font-size:10.8px}} .p2 .d{{margin-bottom:13px}} .p2 .box{{margin-bottom:14px}} .p2 .bt{{font-size:15.5px}}
.p3 .dn .n,.p3 .bt{{font-size:18px}} .p3 .pr{{font-size:17px}} .p3 .g{{font-size:11.6px;line-height:1.5}} .p3 .g b{{font-size:10px}} .p3 .g u{{font-size:9.5px}} .p3 .ds,.p3 .bd{{font-size:12px}} .p3 .d{{margin-bottom:16px}} .p3 .box{{margin-bottom:18px;padding:12px 14px}}
.p3 .s{{font-size:14.6px;margin-bottom:10.5px}} .p3 .s .pr{{font-size:15px}} .p3 .s small{{font-size:11px}} .p3 h2{{font-size:22px;margin-bottom:12px}}
.p4 .s{{font-size:16px;margin-bottom:13px}} .p4 .s .pr{{font-size:16.5px}} .p4 .s small{{font-size:12px}} .p4 .dn .n{{font-size:18px}} .p4 .pr{{font-size:17px}} .p4 .g{{font-size:12.4px;line-height:1.6}} .p4 .g b{{font-size:10.5px}} .p4 .g u{{font-size:10px}} .p4 .d{{margin-bottom:18px}} .p4 h2{{font-size:22px;margin-bottom:14px}}
.p4 .tray{{padding:22px 24px;margin-bottom:26px}} .p4 .tray .row{{font-size:22px}} .p4 .tray p{{font-size:13px}} .p4 .back{{margin-top:22px;padding:20px 22px}} .p4 .back img{{width:1.4in}} .p4 .back .ph{{font-size:30px}} .p4 .back p{{font-size:13px}}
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
  <div class="head"><h1>Rice <em>&amp;</em> Traditional</h1><span>Prices in CAD</span></div>
  <div class="cols"><div><h2>Rice Dishes</h2>{rice}</div><div><h2>Traditional</h2>{trad}</div></div>
  <div class="foot"><span>Afro Continental · 416-519-6740</span><span>2</span></div>
<div class="k b thin"></div></section>

<section class="pg p3"><div class="k t"></div>
  <div class="head"><h1>Fried, <em>Sides</em> &amp; Add-ons</h1><span>Prices in CAD</span></div>
  <div class="cols"><div><h2>Fried Dishes</h2>{fried}<h2 style="margin-top:12px">Add-ons</h2>{addons}</div><div><h2>Sides</h2>{sides}</div></div>
  <div class="foot"><span>Afro Continental · 416-519-6740</span><span>3</span></div>
<div class="k b thin"></div></section>

<section class="pg p4"><div class="k t"></div>
  <div class="head"><h1>Party Trays <em>&amp;</em> Drinks</h1><span>Prices in CAD</span></div>
  <div class="tray"><h2>Party Tray</h2>
    <div class="row">Jollof &amp; Chicken with Salad<span>Small $80 · Large $160</span></div>
    <p>Birthdays, naming ceremonies, church events, office lunches. Please order 48 hours ahead. Call 416-519-6740 or request a quote at afrocontinental.online.</p></div>
  <h2>Drinks</h2>
  <div class="cols"><div>{drinks.split('<div class="d">',1)[0]}</div><div>{'<div class="d">'+drinks.split('<div class="d">',1)[1]}</div></div>
  <div class="back"><img src="qr.svg"><div>
    <div class="ph">416-519-6740</div>
    <p><b>849 Albion Rd, Etobicoke, ON M9V 1H2</b><br>Tue–Thu 11 AM–9 PM · Fri 12–9 PM · Sat 11 AM–9 PM · Sun 12–8 PM · Mon closed<br>Order pickup or delivery on <b>Uber Eats</b> · Scan for the full menu at <b>afrocontinental.online</b></p></div></div>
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
        ov = await pg.evaluate("""[...document.querySelectorAll('.pg')].map((s,i)=>{const r=s.getBoundingClientRect(); const f=s.querySelector('.foot,.info'); let maxB=0; s.querySelectorAll('.cols > div, .back, .tray').forEach(c=>{maxB=Math.max(maxB,c.getBoundingClientRect().bottom-r.top)}); return {page:i+1, contentBottom:Math.round(maxB), limit: Math.round(r.height - 0.55*96)}})""")
        print(ov)
        await pg.pdf(path=OUT, format="Letter", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
        await b.close()
asyncio.run(main())
print("ok")
