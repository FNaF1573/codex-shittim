// Shittim Chest · shared passive input bridge for the two renderers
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
  let Engine, engine, surface, layer, pointer = null, region = null;
  let pressed = false, active = false, failed = false;
  let enabled = false, options, params, settings;

  function cancel() {
    if (pointer !== null) engine?.pointerCancel(pointer);
    pointer = null;
    region = null;
    pressed = false;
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

  function mount(target) {
    if (engine) {
      if (surface.showPopover && (target !== document || !surface.matches(':popover-open'))) raise();
      return;
    }
    if (failed) return;
    try {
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
      if (settings.lightweight) {
        engine = createLightEffects(surface, settings);
        return;
      }
      Engine ??= loadEngine();
      engine = new Engine({
        target:surface, inputSource:'manual', outputCompositing:'browser-overlay',
        hostCompositing:'screen', hostCompositingSurface:'dom-backdrop', ...options
      });
      engine.setFxParams(params);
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
    active = enabled && themed && !motionOff && flags.shittimFx !== 'off' && !document.hidden;
    if (!active) release();
  }

  function updateEffects(fx) {
    if (signal.aborted) return;
    if (settings && settings.lightweight !== fx.lightweight) {
      release();
      failed = false;
    }
    settings = fx;
    const prev = options, oldParams = params;
    options = {
      clickEnabled:fx.click, trailEnabled:fx.trail !== 'off', trailAlways:fx.trail === 'always',
      themeColor:fx.color, scale:fx.scale / 100, opacity:fx.opacity / 100, clickTimeScale:fx.speed / 100
    };
    params = {
      'rings.count':fx.rings, 'shards.clickCount':fx.shards, 'shards.roundness':fx.round / 100,
      'bloom.intensity':fx.bloom, 'trail.lifetimeMs':fx.life, 'trail.width':fx.width,
      'shards.trailSpacing':fx.spacing
    };
    enabled = fx.enabled && fx.opacity > 0 && (fx.click || options.trailEnabled);
    sync();
    if (!engine) return;
    if (prev.trailAlways !== options.trailAlways || prev.trailEnabled !== options.trailEnabled) cancel();
    if (fx.lightweight) return engine.configure(fx);
    // Don't invalidate the renderer's theme and gradient caches on unrelated edits.
    const changed = Object.entries(options).filter(([key, value]) => prev[key] !== value);
    if (changed.length) engine.updateConfig(Object.fromEntries(changed));
    if (Object.keys(params).some(key => oldParams[key] !== params[key])) engine.setFxParams(params);
  }

  // Shadow DOM retargets events to the studio host. Only its test area opts back in.
  function inputRegion(e) {
    let target = document;
    for (const node of e.composedPath()) {
      if (!(node instanceof Element)) continue;
      if (node.hasAttribute('data-shittim-test')) return node;
      if (node.hasAttribute('data-shittim-no-fx')) return null;
      if (node.hasAttribute('popover') || node.localName === 'dialog') target = node;
    }
    return target;
  }

  const point = e => ({ x:e.clientX, y:e.clientY, pointerId:e.pointerId, pointerType:e.pointerType });
  on(window, 'pointerdown', e => {
    if (!active || !e.isPrimary) return;
    if (pointer !== null) cancel();
    if (e.button !== 0) return;
    const target = inputRegion(e);
    if (!target) return;
    mount(target);
    if (engine?.pointerDown(point(e))) {
      pointer = e.pointerId;
      region = target;
      pressed = true;
    }
  });
  on(window, 'pointermove', e => {
    if (!active || !e.isPrimary || !options.trailEnabled) return;
    if (pointer !== null && pointer !== e.pointerId) return;
    if (pressed && !(e.buttons & 1)) cancel();
    if (!pressed && (!options.trailAlways || e.buttons || !document.hasFocus())) return;
    const target = inputRegion(e);
    if (pointer !== null && region !== target) cancel();
    if (!target || (!pressed && e.buttons)) return;
    // With trailAlways the first manual move starts a hover stroke without a click.
    if (pointer === null) mount(target);
    if (engine?.pointerMove(point(e))) {
      pointer = e.pointerId;
      region = target;
    }
  });
  on(window, 'pointerup', e => {
    if (pointer === e.pointerId) {
      engine.pointerUp(pointer);
      pointer = null;
      region = null;
      pressed = false;
    }
  });
  on(window, 'pointercancel', e => { if (pointer === e.pointerId) cancel(); });
  on(window, 'pointerout', e => { if (!e.relatedTarget && pointer === e.pointerId) cancel(); });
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
  mountShittim({prism, signal, wallpapers, onEffects: updateEffects});
  mountSidebars({prism, signal});
}
