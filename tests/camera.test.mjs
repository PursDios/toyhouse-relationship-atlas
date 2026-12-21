import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'vite';

let browser;
const files = new Map();

before(async () => {
  // Serve the real production bundle from memory, without a server or external assets.
  const { output } = await build({ build: { write: false }, logLevel: 'error' });
  for (const item of output) files.set('/' + item.fileName, item.code ?? item.source);
  browser = await chromium.launch();
});

after(async () => browser?.close());

async function atlas(t, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  t.after(() => page.close());
  page.setDefaultTimeout(4000);
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const body = files.get(url.pathname);
    if (url.hostname !== 'atlas.test' || !body) return route.abort();
    const contentType = url.pathname.endsWith('.js') ? 'text/javascript'
      : url.pathname.endsWith('.css') ? 'text/css' : 'text/html';
    return route.fulfill({ body, contentType });
  });
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  await page.goto('https://atlas.test/index.html');
  const nodes = page.locator('[data-node]');
  await nodes.nth(98).waitFor({ state: 'attached' });
  // Compare rendered positions, ignoring rounding in the SVG attribute string.
  const transform = () => page.locator('.atlas-canvas-bg > svg > g').evaluate(group => {
    const { a, e, f } = group.getCTM();
    return { zoom: a, x: e, y: f };
  });
  const button = name => page.getByRole('button', { name, exact: true });
  const search = async name => {
    await page.keyboard.press('/');
    await page.getByRole('searchbox').fill(name);
    await page.keyboard.press('Enter');
    await page.locator('aside h2').getByText(name, { exact: true }).waitFor();
  };
  const settle = async () => {
    await page.clock.runFor(48);
    await page.clock.fastForward(600);
  };
  await settle();
  return { page, nodes, button, transform, search, settle };
}

for (const [width, height, name, count] of [
  [390, 840, 'Sam Howls', 5],
  [548, 840, 'Anastasia Ashworth', 6],
  [1440, 900, 'Anastasia Ashworth', 6],
]) {
  test(`focus frames the circle for ${name} and exit restores the overview at ${width}px`, async t => {
    const { page, nodes, button, transform, search, settle } = await atlas(t, width, height);
    const overview = await transform();
    await search(name);
    await settle();
    await button('Focus circle').press('Enter');
    await nodes.nth(count).waitFor({ state: 'detached' });
    assert.equal(await nodes.count(), count);
    await settle();
    assert.notDeepEqual(await transform(), overview);
    const panel = await page.locator('aside').boundingBox();
    const banner = await page.locator('[data-focus-banner]').boundingBox();
    const footer = await page.locator('footer').boundingBox();
    for (const node of await nodes.all()) {
      const box = await node.boundingBox();
      const label = await node.getAttribute('aria-label');
      assert.ok(box.x >= 0 && box.x + box.width <= width, label);
      assert.ok(box.y >= banner.y + banner.height && box.y + box.height <= footer.y, label);
      assert.ok(box.x + box.width <= panel.x || box.y + box.height <= panel.y,
        `${label} overlaps the dossier`);
      const underLabel = await node.evaluate(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return Array.from(el.ownerSVGElement.querySelectorAll('rect[rx="10"]')).some(pill => {
          const r = pill.getBoundingClientRect();
          return x + width / 2 > r.left && x + width / 2 < r.right &&
            y + height / 2 > r.top && y + height / 2 < r.bottom;
        });
      });
      assert.ok(!underLabel, `${label} is hidden by another name`);
    }
    await button('Exit focus').press('Enter');
    await nodes.nth(98).waitFor({ state: 'attached' });
    await settle();
    assert.deepEqual(await transform(), overview);
  });
}

test('activating a visible portrait interrupts an in-flight search', async t => {
  const { page, transform, search, settle } = await atlas(t, 1440, 900);
  const overview = await transform();
  await search('Anastasia Ashworth');
  await page.clock.runFor(64);
  const midway = await transform();
  assert.notDeepEqual(midway, overview);
  const portrait = page.locator('[data-node][aria-label^="Charlie Rodriguez,"]');
  await portrait.press('Enter');
  await page.locator('aside h2').getByText('Charlie Rodriguez').waitFor();
  await settle();
  assert.deepEqual(await transform(), midway);
  const box = await portrait.boundingBox();
  assert.ok(box.y + box.height < 900 && box.x + box.width < (await page.locator('aside').boundingBox()).x);
});

test('closing the mobile dossier expands the circle, then search leaves focus and centres the new character', async t => {
  const { page, button, nodes, transform, search, settle } = await atlas(t, 390, 840);
  await search('Anastasia Ashworth');
  await settle();
  await button('Focus circle').press('Enter');
  await nodes.nth(6).waitFor({ state: 'detached' });
  await settle();
  const compact = await transform();
  await page.keyboard.press('Escape');
  await page.locator('aside').waitFor({ state: 'detached' });
  await settle();
  assert.ok((await transform()).zoom > compact.zoom);
  await search('Sam Howls');
  await nodes.nth(98).waitFor({ state: 'attached' });
  await settle();
  const sam = await page.locator('[data-node][aria-label^="Sam Howls,"]').boundingBox();
  const panel = await page.locator('aside').boundingBox();
  assert.ok(Math.abs(sam.x + sam.width / 2 - 195) < 1);
  assert.ok(sam.y > 62 && sam.y + sam.height < panel.y);
});
