import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'vite';
import { seal } from '../src/data/afterDark.ts';
import publicGraph from '../src/data/graphData.json' with { type: 'json' };

test('the browser unlocks locally, shows private entries and forgets them on lock and reload', async t => {
  // Inject synthetic ciphertext into an in-memory build. No real password is needed.
  const password = crypto.randomUUID();
  const label = crypto.randomUUID();
  const note = crypto.randomUUID();
  const edge = { ...publicGraph.relationships[0], id: crypto.randomUUID(), label };
  const file = await seal({ relationships: [edge], lore: { [edge.source]: note } }, password);
  const { output } = await build({
    build: { write: false }, logLevel: 'error',
    plugins: [{
      name: 'private-test-data', enforce: 'pre',
      load(id) {
        if (id.endsWith('/src/data/afterDark.json')) return JSON.stringify(file);
      },
    }],
  });
  const assets = new Map(output.map(item => ['/' + item.fileName, item.code ?? item.source]));
  for (const body of assets.values()) {
    for (const value of [label, note, password]) assert.ok(!body.includes(value));
  }
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 840 } });
  page.setDefaultTimeout(5000);
  const requests = [];
  await page.route('**/*', route => {
    const req = route.request();
    requests.push(req.url() + (req.postData() ?? ''));
    const url = new URL(req.url());
    const body = assets.get(url.pathname);
    if (url.hostname !== 'atlas.test' || !body) return route.abort();
    const contentType = url.pathname.endsWith('.js') ? 'text/javascript'
      : url.pathname.endsWith('.css') ? 'text/css' : 'text/html';
    return route.fulfill({ body, contentType });
  });
  await page.goto('https://atlas.test/index.html');
  const button = name => page.getByRole('button', { name, exact: true });
  const input = page.getByLabel('Password', { exact: true });
  const submit = async value => {
    await input.fill(value);
    await input.press('Enter');
  };
  const publicOnly = async () => {
    await page.waitForSelector('[data-node]');
    assert.equal(await page.locator('[data-after-dark]').count(), 0);
    assert.equal(await page.locator('.relationship-key button').count(), 8);
    assert.equal(await button('Private').count(), 0);
    assert.equal(await button('After dark').count(), 0);
    assert.equal(await button('Unlock').textContent(), '');
    assert.doesNotMatch(await page.locator('header').innerHTML(), /after dark|private relationships|hidden connections|darker lore/i);
    assert.ok(!(await page.content()).includes(label));
    assert.ok(!(await page.content()).includes(note));
  };
  await publicOnly();
  await button('Unlock').click();
  await input.waitFor();
  assert.equal(await input.getAttribute('type'), 'password');
  await button('Show password').click();
  assert.equal(await input.getAttribute('type'), 'text');
  await page.keyboard.press('Escape');
  assert.equal(await input.count(), 0);
  await button('Unlock').click();
  await input.fill('incorrect');
  await button('Submit password').click();
  await page.getByRole('alert').waitFor();
  await publicOnly();
  await submit(password);
  await page.locator('.night-entry').filter({ hasText: label }).click();
  await page.locator('aside').getByText(label, { exact: true }).waitFor();
  const privateLine = page.locator('path[stroke="transparent"]').filter({ hasText: label });
  await privateLine.waitFor({ state: 'attached' });
  await button('Private').click();
  await privateLine.waitFor({ state: 'detached' });
  assert.equal(await button('Private').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('aside').count(), 0);
  await button('Show all').click();
  await privateLine.waitFor({ state: 'attached' });
  assert.equal(await page.locator('.relationship-key button[aria-pressed=true]').count(), 9);
  await button('Private').click();
  await button('Filters').click();
  await button('Clear filters').click();
  await privateLine.waitFor({ state: 'attached' });
  assert.equal(await button('Private').getAttribute('aria-pressed'), 'true');
  await button('After dark').click();
  await page.locator('summary').click();
  await page.getByText(note, { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
  await button('Lock atlas').click();
  await publicOnly();
  await button('Unlock').click();
  await submit(password);
  await button('Lock atlas').waitFor();
  await page.reload();
  await publicOnly();
  for (const value of [password, note, label]) assert.ok(requests.every(r => !r.includes(value)));
});
