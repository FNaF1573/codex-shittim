import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { apply } from '../prism/apply.mjs';
import { prismColors } from '../prism/palettes.mjs';

const read = file => fs.readFileSync(file, 'utf8');
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value));
const base = '/* Prism */\r\nhtml { color: #123; }\r\n';
const originalScript = '/* Prism */\r\nconst lifetime = new AbortController();\r\nboot()';
const effect = '(() => { throw new Error("must never run in Node"); })();';
const entry = index => ({ name: 'test ' + index, file: index + '.jpg', mime: 'image/jpeg' });

// The switcher only sees synthetic images, a fake sibling install and a disposable profile.
function fixture(t, count = 1) {
  const home = fs.mkdtempSync(join(tmpdir(), 'shittim-test-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const root = join(home, 'codex-shittim'), prism = join(home, 'codex-prism');
  const profile = join(home, '.codex-prism'), media = join(profile, 'wallpapers');
  const css = join(prism, 'src/runtime/theme-styles.css'), config = join(profile, 'config.json');
  const runtime = join(prism, 'src/runtime/runtime-entry.js'), source = join(root, 'ui/click-fx.js');
  const state = join(profile, 'shittim-backup.json'), theme = join(root, 'prism/shittim.css');
  const assets = join(root, 'wallpapers');
  for (const dir of [join(prism, 'src/runtime'), join(root, 'prism'), join(root, 'ui'), assets, media]) fs.mkdirSync(dir, { recursive: true });
  write(join(prism, 'package.json'), { name: 'codex-prism', version: '0.3.11' });
  fs.writeFileSync(css, base);
  fs.writeFileSync(runtime, originalScript);
  fs.writeFileSync(source, effect);
  const original = {
    enabled: false, themeMode: 'auto', darkPalette: 'warm', lightPreset: 'host', autoTint: true,
    accent: 'iris', uiFont: 'Example', mascot: { enabled: false, species: 'cat' }, another: 123,
    wallpaper: { enabled: true, scene: 'lagoon', blur: 4, ...entry(0),
      library: Array.from({ length: count }, (_, i) => entry(i)), favorites: ['lagoon'], recent: ['moon'] },
  };
  write(config, original);
  const files = {};
  for (const id of ['arona', 'plana']) {
    const bytes = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from(id)]);
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 24);
    files[id] = 'active-wallpaper-' + hash + '.png';
    fs.writeFileSync(join(assets, id + '.png'), bytes);
    fs.writeFileSync(join(assets, id + '.preview.jpg'), Buffer.from('ffd8ffd9', 'hex'));
    fs.writeFileSync(join(assets, id + '.webp'), 'RIFF0000WEBP' + id);
  }
  fs.writeFileSync(theme, 'html { /* SHITTIM_PALETTE */ }\n' + Object.entries(files).map(([id, file]) =>
    'img[data-source="' + file + '"] { content: /* ' + id.toUpperCase() + '_IMAGE */; }').join('\n'));
  return { css, config, state, media, original, files, theme, profile, assets, runtime, source,
    run: (cmd, ...args) => apply(cmd, { root, home, args }), current: () => JSON.parse(read(config)) };
}

test('auto embeds both images, switches idempotently, and restores the original byte-for-byte', t => {
  const f = fixture(t);
  assert.match(f.run('status'), /未应用/);
  assert.ok(!fs.existsSync(f.state));
  const raw = read(f.config);
  f.run('auto');
  const cfg = f.current();
  assert.deepEqual([cfg.themeMode, cfg.lightPreset, cfg.darkPalette, cfg.accent, cfg.autoTint, cfg.ripple,
    cfg.enabled, cfg.ambientGlow], ['auto', 'crystal', 'obsidian', 'follow', false, 'off', true, false]);
  assert.deepEqual(cfg.mascot, f.original.mascot);
  assert.equal(cfg.uiFont, f.original.uiFont);
  const wp = cfg.wallpaper;
  assert.deepEqual([wp.file, wp.scene, wp.kind, wp.mime, wp.dim, wp.blur, wp.panelAlpha, wp.bubbleAlpha,
    wp.convOverlay, wp.fit, wp.position], [f.files.plana, '', 'image', 'image/png', 8, 0, 88, 88, 0, 'cover', 'right']);
  assert.equal(wp.library.length, 3);
  assert.equal(fs.readdirSync(f.media).length, 4);
  const css = read(f.css);
  const script = read(f.runtime);
  assert.ok(script.startsWith(originalScript) && script.includes(effect));
  assert.equal(JSON.parse(read(f.state)).runtime, originalScript);
  assert.match(f.run('status'), /光效和设置面板：已安装/);
  assert.match(f.run('status'), /\(auto\).*16 px/);
  assert.ok(css.includes(prismColors('auto', 16)));
  assert.doesNotMatch(css, /SHITTIM_PALETTE/);
  assert.equal(css.match(/data:image\/webp;base64,/g).length, 2);
  assert.doesNotMatch(css, /_IMAGE/);
  for (const mode of ['arona', 'plana', 'plana']) {
    f.run(mode);
    assert.equal(f.current().themeMode, mode === 'arona' ? 'light' : 'dark');
    assert.equal(f.current().wallpaper.file, f.files[mode]);
    assert.equal(read(f.css), css);
    assert.equal(read(f.runtime), script);
    assert.equal(JSON.parse(read(f.state)).config, raw);
  }
  f.run('restore');
  assert.equal(read(f.config), raw);
  assert.equal(read(f.css), base);
  assert.equal(read(f.runtime), originalScript);
  assert.deepEqual(fs.readdirSync(f.media), []);
  assert.ok(!fs.existsSync(f.state));
  assert.match(f.run('restore'), /无需还原/);
});

test('preserves subsequent user edits, existing media, and changed files', t => {
  const f = fixture(t);
  const shared = join(f.media, f.files.arona), changed = join(f.media, f.files.plana);
  fs.copyFileSync(join(f.assets, 'arona.png'), shared);
  fs.writeFileSync(shared + '.preview', 'old');
  f.original.wallpaper.library.push({ file: f.files.arona, name: 'mine', mime: 'image/png' });
  write(f.config, f.original);
  f.run('arona');
  fs.appendFileSync(f.css, '/* user */');
  fs.appendFileSync(f.runtime, '\n// another extension');
  f.run('plana');
  const cfg = f.current();
  cfg.wallpaper.recent.push(f.files.plana, 'moon2');
  cfg.wallpaper.library.push(entry(10));
  cfg.mascot.enabled = true;
  cfg.uiFont = 'new';
  write(f.config, cfg);
  fs.writeFileSync(changed, 'replaced');
  f.run('restore');
  assert.equal(read(f.css), base + '/* user */');
  assert.equal(read(f.runtime), originalScript + '\n// another extension');
  f.original.wallpaper.recent.push('moon2');
  f.original.wallpaper.library.push(entry(10));
  f.original.mascot.enabled = true;
  f.original.uiFont = 'new';
  assert.deepEqual(f.current(), f.original);
  assert.equal(read(shared + '.preview'), 'old');
  assert.ok(fs.existsSync(shared));
  assert.equal(read(changed), 'replaced');
});

test('one free slot can switch themes without displacing user media', t => {
  const f = fixture(t, 15);
  for (const mode of ['arona', 'plana', 'arona']) {
    f.run(mode);
    const { library, file } = f.current().wallpaper;
    assert.equal(library.length, 16);
    assert.deepEqual(library.slice(0, 15), f.original.wallpaper.library);
    assert.equal(file, f.files[mode]);
  }
  f.run('restore');
  assert.deepEqual(f.current(), f.original);
});

test('legacy profiles keep their current image and restore absent fields', t => {
  const f = fixture(t);
  delete f.original.wallpaper.library;
  write(f.config, f.original);
  f.run('plana');
  assert.deepEqual(f.current().wallpaper.library[0], entry(0));
  f.run('restore');
  assert.deepEqual(f.current(), f.original);
  delete f.original.wallpaper;
  write(f.config, f.original);
  f.run('auto');
  f.run('restore');
  assert.deepEqual(f.current(), f.original);
});

test('full gallery, invalid hash, hot update or missing config cannot partially apply', t => {
  const f = fixture(t, 16);
  assert.throws(() => f.run('arona'), /图库已满/);
  const update = join(f.profile, 'ui-update.json');
  write(update, { base: '0.3.11', active: 'updated' });
  assert.throws(() => f.run('auto'), /热更新/);
  fs.unlinkSync(update);
  fs.writeFileSync(f.theme, 'html { /* SHITTIM_PALETTE */ }');
  assert.throws(() => f.run('plana'), /哈希/);
  assert.deepEqual(f.current(), f.original);
  fs.unlinkSync(f.config);
  assert.throws(() => f.run('arona'), /未找到/);
  assert.equal(read(f.css), base);
  assert.ok(!fs.existsSync(f.state));
  assert.deepEqual(fs.readdirSync(f.media), []);
});

test('never overwrites a conflicting wallpaper, even if CSS has no WebP markers', t => {
  const f = fixture(t);
  fs.writeFileSync(f.theme, read(f.theme).replaceAll(/\/\* \w+_IMAGE \*\//g, 'none'));
  fs.unlinkSync(join(f.assets, 'plana.webp'));
  const conflict = join(f.media, f.files.arona);
  fs.writeFileSync(conflict, 'mine');
  assert.throws(() => f.run('auto'), /同名文件/);
  assert.equal(read(conflict), 'mine');
  assert.deepEqual(fs.readdirSync(f.media), [f.files.arona]);
  assert.deepEqual(f.current(), f.original);
  assert.equal(read(f.css), base);
});

test('a late config write error rolls back CSS, new assets and backup', t => {
  const f = fixture(t);
  const rename = fs.renameSync;
  t.mock.method(fs, 'renameSync', (from, to) => {
    if (to === f.config) throw new Error('busy');
    return rename(from, to);
  });
  assert.throws(() => f.run('plana'), /busy/);
  assert.equal(read(f.css), base);
  assert.equal(read(f.runtime), originalScript);
  assert.deepEqual(f.current(), f.original);
  assert.deepEqual(fs.readdirSync(f.media), []);
  assert.ok(!fs.existsSync(f.state));
});

test('fx-on upgrades an existing CSS-only backup without touching config, CSS, or wallpapers', t => {
  const f = fixture(t);
  assert.throws(() => f.run('fx-on'), /先应用/);
  f.run('auto');
  const previous = JSON.parse(read(f.state));
  delete previous.runtime;
  delete previous.fxEnabled;
  write(f.state, previous);
  const custom = originalScript + '\n// local addition';
  fs.writeFileSync(f.runtime, custom);
  const cfg = f.current();
  cfg.myOtherSetting = true;
  write(f.config, cfg);
  const raw = read(f.config), css = read(f.css), library = fs.readdirSync(f.media);
  assert.match(f.run('status'), /光效和设置面板：未安装/);
  f.run('fx-on');
  const script = read(f.runtime);
  assert.ok(script.startsWith(custom) && script.includes(effect));
  const next = JSON.parse(read(f.state));
  assert.deepEqual(next, { ...previous, fxEnabled: true, runtime: custom });
  f.run('fx-on');
  assert.equal(read(f.runtime), script);
  fs.writeFileSync(f.source, '(() => { /* v2 */ })()');
  f.run('fx-on');
  assert.match(read(f.runtime), /v2/);
  assert.ok(!read(f.runtime).includes(effect));
  fs.unlinkSync(f.source);
  f.run('fx-off');
  f.run('fx-off');
  assert.equal(read(f.runtime), custom);
  assert.equal(read(f.css), css);
  assert.equal(read(f.config), raw);
  assert.deepEqual(fs.readdirSync(f.media), library);
  f.run('arona');
  assert.equal(read(f.runtime), custom);
  f.run('restore');
  assert.equal(read(f.css), base);
  assert.equal(read(f.runtime), custom);
  assert.deepEqual(f.current(), { ...f.original, myOtherSetting: true });
});

test('invalid script, broken markers and missing runtime backup are rejected without writes', t => {
  const f = fixture(t);
  fs.writeFileSync(f.source, '(() => {}');
  assert.throws(() => f.run('auto'), SyntaxError);
  assert.ok(!fs.existsSync(f.state));
  assert.equal(read(f.runtime), originalScript);
  fs.writeFileSync(f.source, effect);
  fs.appendFileSync(f.runtime, '\n/* codex-shittim-fx:begin */');
  assert.throws(() => f.run('auto'), /标记异常/);
  fs.appendFileSync(f.runtime, '\n/* codex-shittim-fx:end */');
  assert.throws(() => f.run('auto'), /脚本备份/);
  assert.ok(!fs.existsSync(f.state));
  assert.equal(read(f.css), base);
  assert.deepEqual(f.current(), f.original);
  assert.deepEqual(fs.readdirSync(f.media), []);
});

test('failed runtime write rolls back the effect toggle and leaves the active theme alone', t => {
  const f = fixture(t);
  f.run('plana');
  const backup = read(f.state), raw = read(f.config), css = read(f.css), script = read(f.runtime);
  const rename = fs.renameSync;
  t.mock.method(fs, 'renameSync', (from, to) => {
    if (to === f.runtime) throw new Error('busy');
    return rename(from, to);
  });
  assert.throws(() => f.run('fx-off'), /busy/);
  assert.equal(read(f.state), backup);
  assert.equal(read(f.config), raw);
  assert.equal(read(f.css), css);
  assert.equal(read(f.runtime), script);
});

test('style can upgrade a legacy stylesheet independently of mode, config and script', t => {
  const f = fixture(t);
  assert.throws(() => f.run('style'), /先应用/);
  const originalConfig = read(f.config);
  f.run('plana');
  const previous = JSON.parse(read(f.state));
  delete previous.palette;
  delete previous.blur;
  write(f.state, previous);
  fs.writeFileSync(f.css, read(f.css).replace(prismColors('auto', 16), '/* old style */'));
  const oldScript = read(f.runtime);
  fs.unlinkSync(f.source);
  const cfg = f.current();
  cfg.wallpaper.blur = 11;
  cfg.autoTint = true;
  write(f.config, cfg);
  const now = read(f.config);
  const media = () => fs.readdirSync(f.media).map(file => fs.readFileSync(join(f.media, file)));
  const files = media();
  f.run('style');
  assert.ok(read(f.css).includes(prismColors('auto', 16)));
  assert.doesNotMatch(read(f.css), /old style/);
  assert.deepEqual(JSON.parse(read(f.state)), { ...previous, palette: 'auto', blur: 16 });
  f.run('style', 'mint', '24');
  const updated = read(f.css);
  assert.ok(updated.includes(prismColors('mint', 24)));
  assert.match(f.run('status'), /薄荷绿 \(mint\).*24 px/);
  const saved = read(f.state);
  f.run('style');
  assert.equal(read(f.css), updated);
  assert.equal(read(f.state), saved);
  assert.equal(read(f.runtime), oldScript);
  assert.equal(read(f.config), now);
  assert.deepEqual(media(), files);
  f.run('restore');
  assert.equal(read(f.css), base);
  assert.equal(read(f.runtime), originalScript);
  assert.equal(read(f.config), originalConfig);
});

test('palette and local blur are independent and persist across modes and effects', t => {
  const f = fixture(t);
  f.run('arona');
  for (const [args, palette, blur] of [
    [['blue'], 'blue', 16], [['0'], 'blue', 0], [['violet'], 'violet', 0],
    [['rose', '32'], 'rose', 32], [['auto'], 'auto', 32], [['mint', '7'], 'mint', 7],
  ]) {
    f.run('style', ...args);
    const state = JSON.parse(read(f.state));
    assert.deepEqual([state.palette, state.blur], [palette, blur]);
    assert.ok(read(f.css).includes(prismColors(palette, blur)));
    assert.ok(read(f.css).includes('--sh-blur: ' + blur + 'px;'));
    assert.equal(f.current().wallpaper.blur, 0);
  }
  const css = read(f.css);
  for (const cmd of ['fx-off', 'plana', 'fx-on', 'auto', 'arona']) {
    f.run(cmd);
    assert.equal(read(f.css), css);
    assert.match(f.run('status'), /\(mint\).*7 px/);
  }
});

test('invalid style input and template markers fail closed before either write', t => {
  const f = fixture(t);
  f.run('auto');
  const css = read(f.css), saved = read(f.state), template = read(f.theme);
  for (const args of [['mint', '33'], ['-1'], ['red'], ['__proto__'], ['constructor'], ['0x10'],
    ['1.2'], ['mint', '1e1'], ['blue', ''], ['rose', '-1'], ['mint', '12px'], ['auto', '8', '16'],
    ['rose; } body { display:none'], ['auto', '8 & echo hi'], ['violet', '16; background:url(x)']]) {
    assert.throws(() => f.run('style', ...args), /配色|整数|用法/);
  }
  for (const invalid of ['html {}', template + '\n/* SHITTIM_PALETTE */']) {
    fs.writeFileSync(f.theme, invalid);
    assert.throws(() => f.run('style', 'blue'), /唯一的配色标记/);
  }
  assert.equal(read(f.css), css);
  assert.equal(read(f.state), saved);
  fs.writeFileSync(f.theme, template);
  for (const invalid of [{ palette: 'foo' }, { blur: '2' }, { blur: 1.25 }]) {
    write(f.state, { ...JSON.parse(saved), ...invalid });
    assert.throws(() => f.run('style'), /配色|整数/);
  }
  assert.equal(read(f.css), css);
  f.run('restore');
  assert.equal(read(f.css), base);
});

test('a late style write failure rolls the saved defaults back', t => {
  const f = fixture(t);
  f.run('auto');
  const saved = read(f.state), css = read(f.css);
  const rename = fs.renameSync;
  t.mock.method(fs, 'renameSync', (from, to) => {
    if (to === f.css) throw new Error('busy');
    return rename(from, to);
  });
  assert.throws(() => f.run('style', 'rose', '24'), /busy/);
  assert.equal(read(f.state), saved);
  assert.equal(read(f.css), css);
});
