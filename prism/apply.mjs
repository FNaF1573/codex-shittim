// Local Codex Prism 0.3.11 theme switcher. Never executes code from the target.
import fs from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
import { Script } from 'node:vm';
import { prismColors } from './palettes.mjs';

const CSS = ['/* codex-shittim:begin */', '/* codex-shittim:end */'];
const FX = ['/* codex-shittim-fx:begin */', '/* codex-shittim-fx:end */'];
const VERSION = '0.3.11';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const check = (ok, message) => { if (!ok) throw new Error(message); };

function read(file, optional = false) {
  for (let p = file; dirname(p) !== p; p = dirname(p)) {
    check(!fs.lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink(), '不操作符号链接或目录联接：' + p);
  }
  if (optional && !fs.existsSync(file)) return null;
  return fs.readFileSync(file);
}

function parse(bytes, name) {
  try {
    const obj = JSON.parse(bytes.toString().replace(/^\uFEFF/, ''));
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj;
  } catch {}
  throw new Error('无法解析 ' + name + '，未写入任何文件。');
}

// Compare immediately before each change. Roll back our own writes in reverse
// order on failure, without overwriting another writer's intervening changes.
function change(file, before, after) {
  check(equal(read(file, true), before), '文件被其他程序修改，请重试：' + file);
  if (!after) return fs.unlinkSync(file);
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temp, after, { flag: 'wx', mode: 0o600 });
    if (before) fs.renameSync(temp, file);
    else fs.copyFileSync(temp, file, fs.constants.COPYFILE_EXCL);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

function commit(changes) {
  const done = [];
  try {
    for (const [file, before, after] of changes) {
      if (equal(before, after)) continue;
      change(file, before, after);
      done.unshift([file, after, before]);
    }
  } catch (err) {
    for (const undo of done) {
      try { change(...undo); }
      catch { throw new Error(err.message + '；自动回滚未完成，请保留备份并检查 ' + undo[0]); }
    }
    throw err;
  }
}

function strip(text, [begin, end]) {
  if (!text.includes(begin) && !text.includes(end)) return text;
  const i = text.indexOf(begin), j = text.indexOf(end);
  check(i >= 0 && j > i && i === text.lastIndexOf(begin) && j === text.lastIndexOf(end),
    '主题标记异常，已停止操作。');
  return text.slice(0, i).replace(/\n$/, '') + text.slice(j + end.length).replace(/^\r?\n/, '');
}

function append(base, content, markers) {
  check(content.trim() && strip(content, markers) === content, '主题文件为空或包含重复标记。');
  const notice = '/* Modified by Codex Shittim on 2026-12-21 for Codex Prism (XiGuaOhh), based on Obsidian Prism (RMvdesi) · GPL-3.0-only */';
  return Buffer.from([base, markers[0], notice, content, markers[1], ''].join('\n'));
}

function withEffect(base, root) {
  const source = read(join(root, 'ui/click-fx.js')).toString().trim();
  check(source, '缺少点击特效代码。');
  // Parse the combined entry in a strict closure before writing. Never run it in Node.
  const next = append(base, ';\n' + source, FX);
  new Script('(() => { "use strict";\n' + next + '\n})();', { filename: 'runtime-entry.js' });
  return next;
}

const modes = {
  arona: { themeMode: 'light', lightPreset: 'crystal' },
  plana: { themeMode: 'dark', darkPalette: 'obsidian' },
  auto: { themeMode: 'auto', lightPreset: 'crystal', darkPalette: 'obsidian' },
};
const look = { enabled: true, accent: 'follow', autoTint: false, ripple: 'off', ambientGlow: false };
const optics = { enabled: true, kind: 'image', scene: '', dim: 8, blur: 0, panelAlpha: 88,
  bubbleAlpha: 88, convOverlay: 0, fit: 'cover', position: 'right' };

const paletteNames = { auto: '自动（浅蓝 / 深紫）', blue: '阿罗娜蓝', violet: '普拉娜紫', mint: '薄荷绿', rose: '樱花粉' };
function styleOptions({ palette = 'auto', blur = 16 }, args) {
  // A single integer changes only the local blur. Never splice raw CLI values into CSS.
  const [first, second] = args;
  const numeric = value => /^(?:0|[1-9]\d?)$/.test(value);
  if (args.length === 1 && numeric(first)) blur = Number(first);
  else if (args.length) {
    palette = first;
    if (second !== undefined) blur = numeric(second) ? Number(second) : NaN;
  }
  check(typeof palette === 'string' && Object.hasOwn(paletteNames, palette),
    '配色请选择 auto、blue、violet、mint 或 rose。');
  check(Number.isInteger(blur) && blur >= 0 && blur <= 32, '局部毛玻璃需要 0 至 32 的整数像素值。');
  return { palette, blur };
}

function styleLabel({ palette, blur }) {
  return '默认配色：' + paletteNames[palette] + ' (' + palette + ') · 默认局部毛玻璃：' + blur + ' px';
}

function withStyle(base, root, { palette, blur }) {
  const theme = read(join(root, 'prism/shittim.css')).toString().trim();
  check(theme.split('/* SHITTIM_PALETTE */').length === 2, 'shittim.css 必须包含唯一的配色标记。');
  const embedded = theme.replace('/* SHITTIM_PALETTE */', () => prismColors(palette, blur))
    .replace(/\/\* (ARONA|PLANA)_IMAGE \*\//g, (_, id) => {
      const bytes = read(join(root, 'wallpapers', id.toLowerCase() + '.webp'));
      check(bytes.toString('ascii', 8, 12) === 'WEBP' && bytes.toString('ascii', 0, 4) === 'RIFF', 'WebP 格式异常。');
      return 'url("data:image/webp;base64,' + bytes.toString('base64') + '")';
    });
  return append(base, embedded, CSS);
}

function restoreSettings(cfg, backup) {
  const orig = parse(backup.config, '备份配置');
  const reset = (target, source, keys) => {
    for (const key of keys) {
      if (Object.hasOwn(source, key)) target[key] = source[key];
      else delete target[key];
    }
  };
  reset(cfg, orig, Object.keys(look).concat(backup.keys));
  const wp = cfg.wallpaper, previous = orig.wallpaper ?? {};
  reset(wp, previous, Object.keys(optics).concat('name', 'mime', 'file'));
  // Older profiles could have a current wallpaper but no corresponding library item.
  if (previous.file && !previous.library?.some(item => item.file === previous.file) && wp.library) {
    wp.library = wp.library.filter(item => item.file !== previous.file);
  }
  for (const key of ['library', 'favorites', 'recent']) {
    if (!Array.isArray(wp[key])) continue;
    wp[key] = wp[key].filter(item => !backup.added.includes(key === 'library' ? item.file : item));
    if (!wp[key].length && !Object.hasOwn(previous, key)) delete wp[key];
  }
  if (!orig.wallpaper && !Object.keys(wp).length) delete cfg.wallpaper;
  return equal(cfg, orig) ? Buffer.from(backup.config) : json(cfg);
}

export function apply(command, { root = resolve(import.meta.dirname, '..'), home = homedir(), args = [] } = {}) {
  const install = Object.hasOwn(modes, command);
  const toggle = command === 'fx-on' || command === 'fx-off';
  const restyle = command === 'style';
  check((install || toggle || restyle || command === 'restore' || command === 'status') &&
    Array.isArray(args) && args.every(arg => typeof arg === 'string') && args.length <= (restyle ? 2 : 0),
    '用法：node prism/apply.mjs arona|plana|auto|fx-on|fx-off|restore|status 或 style [auto|blue|violet|mint|rose] [0-32]');
  const prism = resolve(root, '../codex-prism');
  const profile = join(home, '.codex-prism');
  const media = join(profile, 'wallpapers');
  const config = join(profile, 'config.json');
  const css = join(prism, 'src/runtime/theme-styles.css');
  const entry = join(prism, 'src/runtime/runtime-entry.js');
  const state = join(profile, 'shittim-backup.json');
  const pkg = parse(read(join(prism, 'package.json')), 'Prism package.json');
  const applying = install || restyle || command === 'fx-on';
  check(pkg.name === 'codex-prism' && (!applying || pkg.version === VERSION), '请将主题包与 codex-prism v' + VERSION + ' 放在同一目录下。');
  const raw = read(config, true), style = read(css), saved = read(state, true);
  check(raw, '未找到 ' + config + '，请先配置 Codex Prism。');
  const cfg = parse(raw, config), wp = cfg.wallpaper ??= {};
  check(wp && typeof wp === 'object' && !Array.isArray(wp) && Array.isArray(wp.library ?? []) &&
    (wp.library ?? []).every(item => typeof item?.file === 'string'), 'Prism 壁纸配置异常。');
  const base = strip(style.toString(), CSS);
  const patched = base !== style.toString();
  const runtime = read(entry, true);
  const script = runtime?.toString() ?? '';
  const clean = strip(script, FX);
  const hasEffect = clean !== script;
  const backup = saved ? parse(saved, state) : {
    prism, config: raw.toString(), css: style.toString(), keys: [], added: [], created: {},
  };
  check(backup.prism === prism, '备份属于另一套 Prism，请在原目录还原。');
  check(typeof backup.config === 'string' && typeof backup.css === 'string' && Array.isArray(backup.added) &&
    (backup.runtime === undefined || typeof backup.runtime === 'string') &&
    (backup.fxEnabled === undefined || typeof backup.fxEnabled === 'boolean') &&
    Array.isArray(backup.keys) && backup.keys.every(key => Object.hasOwn(modes.auto, key)) &&
    backup.created && typeof backup.created === 'object', '备份格式异常，已停止操作。');
  if (command === 'status') {
    return ['Prism ' + pkg.version + ' · ' + prism, '什亭之匣样式：' + (patched ? '已加载到文件' : '未应用'),
      '光效和设置面板：' + (hasEffect ? '已安装' : '未安装'),
      styleLabel(styleOptions(backup, [])),
      '模式：' + cfg.themeMode + ' · 壁纸：' + (wp.enabled ? wp.scene || wp.name || wp.file : '关闭'),
      '备份：' + (saved ? state : '无')].join('\n');
  }
  check(saved || !patched, '已有主题样式，但找不到原始备份，请检查 ' + state);
  check(!hasEffect || backup.runtime !== undefined, '已有点击特效，但找不到脚本备份，请检查 ' + state);
  const changes = [];
  if (command === 'restore') {
    if (!saved) return '未应用什亭之匣，无需还原。';
    if (hasEffect) changes.push([entry, runtime, Buffer.from(clean)]);
    changes.push([css, style, Buffer.from(base)], [config, raw, restoreSettings(cfg, backup)]);
    for (const [name, digest] of Object.entries(backup.created)) {
      check(/^active-wallpaper-[a-f0-9]{24}\.png(?:\.preview)?$/.test(name), '备份文件名异常。');
      const file = join(media, name), bytes = read(file, true);
      if (bytes && hash(bytes) === digest) changes.push([file, bytes, null]);
    }
    commit([...changes, [state, saved, null]]);
    return '已还原 Prism 主题，保留了其他设置。';
  }

  if (applying) {
    const updates = read(join(profile, 'ui-update.json'), true);
    const ui = updates && parse(updates, 'ui-update.json');
    check(!(ui?.base === VERSION && ui.active), 'Prism 正在使用界面热更新，本地主题将被忽略。请改用匹配的完整版本。');
  }
  if (restyle) check(saved && patched, '请先应用什亭之匣主题。');
  if (install || restyle) Object.assign(backup, styleOptions(backup, args));
  const next = toggle ? null : withStyle(base, root, backup);
  if (restyle) {
    commit([[state, saved, json(backup)], [css, style, next]]);
    return '已更新什亭之匣样式，面板中的个性化选择优先。\n' + styleLabel(backup);
  }
  if (toggle) {
    check(saved && (patched || command === 'fx-off'), '请先应用什亭之匣主题。');
    backup.fxEnabled = command === 'fx-on';
  }
  // The first click-effect upgrade extends a CSS-only backup without replacing
  // the original settings. Preserve explicit opt-out when switching palettes.
  if (backup.fxEnabled !== false) {
    check(clean.trim(), '未找到有效的 Prism runtime-entry.js。');
    backup.runtime ??= clean;
    changes.push([entry, runtime, withEffect(clean, root)]);
  } else if (hasEffect) {
    changes.push([entry, runtime, Buffer.from(clean)]);
  }
  if (toggle) {
    commit([[state, saved, json(backup)], ...changes]);
    return backup.fxEnabled ? '已启用光效和设置面板。' : '已卸载光效和设置面板。';
  }
  const asset = name => join(root, 'wallpapers', name);

  const selected = command === 'arona' ? 'arona' : 'plana';
  const library = wp.library ??= [];
  const lookup = file => library.find(item => item.file === file);
  if (wp.file && wp.file !== '@spectrum' && !lookup(wp.file)) {
    library.push({ file: wp.file, name: wp.name, mime: wp.mime });
  }
  check(library.length <= 16, 'Prism 图库已超出容量，已停止操作。');
  for (const id of [selected, selected === 'arona' ? 'plana' : 'arona']) {
    if (id !== selected && library.length >= 16) break;
    const bytes = read(asset(id + '.png'), id !== selected);
    if (!bytes) break;
    check(bytes.length <= 25 * 1024 * 1024 && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a', '壁纸格式或体积异常。');
    const file = 'active-wallpaper-' + hash(bytes).slice(0, 24) + '.png';
    check(next.includes(file), id + ' 壁纸与 shittim.css 的哈希不匹配。');
    if (!lookup(file)) {
      if (library.length >= 16) {
        const own = library.findIndex(item => backup.added.includes(item.file));
        check(own >= 0, 'Prism 图库已满，请先在「壁纸 → 本地」留出一个空位。');
        library.splice(own, 1);
      }
      library.push({ file, name: id === 'arona' ? '什亭之匣 · 阿罗娜' : '什亭之匣 · 普拉娜', mime: 'image/png' });
      if (!backup.added.includes(file)) backup.added.push(file);
    }
    const preview = read(asset(id + '.preview.jpg'), true);
    for (const [name, data] of [[file, bytes], [file + '.preview', preview]]) {
      if (!data || (data === preview && (data.length < 2 || data.length > 18000 || data.readUInt16BE(0) !== 0xffd8))) continue;
      const target = join(media, name), existing = read(target, true);
      if (existing) {
        check(data === preview || existing.equals(bytes), '同名文件内容不同，已停止操作：' + target);
      } else {
        changes.push([target, null, data]);
        backup.created[name] = hash(data);
      }
    }
    if (id === selected) Object.assign(wp, optics, { file, name: lookup(file).name, mime: 'image/png' });
  }
  Object.assign(cfg, look, modes[command]);
  backup.keys = [...new Set([...backup.keys, ...Object.keys(modes[command])])];
  if (!fs.existsSync(media)) fs.mkdirSync(media, { mode: 0o700 });
  commit([[state, saved, json(backup)], ...changes, [css, style, next], [config, raw, json(cfg)]]);
  return '已应用 ' + (command === 'auto' ? '什亭之匣 · 跟随 Codex' : wp.name) + '\n' + styleLabel(backup) + '\n原始备份：' + state;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { console.log(apply(process.argv[2], { args: process.argv.slice(3) })); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
