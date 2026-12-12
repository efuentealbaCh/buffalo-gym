// Exporta cada pantalla de index.html (elementos con data-shot) a png/<nombre>.png a 2x.
// Uso (desde cualquier carpeta):
//   NODE_PATH="$HOME/.cache/ui-mockups/node_modules" node docs/ux/maquetas/ejecucion/render.cjs
// Si Playwright no está instalado: bash <skill ui-mockups>/scripts/render.sh (lo instala en ~/.cache/ui-mockups).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const dir = __dirname;
  const out = path.join(dir, 'png');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 2, reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.join(dir, 'index.html'));
  await page.waitForTimeout(400);
  const names = await page.$$eval('[data-shot]', (els) => els.map((e) => e.dataset.shot));
  for (const n of names) {
    if (n === 'demo') continue;
    await page.locator(`[data-shot="${n}"]`).screenshot({ path: path.join(out, n + '.png') });
    console.log('png/' + n + '.png');
  }
  await page.screenshot({ path: path.join(out, 'tablero.png'), fullPage: true });
  console.log(errors.length ? 'ERRORES DE CONSOLA:\n' + errors.join('\n') : 'Sin errores de consola');
  await browser.close();
})();
