import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => readFileSync(new URL('../'+path, import.meta.url));
const luminance = color => {
  const [r,g,b] = color.slice(1).match(/../g).map(hex => {
    const n = parseInt(hex,16)/255;
    return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
  });
  return r * .2126 + g * .7152 + b * .0722;
};
for (const [name,variant,id] of [['arona','light','github'],['plana','dark','tokyo-night']]) {
  test(name + ' native import and static resources', () => {
    const code = read('themes/' + name + '-' + variant + '.txt').toString().trim();
    const prefix = 'codex-theme-v1:';
    assert.ok(code.startsWith(prefix) && read('ui/themes.js').includes(code));
    const payload = JSON.parse(code.slice(prefix.length));
    assert.equal(payload.variant,variant);
    assert.equal(payload.codeThemeId,id);
    const {surface,ink,accent,semanticColors,contrast,fonts} = payload.theme;
    assert.ok(Number.isInteger(contrast) && contrast >= 0 && contrast <= 100);
    assert.deepEqual(fonts,{code:null,ui:null});
    const {diffAdded,diffRemoved,skill} = semanticColors;
    for (const color of [ink,accent,diffAdded,diffRemoved,skill]) {
      assert.match(color,/^#[0-9a-f]{6}$/i);
      const values = [surface,color].map(luminance);
      const ratio = (Math.max(...values)+.05)/(Math.min(...values)+.05);
      assert.ok(ratio >= (color === ink ? 7 : 4.5), color + ' ' + ratio);
    }
    const png = read('wallpapers/'+name+'.png');
    const key = 'active-wallpaper-'+createHash('sha256').update(png).digest('hex').slice(0,24)+'.png';
    for (const file of ['prism/shittim.css','ui/preview.js']) assert.ok(read(file).includes(key));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], [1672,941]);
    assert.ok(read('wallpapers/'+name+'.preview.jpg').length < 18000);
    assert.equal(read('wallpapers/'+name+'.webp').toString('ascii',8,12),'WEBP');
  });
}
