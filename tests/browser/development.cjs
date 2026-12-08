const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createRequire } = require('node:module');
const requireWeb = createRequire(path.resolve(__dirname, '../../apps/website/source/package.json'));
const { chromium } = requireWeb('@playwright/test');

async function main() {
  const base = process.env.EKAN_TEST_URL || 'http://127.0.0.1:5191';
  const artifacts = process.env.EKAN_ARTIFACTS || '.artifacts/development';
  await fs.mkdir(artifacts, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=document-user-activation-required'],
  });
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      page.setDefaultTimeout(60000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      page.on('response', response => { if (response.status() >= 400) errors.push(response.url() + ' ' + response.status()); });
      assert.equal((await page.goto(base + '/engineering')).status(), 200);
      await page.waitForFunction(() => document.querySelector('.cane-canvas')?.dataset.ready === 'true');
      assert.equal(await page.locator('.cane-canvas').getAttribute('data-part-count'), '37');

      const explode = page.getByRole('slider', { name: 'Explode assembly' });
      await explode.fill('1');
      await page.waitForFunction(() => document.querySelector('.cane-canvas')?.dataset.explode === '1.00');
      const circuit = page.getByRole('region', { name: 'Engineering details' });
      assert(await circuit.getByRole('table').getByText('ESP32-C3 SuperMini', { exact: true }).isVisible());
      assert(await circuit.getByText('Electronics budget · ₹1,040', { exact: true }).isVisible());
      await circuit.getByRole('button', { name: 'Cane ESP32-C3 SuperMini · LASER', exact: true }).click();
      assert.equal(await page.locator('#component').inputValue(), 'cane_mcu');
      assert.equal(await circuit.getByRole('button', { name: 'Cane ESP32-C3 SuperMini · LASER', exact: true }).getAttribute('aria-pressed'), 'true');
      await circuit.getByRole('button', { name: 'Footstrap ESP32-C3 SuperMini · SDA', exact: true }).click();
      await page.waitForFunction(() => document.querySelector('.cane-canvas')?.dataset.mode === 'strap');
      assert.equal(await page.locator('#component').inputValue(), 'strap_mcu');
      const ble = circuit.getByRole('list', { name: 'BLE links' });
      assert.equal(await ble.getByRole('listitem').count(), 2);
      assert.equal(await circuit.locator('.circuit-nets').getByText('smartphone', { exact: false }).count(), 0);
      await ble.getByRole('button', { name: 'Reused Android smartphone' }).first().click();
      assert(await circuit.getByText('Handset and mount selection are deferred.', { exact: false }).isVisible());
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await circuit.screenshot({ path: path.join(artifacts, width + '-circuits.png') });
      await page.locator('.more-controls summary').click();
      await page.getByLabel('Feature', { exact: true }).selectOption({ label: 'Personalized cueing' });
      await page.waitForFunction(() => document.querySelector('.cane-canvas')?.dataset.mode === 'cane');
      assert.equal(await page.locator('#component').inputValue(), '');
      await page.getByRole('switch', { name: 'Show wiring' }).click();
      assert(await page.getByText('Mapped routes only. Wiring hides while exploded.').isVisible());
      await page.getByRole('button', { name: 'Reset view' }).click();
      await page.waitForFunction(() => document.querySelector('.cane-canvas')?.dataset.explode === '0.00');

      await page.goto(base + '/problem');
      await page.waitForFunction(() => document.querySelector('video')?.currentTime > .2);
      assert.equal(await page.locator('video').getAttribute('controls'), null);
      await page.getByRole('button', { name: 'Skip film' }).click();
      await page.locator('.film-screen').waitFor({ state: 'detached' });
      assert(await page.getByRole('heading', { level: 1 }).isVisible());
      assert.deepEqual(errors, []);
      console.log(width + ' px: model, explode, circuits, selection, BLE, strap, BOM and film passed');
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
