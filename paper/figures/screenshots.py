"""Figures 2-4 of the paper: screenshots of SismoApp itself (English interface,
worked example loaded), taken with Playwright in a headless Chromium.

Usage (from the repository root, Playwright installed):
    python paper/figures/screenshots.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
APP = (ROOT / 'src' / 'index.html').as_uri()
EXAMPLE = str(ROOT / 'examples' / 'R5_Tipaza.json')

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
    page.goto(APP); page.wait_for_timeout(1000)
    page.set_input_files('#fileImport', EXAMPLE); page.wait_for_timeout(1000)
    page.evaluate("() => { document.querySelector('input[name=lang][value=fr]').click();"
                  " document.querySelector('input[name=lang][value=en]').click(); }")
    page.wait_for_timeout(800)

    page.check('input[name=code][value=rpa2024]'); page.wait_for_timeout(600)
    page.click('button.nav-item[data-page="raw"]'); page.wait_for_timeout(900)
    page.screenshot(path=str(OUT / 'fig_gui_raw2024.png'))

    page.check('input[name=code][value=rpa2003]'); page.wait_for_timeout(600)
    page.click('button.nav-item[data-page="st"]'); page.wait_for_timeout(900)
    page.screenshot(path=str(OUT / 'fig_gui_storeys.png'))

    page.click('button.nav-item[data-page="cmp"]'); page.wait_for_timeout(1500)
    full = OUT / 'cmp_full.png'
    page.screenshot(path=str(full), full_page=True)
    browser.close()

from PIL import Image  # noqa: E402  (crop the comparison table area)
Image.open(full).crop((1100, 120, 2850, 1530)).save(OUT / 'fig_gui_comparison.png')
full.unlink()
print('fig_gui_raw2024.png, fig_gui_storeys.png, fig_gui_comparison.png written')
