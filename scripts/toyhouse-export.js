// Paste into the DevTools console on https://toyhou.se/bamitzevil/characters (any normal browser).
// Downloads toyhouse-export.json: every character in the list and its folders, with profile text.
(async () => {
  const root = '/bamitzevil/characters';
  // Plain folders and page numbers only: sort and tag filter links repeat the same characters forever.
  const listing = new RegExp(`^${root}(/folder:[^/?]+)?(\\?page=\\d+)?$`);
  const queue = [root];
  const characters = new Map();
  const get = async (path) => {
    await new Promise((done) => setTimeout(done, 1500)); // be gentle with the site
    const res = await fetch(path);
    if (!res.ok) throw new Error(`${res.status} on ${path}; reload the page, then paste again`);
    return new DOMParser().parseFromString(await res.text(), 'text/html');
  };

  for (let i = 0; i < queue.length; i++) {
    const page = await get(queue[i]);
    for (const a of page.querySelectorAll('a[href]')) {
      const url = new URL(a.getAttribute('href'), location.origin);
      if (url.origin !== location.origin) continue;
      const path = url.pathname + url.search;
      const id = url.pathname.match(/^\/(\d+)\.[^/]+$/)?.[1];
      if (id) {
        if (!characters.has(id)) characters.set(id, { id, path: url.pathname, listedIn: queue[i] });
      } else if (listing.test(path) && !queue.includes(path)) {
        queue.push(path);
      }
    }
    console.log(`list ${i + 1}/${queue.length}: ${characters.size} characters`);
  }

  let n = 0;
  for (const c of characters.values()) {
    const page = await get(c.path);
    page.querySelectorAll('script, style, nav, footer').forEach((el) => el.remove());
    c.title = page.title;
    c.text = (page.querySelector('#content') ?? page.body).textContent.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
    console.log(`profile ${++n}/${characters.size}: ${c.title}`);
  }

  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify([...characters.values()], null, 1)], { type: 'application/json' }));
  link.download = 'toyhouse-export.json';
  link.click();
})();
