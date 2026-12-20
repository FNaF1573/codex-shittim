import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
const { chromium } = createRequire(import.meta.url)('playwright-core');

for (const mode of ['lightweight','original','2D fallback']) {
  test('click, trail, idle, dialog and reduced motion / ' + mode, async t => {
    const browser = await chromium.launch({channel:'msedge',headless:true});
    t.after(()=> browser.close());
    const page = await browser.newPage({viewport:{width:1440,height:900},colorScheme:'dark'});
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    page.on('console', msg=>{if (msg.type()==='error') errors.push(msg.text());});
    page.on('request', r=>{if(!r.url().startsWith('file:')) errors.push(r.url());});
    if (mode !== 'lightweight') await page.addInitScript(()=>{
      localStorage.setItem('codex-shittim:preview:v1', JSON.stringify({ lightweight:false }));
    });
    if (mode === '2D fallback') await page.addInitScript(()=>{
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...rest) {
        return type.startsWith('webgl') ? null : get.call(this,type,...rest);
      };
    });
    page.setDefaultTimeout(4500);
    const start = new Date('2026-01-01T00:00:00Z');
    await page.clock.install({time:start});
    await page.goto(new URL('../index.html',import.meta.url).href);
    await page.clock.pauseAt(new Date(+start+10000));
    await page.locator('.cp-wp-media').evaluate(img => img.decode());
    await page.evaluate(() => document.fonts.ready);
    const host = page.locator('#shittim-click-fx');
    const clip = {x:440,y:135,width:240,height:210};
    const shot = () => page.screenshot({clip});
    const capture = async name => {
      if (!process.env.SHITTIM_PREVIEWS || mode !== 'lightweight') return;
      mkdirSync(process.env.SHITTIM_PREVIEWS,{recursive:true});
      await page.screenshot({path:join(process.env.SHITTIM_PREVIEWS,name+'.png')});
    };
    await page.mouse.move(560,240);
    await page.mouse.click(560,240,{button:'right'});
    assert.equal(await host.count(),0);
    const before = await shot();
    await page.mouse.click(560,240);
    await page.clock.fastForward(90);
    assert.equal(await host.count(),1);
    assert.ok(await host.evaluate(el => el.inert && getComputedStyle(el).pointerEvents === 'none'));
    const count = await host.locator('canvas').count();
    if (mode === 'lightweight') assert.equal(count,1);
    else assert.ok(count>=2,'the original engine is still selectable');
    const first = await shot();
    await capture('fx-ring');
    assert.ok(!before.equals(first),'the ring changed pixels around the real pointer');
    await page.clock.fastForward(160);
    const middle = await shot();
    assert.ok(!middle.equals(first) && !middle.equals(before),'particles continued to move');
    await page.clock.fastForward(2000);
    // Edge can present the previous composite for one frame after the canvas clears.
    // Keep the virtual clock paused so the effect gets no extra time to fade.
    let idle = await shot();
    if (!before.equals(idle)) idle = await shot();
    assert.ok(before.equals(idle),'light clears completely');
    const trailShot = () => page.screenshot({clip:{x:485,y:150,width:100,height:115}});
    const empty = await trailShot();
    await page.mouse.move(750,210);
    await page.mouse.down();
    for (let n=0;n<18;n++) {
      await page.mouse.move(750-16*n,210+26*Math.sin(n*.35));
      await page.clock.fastForward(12);
    }
    await capture('fx-trail');
    assert.ok(!empty.equals(await trailShot()),'trail follows the drag outside the initial click');
    await page.mouse.up();
    await page.click('#guide');
    await page.click('#code');
    assert.ok(await page.evaluate(()=>document.activeElement.id==='code'));
    assert.ok(await page.locator('#code').evaluate(el => el.selectionEnd-el.selectionStart === el.value.length));
    assert.ok(await host.evaluate(el => el.matches(':popover-open')));
    await page.keyboard.press('Escape');
    await page.click('#fx');
    await page.mouse.click(560,240);
    assert.equal(await host.count(),0);
    await page.click('#fx');
    await page.click('[data-mode=arona]');
    await page.locator('.cp-wp-media').evaluate(e=>e.decode());
    assert.equal(await host.count(),1);
    await page.mouse.click(560,240);
    await page.clock.fastForward(100);
    await capture('fx-light');
    await page.emulateMedia({reducedMotion:'reduce'});
    await host.waitFor({state:'detached'});
    await page.mouse.click(560,240);
    assert.equal(await host.count(),0);
    assert.deepEqual(errors,[]);
  });
}

test('local drawing stays bounded under bursts, stops at idle and releases on switching', async t => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  t.after(()=>browser.close());
  const page = await browser.newPage({viewport:{width:3840,height:2160}});
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({time:start});
  await page.addInitScript(()=>{
    const get = HTMLCanvasElement.prototype.getContext;
    window.contexts = [];
    HTMLCanvasElement.prototype.getContext = function(type,...rest) {
      window.contexts.push(type);
      return get.call(this,type,...rest);
    };
  });
  await page.goto(new URL('../index.html',import.meta.url).href);
  await page.clock.pauseAt(new Date(+start+10000));
  await page.evaluate(()=>{
    const request = window.requestAnimationFrame.bind(window);
    window.framesRequested = 0;
    window.requestAnimationFrame = callback => {
      window.framesRequested++;
      return request(callback);
    };
  });
  const host = page.locator('#shittim-click-fx');
  const canvas = host.locator('canvas');
  const area = () => canvas.evaluate(el=>el.width*el.height);
  await page.mouse.click(400,300);
  await page.clock.fastForward(50);
  assert.ok(await area()<=640*640,'even a 4K click uses a local buffer');
  await page.evaluate(()=>{
    for (let i=0;i<80;i++) {
      const init={bubbles:true,clientX:i%2?3800:10,clientY:i%2?2100:10,pointerId:7,isPrimary:true};
      document.body.dispatchEvent(new PointerEvent('pointerdown',{...init,buttons:1}));
      document.body.dispatchEvent(new PointerEvent('pointerup',init));
    }
  });
  await page.clock.fastForward(90);
  assert.ok(await area()<=900000);
  assert.deepEqual(await page.evaluate(()=>window.contexts),['2d']);
  await page.clock.fastForward(2000);
  assert.equal(await canvas.isVisible(),false);
  assert.ok(await area()<=512*512);
  const requests = await page.evaluate(()=>window.framesRequested);
  assert.ok(requests>0);
  await page.clock.fastForward(1000);
  assert.equal(await page.evaluate(()=>window.framesRequested),requests,'no animation loop when idle');
  await page.mouse.click(400,300);
  await page.clock.fastForward(50);
  assert.equal(await canvas.isVisible(),true);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert.equal(await canvas.isVisible(),false);
  await page.click('#customize');
  const studio=page.locator('#shittim-studio');
  await studio.getByRole('button',{name:'点击',exact:true}).click();
  await studio.locator('#lightweight').uncheck();
  assert.equal(await host.count(),0);
  await studio.locator('#lightweight').check();
  await page.mouse.click(400,300);
  await page.clock.fastForward(50);
  assert.equal(await canvas.isVisible(),true);
  await page.emulateMedia({forcedColors:'active'});
  await host.waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
});
