const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../../_site');
const [, base, revision] = require('node:fs').readFileSync(path.join(root, 'index.html'), 'utf8')
  .match(/src="([^"]*)\/pages-bootstrap\.js\?v=([a-f0-9]{12})"/);
const origin = 'https://example.test';
const saved = new Map();
let context;

test('Pages waits for the worker version referenced by the current build', async () => {
  const workerUrl = origin + base + '/pages-worker.js?v=' + revision;
  let onControllerChange;
  let reloads = 0;
  const serviceWorker = {
    controller: {scriptURL: origin + base + '/pages-worker.js'},
    addEventListener(_event, listener) { onControllerChange = listener; },
    removeEventListener() {},
    register(url, options) {
      assert.equal(url, workerUrl);
      assert.equal(options.updateViaCache, 'none');
      return Promise.resolve();
    },
  };
  const document = {
    currentScript: {src: origin + base + '/pages-bootstrap.js?v=' + revision},
    documentElement: {style: {}},
  };
  vm.runInNewContext(await fs.readFile(path.join(root, 'pages-bootstrap.js'), 'utf8'), {
    URL, document, navigator: {serviceWorker}, location: {reload() { reloads++; }},
    setTimeout() {}, clearTimeout() {},
  });
  onControllerChange();
  assert.equal(reloads, 0);
  serviceWorker.controller = {scriptURL: workerUrl};
  onControllerChange();
  assert.equal(reloads, 1);
});

async function startWorker() {
  context = vm.createContext({URL, URLSearchParams, Response, Request, console,
    self: {registration: {scope: origin + base + '/'}, location: {origin}, addEventListener() {}},
    caches: {open: async () => ({
      match: async key => saved.get(key)?.clone(),
      put: async (key, response) => saved.set(key, response.clone()),
    })},
    fetch: async input => {
      const url = new URL(typeof input === 'string' ? input : input.url, origin);
      assert.ok(url.pathname.startsWith(base + '/'), 'request stays under the Pages project');
      let file = path.join(root, decodeURIComponent(url.pathname.slice(base.length)));
      try {
        if ((await fs.stat(file)).isDirectory()) {
          assert.ok(url.pathname.endsWith('/'), 'avoid returning directory redirects from the worker');
          file = path.join(file, 'index.html');
        }
        return new Response(await fs.readFile(file));
      } catch { return new Response('Not found', {status: 404}); }
    },
  });
  vm.runInContext(await fs.readFile(path.join(__dirname, 'pages-worker.js'), 'utf8'), context);
}
async function request(route, data) {
  const input = new Request(origin + base + route, data === undefined ? {} : {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data),
  });
  return context.handle(input);
}

test('Colour filtering uses the colour option position and supports legacy title colours', async () => {
  await startWorker();
  const fixtures = [
    {id: 1, title: 'Babydoll', options: ['Size', 'Colour'], variants: [{options: ['S', 'Burgundy']}]},
    {id: 2, title: 'Babydoll', options: ['Colour', 'Size'], variants: [{options: ['Pink', 'M']}]},
    {id: 3, title: 'Aquamarine babydoll top', options: ['title'], variants: [{options: ['Default Title']}]},
    {id: 4, title: 'Unknown babydoll', options: ['title'], variants: [{options: ['Default Title']}]},
  ];
  vm.runInContext('catalogPromise = Promise.resolve(' + JSON.stringify(fixtures) + ')', context);
  const filter = async expression => (await (await request('/search.js?q=' + encodeURIComponent('filter=(' + expression + ')'))).json()).products.map(p => p.id);
  assert.deepEqual(await filter('(colour:product=burgundy)'), [1]);
  assert.deepEqual(await filter('(colour:product=Aquamarine)'), [3]);
  assert.deepEqual(await filter('(colour:product=Burgundy)||(colour:product=Pink)'), [1, 2]);
  assert.deepEqual(await filter('(colour:product=Burgundy)&&(variant:product=M)'), []);
});
test('Pages export serves pages, project URLs, catalog, search and persistent cart', async () => {
  await startWorker();
  for (const route of ['/', '/page-2/', '/checkout/', '/custom.css']) {
    const response = await request(route);
    assert.equal(response.status, 200, route);
    assert.ok((await response.text()).length > 100);
  }
  const home = await (await request('/')).text();
  assert.ok(home.includes('src="' + base + '/pages-bootstrap.js?v=' + revision + '"'));
  assert.ok(home.includes('href="' + base + '/"'));
  assert.ok(!home.includes('src="/assets/'));
  const catalog = await (await request('/products.json?limit=250')).json();
  assert.equal(catalog.total, 150);
  const product = catalog.products.find(p => p.available && p.featured_image);
  assert.ok(product.url.startsWith(base + '/products/'));
  assert.equal((await (await request('/products/' + product.handle + '.js')).json()).id, product.id);
  const search = await (await request('/search.js?q=' + encodeURIComponent(product.title))).json();
  assert.ok(search.products.some(p => p.id === product.id));
  const id = product.variants.find(v => v.available).id;
  await request('/cart/clear.js', {});
  assert.equal((await (await request('/cart/add.js', {id, quantity: 2})).json()).quantity, 2);
  let cart = await (await request('/cart.js')).json();
  assert.equal(cart.item_count, 2);
  assert.equal(cart.total_price, cart.items[0].price * 2);
  await request('/cart/update.js', {note: 'Giao buổi sáng'});
  assert.equal((await (await request('/cart.js')).json()).note, 'Giao buổi sáng');
  await startWorker(); // storage survives service-worker suspension/restart
  assert.equal((await (await request('/cart.js')).json()).item_count, 2);
  await request('/cart/change.js', {line: 1, quantity: 1});
  assert.equal((await (await request('/cart.js')).json()).item_count, 1);
  assert.equal((await request('/cart/add.js', {id, quantity: -4})).status, 422);
  assert.equal((await request('/account/login', {email: 'demo@example.test'})).status, 501);
  await request('/cart/clear.js', {});
  assert.equal((await (await request('/cart.js')).json()).item_count, 0);
  assert.equal((await (await request('/cart.js')).json()).note, '');
  const coloured = catalog.products.find(product => product.options.some(name => /màu|color|colour/i.test(name)));
  const colourIndex = coloured.options.findIndex(name => /màu|color|colour/i.test(name));
  const selected = coloured.variants.find(variant => variant.available);
  const added = await (await request('/cart/add.js', {id: selected.id, quantity: 1})).json();
  assert.ok(added.title.startsWith(selected.options[colourIndex] + ' '));
  assert.equal(added.id, selected.id);
  await request('/cart/clear.js', {});
  const settings = await (await request('/__local/settings')).json();
  assert.ok(settings.plusButtonImage.startsWith(base + '/assets/'));
});
