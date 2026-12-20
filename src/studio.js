// Same controls and validation on the app:// renderer and the standalone picker.
// Only the edited values are stored. Unedited controls inherit Prism/installer settings.
function mountShittim({prism, signal, wallpapers, onEffects}) {
  const html = document.documentElement;
  const flags = html.dataset;
  const storageKey = 'codex-shittim:' + (prism ? 'app' : 'preview') + ':v1';
  const quiet = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const opaque = matchMedia('(prefers-reduced-transparency: reduce)');
  const listen = (target, event, fn, options) => target?.addEventListener(event, fn, {signal,...options});
  const titles = {auto:'自动', blue:'阿罗娜蓝', violet:'普拉娜紫', mint:'薄荷绿', rose:'樱花粉'};
  const sideLabels = {focus:'人物避让', mist:'整栏磨砂', clear:'清透折叠'};
  const sideHints = {
    focus:'展开右侧栏时，人物向左避让。窄窗口保留原构图。',
    mist:'保持原构图，降低底色浓度，让两侧透出柔和的背景。',
    clear:'默认关闭侧栏模糊。点摘要分组标题可折叠或展开。'
  };
  const trailLabels = {off:'关闭', drag:'按住拖动', always:'移动即亮'};
  const baseline = {
    palette:'auto', blur:16, wall:0, panel:88, bubble:88, veil:60, grid:7,
    enabled:true, lightweight:true, click:true, trail:'drag', syncColor:true, color:'#4ca7ff',
    scale:100, opacity:100, speed:100, rings:2, shards:4, round:0, bloom:1.7,
    life:300, width:2.7, spacing:108,
    sidebar:'focus', sideOpacity:88, sideBlur:16, sideAccent:100
  };
  const sliders = {
    blur:['局部毛玻璃',0,32,1,' px'], wall:['壁纸模糊',0,18,1,' px'],
    panel:['面板不透明度',30,100,1,'%'], bubble:['气泡不透明度',30,100,1,'%'],
    veil:['阅读遮罩',0,95,1,'%'], grid:['侧栏网格',0,25,1,'%'],
    sideOpacity:['侧栏不透明度',30,100,1,'%'], sideBlur:['侧栏毛玻璃',0,32,1,' px'],
    sideAccent:['装饰强度',0,100,1,'%'],
    scale:['整体大小',40,200,5,'%'], opacity:['光效不透明度',5,100,1,'%'],
    bloom:['辉光强度',0,4,.1,''], speed:['点击速度',25,250,5,'%'],
    rings:['光环数量',0,8,1,''], shards:['点击碎片',0,32,1,''],
    round:['碎片圆度',0,100,1,'%'], life:['拖尾时长',60,1200,10,' ms'],
    width:['光尾宽度',.5,10,.1,' px'], spacing:['碎片间距',12,360,1,' px']
  };
  function validate(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('settings');
    const clean = {};
    for (const [name,v] of Object.entries(data)) {
      if (!Object.hasOwn(baseline,name)) throw new Error('field');
      let ok = typeof v === typeof baseline[name];
      if (name === 'palette') ok &&= Object.hasOwn(titles,v);
      else if (name === 'sidebar') ok &&= Object.hasOwn(sideLabels,v);
      else if (name === 'trail') ok &&= Object.hasOwn(trailLabels,v);
      else if (name === 'color') ok &&= /^#[0-9a-f]{6}$/i.test(v);
      else if (Object.hasOwn(sliders,name)) {
        const [,min,max,step] = sliders[name];
        const n = (v-min)/step;
        ok &&= Number.isFinite(v) && v>=min && v<=max && Math.abs(n-Math.round(n)) < .00001;
      }
      if (!ok) throw new Error('value');
      clean[name] = v;
    }
    return clean;
  }
  const read = text => validate(JSON.parse(text || '{}'));
  let overrides = {}, current, themeActive, saved = true;
  try { overrides = read(localStorage.getItem(storageKey)); } catch { saved = false; }

  const el = (tag,cls,text) => {
    const n=document.createElement(tag);
    if (cls) n.className=cls;
    if (text !== undefined) n.textContent=text;
    return n;
  };
  function button(label, fn, cls) {
    const b=el('button',cls,label);
    b.type='button';
    listen(b,'click',fn);
    return b;
  }
  const host=el('div');
  host.id='shittim-studio';
  host.setAttribute('data-shittim-no-fx','');
  host.setAttribute('data-left','');
  if (!prism) host.setAttribute('data-preview','');
  host.popover='manual';
  host.hidden=true;
  const shadow=host.attachShadow({mode:'open'});
  const style=el('style','','');
  style.textContent=studioStyle;
  const box=el('section','box');
  box.setAttribute('role','dialog');
  box.setAttribute('aria-label','什亭之匣自定义');
  const live=el('style');
  live.id='shittim-live-colors';
  shadow.append(style,box);
  document.head.append(live);
  document.body.append(host);
  const closeButton=button('×',()=>toggle(false),'close');
  closeButton.setAttribute('aria-label','关闭自定义面板');
  const flip=button('⇄',()=>host.toggleAttribute('data-left'),'flip');
  flip.title='将面板移到另一侧';
  flip.setAttribute('aria-label',flip.title);
  const header=el('header');
  const name=el('h2','','什亭之匣');
  header.append(name,el('small','','CUSTOMIZE'),flip,closeButton);
  const tabs=el('nav');
  tabs.setAttribute('aria-label','自定义类别');
  const scroll=el('div','scroll');
  const testPad=el('div','pad','在这里单击或划动');
  testPad.setAttribute('data-shittim-test','');
  const foot=el('footer');
  const status=el('span','status');
  status.setAttribute('role','status');
  const reset=button('恢复默认',()=>{
    overrides={};
    persist(); applySettings(); syncCode();
    status.textContent=saved?'已恢复默认设置':'仅本次生效';
  },'reset');
  foot.append(status,reset);
  box.append(header,tabs,scroll,testPad,foot);
  const panels=[], binds=[];
  let tabIndex=0, previous;
  function bind(key, render) {
    let last;
    binds.push(s=>{
      if (s[key]===last) return;
      last=s[key];
      render(last);
    });
  }
  function setText(node, value) {
    if (node.textContent!==value) node.textContent=value;
  }
  function selectTab(i) {
    tabIndex=i;
    panels.forEach(({tab,page},n)=>{
      tab.setAttribute('aria-pressed',String(n===i));
      page.hidden=n!==i;
    });
    testPad.hidden=!share.hidden || !side.hidden;
    scroll.scrollTop=0;
    if (!share.hidden) syncCode();
  }
  function pane(title){
    const index=panels.length;
    const tab=button(title,()=>selectTab(index));
    const page=el('div','page');
    tabs.append(tab);scroll.append(page);panels.push({tab,page});
    return page;
  }
  function toggleRow(key,label) {
    const row=el('label','toggle',label), input=el('input');
    input.type='checkbox'; input.id=key;
    input.setAttribute('role','switch');
    listen(input,'change',()=>set(key,input.checked));
    row.append(input);
    bind(key,value=>{input.checked=value});
    return row;
  }
  function range(key) {
    const [title,min,max,step,unit]=sliders[key];
    const row=el('div','range'), label=el('label','',title), input=el('input'), output=el('output');
    Object.assign(input,{id:key,type:'range',min,max,step});
    label.htmlFor=key;
    output.setAttribute('for',key);
    listen(input,'input',()=>set(key,input.valueAsNumber));
    bind(key,value=>{
      input.value=value;
      input.style.setProperty('--fill',(value-min)/(max-min)*100+'%');
      output.value=value+unit;
    });
    row.append(label,input,output);
    return row;
  }
  function choices(key,items) {
    const group=el('div',key);
    for (const [id,label] of Object.entries(items)) {
      const b=button(label,()=>set(key,id));
      b.dataset.value=id;
      if (key==='sidebar') {
        const sketch=el('i');
        sketch.setAttribute('aria-hidden','true');
        b.prepend(sketch);
      } else if (key==='palette') {
        const dot=el('i');
        if(id!=='auto') dot.style.background=colorsFor(id,'dark')['--sh-trim'];
        b.prepend(dot);
      }
      bind(key,value=>b.setAttribute('aria-pressed',String(value===id)));
      group.append(b);
    }
    return group;
  }
  const appearance=pane('外观'), side=pane('侧栏'), click=pane('点击'), trail=pane('拖尾'), share=pane('方案');
  const hint=el('p','hint');
  bind('palette',palette=>{
    hint.textContent=palette==='auto'?'随明暗切换，浅色用蓝，深色用紫。':'固定'+titles[palette]+'，明暗和壁纸仍可单独切换。';
  });
  appearance.append(choices('palette',titles), hint, range('blur'), range('wall'),
    range('panel'),range('bubble'),range('veil'));
  const layouts=choices('sidebar',sideLabels), sideHint=el('p','hint');
  layouts.setAttribute('role','group');
  layouts.setAttribute('aria-label','左右侧栏布局');
  sideHint.setAttribute('aria-live','polite');
  bind('sidebar',value=>{sideHint.textContent=sideHints[value]});
  const linkage=el('div','linkage'), linkStatus=el('span');
  const relink=button('恢复联动',()=>{
    delete overrides.sideOpacity;
    delete overrides.sideBlur;
    persist();applySettings();
  },'reset');
  linkage.append(linkStatus,relink);
  side.append(el('h3','','左右侧栏布局'),layouts,sideHint,
    range('sideOpacity'),range('sideBlur'),linkage,range('sideAccent'),range('grid'));
  const picker=el('input');picker.type='color'; picker.id='color';
  const colorRow=el('label','color','自定义光色');
  const hex=el('span');
  colorRow.append(hex,picker);
  listen(picker,'input',()=>{overrides.syncColor=false;set('color',picker.value)});
  bind('color',color=>{
    picker.value=color;hex.textContent=color.toUpperCase();
  });
  const summary=el('div','summary');
  summary.append(toggleRow('enabled','光效总开关'));
  box.insertBefore(summary,tabs);
  click.append(toggleRow('lightweight','轻量渲染（含拖尾）'),
    toggleRow('click','单击光环与碎片'),toggleRow('syncColor','光色跟随配色'),colorRow,
    range('scale'),range('opacity'),range('bloom'),range('speed'),range('rings'),range('shards'),range('round'));
  trail.append(el('h3','','触发方式'),choices('trail',trailLabels),range('life'),range('width'),range('spacing'),
    el('p','note','光尾与点击各自开关。大小、光色、辉光和碎片圆度共用「点击」中的参数。'));
  const code=el('textarea'), note=el('p','note');
  code.id='scheme'; code.spellcheck=false; code.setAttribute('aria-label','什亭之匣方案码');
  const prefix='shittim-v1:';
  function syncCode() {
    // Preserve v1 codes when no new features are used. Inherited values stay linked on import.
    const {lightweight, ...portable}=current;
    if (portable.sidebar===baseline.sidebar) delete portable.sidebar;
    if (portable.sideAccent===baseline.sideAccent) delete portable.sideAccent;
    if (!Object.hasOwn(overrides,'sideOpacity')) delete portable.sideOpacity;
    if (!Object.hasOwn(overrides,'sideBlur')) delete portable.sideBlur;
    code.value=prefix+JSON.stringify(portable);
    note.textContent='在另一端打开「方案」，粘贴后应用。包含外观和特效，不含聊天、图片或账户信息。';
  }
  const copy=button('复制方案',async()=>{
    code.select();
    try {
      await navigator.clipboard.writeText(code.value);
      note.textContent='已复制方案码。';
    } catch {
      code.focus();code.select();note.textContent='已选中，请按 Ctrl+C 复制。';
    }
  });
  const load=button('应用方案',()=>{
    const source=code.value.trim();
    try {
      if (source.length>3000 || !source.startsWith(prefix)) throw new Error('scheme');
      const next=read(source.slice(prefix.length));
      if (!Object.keys(next).length || Object.hasOwn(next,'lightweight')) throw new Error('scheme');
      if (Object.hasOwn(overrides,'lightweight')) next.lightweight=overrides.lightweight;
      overrides=next;
    } catch {
      note.textContent='方案码无效，已保留原设置。请粘贴完整的 shittim-v1 方案。';
      return;
    }
    persist();applySettings();syncCode();note.textContent='已应用到此窗口。';
  },'primary');
  const actions=el('div','actions');
  actions.append(copy,load);
  share.append(el('h3','','什亭之匣方案码'),code,actions,note,
    el('p','note',prism?'Alt + Shift + S 随时开关面板。恢复默认会清除本机保存的个性化选择。':'这里的更改仅在预览中生效。要在 Codex 使用，请按 Alt + Shift + S 打开自定义面板。'));

  const previewButton=!prism && document.getElementById('customize');
  const dock=document.getElementById('codex-prism-dock-host');
  const rail=dock?.shadowRoot?.querySelector('.dock-rail');
  const entry=button('什亭',()=>toggle(host.hidden),'rail-btn');
  entry.title='什亭之匣 · Alt + Shift + S';
  entry.setAttribute('aria-keyshortcuts','Alt+Shift+S');
  entry.setAttribute('data-shittim-no-fx','');
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('viewBox','0 0 24 24');
  icon.setAttribute('width','20');icon.setAttribute('height','20');
  const path=document.createElementNS(icon.namespaceURI,'path');
  path.setAttribute('d','M3 7h4m5 0h9M3 17h10m5 0h3M12 7a2.5 2.5 0 1 0-5 0a2.5 2.5 0 1 0 5 0M18 17a2.5 2.5 0 1 0-5 0a2.5 2.5 0 1 0 5 0');
  path.setAttribute('fill','none'); path.setAttribute('stroke','currentColor');
  path.setAttribute('stroke-width','1.7');icon.append(path);
  entry.replaceChildren(icon,el('span','','什亭'));
  function addEntry(){
    const group=rail?.querySelector('.rail-top-group');
    if (group && themeActive && !entry.isConnected) group.append(entry);
    if (!themeActive) entry.remove();
  }
  const railObserver=new MutationObserver(addEntry);
  if (rail) railObserver.observe(rail,{childList:true});
  function toggle(open) {
    if (open === !host.hidden || (open && prism && !themeActive)) return;
    if (previewButton) previewButton.setAttribute('aria-expanded',String(open));
    if (open) {
      if(dock?.dataset.dockOpen==='1') dock.shadowRoot.querySelector('.trigger')?.click();
      previous=document.activeElement;
      host.hidden=false;
      host.showPopover?.();
      applySettings();
      selectTab(tabIndex);
      closeButton.focus({preventScroll:true});
    } else {
      const restore=document.activeElement===host;
      if(host.matches(':popover-open')) host.hidePopover();
      host.hidden=true;
      if (restore && previous?.isConnected) previous.focus({preventScroll:true});
    }
  }
  if (previewButton) {
    listen(previewButton,'click',()=>toggle(host.hidden));
    listen(document.getElementById('fx'),'click',()=>set('enabled',!current.enabled));
    listen(document.getElementById('guide'),'click',()=>toggle(false));
  }
  listen(window,'keydown',e=>{
    if(e.isComposing || e.defaultPrevented) return;
    const shortcut=e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code==='KeyS';
    if (shortcut && (!prism || themeActive) && !document.querySelector('dialog:modal')) {
      if(!e.repeat) toggle(host.hidden);
    } else if (e.key==='Escape' && !host.hidden && document.activeElement===host) toggle(false);
    else return;
    e.preventDefault(); e.stopPropagation();
  },{capture:true});

  function persist() {
    try {
      if(Object.keys(overrides).length) localStorage.setItem(storageKey,JSON.stringify(overrides));
      else localStorage.removeItem(storageKey);
      saved=true;
    } catch { saved=false; }
  }
  function set(name,value) {
    Object.assign(overrides,validate({[name]:value}));
    // A local edit only adds overrides. Host changes and resets re-read inherited CSS.
    persist(); renderSettings({...current,...overrides});
    if(!share.hidden) syncCode();
  }
  const variant=()=>flags.codexPrismTheme==='light'?'light':'dark';
  let layer;
  // Prism can update the root and wallpaper together. Read defaults once per batch.
  const observer=new MutationObserver(applySettings);
  function applySettings() {
    const next=document.getElementById('codex-prism-wallpaper-layer');
    if (layer!==next) {
      observer.disconnect();layer=next;
      observer.observe(html,{attributes:true,attributeFilter:[
        'data-codex-prism-theme','data-codex-prism-wallpaper','data-codex-prism-enabled','data-codex-prism-motion',
        'data-reduced-motion','data-codex-prism-reduce-codex-motion','data-codex-prism-perf-mode'
      ]});
      if (layer) observer.observe(layer,{childList:true,subtree:true,attributes:true,attributeFilter:['data-source']});
    }
    themeActive=flags.codexPrismEnabled==='1' && flags.codexPrismWallpaper==='1' &&
      wallpapers.has(layer?.querySelector('img.cp-wp-media')?.dataset.source);
    addEntry();
    if (prism && !themeActive) toggle(false);
    const css=getComputedStyle(html);
    const prop=k=>css.getPropertyValue(k).trim();
    const base=prop('--sh-base-palette');
    const numeric=(k,def,scale=1)=>{
      const v=parseFloat(prop(k));
      return Number.isFinite(v) ? Math.round(v*scale) : def;
    };
    const defaults={...baseline,
      palette:Object.hasOwn(titles,base)?base:'auto',
      blur:numeric('--sh-blur',16),
      panel:Math.min(100,Math.max(30,numeric('--codex-prism-panel-alpha',88,100))),
      bubble:Math.min(100,Math.max(30,numeric('--codex-prism-bubble-alpha',88,100))),
      wall:Math.min(18,Math.max(0,numeric('--codex-prism-blur',0)))
    };
    renderSettings({...defaults,...overrides});
  }
  function renderSettings(s) {
    const prev=current;
    const ownOpacity=Object.hasOwn(overrides,'sideOpacity'), ownBlur=Object.hasOwn(overrides,'sideBlur');
    const density = s.sidebar==='clear' ? .68 : s.sidebar==='mist' ? .82 : 1;
    if (!ownOpacity) s.sideOpacity=Math.max(30,Math.round(s.panel*density));
    if (!ownBlur) s.sideBlur=s.sidebar==='clear' ? 0 : s.blur;
    current=s;
    const mode=variant();
    const colors=colorsFor(s.palette,mode);
    const minimal=flags.codexPrismPerfMode==='performance' || flags.codexPrismReduceCodexMotion==='1';
    const enabled=themeActive || !prism;
    const soften=themeActive && Object.hasOwn(overrides,'wall') && !minimal;
    const vars={...colors, '--sh-live-blur':s.blur+'px', '--sh-filter':s.blur?'var(--sh-pane-filter)':'none',
      '--sh-grid-alpha':s.grid+'%', '--sh-wall':s.wall+'px', '--sh-wall-filter':s.wall?'blur('+s.wall+'px)':'none'};
    if (Object.hasOwn(overrides,'panel')) vars['--sh-live-panel']=s.panel+'%';
    if (ownOpacity || s.sidebar!=='focus') vars['--sh-live-side-opacity']=s.sideOpacity+'%';
    if (ownBlur || s.sidebar==='clear') vars['--sh-live-side-blur']=s.sideBlur+'px';
    vars['--sh-side-accent']=s.sideAccent+'%';
    if (Object.hasOwn(overrides,'bubble')) vars['--sh-live-bubble']=s.bubble+'%';
    if (Object.hasOwn(overrides,'veil')) vars['--sh-veil']=s.veil+'%';
    const rules=enabled ? '@media (forced-colors: none) {html[data-shittim-live] {\n' +
      Object.entries(vars).map(([k,v])=>k+':'+v+'!important;').join('\n')+'}}' : '';
    if (live.textContent!==rules) live.textContent=rules;
    html.toggleAttribute('data-shittim-live',enabled);
    html.toggleAttribute('data-shittim-soften',soften);
    html.toggleAttribute('data-shittim-clear',themeActive && !s.blur);
    html.toggleAttribute('data-shittim-side-clear',enabled && !s.sideBlur);
    if (!enabled) delete flags.shittimSidebar;
    else if (flags.shittimSidebar!==s.sidebar) flags.shittimSidebar=s.sidebar;
    const state=s.enabled?'on':'off';
    if (!enabled) delete flags.shittimFx;
    else if (flags.shittimFx!==state) flags.shittimFx=state;
    const effective={...s,color:s.syncColor?colors['--sh-fx']:s.color};
    onEffects(effective);
    if (!prism && (prev?.palette!==s.palette || prev?.enabled!==s.enabled || prev?.sidebar!==s.sidebar)) {
      document.dispatchEvent(new CustomEvent('shittim-settings',{detail:{palette:s.palette,sidebar:s.sidebar}}));
    }
    if (host.dataset.variant!==mode) host.dataset.variant=mode;
    binds.forEach(fn=>fn(effective));
    const follow=s.sidebar==='focus'?'「外观」':'布局预设';
    setText(linkStatus,ownOpacity ? (ownBlur?'两项均已独立调节':'仅毛玻璃跟随'+follow)
      : (ownBlur?'仅不透明度跟随'+follow:'两项均跟随'+follow));
    relink.toggleAttribute('disabled',!ownOpacity && !ownBlur);
    const paused=quiet.matches || flags.reducedMotion==='true' || flags.codexPrismReduceCodexMotion==='1' ||
      ['off','reduced'].includes(flags.codexPrismMotion);
    const warning=!themeActive?'开启主题壁纸后可试用':paused?'已按动效设置暂停':!s.enabled?'光效已暂停':
      !s.click && s.trail==='off'?'点击和拖尾均已关闭':'';
    setText(testPad,warning || (s.trail==='always'?'移动鼠标试试光尾':s.trail==='off'?'在这里单击试试':'在这里单击或按住划动'));
    setText(status,!saved?'仅本次生效':(opaque.matches || minimal)?'已按系统或性能设置简化玻璃':prism?'设置已自动保存':'仅在预览中生效');
  }
  listen(quiet,'change',applySettings);
  listen(opaque,'change',applySettings);
  listen(window,'storage',e=>{
    if(e.key!==storageKey) return;
    try { overrides=read(e.newValue); } catch { return; }
    applySettings();
  });
  signal.addEventListener('abort',()=>{
    railObserver.disconnect();observer.disconnect();
    entry.remove();host.remove();live.remove();
    for (const key of ['shittimLive','shittimClear','shittimSoften','shittimFx','shittimSidebar','shittimSideClear']) delete flags[key];
  },{once:true});
  selectTab(0);
  applySettings();
}
