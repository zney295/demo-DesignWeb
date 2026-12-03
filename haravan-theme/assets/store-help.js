(() => {
  const help = document.querySelector('.store-help-page');
  if (!help || !window.fetch || !window.AbortController) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const regions = ['.breadcrumb-wrapper', '.heading-pageDetail', '.inner-pageDetail'];
  let displayedUrl = new URL(window.location.href);
  let pending = null;
  let animation = null;

  function pagePath(url) {
    return url.pathname + url.search;
  }

  function legacyDestination(container, url) {
    const redirects = container.querySelector('[data-help-topic-redirects]');
    if (!redirects || !url.hash) return null;

    const redirect = Array.from(redirects.content.querySelectorAll('a')).find(link =>
      '#' + link.dataset.helpTopic === url.hash
    );
    return redirect ? new URL(redirect.getAttribute('href'), url) : null;
  }

  function selectTopic(hash) {
    const sections = Array.from(help.querySelectorAll('.help-term'));
    if (!sections.length) return null;

    const selected = sections.find(section => '#' + section.id === hash) || sections[0];
    sections.forEach(section => { section.hidden = section !== selected; });
    help.querySelectorAll('.help-terms-nav a').forEach(link => {
      if (link.dataset.helpTopic === selected.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    return selected;
  }

  function present(panel, { animate, focus }) {
    if (focus) {
      const heading = panel.querySelector('h2') || panel;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }

    const top = panel.getBoundingClientRect().top;
    const margin = parseFloat(getComputedStyle(panel).scrollMarginTop) || 0;
    if (top < margin || top >= window.innerHeight) {
      panel.scrollIntoView({ block: 'start', behavior: animate && !reducedMotion.matches ? 'smooth' : 'instant' });
    }

    animation?.cancel();
    if (animate && !reducedMotion.matches && panel.animate) {
      animation = panel.animate(
        [{ opacity: 0.68, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 180, easing: 'ease-out' }
      );
    }
  }

  function updateAddress(url, mode) {
    if (url.href !== window.location.href) {
      if (mode === 'push') window.history.pushState(null, '', url);
      if (mode === 'replace') window.history.replaceState(window.history.state, '', url);
    }
    displayedUrl = url;
  }

  async function navigate(url, mode, focus = false) {
    pending?.controller.abort();
    pending = null;
    help.removeAttribute('aria-busy');

    if (pagePath(url) === pagePath(displayedUrl)) {
      const redirect = legacyDestination(help, url);
      if (redirect) return navigate(redirect, mode === 'none' ? 'replace' : mode, focus);
      if (url.href === displayedUrl.href) return;

      updateAddress(url, mode);
      const topic = selectTopic(url.hash);
      if (topic) present(topic, { animate: true, focus });
      return;
    }

    const request = { url, controller: new AbortController() };
    pending = request;
    help.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(pagePath(url), { signal: request.controller.signal });
      if (!response.ok) throw new Error('Help page request failed');
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (pending !== request) return;

      const nextHelp = page.querySelector('.store-help-page');
      if (!nextHelp) throw new Error('Help content is unavailable');
      const redirect = legacyDestination(nextHelp, url);
      if (redirect) return navigate(redirect, mode === 'none' ? 'replace' : mode, focus);

      const nextRegions = regions.map(selector => nextHelp.querySelector(selector));
      if (nextRegions.some(region => !region)) throw new Error('Help content is incomplete');

      updateAddress(url, mode);
      regions.forEach((selector, index) => help.querySelector(selector).replaceWith(nextRegions[index]));
      document.title = page.title;
      const panel = selectTopic(url.hash) || help.querySelector('.content-pageDetail');
      present(panel, { animate: true, focus });
    } catch (error) {
      if (pending !== request) return;
      if (mode === 'push') window.location.assign(url);
      else window.location.replace(url);
    } finally {
      if (pending === request) {
        pending = null;
        help.removeAttribute('aria-busy');
      }
    }
  }

  help.addEventListener('click', event => {
    const link = event.target.closest('a[data-help-link]');
    if (!link || !link.href || (link.target && link.target !== '_self') || link.hasAttribute('download') ||
        event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const url = new URL(link.href);
    if (url.origin !== window.location.origin) return;
    event.preventDefault();
    navigate(url, 'push', event.detail === 0);
  });

  function followAddress() {
    const url = new URL(window.location.href);
    if (url.href !== pending?.url.href && (pending || url.href !== displayedUrl.href)) navigate(url, 'none');
  }

  window.addEventListener('popstate', followAddress);
  window.addEventListener('hashchange', followAddress);

  const redirect = legacyDestination(help, displayedUrl);
  if (redirect) {
    navigate(redirect, 'replace');
  } else {
    const topic = selectTopic(displayedUrl.hash);
    if (topic && displayedUrl.hash === '#' + topic.id) present(topic, { animate: false, focus: false });
  }
})();
