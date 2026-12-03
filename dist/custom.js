/* Changes requested in the six-page Canva feedback. Original theme stays in assets/. */
(() => {
  'use strict';
  const storefrontHomePath = new URL('.', document.currentScript.src).pathname;
  const defaultPlus = '/assets/custom/quick-add.svg';
  let plusImage = defaultPlus;
  const products = new Map();
  const colourCodes = {
    burgundy: '#800020', burgudy: '#800020', 'rượu vang': '#800020',
    aquamarine: '#7fcdbb', teal: '#008080', mint: '#bde1d1', cream: '#fff0d0',
    ivory: '#fffff0', peach: '#efb391', brown: '#805438', grey: '#999', gray: '#999',
    pink: '#efb8cc', white: '#fff', black: '#252125', yellow: '#f4dc7b',
    blue: '#81becd', green: '#819b68', red: '#bd3e55', purple: '#a28abb',
    xanh: '#81becd', cam: '#f3ab65', vàng: '#f4dc7b', hồng: '#efb8cc',
    trắng: '#fff', đen: '#252125', đỏ: '#bd3e55', nâu: '#9c775e', tím: '#b6a1cf',
    be: '#dbccb2', xám: '#b6b6b6', 'xanh ngọc': '#008080', 'xanh olive': '#808000'
  };
  const colourIndex = product => product.options.findIndex(option => /màu|color|colour/i.test(option.name || option));
  function productColours(product) {
    const index = colourIndex(product);
    if (index >= 0) return [...new Set(product.variants.map(variant => variant.options[index]).filter(Boolean))];
    // Older source products encode their colour in the title instead of an option.
    const title = ' ' + product.title.toLocaleLowerCase().replace(/[-_]/g, ' ') + ' ';
    return Object.keys(colourCodes).sort((a, b) => b.length - a.length)
      .filter(value => title.includes(' ' + value + ' ')).slice(0, 1)
      .map(value => value[0].toLocaleUpperCase() + value.slice(1));
  }
  function colourTitle(product, colour) {
    if (!colour) return product.title;
    const escaped = colour.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const title = product.title.replace(new RegExp('(^|[\\s-])' + escaped + '(?=$|[\\s-])', 'ig'), ' ').trim();
    return colour + ' ' + title;
  }
  function selectCardColour(card, product, colour) {
    const index = colourIndex(product);
    const variant = product.variants.find(item => item.available && (index < 0 || item.options[index] === colour)) ||
                    product.variants.find(item => (index < 0 || item.options[index] === colour));
    card.dataset.quickColour = colour || '';
    card.dataset.selectedVariant = variant?.id || '';
    card.dataset.displayName = colourTitle(product, colour);
    const quickAdd = card.querySelector('[data-quick-add]');
    if (quickAdd) {
      quickAdd.disabled = !variant;
      quickAdd.setAttribute('aria-label', (variant ? 'Thêm ' : 'Hết hàng — ') + card.dataset.displayName);
    }
    card.querySelectorAll('.product-loop--name a').forEach(link => {
      if (link.textContent !== card.dataset.displayName) link.textContent = card.dataset.displayName;
      link.title = card.dataset.displayName;
    });
    card.querySelectorAll('a[href*="/products/"]').forEach(link => {
      const url = new URL(link.href);
      if (colour && variant) url.searchParams.set('variant', variant.id);
      else url.searchParams.delete('variant');
      link.href = url.href;
    });
    card.querySelectorAll('[data-colour-palette] button, .product-loop--swatch .swatch-item').forEach(button => {
      const bColor = (button.dataset.colour || button.dataset.color || '').trim().toLowerCase();
      const selected = bColor === (colour || '').trim().toLowerCase();
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });

    // Cập nhật đổi hình ảnh khi click đổi màu
    let targetImage = variant?.featured_image?.src || variant?.featured_image || variant?.image?.src || variant?.image;
    if (typeof targetImage === 'object' && targetImage?.src) targetImage = targetImage.src;

    if (!targetImage && product.images && product.images.length > 1) {
      const colourLower = (colour || '').toLowerCase();
      const matched = product.images.find(img => {
        const src = (typeof img === 'string' ? img : img.src || '').toLowerCase();
        return src.includes(colourLower);
      });
      if (matched) targetImage = typeof matched === 'string' ? matched : matched.src;
    }

    if (targetImage) {
      const imgFirst = card.querySelector('.img-first img, img.img-default, .product-loop--img img');
      if (imgFirst) {
        imgFirst.src = targetImage;
        imgFirst.removeAttribute('data-src');
        imgFirst.removeAttribute('data-srcset');
        imgFirst.removeAttribute('srcset');
      }
      const picture = card.querySelector('.img-first, picture');
      if (picture) {
        picture.querySelectorAll('source').forEach(source => {
          source.srcset = targetImage;
        });
      }
    }
  }
  function applyColorFilterToView() {
    const checked = [...document.querySelectorAll('#filter-color input:checked')].map(i => i.value.trim().toLowerCase());
    const cards = document.querySelectorAll('.product-loop--wrap');
    const clearBtn = document.querySelector('.js-colorbar-clear, .colorbar--clear');
    if (clearBtn) clearBtn.disabled = !checked.length;
    if (!cards.length) return;
    if (!checked.length) {
      cards.forEach(card => {
        const item = card.closest('.swiper-slide, .product-tile, .col-6, .col-lg-3, .col-md-4') || card;
        item.style.display = '';
      });
      return;
    }
    cards.forEach(card => {
      const handle = card.querySelector('[data-quick-add]')?.dataset.quickAdd || card.querySelector('a[href*="/products/"]')?.getAttribute('href')?.split('/products/')[1]?.split(/[?#/]/)[0];
      const product = products.get(handle);
      const item = card.closest('.swiper-slide, .product-tile, .col-6, .col-lg-3, .col-md-4') || card;
      let matchedColor = null;
      if (product) {
        const pColours = productColours(product).map(c => c.toLowerCase());
        matchedColor = checked.find(c => pColours.includes(c));
      } else {
        const swatches = [...card.querySelectorAll('.swatch-item')].map(s => (s.dataset.colour || s.dataset.color || '').toLowerCase());
        matchedColor = checked.find(c => swatches.includes(c));
      }
      if (matchedColor) {
        item.style.display = '';
        if (product) selectCardColour(card, product, matchedColor);
      } else {
        item.style.display = 'none';
      }
    });
  }
  function collectionColours() {
    const list = document.querySelector('#filter-color ul');
    if (!list || list.dataset.catalogColours) return;
    list.dataset.catalogColours = 'true';
    const picked = (new URLSearchParams(location.search).get('color') || '').split(',');
    const values = [...new Set([...products.values()].flatMap(productColours))].sort((a, b) => a.localeCompare(b));
    list.replaceChildren();
    values.forEach((value, index) => {
      const item = document.createElement('li');
      const input = document.createElement('input');
      input.type = 'checkbox'; input.id = 'catalog-colour-' + index;
      input.name = 'color-filter'; input.value = value;
      input.dataset.color = '(colour:product=' + value + ')';
      input.checked = picked.includes(value);
      item.classList.toggle('active', input.checked);
      const label = document.createElement('label');
      label.htmlFor = input.id; label.title = value;
      const chip = document.createElement('span');
      chip.className = 'bg'; chip.style.backgroundColor = colourCodes[value.toLocaleLowerCase()] || '#ece4e8';
      const name = document.createElement('span'); name.textContent = value;
      label.append(chip, name); item.append(input, label); list.append(item);
    });
    list.addEventListener('change', () => {
      const url = new URL(location.href);
      const selected = [...list.querySelectorAll('input:checked')].map(input => input.value);
      if (selected.length) url.searchParams.set('color', selected.join(','));
      else url.searchParams.delete('color');
      history.replaceState(null, '', url);
      applyColorFilterToView();
    });
    applyColorFilterToView();
    if (list.querySelector('input:checked')) window.WEBDS?.Collection?.stringFilter?.();
  }
  function productColourHeading() {
    const product = window.productDetail?.data;
    const detail = window.WEBDS?.Product?.ProductDetail;
    const heading = document.querySelector('.prd-info--title');
    if (!product || !detail || !heading) return;
    const render = variant => {
      const index = colourIndex(product);
      const colour = variant ? (index >= 0 ? variant.options[index] : productColours(product)[0]) : heading.dataset.selectedColour || productColours(product)[0];
      heading.textContent = colourTitle(product, colour);
      heading.dataset.selectedColour = colour || '';
      heading.dataset.selectedVariant = variant?.id || '';
    };
    const update = detail.updateProductSelect;
    detail.updateProductSelect = function (variant) {
      update.call(this, variant);
      render(variant);
    };
    const id = new URLSearchParams(location.search).get('variant') || document.querySelector('#product-select')?.value;
    render(product.variants.find(variant => String(variant.id) === id) || window.WEBDS.Product.current_variant || product.variants.find(variant => variant.available) || product.variants[0]);
  }
  let previewMedia = [];
  fetch('/data/preview-media.json').then(r => r.json()).then(items => {
    previewMedia = items;
    decorate(document);
  }).catch(() => {});
  const catalogReady = fetch('/data/products.json').then(r => r.json()).then(items => {
    items.forEach(p => products.set(p.handle, p));
    collectionColours();
    decorate(document);
  }).catch(() => {});
  function toast(message) {
    document.querySelector('.local-feedback-toast')?.remove();
    const node = document.createElement('div');
    node.className = 'local-feedback-toast';
    node.setAttribute('role', 'status');
    node.textContent = message;
    document.body.append(node);
    setTimeout(() => node.remove(), 4500);
  }
  function decorate(root) {
    decorateMedia(root);
    root.querySelectorAll('.product-btn--plus:not([data-quick-add])').forEach(old => {
      const url = old.getAttribute('href') || old.closest('.product-loop--wrap')?.querySelector('a[href*="/products/"]')?.getAttribute('href');
      if (!url) return;
      const handle = url.split('/products/')[1]?.split(/[?#/]/)[0];
      if (!handle) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = old.className + ' has-img';
      button.dataset.quickAdd = handle;
      button.setAttribute('aria-label', 'Thêm ' + (old.getAttribute('aria-label') || products.get(handle)?.title || 'sản phẩm') + ' vào giỏ hàng');
      const img = document.createElement('img');
      img.src = plusImage;
      img.alt = '';
      img.width = 32;
      img.height = 32;
      button.append(img);
      old.replaceWith(button);
    });
    root.querySelectorAll('.product-loop--wrap').forEach(card => {
      const button = card.querySelector('[data-quick-add]');
      const handle = button?.dataset.quickAdd || card.querySelector('a[href*="/products/"]')?.getAttribute('href')?.split('/products/')[1]?.split(/[?#/]/)[0];
      const product = products.get(handle);
      if (button && product && !product.variants.some(v => v.available)) {
        button.disabled = true;
        button.setAttribute('aria-label', product.title + ' — Hết hàng');
      }
      if (card.closest('#slider-newarrival')) {
        const plus = button?.closest('.product-loop--btn.plus');
        const head = card.querySelector('.product-loop--head');
        if (plus && head && plus.parentElement !== head) head.append(plus);
      }
      if (!product) return;
      const values = productColours(product);
      if (!values.length) return;
      const filtered = [...document.querySelectorAll('#filter-color input:checked')].map(input => input.value);
      const firstAvailable = product.variants.find(variant => variant.available);
      const defaultColour = colourIndex(product) >= 0 ? firstAvailable?.options[colourIndex(product)] : values[0];
      const selected = card.dataset.quickColour || values.find(value => filtered.includes(value)) || defaultColour || values[0];
      if (card.querySelector('[data-colour-palette]')) {
        selectCardColour(card, product, selected);
        return;
      }
      const palette = document.createElement('div');
      palette.className = 'product-loop--swatch';
      palette.dataset.colourPalette = '';
      palette.setAttribute('role', 'group');
      palette.setAttribute('aria-label', 'Màu sắc ' + product.title);
      values.forEach(value => {
        const swatch = document.createElement('button');
        swatch.type = 'button'; swatch.className = 'swatch-item';
        swatch.title = value; swatch.setAttribute('aria-label', value); swatch.setAttribute('aria-pressed', 'false');
        swatch.dataset.colour = value;
        const available = product.variants.some(v => v.available && (colourIndex(product) < 0 || v.options[colourIndex(product)] === value));
        swatch.disabled = !available;
        const colour = document.createElement('span');
        colour.style.backgroundColor = colourCodes[value.toLocaleLowerCase()] || '#ece4e8';
        swatch.append(colour);
        swatch.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          selectCardColour(card, product, value);
        });
        palette.append(swatch);
      });
      const oldPalette = card.querySelector('.product-loop--swatch');
      if (oldPalette) oldPalette.replaceWith(palette);
      else card.querySelector('.product-loop--body')?.append(palette);
      selectCardColour(card, product, selected);
    });
  }
  const imageKey = url => (url || '').replace(/_(compact|grande|master|1024x1024)(?=\.)/, '');
  function decorateMedia(root) {
    if (!previewMedia.length) return;
    const cards = [...root.querySelectorAll('.product-loop--wrap')];
    const lists = new Set(cards.map(card => card.closest('.products-slide, .products-grid, .products-list, .grid-products') || card.closest('.product-loop')?.parentElement || card.parentElement));
    const known = new Map(previewMedia.map(item => [imageKey(item.image), item]));
    lists.forEach(list => {
      const entries = [...list.querySelectorAll('.product-loop--wrap')].map(card => {
        const link = card.querySelector('.product-loop--link');
        const handle = link?.getAttribute('href')?.split('/products/')[1]?.split(/[?#/]/)[0];
        const product = products.get(handle);
        return {card, product, original: known.get(imageKey(product?.featured_image))};
      });
      // Keep genuine photos for their own products before assigning demo photos.
      const reserved = new Set(entries.map(entry => entry.original?.image).filter(Boolean));
      const used = new Set();
      entries.forEach(({card, product, original}, index) => {
        const item = original && !used.has(original.image) ? original :
          previewMedia.find(photo => !used.has(photo.image) && !reserved.has(photo.image)) ||
          previewMedia.find(photo => !used.has(photo.image)) || previewMedia[index % previewMedia.length];
        used.add(item.image);
        const illustration = !original || item.image !== original.image;
        const poolIndex = previewMedia.indexOf(item);
        const second = previewMedia[(poolIndex + Math.floor(previewMedia.length / 2)) % previewMedia.length];
        const title = product?.title || card.querySelector('.product-loop--link')?.getAttribute('aria-label') || '';
        [['.img-first', item.image, title + (illustration ? ' — ảnh minh họa' : '')],
         ['.img-second', second.image, 'Ảnh minh họa hiệu ứng']].forEach(([selector, src, alt]) => {
          const picture = card.querySelector(selector);
          const img = picture?.querySelector('img');
          if (!img) return;
          picture.querySelectorAll('source').forEach(source => source.remove());
          img.removeAttribute('srcset');
          img.removeAttribute('data-src');
          img.removeAttribute('data-srcset');
          img.classList.remove('lazyload', 'lazyloading');
          img.classList.add('lazyloaded');
          img.alt = alt;
          img.decoding = 'async';
          if (img.getAttribute('src') !== src) img.src = src;
        });
        const label = card.querySelector('.preview-image-label');
        if (illustration && !label) {
          const node = document.createElement('span');
          node.className = 'preview-image-label';
          node.textContent = 'Ảnh minh họa';
          card.querySelector('.product-loop--head')?.append(node);
        } else if (!illustration) label?.remove();
      });
    });
  }
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-quick-add]');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (button.disabled || button.classList.contains('is-adding')) return;
    button.classList.add('is-adding');
    button.setAttribute('aria-busy', 'true');
    try {
      await catalogReady;
      const handle = button.dataset.quickAdd;
      let product = products.get(handle);
      if (!product) {
        const response = await fetch('/products/' + encodeURIComponent(handle) + '.js');
        if (!response.ok) throw new Error('Không tải được sản phẩm. Vui lòng thử lại.');
        product = await response.json();
      }
      const selectedColour = button.closest('.product-loop--wrap')?.dataset.quickColour;
      const index = colourIndex(product);
      const variant = product.variants.find(v => v.available && (!selectedColour || index < 0 || v.options[index] === selectedColour));
      if (!variant) throw new Error('Sản phẩm đã hết hàng.');
      const response = await fetch('/cart/add.js', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({id: variant.id, quantity: 1})});
      if (!response.ok) throw new Error('Chưa thể thêm sản phẩm vào giỏ hàng.');
      if (window.WEBDS?.Helper?.getSidebarCart) window.WEBDS.Helper.getSidebarCart();
      toast('Đã thêm ' + colourTitle(product, selectedColour) + ' vào giỏ hàng');
    } catch (error) {
      toast(error.message);
    } finally {
      button.classList.remove('is-adding');
      button.removeAttribute('aria-busy');
    }
  }, true);
  function instantHelp() {
    const shell = document.querySelector('.js-help-shell[data-help-mode="panels"]');
    if (!shell) return;
    const menu = shell.querySelector('.menuList-support');
    const panels = [...shell.querySelectorAll('.help-panel')];
    menu.setAttribute('role', 'tablist');
    menu.setAttribute('aria-label', 'Help');
    const tabs = [...menu.querySelectorAll('a[data-help-handle]')];
    const select = (tab, push) => {
      const handle = tab.dataset.helpHandle;
      tabs.forEach(t => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      });
      panels.forEach(panel => {
        const active = panel.dataset.helpHandle === handle;
        panel.hidden = !active;
        panel.classList.toggle('is-active', active);
      });
      const label = tab.textContent.trim();
      document.title = label + ' – Mandy Crimson';
      const breadcrumb = shell.querySelector('.breadcrumb .active strong');
      if (breadcrumb) breadcrumb.textContent = label;
      if (push) history.pushState({helpNav: true}, '', tab.getAttribute('href'));
    };
    tabs.forEach(tab => {
      const handle = tab.dataset.helpHandle;
      tab.id = 'help-tab-' + handle;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', 'help-panel-' + handle);
      const panel = panels.find(p => p.dataset.helpHandle === handle);
      if (panel) {
        panel.id = 'help-panel-' + handle;
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tab.id);
      }
    });
    menu.addEventListener('click', event => {
      const tab = event.target.closest('a[data-help-handle]');
      if (!tab || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      select(tab, true);
    }, true);
    menu.addEventListener('keydown', event => {
      if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
      const index = tabs.indexOf(event.target);
      if (index < 0) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1) + tabs.length) % tabs.length;
      select(tabs[next], true);
      tabs[next].focus();
    });
    const sync = () => select(tabs.find(t => t.getAttribute('href') === location.pathname) || tabs[0], false);
    addEventListener('popstate', sync);
    sync();
  }
  function autumnLeaves() {
    if (document.getElementById('leaves')) return;
    const leaves = document.createElement('div');
    leaves.id = 'leaves';
    leaves.setAttribute('aria-hidden', 'true');
    const leafCount = 24;
    const cycleSeconds = 20;
    leaves.style.setProperty('--leaf-cycle', cycleSeconds + 's');
    for (let index = 0; index < leafCount; index++) {
      const leaf = document.createElement('span');
      leaf.className = 'autumn-leaf';
      leaf.style.left = ((index * 37 + 11) % 100) + '%';
      // Equal phases keep arrivals continuous. Mobile hides alternating leaves.
      leaf.style.setProperty('--leaf-phase', -(index * cycleSeconds / leafCount) + 's');
      leaf.style.setProperty('--leaf-size', (26 + index * 7 % 17) + 'px');
      leaf.style.setProperty('--leaf-drift', (index * 31 % 150 - 75) + 'px');
      leaf.style.setProperty('--leaf-tilt', ((index * 67 + 23) % 360 - 180) + 'deg');
      leaf.style.setProperty('--leaf-opacity', .6 + index % 4 * .07);
      leaf.style.setProperty('--sway-duration', (2.2 + index % 5 * .35) + 's');
      leaf.style.setProperty('--sway-phase', -(index * .73 % 3) + 's');
      const wind = document.createElement('span');
      wind.className = 'autumn-leaf__wind';
      const sprite = document.createElement('img');
      sprite.className = 'autumn-leaf__sprite';
      sprite.src = '/assets/custom/autumn/maple-leaf-red-brown.webp';
      sprite.alt = '';
      sprite.width = 192;
      sprite.height = 192;
      sprite.decoding = 'async';
      sprite.draggable = false;
      wind.append(sprite);
      leaf.append(wind);
      leaves.append(leaf);
    }
    document.body.append(leaves);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let gustTimer;
    function scheduleGust() {
      clearTimeout(gustTimer);
      leaves.querySelectorAll('.is-caught').forEach(leaf => leaf.classList.remove('is-caught'));
      if (document.hidden || reducedMotion.matches) return;
      gustTimer = setTimeout(() => {
        if (document.hidden || reducedMotion.matches) return scheduleGust();
        const candidates = [...leaves.children].filter(leaf => {
          if (getComputedStyle(leaf).display === 'none') return false;
          const box = leaf.getBoundingClientRect();
          return box.top > 80 && box.bottom < innerHeight * .65 && box.right > 0 && box.left < innerWidth;
        });
        const mobile = innerWidth < 768;
        const count = Math.min(candidates.length, (mobile ? 1 : 2) + Math.floor(Math.random() * 2));
        for (let index = 0; index < count; index++) {
          const leaf = candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0];
          const direction = leaf.getBoundingClientRect().left < innerWidth / 2 ? 1 : -1;
          const width = direction * (mobile ? 35 + Math.random() * 35 : 60 + Math.random() * 55);
          const lift = 40 + Math.random() * 35;
          // A closed curved path returns to the ongoing fall without a jump.
          const path = `path('M 0 0 C ${width * .2} ${-lift} ${width} ${-lift} ${width} 0 C ${width} ${lift * .35} ${width * .25} ${lift * .6} 0 0')`;
          leaf.style.setProperty('--gust-path', path);
          leaf.style.setProperty('--gust-spin', direction * 360 + 'deg');
          leaf.style.setProperty('--gust-duration', (2.8 + Math.random()) + 's');
          leaf.style.setProperty('--gust-delay', Math.random() * .45 + 's');
          leaf.classList.add('is-caught');
        }
        gustTimer = setTimeout(scheduleGust, 4500);
      }, 8000 + Math.random() * 10000);
    }
    const syncMotion = () => {
      leaves.classList.toggle('is-paused', document.hidden);
      scheduleGust();
    };
    document.addEventListener('visibilitychange', syncMotion);
    reducedMotion.addEventListener('change', syncMotion);
    syncMotion();
  }
  function ready() {
    if (location.pathname === storefrontHomePath || location.pathname === storefrontHomePath + 'index.html') {
      autumnLeaves();
    }
    productColourHeading();
    decorate(document);
    // Start loading a full screen before an image scrolls into view, including
    // cards returned by AJAX. This also works if the old lazy loader is delayed.
    const promote = img => {
      if (!img.dataset.src) return;
      img.closest('picture')?.querySelectorAll('source[data-srcset]').forEach(source => {
        source.srcset = source.dataset.srcset;
        source.removeAttribute('data-srcset');
      });
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
      img.removeAttribute('data-srcset');
      img.classList.remove('lazyload', 'lazyloading');
      img.classList.add('lazyloaded');
      img.decoding = 'async';
    };
    const observedImages = new WeakSet();
    const imageObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {promote(entry.target); imageObserver.unobserve(entry.target);}
      });
    }, {rootMargin: '800px 0px'});
    const watchImages = root => {
      const images = root.matches?.('img[data-src]') ? [root] : [...root.querySelectorAll('img[data-src]')];
      images.forEach(img => {
        if (!observedImages.has(img)) {observedImages.add(img); imageObserver.observe(img);}
      });
    };
    watchImages(document);
    new MutationObserver(records => {
      records.forEach(record => record.addedNodes.forEach(node => {
        if (node.nodeType !== 1) return;
        watchImages(node);
        if (node.matches('.product-loop, .product-loop--wrap') || node.querySelector('.product-btn--plus')) decorate(node.parentElement || node);
      }));
    }).observe(document.querySelector('.main-body') || document.body, {childList: true, subtree: true});
    instantHelp();
    if (!document.querySelector('#collection-page')) {
      document.querySelectorAll('.collection-colorbar, .colorbar.is-fixed').forEach(node => node.remove());
    } else {
      document.querySelectorAll('.collection-colorbar.d-none').forEach(node => node.classList.remove('d-none'));
    }
    fetch('/__local/settings').then(r => r.json()).then(settings => {
      plusImage = settings.plusButtonImage || defaultPlus;
      document.querySelectorAll('[data-quick-add] img').forEach(img => {img.src = plusImage;});
    }).catch(() => {});
  }

  // Delegated click handlers for swatch items and colorbar filter
  document.addEventListener('click', event => {
    // 1. Click swatch item
    const swatch = event.target.closest('.swatch-item');
    if (swatch) {
      const card = swatch.closest('.product-loop--wrap');
      if (card) {
        const handle = card.querySelector('[data-quick-add]')?.dataset.quickAdd || card.querySelector('a[href*="/products/"]')?.getAttribute('href')?.split('/products/')[1]?.split(/[?#/]/)[0];
        const product = products.get(handle);
        const colour = swatch.dataset.colour || swatch.dataset.color || swatch.getAttribute('data-color') || swatch.querySelector('.bg')?.dataset.color || swatch.title || swatch.getAttribute('aria-label');
        if (product && colour) {
          event.preventDefault();
          event.stopPropagation();
          selectCardColour(card, product, colour);
        }
      }
      return;
    }

    // 2. Click FILTER BY COLOR button
    const toggleBtn = event.target.closest('.js-colorbar-toggle, .colorbar--btn');
    if (toggleBtn) {
      event.preventDefault();
      const wrap = toggleBtn.closest('.collection-colorbar, .colorbar') || document.querySelector('.colorbar');
      const panel = document.querySelector('.colorbar--panel, #collection-color-options');
      if (wrap) {
        const isOpen = wrap.classList.toggle('is-open');
        toggleBtn.setAttribute('aria-expanded', String(isOpen));
      } else if (panel) {
        panel.classList.toggle('is-open');
      }
      return;
    }

    // 3. Click Clear color filter
    const clearBtn = event.target.closest('.js-colorbar-clear, .colorbar--clear');
    if (clearBtn) {
      event.preventDefault();
      document.querySelectorAll('#filter-color input:checked').forEach(i => {
        i.checked = false;
        i.closest('li')?.classList.remove('active');
      });
      applyColorFilterToView();
      return;
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
