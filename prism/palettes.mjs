// One set of swatches for Prism, the file:// picker and the native theme codes.
// Each row is surface, text, link, sidebar, card, selected row, edge, button,
// button text and the full-chroma particle colour (independent of text contrast).
export const swatches = {
  blue: {
    light: ['eff8ff','213d5b','006ca8','d9eeff','ffffff','f9fdff','19b8f1','72daff','123859','4ca7ff'],
    dark:  ['101a32','e6f1ff','82dfff','101d39','192a4a','234360','72daff','77dfff','123859','4ca7ff']
  },
  violet: {
    light: ['f6f3ff','392d56','6840b7','ebe4ff','fefcff','fffaff','9b72ef','c2adff','302050','858cec'],
    dark:  ['19152e','f2edff','c6aeff','211939','2c2248','483769','bc9bff','c4a6ff','2b1a4d','8c96ed']
  },
  mint: {
    light: ['ecfaf8','153f46','006b67','d6f4f0','faffff','f5fffd','0cb4a3','6ae7d3','0c4044','19d5bb'],
    dark:  ['0d232d','defaf5','66e6d2','102b35','173744','195259','59efd5','6de6d1','0d3a41','1ecfb5']
  },
  rose: {
    light: ['fff4f8','532c47','a42d64','ffe2ed','fffbfd','fffbfc','f574a5','ffabc6','54203d','ef87bc'],
    dark:  ['29182b','ffedf5','ffa7cd','361d36','43263f','653455','ff95c1','ffaacc','4e1438','fa96c1']
  }
};

export function colorsFor(palette, variant) {
  const light = variant === 'light';
  const id = palette === 'auto' ? light ? 'blue' : 'violet' : palette;
  const [bg,ink,tint,side,card,active,trim,sky,navy,fx] = swatches[id][variant].map(hex => '#' + hex);
  return {
    '--cp-bg':bg, '--cp-ink':ink, '--cp-tint':tint, '--cp-side':side, '--cp-card':card,
    '--cp-line':tint + (light ? '30' : '3b'), '--cp-shade': light ? navy + '2a' : '#05061485',
    '--cp-sheen':light ? '#ffffffe6' : '#f6f2ff38', '--sh-active':active, '--sh-trim':trim,
    '--sh-sky':sky, '--sh-navy':navy, '--sh-glow':fx + '66', '--sh-fx':fx
  };
}

export function prismColors(palette='auto', blur=16) {
  if (palette !== 'auto' && !Object.hasOwn(swatches,palette)) throw new Error('未知的什亭之匣配色');
  if (!Number.isInteger(blur) || blur<0 || blur>32) throw new Error('毛玻璃范围为 0–32 px');
  const rules = ['--sh-base-palette: ' + palette + ';', '--sh-blur: ' + blur + 'px;'];
  if (!blur) rules.push('--sh-filter: none;');
  for (const mode of ['light','dark']) {
    const vars = Object.entries(colorsFor(palette,mode)).map(([k,v]) => '  ' + k + ': ' + v + ';');
    rules.push('&[data-codex-prism-theme="' + mode + '"] {', ...vars, '}');
  }
  return rules.join('\n');
}
