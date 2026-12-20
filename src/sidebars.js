// Only the wallpaper moves. Watch the shell split, never the conversation's contents.
function mountSidebars({prism, signal}) {
  const html = document.documentElement;
  const forced = matchMedia('(forced-colors: active)');
  const main = prism ? '[data-app-shell-main-pane]' : '[data-app-shell-main-surface]';
  const right = prism ? 'aside[data-app-shell-focus-area="right-panel"]' : '[data-shittim-pane="right"]';
  // A dialog may temporarily hide #root from assistive technology without
  // removing either pane from the layout.
  const hidden = '[hidden],[inert]:not(#root),[aria-hidden="true"]:not(#root),[data-app-shell-active-page="false"]';
  const active = () => html.dataset.shittimSidebar === 'focus' && !forced.matches &&
    html.dataset.codexPrismWallpaper === '1' && html.dataset.codexPrismEnabled === '1';
  let layer, panes = [], pending = 0;
  const sizes = new ResizeObserver(position);
  const tree = new MutationObserver(changes=>{
    if (panes.length) return schedule();
    // During boot or on a page without a split, only react to a new shell.
    for (const change of changes) for (const n of change.addedNodes) {
      if (n.nodeType===1 && (n.matches(main) || n.querySelector(main))) return schedule();
    }
  });
  const flags = new MutationObserver(schedule);

  function shift(px) {
    if (!layer) return;
    const key = '--sh-avoid-x';
    if (!px) layer.style.removeProperty(key);
    else if (layer.style.getPropertyValue(key) !== -px+'px') layer.style.setProperty(key,-px+'px');
    layer.toggleAttribute('data-shittim-offset',!!px);
  }
  function position() {
    if (!layer || !active()) return shift(0);
    const area = layer.getBoundingClientRect();
    const panel = panes.find(n => n.matches(right) && !n.closest(hidden) &&
      n.checkVisibility({visibilityProperty:true}) && n.offsetWidth > 0);
    if (!panel || area.width < 880 || html.style.getPropertyValue('--codex-prism-fit') === 'contain') {
      return shift(0);
    }
    const split = panel.getBoundingClientRect().left;
    const center = panes.find(n => n.matches(main) && !n.closest(hidden) && n.offsetWidth > 0);
    const available = split - (center?.getBoundingClientRect().left ?? area.left);
    // Don't put the face in the middle of a narrow editor or a full-width overlay.
    if (available < Math.max(535, area.height * .6)) return shift(0);
    // Original 1672×941 artwork, right-aligned and scaled to cover the actual layer.
    // Leave the head and halo inside the gutter, not under the pane's border.
    const width = Math.max(area.width, area.height * 1672 / 941);
    const face = width * (html.dataset.codexPrismTheme === 'light' ? .155 : .128);
    const inset = Math.min(face, Math.max(width * (prism ? .065 : .1), (available - 780) / 4));
    const pos = html.style.getPropertyValue('--codex-prism-pos') || 'right';
    const crop = (width-area.width) * (pos==='right' ? 0 : pos==='left' ? 1 : .5);
    shift(Math.max(0, Math.round(area.right - split - Math.max(0, face - inset - crop))));
  }
  function refresh() {
    pending = 0;
    tree.disconnect();
    sizes.disconnect();
    panes = [];
    const next = active() ? document.getElementById('codex-prism-wallpaper-layer') : null;
    if (layer !== next) shift(0);
    layer = next;
    if (!html.hasAttribute('data-shittim-sidebar')) html.removeAttribute('data-shittim-framed');
    if (!layer) return;
    const root = document.getElementById('root');
    panes = [...(root?.querySelectorAll(main + ',' + right) || [])];
    // Prism can start before React mounts its first pane. Once mounted, watch
    // additions only along its ancestor path (the right panel is a sibling).
    if (!panes.length) tree.observe(root || document.body,{childList:true,subtree:true});
    const seen = new Set();
    for (const pane of panes) {
      sizes.observe(pane);
      for (let n=pane; n && !seen.has(n); n=n.parentElement) {
        seen.add(n);
        tree.observe(n,{childList:n!==pane,attributes:true,
          attributeFilter:['data-app-shell-active-page','hidden','inert','aria-hidden']});
        if (n===root) break;
      }
    }
    sizes.observe(layer);
    position();
    // Skip the transition on the first paint, including a refresh with a saved layout.
    if (!html.hasAttribute('data-shittim-framed')) requestAnimationFrame(()=>{
      if (!signal.aborted && active()) html.setAttribute('data-shittim-framed','');
    });
  }
  function schedule() {
    if (!pending && !signal.aborted) pending = requestAnimationFrame(refresh);
  }
  flags.observe(html,{attributes:true,attributeFilter:[
    'data-shittim-sidebar','data-codex-prism-theme','data-codex-prism-wallpaper','data-codex-prism-enabled'
  ]});
  forced.addEventListener('change',schedule,{signal});
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(pending);
    flags.disconnect(); tree.disconnect(); sizes.disconnect();
    html.removeAttribute('data-shittim-framed');
    shift(0);
  },{once:true});
  refresh();
}
