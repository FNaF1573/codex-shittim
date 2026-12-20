'use strict';

const samples = {
  arona: {
    file: 'active-wallpaper-b0d110ffee06f0a33a3d3b40.png',
    title: '阿罗娜 · 浅色',
    reply: '好呀，老师！下次连接时，我会这样和您打招呼。',
    greeting: '欢迎回来，老师！',
  },
  plana: {
    file: 'active-wallpaper-e9da99b2505a98ca21694154.png',
    title: '普拉娜 · 深色',
    reply: '已保存。老师，下次连接时，您会看到这句问候。',
    greeting: '老师，我在这里。',
  }
};
const root = document.documentElement;
const select = id => document.getElementById(id);
const modal = document.querySelector('dialog');
const picture = document.querySelector('.cp-wp-media');
const system = matchMedia('(prefers-color-scheme: dark)');
let mode = 'auto';
let palette = 'auto';
const paletteTitles = {blue:'阿罗娜蓝',violet:'普拉娜紫',mint:'薄荷绿',rose:'樱花粉'};
let timer;

function render() {
  const key = mode === 'auto' ? (system.matches ? 'plana' : 'arona') : mode;
  const sample = samples[key];
  const tint = palette === 'auto' ? (key === 'arona' ? 'blue' : 'violet') : palette;
  const codeId = tint + (key === 'arona' ? '-light' : '-dark');
  const { theme, variant } = JSON.parse(codes[codeId].slice('codex-theme-v1:'.length));
  const { diffAdded, diffRemoved, skill } = theme.semanticColors;
  const swatches = {
    'native-bg': theme.surface, 'native-ink': theme.ink, 'native-accent': theme.accent,
    plus: diffAdded, minus: diffRemoved, skill,
  };
  if (root.dataset.codexPrismTheme !== variant) root.dataset.codexPrismTheme = variant;
  select('colors').replaceChildren(...Object.entries(swatches).map(([name, hex]) => {
    root.style.setProperty('--' + name, hex);
    const chip = document.createElement('i');
    chip.style.background = hex;
    return chip;
  }));
  for (const b of document.querySelectorAll('[data-mode]')) {
    b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  }
  if (picture.dataset.source !== sample.file) {
    picture.dataset.source = sample.file;
    picture.src = select('save').href = 'wallpapers/' + key + '.png';
  }
  select('variant').textContent = paletteTitles[tint] + (variant === 'light' ? ' · 浅色' : ' · 深色');
  select('reply').textContent = sample.reply;
  select('greeting').textContent = "'" + sample.greeting + "'";
  select('label').textContent = select('variant').textContent + '主题码';
  select('textFile').href = themeFiles[codeId];
  select('code').value = codes[codeId];
  select('notice').hidden = true;
  select('result').textContent = '';
}
for (const button of document.querySelectorAll('[data-mode]')) {
  button.onclick = () => { mode = button.dataset.mode; render(); };
}
system.addEventListener('change', () => { if (mode === 'auto') render(); });

const summaryPanel = select('summaryPanel');
const summaryToggle = select('toggleSummary');
const wide = matchMedia('(min-width: 1160px)');
function showSummary(open) {
  if (!open && summaryPanel.contains(document.activeElement)) summaryToggle.focus({preventScroll:true});
  summaryPanel.hidden = !open;
  summaryToggle.setAttribute('aria-expanded', String(open));
}
summaryToggle.onclick = () => showSummary(summaryPanel.hidden);
select('closeSummary').onclick = () => showSummary(false);
summaryPanel.addEventListener('keydown', event => {
  if (event.key === 'Escape') showSummary(false);
});
wide.addEventListener('change', () => showSummary(wide.matches));
showSummary(wide.matches);

// Keep native disclosure controls usable and restore the previous selection on exit.
let folded;
function updateGroups(layout) {
  if (layout === 'clear' && !folded) {
    folded = summaryPanel.querySelectorAll('details[data-secondary][open]');
    for (const group of folded) group.open = false;
  } else if (layout !== 'clear' && folded) {
    for (const group of folded) group.open = true;
    folded = null;
  }
}

const fx = select('fx');
const quiet = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
function syncFX() {
  const hasWallpaper = root.dataset.codexPrismWallpaper === '1';
  fx.disabled = !hasWallpaper || quiet.matches;
  fx.title = quiet.matches ? '已按系统动效或对比度设置暂停' : !hasWallpaper ? '请先打开 Prism 壁纸' : '单击看光环，按住左键拖出光尾';
  fx.setAttribute('aria-checked', String(!fx.disabled && root.dataset.shittimFx !== 'off'));
}
quiet.addEventListener('change', syncFX);
document.addEventListener('shittim-settings', e => {
  updateGroups(e.detail.sidebar);
  if (palette !== e.detail.palette) {
    palette = e.detail.palette;
    render();
  }
  syncFX();
});
syncFX();
select('paper').onclick = () => {
  const on = root.dataset.codexPrismWallpaper !== '1';
  root.dataset.codexPrismWallpaper = on ? '1' : '0';
  select('paper').setAttribute('aria-checked', String(on));
  syncFX();
};
select('guide').onclick = () => modal.showModal();
select('closeGuide').onclick = () => modal.close();
modal.onclose = () => { select('result').textContent = ''; };
select('code').onclick = event => event.target.select();
select('copyCode').onclick = select('copyAgain').onclick = async () => {
  const value = select('code').value;
  const message = '已复制' + select('label').textContent;
  try {
    await navigator.clipboard.writeText(value);
    if (modal.open) { select('result').textContent = message; return; }
    select('notice').textContent = message;
    select('notice').hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { select('notice').hidden = true; }, 2600);
  } catch {
    if (!modal.open) modal.showModal();
    select('code').focus();
    select('code').select();
    select('result').textContent = '浏览器未允许写入剪贴板。已选中主题码，请按 Ctrl+C 复制。';
  }
};
render();
