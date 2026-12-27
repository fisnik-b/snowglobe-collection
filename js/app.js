// mySnowglobes — app state and wiring

(async () => {
  const { $ } = UI;
  const state = {
    all: [],          // every snow globe
    continent: 'all', // active filter
    current: null,    // open snow globe
  };
  let drawer;

  // ---------- Derived lists ----------
  const filtered = () => state.continent === 'all' ? state.all : state.all.filter(g => g.continent === state.continent);

  // Vitrine order: biggest continent first, then country A–Z, then city A–Z
  function sorted(list) {
    const counts = state.all.reduce((a, g) => (a[g.continent] = (a[g.continent] || 0) + 1, a), {});
    const known = Object.keys(CONTINENTS);
    const rank = (c) => known.includes(c) ? known.indexOf(c) : 99;
    return [...list].sort((a, b) =>
      (counts[b.continent] - counts[a.continent]) || (rank(a.continent) - rank(b.continent)) ||
      a.country.localeCompare(b.country) || a.city.localeCompare(b.city) || a.index - b.index);
  }
  const ordered = () => sorted(filtered());

  // ---------- Rendering ----------
  function renderAll() {
    UI.renderChips(state.all, state.continent, setContinent);
    UI.renderVitrine(ordered(), open);
  }

  function setContinent(c) {
    state.continent = c;
    renderAll();
    Globe.setData(filtered());
    close({ silent: true });
    const pad = UI.isDesktop()
      ? { top: 140, bottom: 60, left: 440, right: 60 }
      : { top: 190, bottom: drawer.visibleHeight() + 30, left: 30, right: 30 };
    if (c === 'all') Globe.resetView();
    else Globe.fitTo(filtered(), pad);
  }

  // ---------- Visit counter ----------
  // One GoatCounter event per snow globe looked at for at least a second, so
  // flicking through with the arrows doesn't count. Preview links are kept apart.
  let viewTimer;
  function countView(g) {
    clearTimeout(viewTimer);
    viewTimer = setTimeout(() => {
      if (state.current?.id !== g.id) return;
      const live = location.hostname === 'mysnowglobes.ch';
      window.goatcounter?.count?.({
        path: (live ? '' : 'essai/') + 'globe/' + g.id,
        title: `${g.cityEn || g.city}, ${g.countryEn || g.country}`,
        event: true,
      });
    }, 1000);
  }

  // ---------- Detail ----------
  function open(id, { fly = true } = {}) {
    const g = state.all.find(x => x.id === id);
    if (!g) return;
    // if the snow globe is outside the current filter, show everything again
    if (state.continent !== 'all' && g.continent !== state.continent) {
      state.continent = 'all';
      renderAll();
      Globe.setData(state.all);
    }
    if (state.current?.id !== g.id) countView(g);
    state.current = g;
    const list = ordered();
    UI.renderDetail(g, list.findIndex(x => x.id === g.id), list.length, (other) => open(other));

    const detail = $('#detail');
    const wasOpen = detail.classList.contains('open');
    detail.classList.add('open');
    detail.setAttribute('aria-hidden', 'false');
    document.body.classList.add('detail-open');
    // keyboard users land on the close button; no focus ring on touch screens
    if (!wasOpen && window.matchMedia('(hover: hover)').matches) $('#detail-close').focus({ preventScroll: true });

    const sheetH = UI.isDesktop() ? 0 : detail.offsetHeight;
    Globe.select(g, { fly, bottomPad: sheetH });
    UI.Snow.start();

    if (location.hash.slice(1) !== g.id) history.replaceState(null, '', '#' + g.id);
  }

  function close({ silent = false } = {}) {
    const detail = $('#detail');
    if (!detail.classList.contains('open')) return;
    detail.classList.remove('open');
    detail.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('detail-open');
    UI.Snow.stop();
    Globe.clearSelection();
    state.current = null;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  function step(dir) {
    if (!state.current) return;
    const list = ordered();
    const i = list.findIndex(x => x.id === state.current.id);
    const next = list[(i + dir + list.length) % list.length];
    open(next.id);
  }

  // ---------- Surprise: a random snow globe, by button or by shaking the phone ----------
  let bag = []; // shuffled ids still to come, so nothing repeats before every globe was shown
  function surprise() {
    const pool = filtered(); // respects the continent filter
    if (!pool.length || UI.Viewer.isOpen) return;
    const ids = new Set(pool.map(g => g.id));
    const current = state.current && state.current.id;
    let left = bag.filter(id => ids.has(id) && id !== current);
    if (!left.length) {
      left = [...ids].filter(id => id !== current || ids.size === 1);
      for (let i = left.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [left[i], left[j]] = [left[j], left[i]];
      }
    }
    const id = left.pop();
    bag = left;
    ['#surprise', '#detail-surprise'].forEach(sel => {
      const btn = $(sel);
      btn.classList.remove('shaking'); void btn.offsetWidth; btn.classList.add('shaking');
    });
    if (document.activeElement) document.activeElement.blur();
    UI.Flurry.start(2200);
    open(id);
    // load the next photo in advance, so tapping again shows it right away
    const next = state.all.find(g => g.id === left[left.length - 1]);
    if (next && next.photo) new Image().src = next.photo;
  }

  // Second line of the button, on phones only: tells people they can shake
  let hintKey = null;
  function shakeHint(key) {
    hintKey = key;
    if (!Shake.supported || !matchMedia('(pointer: coarse)').matches) return;
    $('#shake-hint span').textContent = I18N.t(key);
    $('#shake-hint').hidden = false;
  }

  // iPhone only allows motion access from a tap, so the button asks for it the first time
  async function onSurpriseTap() {
    const allowed = Shake.askPermission();
    surprise();
    if (await allowed) {
      shakeHint('shake');
      if (matchMedia('(pointer: coarse)').matches) UI.toast(I18N.t('shakeNow'), 3600);
    }
  }

  // ---------- Language: French by default, English with the button at the top ----------
  function switchLanguage() {
    I18N.set(I18N.lang === 'fr' ? 'en' : 'fr');
    if (hintKey) shakeHint(hintKey);
    Globe.refreshLanguage();
    if (!state.all.length) return;
    const body = $('#drawer-body'), scroll = body.scrollTop;
    const stats = Data.stats(state.all);
    UI.renderSummary(stats);
    UI.renderStats(stats, (id) => open(id));
    renderAll();
    Globe.setData(filtered());
    body.scrollTop = scroll;
    if (state.current) open(state.current.id, { fly: false }); // desktop: the sheet can stay open
  }

  // The modern clipboard and the phone's share menu only exist on https:// pages;
  // the hidden text field also works on http:// and in in-app browsers.
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* older way below */ }
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    document.body.appendChild(field);
    field.select();
    field.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { /* reported by the caller */ }
    field.remove();
    return ok;
  }

  async function share() {
    const g = state.current;
    if (!g) return;
    const url = location.origin + location.pathname + '#' + g.id;
    const data = { title: `${g.city} · mySnowglobes`, text: `${g.flag} ${g.city}, ${g.country}`, url };
    if (navigator.share) {
      try { await navigator.share(data); return; }
      catch (e) { if (e.name === 'AbortError') return; } // closed by the visitor
    }
    UI.toast(I18N.t(await copyText(url) ? 'copied' : 'shareFail'));
  }

  // Swipe on the detail sheet: left/right = next/previous, down = close
  function setupDetailGestures() {
    const el = $('#detail');
    let x0, y0, t0, onPhoto;
    el.addEventListener('touchstart', (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); onPhoto = !!e.target.closest('#detail-hero'); }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (x0 == null) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - x0, dy = t.clientY - y0;
      x0 = null;
      if (Date.now() - t0 > 700) return;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        // on the picture: second photo first, then the next snow globe
        const dir = dx < 0 ? 1 : -1;
        if (!(onPhoto && UI.stepPhoto(dir))) step(dir);
      }
      else if (dy > 80 && Math.abs(dy) > Math.abs(dx) * 1.4 && el.scrollTop <= 0) close();
    }, { passive: true });
  }

  // ---------- Wiring ----------
  function wire() {
    $('#detail-close').addEventListener('click', () => close());
    $('#detail-prev').addEventListener('click', () => step(-1));
    $('#detail-next').addEventListener('click', () => step(1));
    $('#detail-share').addEventListener('click', share);
    $('#reset-view').addEventListener('click', () => { close(); if (state.continent !== 'all') setContinent('all'); else Globe.resetView(); });
    setupDetailGestures();
    $('#lang').addEventListener('click', switchLanguage);
    $('#surprise').addEventListener('click', onSurpriseTap);
    $('#detail-surprise').addEventListener('click', onSurpriseTap);
    shakeHint(Shake.needsPermission ? 'shakeFirst' : 'shake');
    Shake.start(() => { if (state.all.length) surprise(); });

    document.addEventListener('keydown', (e) => {
      if (e.target.matches('input')) return;
      if (e.key === 'Escape') close();
      if (!state.current) return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });

    window.addEventListener('hashchange', () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (id && (!state.current || state.current.id !== id)) open(id);
      if (!id) close();
    });
  }

  // ---------- Data → screen ----------
  function applyData(globes, { animate = false } = {}) {
    state.all = globes;
    const stats = Data.stats(globes);
    UI.renderSummary(stats);
    UI.renderStats(stats, (id) => open(id));
    renderAll();
    if (animate) Globe.cascade(filtered());
    else Globe.setData(filtered());
    Globe.setCountries(globes);
  }

  function showError() {
    const loader = $('#loader');
    if (!loader) {
      // the globe is already on screen: say it in a toast instead
      UI.toast(I18N.t('loadFail'), 8000);
      return;
    }
    document.body.classList.remove('ready');
    loader.classList.remove('quiet');
    loader.classList.add('error');
    $('#loader p').textContent = I18N.t('loadFail');
  }

  // ---------- Boot: globe first, no waiting screen ----------
  try {
    I18N.applyStatic();
    drawer = UI.setupDrawer();
    UI.setupSearch(() => state.all, (id) => open(id));
    wire();

    // the "Shaking the snow globes…" screen only shows up on a slow connection
    const slow = setTimeout(() => $('#loader') && $('#loader').classList.remove('quiet'), 1500);

    const cached = Data.readCache();
    let globes = null;
    if (cached) { try { globes = Data.parse(cached); } catch (_) { globes = null; } }
    const fresh = Data.fetchText();
    fresh.catch(() => {}); // handled below

    await Globe.init('map', { onSelect: (id) => open(id), intro: true });
    clearTimeout(slow);
    document.body.classList.add('ready');
    setTimeout(() => $('#loader') && $('#loader').remove(), 400);

    Globe.intro();
    UI.Flurry.start(2600);

    if (!globes) {
      let text;
      try { text = await fresh; } catch (err) { console.error(err); return showError(); }
      Data.writeCache(text);
      globes = Data.parse(text);
    } else {
      // refresh quietly in the background; update the screen only if the sheet changed
      fresh.then(text => {
        if (text === cached) return;
        Data.writeCache(text);
        globes = Data.parse(text); // also used by the delayed first display below
        applyData(globes);
      }).catch(err => console.warn('Sheet refresh failed, showing the saved copy', err));
    }
    setTimeout(() => applyData(globes, { animate: true }), 700);

    const id = decodeURIComponent(location.hash.slice(1));
    if (id) setTimeout(() => open(id), 2000);
  } catch (err) {
    console.error(err);
    showError();
  }
})();
