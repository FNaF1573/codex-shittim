import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';
import { normalizeConfig } from '../../codex-prism/src/config/schema.mjs';
import { compileRuntimeBundle, UI_PARTS } from '../../codex-prism/src/runtime/bundle-compiler.mjs';
import { prismColors } from '../prism/palettes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const read = (path, encoding) => readFileSync(new URL('../' + path, import.meta.url), encoding);
const webp = name => `url("data:image/webp;base64,${read(`wallpapers/${name}.webp`, 'base64')}")`;

async function prismFixture(t, motionLevel) {
  const png = read('wallpapers/plana.png');
  const file = `active-wallpaper-${createHash('sha256').update(png).digest('hex').slice(0, 24)}.png`;
  const arona = webp('arona');
  const files = Object.fromEntries(UI_PARTS.map(name =>
    [name, read('../codex-prism/src/runtime/' + name, 'utf8')]));
  files['runtime-entry.js'] = files['runtime-entry.js'].replace(
    /\/\* codex-shittim-fx:begin \*\/[\s\S]*?\/\* codex-shittim-fx:end \*\//, ''
  ) + '\n;\n' + read('ui/click-fx.js', 'utf8');
  // Always render the current sources, including before installing an update.
  files['theme-styles.css'] = files['theme-styles.css'].replace(
    /\/\* codex-shittim:begin \*\/[\s\S]*?\/\* codex-shittim:end \*\//, ''
  ) + '\n' + read('prism/shittim.css', 'utf8')
    .replace('/* SHITTIM_PALETTE */', () => prismColors('auto', 16))
    .replaceAll('/* ARONA_IMAGE */', arona)
    .replaceAll('/* PLANA_IMAGE */', webp('plana'));
  const config = normalizeConfig({
    enabled: true, themeMode: 'auto', darkPalette: 'obsidian', lightPreset: 'crystal',
    motionLevel, mascot: { enabled: false }, autoTint:false, ambientGlow:false, ripple:'off',
    wallpaper: { enabled: true, file, mime: 'image/png', dim:8, blur:0, panelAlpha:88,
      bubbleAlpha:88, convOverlay:0, position:'right' },
  });
  const { script } = compileRuntimeBundle(config, { files });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width:1536,height:864}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  return { page, errors, png, file, arona, script, config };
}

test('Prism click effects survive injection before the document root exists', async t => {
  const { page, errors, png, script, config } = await prismFixture(t, 'smooth');
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: start });
  // Match Prism's Page.addScriptToEvaluateOnNewDocument path on a fresh navigation.
  await page.addInitScript(source => {
    window.injectedBeforeRoot = document.readyState === 'loading' && !document.documentElement;
    window.__codexPrismHostCall = () => {};
    Function('location', source)(new URL('app://-/index.html'));
  }, script);
  await page.goto('data:text/html,<!doctype html><html data-theme="dark"><body><main id="root"></main></body></html>');
  assert.equal(await page.evaluate(() => window.injectedBeforeRoot), true);
  assert.deepEqual(errors, []);
  await page.evaluate(({ config, data }) => {
    window.__codexPrismIncomingMedia = [data];
    window.__codexPrismApplyHostState(config, true);
  }, { config, data: png.toString('base64') });
  await page.locator('img.cp-wp-media').evaluate(img => img.decode());
  await page.clock.pauseAt(new Date(+start + 60000));
  const shot = () => page.screenshot({ clip: { x: 520, y: 300, width: 200, height: 200 } });
  await page.mouse.move(620, 400);
  const before = await shot();
  await page.mouse.click(620, 400);
  await page.clock.fastForward(90);
  assert.equal(await page.locator('#shittim-click-fx').count(), 1);
  assert.ok(!before.equals(await shot()), 'the first click changes pixels at the pointer');
  assert.deepEqual(errors, []);
});

async function desktopFixture(t, motionLevel) {
  const fixture = await prismFixture(t, motionLevel);
  const { page, png, script, config } = fixture;
  const mock = read('index.html','utf8');
  const layout = read('ui/preview.css','utf8');
  const mockStyles = [
    layout.slice(layout.indexOf('svg {'), layout.indexOf('.switch button,')),
    layout.slice(layout.indexOf('#root {'), layout.indexOf('/* The sample')),
    layout.slice(layout.indexOf('section .bar {'), layout.indexOf('[data-codex-prism-wallpaper="0"] section')),
  ].join('\n');
  await page.setContent(`<!doctype html><html data-theme="dark" lang="zh-CN"><style>
    ${mockStyles}
    * {box-sizing:border-box} body{margin:0;font:15px/1.5 "Segoe UI", "Noto Sans SC", sans-serif}
    #root{height:100vh;border:none;box-shadow:none;--plus:#4bbe93;--minus:#f67185;--skill:var(--cp-tint)}
    [data-app-shell-main-surface]{--column:min(760px,94%)}
    section :is(article,[data-composer-surface-variant],.status){margin-inline:auto}
    [data-app-shell-frame] {height:100vh}
  </style><body>${mock.match(/<svg xmlns=[\s\S]*?<\/svg>/)[0]}${mock.match(/<main id="root"[\s\S]*?<\/main>/)[0]}</body></html>`);
  await page.evaluate(() => {
    document.getElementById('reply').textContent='已更新登录问候语。每次连接时，什亭之匣都会显示这条消息。';
    document.getElementById('greeting').textContent="'欢迎回来，老师！'";
  });
  await page.evaluate(({ script, config, data }) => {
    window.__codexPrismHostCall = () => {};
    Function('location', script)(new URL('app://-/index.html'));
    window.__codexPrismIncomingMedia = [data];
    window.__codexPrismApplyHostState(config, true);
  }, { script, config, data: png.toString('base64') });
  await page.locator('img.cp-wp-media').evaluate(img => img.decode());
  return fixture;
}

test('docked navigation and summary share glass, preserve native toggles and track the live split', async t => {
  const {page, errors, config} = await desktopFixture(t, 'off');
  // Current desktop structure. Mount after boot, like a conversation restored by React.
  await page.addStyleTag({content:`
    [data-app-shell-workspace-row], .split {display:flex;height:100%;min-width:0}
    .split {flex:1}
    [data-app-shell-main-pane] {min-width:0;flex:1;display:flex;flex-direction:column}
    #app-shell-sidebar, #right {position:relative;flex:none;pointer-events:auto}
    #app-shell-sidebar h2 {font-size:14px}
    #app-shell-sidebar {width:238px}
    #right {width:310px;padding:0}
    #right > div {background:var(--app-shell-panel-background, #211939);height:100%}
    #right h2 {margin:0;padding:12px 20px;font-size:16px}
    [data-summary-panel-variant] {height:calc(100% - 65px);overflow:auto}
    [data-summary-panel-variant] section {display:block;padding:10px 0 16px}
    .sticky {position:sticky;top:8px;z-index:10;display:flex;align-items:center;padding-left:20px;height:32px}
    #right button {min-height:0}
    .sticky,.sticky::before {background:var(--cp-bg)}
    .sticky::before,.sticky::after {content:"";position:absolute;inset:-8px 0 100%}
    .sticky::after {inset:100% 0 -8px;height:8px;background:linear-gradient(var(--cp-bg),transparent)}
    #right [data-slot] {padding:5px 20px}
  `});
  await page.evaluate(()=>{
    const frame=document.querySelector('[data-app-shell-frame]');
    const left=frame.querySelector('aside');
    left.id='app-shell-sidebar';
    left.removeAttribute('data-app-shell-left-panel-appearance');
    left.querySelector('.label').outerHTML='<div data-app-action-sidebar-section-heading="Projects"><h2><button data-app-action-sidebar-section-toggle aria-expanded="true">项目</button></h2></div>';
    const surface=frame.querySelector('[data-app-shell-main-surface]');
    frame.setAttribute('data-app-shell-workspace-row','');
    const pane=document.createElement('div'), split=document.createElement('div');
    pane.setAttribute('data-app-shell-main-pane','');
    pane.append(...surface.childNodes);
    split.className='split';
    split.append(pane);
    surface.append(split);
    const right=document.createElement('aside');
    right.id='right';
    right.setAttribute('data-app-shell-focus-area','right-panel');
    right.innerHTML='<div><h2 class="truncate ps-5">摘要</h2><div data-summary-panel-variant="summary">' +
      ['更改','输出内容','侧边聊天','子智能体','后台进程','来源'].map((label,i)=>
        '<section role="presentation"><header class="sticky top-2"><button aria-expanded="true"><span class="truncate">'+label+'</span></button></header>' +
        '<div data-slot="thread-summary-panel-item">'+['夏莱 · main','greeting.ts','调整问候语','全部完成','npm test','AGENTS.md'][i]+'</div></section>'
      ).join('')+'</div></div>';
    right.querySelector('button').onclick=e=>{
      const b=e.currentTarget;
      b.setAttribute('aria-expanded',String(b.getAttribute('aria-expanded')==='false'));
    };
    split.append(right);
  });
  const right=page.locator('#right');
  const media=page.locator('img.cp-wp-media');
  const header=right.locator('header').first();
  const shift=()=>media.evaluate(n=>parseFloat(getComputedStyle(n).translate)||0);
  const glass=()=>page.locator('#app-shell-sidebar,#right').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n,'::before').backdropFilter));
  const waitShift=async threshold=>page.waitForFunction(x=>
    parseFloat(getComputedStyle(document.querySelector('.cp-wp-media')).translate)<x,threshold);
  await waitShift(-180);
  const start=await shift();
  const filters=await glass();
  assert.match(filters[0],/blur\(16px\)/);
  assert.equal(filters[0],filters[1]);
  assert.equal(await right.evaluate(n=>getComputedStyle(n.firstElementChild).backgroundColor),'rgba(0, 0, 0, 0)');
  for (const locator of [header,page.locator('[data-app-action-sidebar-section-toggle]')]) {
    assert.match(await locator.evaluate(n=>getComputedStyle(n).backgroundImage),/linear-gradient/);
  }
  const before=()=>header.evaluate(n=>getComputedStyle(n,'::before').backgroundColor);
  assert.equal(await before(),'rgba(0, 0, 0, 0)');
  assert.equal(await header.evaluate(n=>getComputedStyle(n,'::after').content),'none');
  if (process.env.SHITTIM_PREVIEWS) {
    mkdirSync(process.env.SHITTIM_PREVIEWS,{recursive:true});
    await page.screenshot({path:join(process.env.SHITTIM_PREVIEWS,'prism-summary.png')});
  }
  await right.evaluate(n=>n.style.width='390px');
  await waitShift(start-70);
  // Only a header actually stuck at the scrollport edge should become opaque.
  await right.locator('[data-summary-panel-variant]').evaluate(box=>{
    box.style.height='200px';
    box.scrollTop=20;
  });
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#right header'),'::before').backgroundColor!=='rgba(0, 0, 0, 0)');
  await header.locator('button').click();
  await page.keyboard.press('Alt+Shift+S');
  const studio=page.locator('#shittim-studio');
  const tab=name=>studio.getByRole('button',{name,exact:true}).click();
  await tab('侧栏');
  await tab('整栏磨砂');
  await page.waitForSelector('[data-shittim-offset]',{state:'detached'});
  assert.equal(await shift(),0);
  await tab('清透折叠');
  assert.deepEqual(await glass(),['none','none']);
  assert.equal(await header.locator('button').getAttribute('aria-expanded'),'false');
  await studio.locator('#sideBlur').press('End');
  assert.ok((await glass()).every(f=>f.includes('32px')));
  await tab('人物避让');
  await waitShift(-180);
  await page.locator('html').evaluate(n=>n.dataset.codexPrismPerfMode='performance');
  assert.deepEqual(await glass(),['none','none']);
  await page.locator('html').evaluate(n=>delete n.dataset.codexPrismPerfMode);
  await page.emulateMedia({forcedColors:'active'});
  await page.waitForSelector('[data-shittim-offset]',{state:'detached'});
  await page.emulateMedia({forcedColors:'none'});
  await waitShift(-180);
  await right.evaluate(n=>n.inert=true);
  await page.waitForSelector('[data-shittim-offset]',{state:'detached'});
  await right.evaluate(n=>n.inert=false);
  await waitShift(-180);
  await page.setViewportSize({width:990,height:750});
  await page.waitForSelector('[data-shittim-offset]',{state:'detached'});
  await page.setViewportSize({width:1536,height:864});
  await waitShift(-180);
  await page.evaluate(c=>window.__codexPrismApplyHostState(c,false),
    normalizeConfig({...config,wallpaper:{enabled:true,scene:'aurora'}}));
  await page.waitForSelector('[data-shittim-offset],html[data-shittim-sidebar]',{state:'detached'});
  await page.evaluate(()=>window.__codexPrismDispose());
  assert.equal(await page.locator('[data-shittim-framed],[data-shittim-offset],html[data-shittim-side-clear]').count(),0);
  assert.deepEqual(errors,[]);
});

test('Prism follows the Codex theme only for Shittim wallpapers', async t => {
  const { page, errors, file, arona, config } = await desktopFixture(t, 'off');
  const media = page.locator('img.cp-wp-media');
  // Codex 26.1218 paints the surface fill on a pseudo-element behind main.
  await page.addStyleTag({content: `
    [data-app-shell-frame] { isolation:isolate }
    [data-app-shell-surface-backing] { position:absolute; inset:0 0 0 252px; z-index:-1 }
    [data-app-shell-surface-backing]::before {
      content:""; position:absolute; inset:0; z-index:-1; background:var(--color-surface, #123456)
    }
  `});
  await page.locator('[data-app-shell-main-surface]').evaluate(main => {
    const backing = document.createElement('div');
    backing.setAttribute('data-app-shell-surface-backing', '');
    main.before(backing);
  });
  const backing = page.locator('[data-app-shell-surface-backing]');
  const backingColor = () => backing.evaluate(el => getComputedStyle(el, '::before').backgroundColor);
  const state = () => media.evaluate((img, override) => {
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--cp-ink').trim();
    const content = getComputedStyle(img).content;
    return [img.dataset.source, ink.toUpperCase(), content === override ? 'arona' : content.slice(0, 40)];
  }, arona);
  assert.deepEqual(await state(), [file, '#F2EDFF', 'normal']);
  const capture = async variant => {
    const out = process.env.SHITTIM_PREVIEWS;
    // A decoded image can still be completely covered. Check the empty right gutter.
    assert.equal(await backingColor(), 'rgba(0, 0, 0, 0)');
    const gutter = style => page.screenshot({style, clip:{x:1300, y:240, width:120, height:120}});
    const visible = await gutter();
    const hidden = await gutter('img.cp-wp-media { visibility:hidden !important }');
    assert.ok(!visible.equals(hidden), `${variant} wallpaper must show through the shell backing`);
    assert.equal(await page.locator('[data-user-message-bubble]').evaluate(el=>getComputedStyle(el).borderTopRightRadius),'3px');
    assert.ok(await page.locator('[data-app-shell-main-surface]').evaluate(el=>getComputedStyle(el).backgroundImage.includes('linear-gradient')));
    if (out) {
      mkdirSync(out,{recursive:true});
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:join(out,'prism-'+variant+'.png')});
    }
  };
  await capture('dark');
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  await page.locator('html[data-codex-prism-theme="light"]').waitFor({ state: 'attached' });
  assert.deepEqual(await state(), [file, '#213D5B', 'arona']);
  await page.evaluate(async () => {
    const img = new Image();
    img.src = getComputedStyle(document.querySelector('img.cp-wp-media')).content.slice(5,-2);
    await img.decode();
  });
  await capture('light');
  await page.setViewportSize({width:1040,height:720});
  const sizes = await page.locator('article').evaluate(el => {
    const before = el.getBoundingClientRect().width;
    for (let i=0; i<25; i++) {
      const text = el.querySelector('p').cloneNode(true);
      text.textContent = text.textContent.repeat(4);
      el.querySelector('[data-markdown-text-style]').append(text);
    }
    return [before,el.getBoundingClientRect().width,el.scrollWidth,el.clientWidth];
  });
  assert.equal(sizes[0], sizes[1]);
  assert.equal(sizes[2], sizes[3]);

  const fx = page.locator('#shittim-click-fx');
  await page.mouse.click(490,150);
  assert.equal(await fx.count(),0, 'Prism motion off');
  const smooth = {...config,motionLevel:'smooth'};
  const push = cfg => page.evaluate(value => window.__codexPrismApplyHostState(value,false), cfg);
  await push(smooth);
  await page.mouse.click(490,150);
  assert.equal(await fx.count(),1);
  const other = normalizeConfig({ ...smooth, wallpaper: { enabled: true, scene: 'aurora' } });
  await push(other);
  assert.deepEqual(await state(), ['aurora', '#192237', 'normal']);
  assert.notEqual(await backingColor(), 'rgba(0, 0, 0, 0)');
  await page.mouse.click(490,150);
  assert.equal(await fx.count(),0, 'other scenes release FX');
  await push(smooth);
  await page.mouse.click(490,150);
  assert.equal(await fx.count(),1);
  await page.evaluate(()=>window.__codexPrismDispose());
  await page.mouse.click(490,150);
  assert.equal(await fx.count(),0,'no listeners after unload');
  assert.deepEqual(errors,[]);
});

test('Shittim studio edits the Prism window and releases it on wallpaper change or unload', async t => {
  const { page, config, errors } = await desktopFixture(t, 'smooth');
  const studio = page.locator('#shittim-studio');
  const dialog = studio.getByRole('dialog', { name: '什亭之匣自定义' });
  const dock = page.locator('#codex-prism-dock-host');
  const entry = dock.locator('.rail-btn').filter({ hasText: '什亭' });
  const ink = () => page.evaluate(() => getComputedStyle(document.documentElement)
    .getPropertyValue('--cp-ink').trim().toUpperCase());
  const blur = () => page.locator('[data-app-shell-left-panel-appearance]')
    .evaluate(el => getComputedStyle(el).backdropFilter);
  const push = cfg => page.evaluate(value => window.__codexPrismApplyHostState(value, false), cfg);

  assert.equal(await ink(), '#F2EDFF');
  assert.match(await blur(), /blur\(16px\)/);
  assert.doesNotMatch(await page.locator('[data-composer-surface-variant]')
    .evaluate(el=>getComputedStyle(el).transitionProperty),/box-shadow|all/);
  const bubble = page.locator('[data-user-message-bubble]');
  const distant = await bubble.evaluate(el=>{
    const row=el.parentElement;
    row.setAttribute('data-turn-transcript','');
    row.setAttribute('data-cp-distant','');
    const {boxShadow,backdropFilter}=getComputedStyle(el);
    row.removeAttribute('data-cp-distant');
    row.removeAttribute('data-turn-transcript');
    return [boxShadow,backdropFilter];
  });
  assert.deepEqual(distant,['none','none']);
  await page.keyboard.press('Alt+Shift+S');
  await dialog.waitFor();
  await studio.locator('[data-value="mint"]').click();
  assert.equal(await ink(), '#DEFAF5');
  await studio.locator('#blur').press('End');
  assert.match(await blur(), /blur\(32px\)/);
  await studio.getByRole('button', { name: '关闭自定义面板' }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await page.locator('#shittim-click-fx').count(), 0, 'controls do not trigger effects');

  await page.keyboard.press('Alt+Shift+P');
  await entry.click();
  await dialog.waitFor();
  assert.equal(await dock.getAttribute('data-dock-open'), '0');
  assert.equal(await studio.locator('#blur').inputValue(), '32');
  await studio.locator('[data-shittim-test]').click();
  assert.equal(await page.locator('#shittim-click-fx').count(), 1);

  await push(normalizeConfig({ ...config, wallpaper: { enabled: true, scene: 'aurora' } }));
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await entry.count(), 0);
  assert.equal(await ink(), '#F1F2F5');
  assert.match(await blur(), /blur\(18px\)/);
  await push(config);
  assert.equal(await ink(), '#DEFAF5');
  assert.match(await blur(), /blur\(32px\)/);

  await page.keyboard.press('Alt+Shift+S');
  await dialog.waitFor();
  await page.evaluate(() => window.__codexPrismDispose());
  await page.keyboard.press('Alt+Shift+S');
  assert.equal(await page.locator('#shittim-studio, #shittim-live-colors, #shittim-click-fx, html[data-shittim-live], html[data-shittim-fx]').count(), 0);
  assert.deepEqual(errors, []);
});
