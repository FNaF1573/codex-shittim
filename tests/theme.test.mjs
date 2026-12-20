import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { colorsFor } from '../prism/palettes.mjs';

const read = path => readFileSync(new URL('../'+path, import.meta.url));
const { codes, themeFiles } = runInNewContext(read('ui/themes.js').toString() + '\n({ codes, themeFiles })');
const palettes = ['blue', 'violet', 'mint', 'rose'];
const variants = ['light', 'dark'];
const defaults = { light:'blue', dark:'violet' };
const luminance = color => {
  const [r,g,b] = color.slice(1).match(/../g).map(hex => {
    const n = parseInt(hex,16)/255;
    return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
  });
  return r * .2126 + g * .7152 + b * .0722;
};
test('the offline picker exposes four distinct light/dark pairs', () => {
  const keys = palettes.flatMap(p => variants.map(v => p + '-' + v)).sort();
  assert.deepEqual(Object.keys(codes).sort(), keys);
  assert.deepEqual(Object.keys(themeFiles).sort(), keys);
  assert.equal(new Set(Object.values(codes)).size, keys.length);
  for (const variant of variants) {
    assert.deepEqual(colorsFor('auto',variant), colorsFor(defaults[variant],variant));
  }
});
for (const palette of palettes) for (const variant of variants) {
  const key = palette + '-' + variant;
  test(key + ' native import matches the Prism palette and offline picker', () => {
    const name = palette === defaults[variant] ? (variant === 'light' ? 'arona' : 'plana') : palette;
    assert.equal(themeFiles[key], 'themes/' + name + '-' + variant + '.txt');
    const code = read(themeFiles[key]).toString().trimEnd();
    const prefix = 'codex-theme-v1:';
    assert.equal(codes[key], code);
    assert.ok(code.startsWith(prefix));
    assert.doesNotMatch(code, /[\r\n]/);
    const payload = JSON.parse(code.slice(prefix.length));
    assert.equal(payload.variant,variant);
    assert.equal(payload.codeThemeId, variant === 'light' ? 'github' : 'tokyo-night');
    const {surface,ink,accent,semanticColors,contrast,fonts} = payload.theme;
    const paletteVars = colorsFor(palette,variant);
    assert.deepEqual([surface,ink,accent], ['--cp-bg','--cp-ink','--cp-tint'].map(k => paletteVars[k]));
    assert.equal(payload.theme.accentSource, 'custom');
    assert.equal(payload.theme.opaqueWindows, true);
    assert.ok(Number.isInteger(contrast) && contrast >= 0 && contrast <= 100);
    assert.deepEqual(fonts,{code:null,ui:null});
    const {diffAdded,diffRemoved,skill} = semanticColors;
    assert.match(surface,/^#[0-9a-f]{6}$/);
    for (const color of [ink,accent,diffAdded,diffRemoved,skill]) {
      assert.match(color,/^#[0-9a-f]{6}$/);
      const values = [surface,color].map(luminance);
      const ratio = (Math.max(...values)+.05)/(Math.min(...values)+.05);
      assert.ok(ratio >= (color === ink ? 7 : 4.5), color + ' ' + ratio);
    }
  });
}
for (const name of ['arona','plana']) {
  test(name + ' wallpaper files and Prism gallery key', () => {
    const png = read('wallpapers/'+name+'.png');
    const key = 'active-wallpaper-'+createHash('sha256').update(png).digest('hex').slice(0,24)+'.png';
    for (const file of ['prism/shittim.css','ui/preview.js']) assert.ok(read(file).includes(key));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], [1672,941]);
    assert.ok(read('wallpapers/'+name+'.preview.jpg').length < 18000);
    assert.equal(read('wallpapers/'+name+'.webp').toString('ascii',8,12),'WEBP');
  });
}
