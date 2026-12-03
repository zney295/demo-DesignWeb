const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { Liquid } = require('liquidjs');
const sass = require('sass');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const theme = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'haravan-theme');
const out = process.argv[3] ? path.resolve(process.argv[3]) : path.join(root, 'output', 'haravan-zip-preview');
fs.mkdirSync(path.join(out, 'theme-assets'), { recursive: true });
const prepared = out + '-liquid';
const stubs = path.join(prepared, 'stubs');
fs.mkdirSync(stubs, { recursive: true });
for (const name of ['tracking-head', 'tracking-foot']) fs.writeFileSync(path.join(stubs, name + '.liquid'), '');
for (const dir of ['snippets', 'templates']) {
  fs.mkdirSync(path.join(prepared, dir), { recursive: true });
  for (const name of fs.readdirSync(path.join(theme, dir))) {
    const text = fs.readFileSync(path.join(theme, dir, name), 'utf8').replace(/(\{%-?\s*)elseif\b/g, '$1elsif');
    fs.writeFileSync(path.join(prepared, dir, name), text);
  }
}
const engine = new Liquid({ root: [path.join(prepared, 'snippets'), path.join(prepared, 'templates'), stubs], extname: '.liquid', strictFilters: false });
function blockTag(endTag, wrap) {
 return {
  parse(token, tokens) {
    this.templates = [];
    const stream = this.liquid.parser.parseStream(tokens)
      .on('template', template => this.templates.push(template))
      .on('tag:' + endTag, () => stream.stop());
    stream.start();
  },
  *render(ctx, emitter) {
    if (wrap) emitter.write('<form method="post" action="/account">');
    yield this.liquid.renderer.renderTemplates(this.templates, ctx, emitter);
    if (wrap) emitter.write('</form>');
  }
 };
}
engine.registerTag('paginate', blockTag('endpaginate'));
engine.registerTag('form', blockTag('endform', true));
engine.registerTag('layout', {render() {}});
const assetVersions = new Map();
const assetUrl = name => {
  const version = assetVersions.get(name);
  return '/theme-assets/' + name + (version ? '?v=' + version : '');
};
engine.registerFilter('asset_url', assetUrl);
engine.registerFilter('haravan_asset_url', name => '/assets/cdn.hstatic.net/shared/' + name);
engine.registerFilter('script_tag', url => `<script src="${url}"></script>`);
engine.registerFilter('stylesheet_tag', url => `<link rel="stylesheet" href="${url}">`);
engine.registerFilter('json', value => {
  // Liquid exposes image drops, while the storefront product JSON uses URL strings.
  if (Array.isArray(value?.variants) && Array.isArray(value.images)) {
    return JSON.stringify({
      ...value,
      featured_image: value.featured_image?.src || value.featured_image,
      images: value.images.map(image => image?.src || image),
    });
  }
  return JSON.stringify(value ?? null);
});
engine.registerFilter('handle', value => String(value || '').toLowerCase().replace(/[^a-z0-9-]/g, '-'));
engine.registerFilter('handleize', value => String(value ?? '')
  .normalize('NFD')
  .replace(/\p{M}/gu, '')
  .toLowerCase()
  .replace(/đ/g, 'd')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, ''));
engine.registerFilter('money', value => (Number(value || 0) / 100).toLocaleString('vi-VN') + '₫');
engine.registerFilter('money_without_currency', value => (Number(value || 0) / 100).toLocaleString('vi-VN'));
for (const name of ['img_url', 'product_img_url', 'collection_img_url']) engine.registerFilter(name, value => value?.src || value || '');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const settings = readJson(path.join(theme, 'config/settings_data.json')).current;
const fixtures = path.join(root, 'source', 'haravan-preview');
const storefront = readJson(path.join(fixtures, 'storefront.json'));
const legacyData = path.join(root, 'dist', 'data');
const snapshotData = path.join(fixtures, 'data');
const productsByHandle = new Map(readJson(path.join(legacyData, 'products.json')).map(product => [product.handle, product]));
for (const product of readJson(path.join(snapshotData, 'products.json'))) {
  productsByHandle.set(product.handle, product);
}
const catalog = [...productsByHandle.values()];

function liquidProduct(item) {
  const imageDrop = image => typeof image === 'string' ? {src: image} : image;
  const images = (item.images || []).map(imageDrop);
  const featured = imageDrop(item.featured_image);
  return {
    ...item,
    url: '/products/' + item.handle,
    description: item.description || item.body_html || '',
    images,
    image: images[0],
    featured_image: featured?.src ? featured : images[0],
    selected_or_first_available_variant: item.variants.find(variant => variant.available) || item.variants[0],
    metafields: {hrvptabs: {}},
  };
}

const collectionFiles = new Map();
for (const directory of [legacyData, snapshotData]) {
  for (const name of fs.readdirSync(directory).filter(name => /^collection-.+\.json$/.test(name))) {
    collectionFiles.set(name, path.join(directory, name));
  }
}
const collections = {};
for (const [name, file] of collectionFiles) {
  const handle = name.slice(11, -5);
  const raw = readJson(file);
  const products = (raw.products || []).map(({ handle }) => {
    const saved = productsByHandle.get(handle);
    if (!saved) throw new Error('Missing catalog product: ' + handle);
    return liquidProduct(saved);
  });
  collections[handle] = {
    id: storefront.collections[handle]?.id || 0,
    handle,
    url: '/collections/' + handle,
    title: storefront.collections[handle]?.title || handle,
    products,
    products_count: products.length,
    all_products_count: products.length,
    tags: [],
    all_tags: [],
    sort_by: 'manual',
    default_sort_by: 'manual',
  };
}
const linklists = storefront.menus;
const context = { settings, collections, linklists, blogs: {}, pages: {}, shop: { name: 'Mandy Crimson', url: '/', currency: 'VND', money_format: '{{amount}}₫', metafields: { onistudio: {} } }, cart: { items: [], item_count: 0, total_price: 0, attributes: {} }, request: { host: '127.0.0.1:4182', path: '/' }, canonical_url: '/', page_title: 'Mandy Crimson', current_page: 1, paginate: { pages: 1, current_page: 1 }, collection: collections['hot-products'], product: collections['hot-products'].products[0] || collections.all.products[0], page: { title: 'About us', content: '' }, template: 'index' };
const knownFiles = new Map();
function walk(dir) { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { const file = path.join(dir, entry.name); if (entry.isDirectory()) walk(file); else knownFiles.set(entry.name, '/assets/' + path.relative(path.join(root, 'dist/assets'), file).split(path.sep).join('/')); } }
walk(path.join(root, 'dist/assets'));
function localize(text) {
  return text.replace(/(?:https?:)?\/\/(?:cdn|product|file|theme)\.hstatic\.net\/[^\s"'<>)}]+/g, url => {
    const basename = url.split('/').pop().split('?')[0];
    return knownFiles.get(basename) || url;
  });
}

function divContent(html, className, helpHandle) {
  let start;
  let depth = 0;
  for (const match of html.matchAll(/<div\b[^>]*>|<\/div\s*>/gi)) {
    const closing = match[0].startsWith('</');
    if (start === undefined) {
      const classes = match[0].match(/\bclass="([^"]*)"/)?.[1]?.split(/\s+/);
      if (!classes?.includes(className)) continue;
      if (helpHandle && match[0].match(/\bdata-help-handle="([^"]*)"/)?.[1] !== helpHandle) continue;
      start = match.index + match[0].length;
      depth = 1;
    } else {
      depth += closing ? -1 : 1;
      if (!depth) return html.slice(start, match.index);
    }
  }
  return '';
}

function savedPage(relative) {
  const file = path.join(root, 'dist', relative, 'index.html');
  const html = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim().split(' - Mandy Crimson')[0];
  const handle = relative.split('/').pop();
  const content = divContent(html, 'help-panel', handle) || divContent(html, 'content-pageDetail');
  return { title: title || handle, url: '/' + relative, handle, content, html };
}

function storefrontRoutes() {
  const routes = [['index', 'index.html'], ['cart', 'cart/index.html'], ['list-collections', 'collections/index.html'], ['search', 'search/index.html'], ['404', '404/index.html']];
  for (const collection of Object.values(collections)) {
    const page = savedPage('collections/' + collection.handle);
    collection.title = storefront.collections[collection.handle]?.title || page.title;
    collection.id = Number(page.html.match(/id="collection-page"[^>]*data-id="(\d+)"/)?.[1]) || collection.id;
    routes.push(['collection', `collections/${collection.handle}/index.html`, {collection}]);
  }
  for (const item of catalog) {
    const product = liquidProduct(item);
    routes.push(['product', `products/${item.handle}/index.html`, {product}]);
  }
  const variants = {'about-us-1': 'about-us', faqs: 'support', 'lien-he': 'contact', 'coming-soon': 'coming-soon', 'danh-sach-yeu-thich': 'wishlist'};
  const pages = {};
  for (const handle of fs.readdirSync(path.join(root, 'dist/pages'))) pages[handle] = savedPage('pages/' + handle);
  const support = ['faqs', 'shipping', 'returns-exchanges', 'payment', 'orders', 'products-sizing'];
  if (settings.support_menu_category && !linklists[settings.support_menu_category]) {
    linklists[settings.support_menu_category] = {links: support.filter(handle => pages[handle]).map(handle => ({title: pages[handle].title, url: pages[handle].url}))};
  }
  for (const [handle, page] of Object.entries(pages)) {
    const suffix = variants[handle] || (support.includes(handle) ? 'support' : '');
    routes.push([suffix ? `page.${suffix}` : 'page', `pages/${handle}/index.html`, {page, pages}]);
  }
  routes.push(['page.about-us', 'pages/about-us/index.html', {page: pages['about-us-1'], pages}]);
  for (const handle of fs.readdirSync(path.join(root, 'dist/blogs'))) {
    const url = `blogs/${handle}`;
    const blog = {...savedPage(url), articles: []};
    for (const entry of fs.readdirSync(path.join(root, 'dist', url), {withFileTypes:true})) {
      if (!entry.isDirectory()) continue;
      const article = savedPage(`${url}/${entry.name}`);
      article.content = divContent(article.html, 'box-article-detail') || divContent(article.html, 'article-content') || article.content;
      blog.articles.push(article);
      routes.push(['article', `${url}/${entry.name}/index.html`, {blog, article}]);
    }
    routes.push(['blog', `${url}/index.html`, {blog}]);
  }
  for (const name of ['login', 'register', 'reset_password', 'activate_account', 'addresses']) routes.push([`customers[${name}]`, `account/${name}/index.html`]);
  routes.push(['customers[account]', 'account/index.html']);
  return routes;
}
(async () => {
  for (const name of fs.readdirSync(path.join(theme, 'assets'))) {
    const file = path.join(theme, 'assets', name);
    let target = name;
    let content = fs.readFileSync(file);
    if (name.endsWith('.liquid')) {
      let rendered = await engine.parseAndRender(content.toString('utf8'), context);
      target = name.slice(0, -7);
      if (target.endsWith('.scss')) {
        try { rendered = sass.compileString(rendered.replace(/\band\(/g, 'and ('), { logger: sass.Logger.silent }).css; }
        catch (error) { throw new Error(name + ': ' + error.message); }
        target += '.css';
      }
      if (target === 'main.js') rendered = rendered.replace('if (variantCheck[0].length > 0)', 'if (variantCheck[0])');
      content = localize(rendered);
    }
    fs.writeFileSync(path.join(out, 'theme-assets', target), content);
    // The theme reads the favicon's version as a JavaScript number.
    const version = createHash('sha256').update(content).digest().readUIntBE(0, 6);
    assetVersions.set(target, String(version));
  }
  const layout = fs.readFileSync(path.join(theme, 'layout/theme.liquid'), 'utf8');
  const routes = storefrontRoutes();
  for (const [template, target, data] of routes) {
    const route = '/' + target.replace(/index\.html$/, '').replace(/\/$/, '');
    const ctx = { ...context, ...data, template, page_title: data?.product?.title || data?.collection?.title || data?.page?.title || context.page_title, canonical_url: route, request: {...context.request, path: route} };
    const content = await engine.renderFile(template + '.liquid', ctx);
    const html = await engine.parseAndRender(layout, { ...ctx, content_for_layout: content });
    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/src=|application\//i.test(match[1])) continue;
      new vm.Script(match[2], {filename: template + ':inline'});
    }
    const file = path.join(out, target);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, localize(html));
  }
  console.log('Rendered', routes.length, 'storefront routes');
  const data = path.join(out, 'data');
  fs.mkdirSync(data, { recursive: true });
  fs.writeFileSync(path.join(data, 'products.json'), JSON.stringify(catalog));
  for (const [handle, collection] of Object.entries(collections)) {
    const products = collection.products.map(({handle}) => ({id: productsByHandle.get(handle).id}));
    fs.writeFileSync(path.join(data, `collection-${handle}.json`), JSON.stringify({products}));
  }
  const cartPreview = path.join(out, 'pages', 'cart-count-preview');
  fs.mkdirSync(cartPreview, { recursive: true });
  fs.copyFileSync(path.join(fixtures, 'cart-count-preview.html'), path.join(cartPreview, 'index.html'));
  fs.writeFileSync(path.join(out, 'preview-context.json'), JSON.stringify({ product: context.product.handle, settingsCount: Object.keys(settings).length }));
  for (const [name, overrides, expected] of [
    ['missing mobile', {home_slider_imgmb_1: ''}, settings.home_slider_imgdesk_1],
    ['missing desktop', {home_slider_imgdesk_1: ''}, settings.home_slider_imgmb_1],
    ['empty first slide', {home_slider_imgdesk_1: '', home_slider_imgmb_1: ''}, settings.home_slider_imgdesk_2]
  ]) {
    const html = await engine.renderFile('index.liquid', {...context, settings: {...settings,...overrides}});
    const hero = html.split('<picture>')[1].split('</picture>')[0];
    if (!hero.includes('src="' + expected + '"') || !hero.includes('fetchpriority="high"') || /srcset=""/.test(hero)) throw new Error('Hero image fallback failed: ' + name);
  }
  console.log('Inline JavaScript syntax and 3 hero fallback cases passed');
  const homeSource = await engine.renderFile('index.liquid', context);
  const newArrival = homeSource.match(/<section[^>]+id="slider-newarrival"[\s\S]*?<\/section>/)[0];
  const expectedProducts = Math.min(12, (collections[settings.home_newarrival]?.products.length ? collections[settings.home_newarrival] : collections.all).products.length);
  if ((newArrival.match(/class="swiper-slide"/g) || []).length !== expectedProducts) throw new Error('New Arrivals did not render the expected products');
  if (/\b(?:src|srcset)=""/.test(newArrival)) throw new Error('New Arrivals rendered an empty image URL');
  if (!settings.home_bannergif_show && homeSource.includes('section-bannergif')) throw new Error('Disabled lace divider is rendered');
  const chosenCollection = {...collections.all, handle: 'chosen-products', url: '/collections/chosen-products', products: collections.all.products.slice(0,1)};
  const chosenHome = await engine.renderFile('index.liquid', {...context, settings: {...settings, home_newarrival: 'chosen-products', home_newarrival_link: ''}, collections: {...collections, 'chosen-products': chosenCollection}});
  const chosenBlock = chosenHome.match(/<section[^>]+id="slider-newarrival"[\s\S]*?<\/section>/)[0];
  if ((chosenBlock.match(/class="swiper-slide"/g) || []).length !== 1 || !chosenBlock.includes('href="/collections/chosen-products"')) throw new Error('Configured non-empty collection was overridden');
  console.log('New Arrivals renders ' + expectedProducts + ' products from the preview catalog');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
