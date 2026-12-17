const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errors = []; p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) }); p.on('pageerror', e => errors.push(String(e)));
  let bytes = 0; p.on('response', async r => { if (r.url().endsWith('.js')) { try { bytes += (await r.body()).length } catch {} } });
  await p.goto('http://localhost:4174/learn/lessons/tf.attention', { waitUntil: 'networkidle' });
  const before = await p.locator('svg[role=img]').getAttribute('aria-label');
  await p.locator('input[type=range]').fill('4');
  await p.waitForTimeout(300);
  const after = await p.locator('svg[role=img]').getAttribute('aria-label');
  console.log({ before, after, errors, jsBytesUncompressed: bytes });
  await p.click('text=Home'); await p.waitForTimeout(300); console.log('nav h1:', await p.locator('h1').first().textContent(), 'url:', p.url());
  await p.goBack(); await p.waitForTimeout(500); console.log('back h1:', await p.locator('h1').first().textContent());
  await b.close();
})();
