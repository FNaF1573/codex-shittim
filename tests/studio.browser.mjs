import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { colorsFor } from '../prism/palettes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const out=process.env.SHITTIM_PREVIEWS;
const url=new URL('../index.html',import.meta.url).href;

async function setup(t) {
  const browser=await chromium.launch({channel:'msedge',headless:true});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'dark'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if (!r.url().startsWith('file:')) errors.push(r.url());});
  page.setDefaultTimeout(4000);
  const studio=page.locator('#shittim-studio');
  const tab=name=>studio.getByRole('button',{name,exact:true}).click();
  const field=id=>studio.locator('#'+id);
  const shot=async name=>{
    if(!out) return;
    mkdirSync(out,{recursive:true});
    await page.locator('.cp-wp-media').evaluate(img=>img.decode());
    await page.screenshot({path:join(out,'studio-'+name+'.png')});
  };
  return {page,studio,tab,field,shot,errors};
}

test('eight native codes, glass and wallpaper controls, portable schemes, reset and mobile layout', async t=>{
  const {page,studio,tab,field,shot,errors}=await setup(t);
  await page.goto(url);
  await page.click('#customize');
  await shot('appearance');
  const css=(selector,key)=>page.locator(selector).evaluate((el,k)=>getComputedStyle(el).getPropertyValue(k).trim(),key);
  for(const mode of ['dark','light']) {
    await page.emulateMedia({colorScheme:mode});
    await page.waitForSelector('html[data-codex-prism-theme='+mode+']');
    for(const id of ['blue','violet','mint','rose']){
      await studio.locator('[data-value='+id+']').click();
      const key=id+'-'+mode;
      const file=key==='blue-light'?'arona-light':key==='violet-dark'?'plana-dark':key;
      const expected=readFileSync(new URL('../themes/'+file+'.txt',import.meta.url),'utf8').trim();
      assert.equal(await page.locator('#code').inputValue(),expected);
      assert.equal(await css('html','--cp-tint'),colorsFor(id,mode)['--cp-tint']);
      assert.equal(await field('color').inputValue(),colorsFor(id,mode)['--sh-fx']);
      assert.equal(await page.locator('#save').getAttribute('href'),mode==='dark'?'wallpapers/plana.png':'wallpapers/arona.png');
    }
  }
  await shot('rose');
  const composer='[data-composer-surface-variant]';
  await field('blur').press('Home');
  assert.equal(await css(composer,'backdrop-filter'),'none');
  assert.equal(await css('.box','backdrop-filter'),'none');
  await field('blur').press('End');
  assert.match(await css(composer,'backdrop-filter'),/blur\(32px\)/);
  await field('wall').press('End');
  assert.equal(await css('.cp-wp-media','filter'),'blur(18px)');
  await field('panel').press('Home');
  await field('bubble').press('End');
  assert.equal(await css('html','--sh-live-panel'),'30%');
  assert.equal(await css('html','--sh-live-bubble'),'100%');
  await tab('方案');
  const code=await field('scheme').inputValue();
  await field('scheme').fill('shittim-v1:{"color":"#fff; color: red","blur":999}');
  await tab('应用方案');
  assert.match(await studio.locator('.note:visible').first().innerText(),/无效/);
  assert.equal(await field('blur').inputValue(),'32');
  await page.reload();
  await page.keyboard.press('Alt+Shift+S');
  assert.equal(await field('wall').inputValue(),'18');
  assert.equal(await css('html','--cp-tint'),colorsFor('rose','light')['--cp-tint']);
  await tab('恢复默认');
  assert.equal(await field('blur').inputValue(),'16');
  assert.equal(await css('.cp-wp-media','filter'),'none');
  await tab('方案');
  await field('scheme').fill(code);
  await tab('应用方案');
  assert.equal(await field('blur').inputValue(),'32');
  const demo=readFileSync(new URL('../docs/studio-preset.txt',import.meta.url),'utf8').trim();
  await tab('点击');
  assert.equal(await field('lightweight').isChecked(),true);
  await field('lightweight').uncheck();
  await tab('方案');
  await field('scheme').fill(demo);
  await tab('应用方案');
  assert.equal(await field('scheme').inputValue(),demo);
  assert.equal(await field('lightweight').isChecked(),false,'import keeps the local renderer');
  for (const [id,value] of Object.entries({blur:30,rings:5,shards:18,round:100,life:760,width:4.6})) {
    assert.equal(await field(id).inputValue(),String(value), 'demo slider '+id);
  }
  assert.equal(await studio.locator('[data-value=always]').getAttribute('aria-pressed'),'true');
  await tab('恢复默认');
  assert.equal(await field('lightweight').isChecked(),true);
  await tab('外观');
  for(const width of [1024,820,390,320]){
    await page.setViewportSize({width,height:650});
    const overflow=await studio.locator('.box').evaluate(box=>{
      const rect=box.getBoundingClientRect(), scroll=box.querySelector('.scroll');
      return rect.left<0 || rect.right>innerWidth || rect.bottom>innerHeight || scroll.scrollWidth>scroll.clientWidth+1;
    });
    assert.equal(overflow,false,'bounds '+width);
  }
  await shot('mobile');
  assert.deepEqual(errors,[]);
});

test('sidebar layouts, glass inheritance, portable overrides and narrow screens',async t=>{
  const {page,studio,tab,field,shot,errors}=await setup(t);
  const sideState=()=>page.locator('html').evaluate(root=>{
    const css=getComputedStyle(root);
    return [root.dataset.shittimSidebar,root.hasAttribute('data-shittim-side-clear'),
      ...['--sh-live-side-opacity','--sh-live-side-blur','--sh-side-accent'].map(k=>css.getPropertyValue(k).trim())];
  });
  await page.goto(url);
  await page.keyboard.press('Alt+Shift+S');
  assert.deepEqual(await sideState(),['focus',false,'','','100%']);
  await tab('侧栏');
  await tab('整栏磨砂');
  assert.deepEqual(await sideState(),['mist',false,'72%','','100%']);
  await tab('清透折叠');
  assert.deepEqual(await sideState(),['clear',true,'60%','0px','100%']);
  await tab('人物避让');
  await tab('外观');
  await field('panel').press('Home');
  await field('blur').press('Home');
  await tab('侧栏');
  assert.equal(await field('sideOpacity').inputValue(),'30');
  assert.equal(await field('sideBlur').inputValue(),'0');
  assert.equal(await studio.locator('.sidebar [aria-pressed=true]').innerText(),'人物避让');
  assert.deepEqual(await sideState(),['focus',true,'','','100%']);
  await tab('整栏磨砂');
  await field('sideBlur').press('End');
  assert.deepEqual(await sideState(),['mist',false,'30%','32px','100%'],'sidebar blur independent of zero panel blur');
  await tab('清透折叠');
  await field('sideOpacity').press('End');
  await field('sideAccent').press('Home');
  await field('grid').press('Home');
  const custom=['clear',false,'100%','32px','0%'];
  assert.deepEqual(await sideState(),custom);
  await tab('方案');
  const code=await field('scheme').inputValue();
  for (const value of [{sidebar:'unknown'},{sideOpacity:150},{sideBlur:-1},{sideAccent:101}]) {
    await field('scheme').fill('shittim-v1:'+JSON.stringify(value));
    await tab('应用方案');
    assert.match(await studio.locator('.note:visible').first().innerText(),/无效/);
    assert.deepEqual(await sideState(),custom);
  }
  await page.reload();
  await page.keyboard.press('Alt+Shift+S');
  assert.deepEqual(await sideState(),custom);
  await tab('侧栏');
  await tab('恢复联动');
  assert.deepEqual(await sideState(),['clear',true,'30%','0px','0%']);
  assert.equal(await field('grid').inputValue(),'0');
  await tab('恢复默认');
  assert.deepEqual(await sideState(),['focus',false,'','','100%']);
  await shot('sidebar');
  await tab('方案');
  await field('scheme').fill(code);
  await tab('应用方案');
  assert.deepEqual(await sideState(),custom);
  await field('scheme').fill('shittim-v1:{"panel":75,"blur":14}');
  await tab('应用方案');
  await tab('侧栏');
  assert.deepEqual(await sideState(),['focus',false,'','','100%']);
  assert.equal(await field('sideOpacity').inputValue(),'75');
  assert.equal(await field('sideBlur').inputValue(),'14');
  await field('sideBlur').press('Home');
  assert.deepEqual(await sideState(),['focus',true,'','0px','100%']);
  await page.setViewportSize({width:320,height:560});
  await page.emulateMedia({colorScheme:'light'});
  await tab('整栏磨砂');
  assert.ok(await studio.locator('.scroll').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await shot('sidebar-mobile');
  assert.deepEqual(errors,[]);
});

test('effect controls update the live renderer, hover mode, pause and reset',async t=>{
  const {page,studio,tab,field,shot,errors}=await setup(t);
  const now=new Date('2026-01-01T00:00:00Z');
  await page.clock.install({time:now});
  await page.goto(url);
  await page.clock.pauseAt(new Date(+now+60000));
  await page.click('#customize');
  await studio.locator('.flip').click();
  assert.equal(await studio.getAttribute('data-left'),null);
  await studio.locator('.flip').click();
  await tab('点击');
  await shot('click');
  const edit=await field('speed').evaluate(input=>{
    const observer=new MutationObserver(()=>{});
    observer.observe(input.getRootNode(),{attributes:true,childList:true,subtree:true});
    observer.observe(document.documentElement,{attributeFilter:['data-shittim-fx']});
    input.value='150';
    input.dispatchEvent(new Event('input'));
    const other=observer.takeRecords().filter(r=>!input.parentElement.contains(r.target));
    observer.disconnect();
    return [input.parentElement.querySelector('output').value,other.length];
  });
  assert.deepEqual(edit,['150%',0],'a slider only updates its own row');
  for(const key of ['scale','opacity','speed','rings','shards','round','bloom']) await field(key).press('End');
  await field('color').fill('#52c0bd');
  assert.equal(await field('syncColor').isChecked(),false);
  await tab('拖尾');
  await studio.locator('[data-value=always]').click();
  await field('life').press('End');
  await field('width').press('End');
  await field('spacing').press('Home');
  await shot('trail');
  const fx=page.locator('#shittim-click-fx');
  assert.equal(await fx.count(),0);
  const sample=()=>page.screenshot({clip:{x:528,y:140,width:150,height:100}});
  const empty=await sample();
  for(let i=0;i<=24;i++) {
    await page.mouse.move(460+i*11,190);
    await page.clock.fastForward(12);
  }
  assert.equal(await fx.count(),1);
  assert.ok(!(await sample()).equals(empty),'always draws a trail without a button');
  await tab('点击');
  await field('click').uncheck();
  await tab('拖尾');
  await studio.locator('[data-value=off]').click();
  await page.mouse.click(650,185);
  assert.equal(await fx.count(),0);
  await tab('恢复默认');
  await studio.locator('[data-shittim-test]').click();
  assert.equal(await fx.count(),1);
  await field('enabled').uncheck();
  assert.equal(await fx.count(),0);
  assert.equal(await page.locator('#fx').getAttribute('aria-checked'),'false');
  assert.deepEqual(errors,[]);
});
