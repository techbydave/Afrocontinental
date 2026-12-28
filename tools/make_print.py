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

for name, doc in [("cards", cards_html)]:
    open(D + name + ".html", "w").write(doc)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        pg = await b.new_page()
        for src, dst in [("cards", "afro-continental-business-cards.pdf")]:
            await pg.goto("file://" + D + src + ".html"); await pg.wait_for_timeout(400)
            await pg.pdf(path=OUT + dst, format="Letter", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
            await pg.set_viewport_size({"width": 816, "height": 1056})
            await pg.screenshot(path=D + src + ".png", full_page=True)
        await b.close()
asyncio.run(main())
print("ok")
