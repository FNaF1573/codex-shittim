import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const shots = process.env.SHITTIM_PREVIEWS;
if (shots) mkdirSync(shots, {recursive:true});

test('the offline picker follows the system, copies the actual theme codes and supports manual copy', async t => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport:{ width:1440, height:900 }, colorScheme:'dark' });
  const errors = [];
  page.setDefaultTimeout(3000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', request => { if (!request.url().startsWith('file:')) errors.push(request.url()); });
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'clipboard',{ value:{
      writeText: async value => { if (window.block) throw new Error(); window.codeCopy = value; }
    }});
  });
  await page.goto(new URL('../index.html',import.meta.url).href);
  async function check(name, variant) {
    const expected = readFileSync(new URL('../themes/' + name + '-' + variant + '.txt', import.meta.url), 'utf8').trim();
    assert.equal(await page.locator('html').getAttribute('data-codex-prism-theme'),variant);
    assert.equal(await page.locator('#code').inputValue(),expected);
    assert.equal(await page.locator('#save').getAttribute('href'),'wallpapers/' + name + '.png');
    assert.equal(await page.locator('#textFile').getAttribute('href'),'themes/' + name + '-' + variant + '.txt');
    await page.click('#copyCode');
    assert.equal(await page.evaluate(()=>window.codeCopy), expected);
    const {theme} = JSON.parse(expected.slice(15));
    const palette = await page.evaluate(() => ['--cp-ink','--cp-tint','--cp-bg'].map(k =>
      getComputedStyle(document.documentElement).getPropertyValue(k).trim()));
    assert.deepEqual(palette, [theme.ink,theme.accent,theme.surface]);
  }
  async function render(file) {
    await page.locator('.cp-wp-media').evaluate(async img=>{
      await img.decode();
      await Promise.allSettled(img.getAnimations().map(a=>a.finished));
    });
    await page.evaluate(()=>document.fonts.ready);
    const overflow = await page.evaluate(() => [...document.querySelectorAll('html,#root,pre,section,.mast,aside')].filter(
      el => el.scrollWidth > el.clientWidth+1 || (el.tagName !== 'HTML' && el.scrollHeight > el.clientHeight+1)
    ).map(el => [el.tagName,el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight]));
    assert.deepEqual(overflow, [], file);
    if (shots) await page.screenshot({path:join(shots,file+'.png'),fullPage:true});
  }
  await render('plana');
  await check('plana','dark');
  await page.emulateMedia({colorScheme:'light'});
  await page.waitForSelector('html[data-codex-prism-theme=light]');
  await render('arona');
  await check('arona','light');
  await page.click('[data-mode=plana]');
  await page.click('#paper');
  await render('native');
  await page.click('#paper');
  for (const [width,height] of [[1024,768],[820,700],[390,844],[320,640]]) {
    await page.setViewportSize({width,height});
    await page.click('[data-mode=' + (width === 390?'arona':'plana') + ']');
    await render('width-'+width);
  }
  await page.evaluate(()=>window.block=true);
  await page.click('#copyCode');
  assert.equal(await page.locator('dialog').isVisible(),true);
  assert.ok(await page.locator('#code').evaluate(el=>el.selectionStart===0 && el.selectionEnd===el.value.length));
  await page.keyboard.press('Escape');
  await page.click('#guide');
  await page.click('#closeGuide');
  assert.equal(await page.locator('dialog').isVisible(),false);
  assert.deepEqual(errors,[]);
});

test('preview opens both panes, folds secondary groups, and keeps the summary accessible on mobile',async t=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'dark',reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  await page.goto(new URL('../index.html',import.meta.url).href);
  const panel=page.locator('#summaryPanel');
  const toggle=page.locator('#toggleSummary');
  const shifted=page.locator('[data-shittim-offset]');
  const layout=async name=>{
    await page.click('#customize');
    const studio=page.locator('#shittim-studio');
    await studio.getByRole('button',{name:'侧栏',exact:true}).click();
    await studio.getByRole('button',{name,exact:true}).click();
    await page.keyboard.press('Escape');
  };
  const capture=async name=>{
    if (shots) await page.screenshot({path:join(shots,'sidebar-'+name+'.png')});
  };
  await shifted.waitFor();
  assert.equal(await toggle.getAttribute('aria-expanded'),'true');
  assert.equal(await page.locator('.cp-wp-media').evaluate(n=>getComputedStyle(n).transitionDuration),'0s');
  await capture('focus');
  await page.click('#closeSummary');
  await shifted.waitFor({state:'detached'});
  assert.equal(await panel.isVisible(),false);
  await toggle.click();
  await shifted.waitFor();
  await layout('整栏磨砂');
  await shifted.waitFor({state:'detached'});
  assert.match(await panel.evaluate(n=>getComputedStyle(n).backdropFilter),/16px/);
  await capture('mist');
  await layout('清透折叠');
  assert.equal(await panel.evaluate(n=>getComputedStyle(n).backdropFilter),'none');
  assert.equal(await panel.locator('details[data-secondary][open]').count(),0);
  await capture('clear');
  const group=panel.locator('details[data-secondary]').first();
  await group.locator('summary').press('Enter');
  assert.equal(await group.evaluate(n=>n.open),true);
  await layout('人物避让');
  await shifted.waitFor();
  assert.equal(await panel.locator('details[data-secondary][open]').count(),3);
  for (const width of [1024,820,390,320]) {
    await page.setViewportSize({width,height:700});
    if (await panel.isHidden()) await toggle.click();
    assert.equal(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth && n.getBoundingClientRect().right<=innerWidth),true);
    if (width<880) await shifted.waitFor({state:'detached'});
    await panel.locator('summary').first().press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    assert.equal(await toggle.evaluate(n=>document.activeElement===n),true);
  }
});
