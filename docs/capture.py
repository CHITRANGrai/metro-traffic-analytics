"""Run with Python from the project root. Author: Chitrang."""
import sys
import csv
import io
import json
import threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
folder=root/"docs/screenshots"
server=None
if len(sys.argv)>1:
    url=sys.argv[1]
else:
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"dashboard")))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}/"
config=json.loads((root/"dashboard/report.json").read_text(encoding="utf8"))
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={"width":1440,"height":980})
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    response=page.goto(url,wait_until="networkidle",timeout=90000)
    assert response.ok, response.status
    page.wait_for_selector(".kpi strong",timeout=25000)
    def shot(name):
        if server:
            page.wait_for_timeout(480)
            page.screenshot(path=str(folder/f"{name}.png"),full_page=True)
    def count():
        return int(page.locator("#total").inner_text().split()[0].replace(",",""))
    initial=count()
    assert initial==len(config["rows"])
    assert page.locator(".kpi").count()==4
    for i,value in enumerate(config["expected"]):
        text=page.locator(".kpi strong").nth(i).inner_text().replace(",","")
        assert abs(float(text.rstrip("%"))-value*(100 if "%" in text else 1))<.0051,(text,value)
    shot("overview")
    for i,c in enumerate(config["dims"]):
        v=page.locator("select").nth(i).select_option(index=1)[0]
        assert count()==sum(str(r[config["columns"].index(c)])==v for r in config["rows"])<initial
        page.click("#reset")
    if config["key"]=="County":
        page.locator(".tiles button").first.click()
        assert 0<count()<initial
        page.click("#reset")
    page.click(".bar")
    assert 0<count()<initial
    page.click("#reset")
    page.click("[data-view=compare]")
    page.wait_for_selector("#graph svg")
    shot("breakdown")
    page.click("#theme")
    assert page.locator("html.dark").count()
    page.click("#theme")
    page.click("[data-view=records]")
    page.click("#next")
    page.click("#prev")
    shot("records")
    page.locator("th button").first.click()
    page.fill("#search","missing!123abc")
    assert page.locator("#download").is_disabled()
    page.fill("#search",str(config["rows"][0][0]))
    with page.expect_download() as dl:page.click("#download")
    rows=list(csv.reader(io.StringIO(dl.value.path().read_text(encoding="utf-8-sig"))))
    assert rows[0]==config["columns"] and len(rows)>1
    assert len(rows)-1==int(page.locator("#rowCount").inner_text().split()[0].replace(",",""))
    page.click("#reset")
    page.set_viewport_size({"width":390,"height":844})
    for tab in ["records","compare","overview"]:
        page.click("[data-view="+tab+"]")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),tab
    shot("mobile")
    assert not errors,errors
    print("PASS",url,initial,"rows; KPI values, all filters, cross-filter, theme, data grid, CSV and mobile")
    browser.close()
if server:server.shutdown()
