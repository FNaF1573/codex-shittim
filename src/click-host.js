// Shittim Chest · passive input bridge for ba-click-fx 1.3.9
// Prism provides lifetime in its enclosing scope. The offline picker has no host.
const prism = typeof lifetime !== 'undefined' && lifetime instanceof AbortController;
const signal = prism ? lifetime.signal : new AbortController().signal;
if (signal.aborted) return;

// Prism may inject at document creation, before even <html> exists. Register
// after Prism's own boot handler and let disposal cancel a pending start.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startEffects, { once:true, signal });
} else startEffects();

function startEffects() {
  const html = document.documentElement;
  if (!html || (!prism && !html.hasAttribute('data-shittim-preview'))) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const forced = matchMedia('(forced-colors: active)');
  const on = (target, name, listener) => target.addEventListener(name, listener,
    { capture:true, passive:true, signal });
  let Engine, engine, surface, layer, pointer = null;
  let active = false, failed = false;

  function cancel() {
    if (pointer !== null) engine?.pointerCancel(pointer);
    pointer = null;
  }

  function release() {
    cancel();
    engine?.destroy();
    surface?.remove();
    engine = surface = null;
  }

  function raise() {
    if (!surface?.showPopover || !surface.isConnected) return;
    if (surface.matches(':popover-open')) surface.hidePopover();
    surface.showPopover();
  }

  function mount() {
    if (engine || failed) return;
    try {
      Engine ??= loadEngine();
      surface = document.createElement('div');
      surface.id = 'shittim-click-fx';
      surface.inert = true;
      surface.setAttribute('aria-hidden', 'true');
      Object.assign(surface.style, {
        position:'fixed', inset:'0', width:'100vw', height:'100vh', margin:'0', padding:'0',
        border:'none', background:'transparent', overflow:'hidden', pointerEvents:'none',
        zIndex:'2147483647'
      });
      if (surface.showPopover) surface.popover = 'manual';
      document.body.append(surface);
      raise();
      engine = new Engine({
        target:surface, inputSource:'manual', outputCompositing:'browser-overlay',
        hostCompositing:'screen', hostCompositingSurface:'dom-backdrop'
      });
    } catch (error) {
      failed = true;
      release();
      console.warn('[Shittim] Click effects unavailable', error.name);
    }
  }

  // Observe only Prism's own flags and wallpaper node. Never traverse the chat.
  const mediaObserver = new MutationObserver(sync);
  const rootObserver = new MutationObserver(sync);
  function sync() {
    const next = document.getElementById('codex-prism-wallpaper-layer');
    if (next !== layer) {
      mediaObserver.disconnect();
      layer = next;
      if (layer) mediaObserver.observe(layer, {
        attributes:true, attributeFilter:['data-source'], childList:true, subtree:true
      });
    }
    const flags = html.dataset;
    const motionOff = reduce.matches || forced.matches || flags.reducedMotion === 'true' ||
      flags.codexPrismReduceCodexMotion === '1' || ['off','reduced'].includes(flags.codexPrismMotion);
    const themed = flags.codexPrismEnabled === '1' && flags.codexPrismWallpaper === '1' &&
      wallpapers.has(layer?.querySelector('img.cp-wp-media')?.dataset.source);
    active = themed && !motionOff && flags.shittimFx !== 'off' && !document.hidden;
    if (!active) release();
  }

  const point = e => ({ x:e.clientX, y:e.clientY, pointerId:e.pointerId, pointerType:e.pointerType });
  on(window, 'pointerdown', e => {
    if (!active || e.button !== 0 || !e.isPrimary) return;
    if (e.target instanceof Element && e.target.closest('[data-shittim-no-fx]')) return;
    if (pointer !== null) cancel();
    if (engine && surface.showPopover && (!surface.matches(':popover-open') ||
        (e.target instanceof Element && e.target.closest(':modal, :popover-open')))) raise();
    mount();
    if (engine?.pointerDown(point(e))) pointer = e.pointerId;
  });
  on(window, 'pointermove', e => {
    if (pointer !== e.pointerId) return;
    if (!(e.buttons & 1)) { cancel(); return; }
    engine.pointerMove(point(e));
  });
  on(window, 'pointerup', e => {
    if (pointer === e.pointerId) {
      engine.pointerUp(pointer);
      pointer = null;
    }
  });
  on(window, 'pointercancel', e => { if (pointer === e.pointerId) cancel(); });
  on(window, 'blur', e => {
    if (e.target === window) { cancel(); engine?.clear(); }
  });
  on(document, 'visibilitychange', sync);
  on(reduce, 'change', sync);
  on(forced, 'change', sync);
  rootObserver.observe(html, { attributes:true, attributeFilter:[
    'data-codex-prism-enabled', 'data-codex-prism-wallpaper', 'data-codex-prism-motion',
    'data-codex-prism-reduce-codex-motion', 'data-reduced-motion', 'data-shittim-fx'
  ] });
  signal.addEventListener('abort', () => {
    active = false;
    mediaObserver.disconnect();
    rootObserver.disconnect();
    release();
  }, {once:true});
  sync();
}
