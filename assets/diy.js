/* ============================================================
   圣诞树 DIY 共享模块（自玩版）
   - 邀请码门禁（6 位，本地校验）
   - 配置存 sessionStorage，不生成分享链接、不写 URL hash
   - 面板在树页面内使用；首页仅负责输码并进入
   - 底部打赏入口（仅首页）
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 邀请码：与 codes.html 共用同一套算法 ---------- */
  var SALT = 'xmas-diy-2026-gjy';
  var CODE_MAX_INDEX = 1000;
  function fnv(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function codeForIndex(i) {
    return String(fnv(SALT + ':' + i) % 1000000).padStart(6, '0');
  }
  function validCode(c) {
    if (!/^\d{6}$/.test(c)) return 0;
    for (var i = 1; i <= CODE_MAX_INDEX; i++) {
      if (codeForIndex(i) === c) return i;
    }
    return 0;
  }

  /* ---------- 配置存储（本机会话，不进网址） ---------- */
  var CFG_KEY = 'diy_config_v1';
  var UNLOCK_KEY = 'diy_unlock';
  var FAIL_KEY = 'diy_fail';

  function isMobile() {
    var ua = navigator.userAgent || '';
    return /Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(ua) ||
      Math.min(window.innerWidth, window.innerHeight) < 620;
  }
  var M = isMobile();
  var BASELINES = {
    gold:     { particles: M ? 20000 : 42000, treeHeight: 23, treeRadius: 9.2, snow: 480,  snowSpeed: 0.9, cameraZ: 52, bloom: 0.72, exposure: 1.06, dpr: M ? 1.6 : 2 },
    dream:    { particles: M ? 20000 : 42000, treeHeight: 23, treeRadius: 9.2, snow: 480,  snowSpeed: 0.9, cameraZ: 52, bloom: 0.62, exposure: 1.03, dpr: M ? 1.6 : 2 },
    classic:  { particles: 1800, treeHeight: 24, treeRadius: 8.5, snow: 1500, snowSpeed: 3.5, cameraZ: 50, bloom: 0.45, exposure: 2.2,  dpr: 2 },
    ice:      { particles: 1800, treeHeight: 24, treeRadius: 8.5, snow: 2600, snowSpeed: 5.0, cameraZ: 50, bloom: 0.45, exposure: 1.5,  dpr: 2 }
  };
  var THEME_FILES = {
    gold: 'dream-gold.html', dream: 'dream.html', classic: 'classic.html', ice: 'ice.html'
  };
  // 各主题未自定义时的原生配色（取色器初始显示）
  var THEME_NATIVE = {
    gold:    { tree: '#c98f2c', ornament: '#c4182a', light: '#ffc247' },
    dream:   { tree: '#62d996', ornament: '#d2bbff', light: '#ffd08a' },
    classic: { tree: '#03180a', ornament: '#990000', light: '#ffd966' },
    ice:     { tree: '#6fbfe8', ornament: '#1f5f9e', light: '#a8e4ff' }
  };
  // 各主题是否有独立的“挂饰数量 / 大小”调节（粒子混合树没有独立彩球数量）
  var THEME_CAP = {
    gold:    { count: true,  size: true  },
    dream:   { count: false, size: false },
    classic: { count: false, size: true  },
    ice:     { count: false, size: true  }
  };
  var THEME_LABEL = { gold: '鎏金', dream: '星夜', classic: '经典', ice: '冰雪' };
  function currentTheme() {
    var f = (location.pathname.split('/').pop() || 'dream-gold.html').toLowerCase();
    if (f.indexOf('dream-gold') === 0) return 'gold';
    if (f.indexOf('dream') === 0) return 'dream';
    if (f.indexOf('classic') === 0) return 'classic';
    if (f.indexOf('ice') === 0) return 'ice';
    return 'gold';
  }
  function isThemePage() {
    return /(dream-gold|dream|classic|ice)\.html/i.test(location.pathname);
  }
  function freshCfg(theme) {
    var b = BASELINES[theme] || BASELINES.gold;
    return {
      v: 1, perf: 'auto', theme: theme,
      particles: b.particles, treeHeight: b.treeHeight, treeRadius: b.treeRadius,
      snow: b.snow, snowSpeed: b.snowSpeed, cameraZ: b.cameraZ,
      bloom: b.bloom, exposure: b.exposure, dpr: b.dpr,
      greeting: 'Merry Christmas', photos: [],
      colorsOn: false,
      treeColor: '#c98f2c', ornamentColor: '#c4182a', lightColor: '#ffc247',
      treeOn: false, ornamentOn: false, lightOn: false,
      ornamentCount: 0, ornamentSize: 1,
      treeShape: 'fir', ornamentKind: 'ball'
    };
  }
  function readSaved() {
    try { return JSON.parse(sessionStorage.getItem(CFG_KEY) || 'null'); }
    catch (e) { return null; }
  }
  function saveCfg(c) {
    try { sessionStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) {}
  }

  var theme = currentTheme();
  var cfg = freshCfg(theme);
  var saved = readSaved();
  if (saved && typeof saved === 'object') {
    Object.keys(saved).forEach(function (k) { cfg[k] = saved[k]; });
    if (!THEME_FILES[cfg.theme]) cfg.theme = theme;
  }

  function applyPerfPreset(c) {
    var b = BASELINES[c.theme] || BASELINES.gold;
    if (c.perf === 'smooth') {
      c.particles = Math.round(b.particles * 0.6);
      c.snow = Math.round(b.snow * 0.6);
      c.bloom = Math.round(b.bloom * 0.7 * 100) / 100;
      c.exposure = b.exposure; c.dpr = 1.25;
    } else if (c.perf === 'ultra') {
      c.particles = Math.round(b.particles * 0.4);
      c.snow = Math.round(b.snow * 0.35);
      c.bloom = 0; c.exposure = Math.min(b.exposure, 1.0); c.dpr = 1.0;
    } else {
      c.particles = b.particles; c.snow = b.snow; c.bloom = b.bloom;
      c.exposure = b.exposure; c.dpr = b.dpr;
    }
  }
  if (saved) applyPerfPreset(cfg);

  // 只有存在已保存配置时才覆盖页面原生参数
  if (saved) {
    window.__DIY_CONFIG__ = cfg;
    window.__DIY_PHOTOS__ = Array.isArray(cfg.photos) ? cfg.photos : [];
    window.__BLOOM__ = cfg.bloom;
    window.__EXPOSURE__ = cfg.exposure;
    if (cfg.perf !== 'auto') {
      window.__DPR_CAP__ = cfg.dpr;
      try {
        Object.defineProperty(window, 'devicePixelRatio', {
          configurable: true, get: function () { return cfg.dpr; }
        });
      } catch (e) {}
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var gi = document.getElementById('greeting-input');
    if (gi && cfg.greeting) gi.value = cfg.greeting;
  });

  /* ---------- 邀请码门禁 ---------- */
  function locked() { return (parseInt(sessionStorage.getItem(FAIL_KEY) || '0', 10) >= 5); }
  function unlocked() { return sessionStorage.getItem(UNLOCK_KEY) === '1'; }
  function tryCode(code) {
    if (locked()) return { ok: false, msg: '错误次数过多，本次已锁定，请关闭页面重开或联系作者' };
    if (validCode(code) > 0) {
      sessionStorage.setItem(UNLOCK_KEY, '1');
      sessionStorage.removeItem(FAIL_KEY);
      return { ok: true };
    }
    var fails = parseInt(sessionStorage.getItem(FAIL_KEY) || '0', 10) + 1;
    sessionStorage.setItem(FAIL_KEY, String(fails));
    if (fails >= 5) return { ok: false, msg: '错误次数过多，本次已锁定' };
    return { ok: false, msg: '邀请码不正确，还可尝试 ' + (5 - fails) + ' 次' };
  }

  /* ---------- 小工具 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('#diy-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function compressImage(file, maxSide) {
    return new Promise(function (resolve) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          var w = Math.round(img.width * scale), h = Math.round(img.height * scale);
          var cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = function () { resolve(null); };
        img.src = fr.result;
      };
      fr.onerror = function () { resolve(null); };
      fr.readAsDataURL(file);
    });
  }

  /* ---------- 打赏（仅首页） ---------- */
  function buildDonate() {
    if ($('#donate-fab')) return;
    var fab = el('div', '', '☕ 请喝杯奶茶');
    fab.id = 'donate-fab';
    var mask = el('div', 'diy-mask');
    var card = el('div', 'diy-sheet donate-card');
    card.innerHTML =
      '<h3>喜欢这棵树吗 🎄</h3>' +
      '<p>如果它给你带来了一点快乐，可以请作者喝杯奶茶～<br>扫码后在微信里完成付款即可</p>' +
      '<div class="qr"><img src="assets/donate-wechat.jpg" alt="微信收款码"></div>' +
      '<p>付款在微信内完成，本页面不会收集任何信息。</p>';
    var close = el('button', 'diy-ghost donate-close', '关闭');
    card.appendChild(close);
    mask.appendChild(card);
    document.body.appendChild(mask);
    fab.addEventListener('click', function () { mask.classList.add('open'); card.classList.add('open'); });
    mask.addEventListener('click', function (e) {
      if (e.target === mask) { mask.classList.remove('open'); card.classList.remove('open'); }
    });
    close.addEventListener('click', function () { mask.classList.remove('open'); card.classList.remove('open'); });
    document.body.appendChild(fab);
  }

  /* ---------- 邀请码输入弹窗 ---------- */
  function openGate(onSuccess) {
    if (locked()) { toast('错误次数过多，请关闭页面重开或联系作者'); return; }
    var mask = $('#diy-gate-mask');
    if (!mask) {
      mask = el('div', 'diy-mask');
      mask.id = 'diy-gate-mask';
      var card = el('div', 'diy-sheet gate-card');
      card.innerHTML =
        '<h3>输入邀请码</h3>' +
        '<div class="sub">定制功能仅对受邀的朋友开放。请输入作者单独发给你的 6 位数字码。</div>' +
        '<input id="diy-code-input" class="diy-code" inputmode="numeric" maxlength="6" placeholder="6 位邀请码" autocomplete="off">' +
        '<div class="diy-gate-err" id="diy-code-err"></div>' +
        '<div class="diy-actions">' +
        '<button class="diy-primary" id="diy-code-ok">解锁并进入</button>' +
        '<button class="diy-ghost" id="diy-code-cancel">取消</button>' +
        '</div>';
      mask.appendChild(card);
      document.body.appendChild(mask);
      var input = $('#diy-code-input', card);
      var err = $('#diy-code-err', card);
      function close() { mask.classList.remove('open'); card.classList.remove('open'); }
      function submit() {
        var code = (input.value || '').replace(/\D/g, '');
        if (code.length !== 6) { err.textContent = '请输入完整的 6 位数字码'; return; }
        var res = tryCode(code);
        if (res.ok) {
          close();
          toast('已解锁，正在进入…');
          if (typeof onSuccess === 'function') onSuccess();
        } else {
          err.textContent = res.msg;
          input.classList.add('shake');
          setTimeout(function () { input.classList.remove('shake'); }, 400);
        }
      }
      $('#diy-code-ok', card).addEventListener('click', submit);
      $('#diy-code-cancel', card).addEventListener('click', close);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
      mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
    }
    var input2 = $('#diy-code-input');
    var err2 = $('#diy-code-err');
    input2.value = ''; err2.textContent = '';
    mask.classList.add('open');
    $('.diy-sheet', mask).classList.add('open');
    setTimeout(function () { input2.focus(); }, 300);
  }

  /* ---------- DIY 面板（树页面内） ---------- */
  var sliderRefs = {};
  function rangeRow(parent, label, key, min, max, step, fmt) {
    var row = el('div', 'diy-row');
    var lab = el('label', '', label);
    var val = el('span', 'val', fmt(cfg[key]));
    var input = document.createElement('input');
    input.type = 'range'; input.min = min; input.max = max; input.step = step;
    input.value = cfg[key];
    input.addEventListener('input', function () {
      cfg[key] = parseFloat(input.value);
      val.textContent = fmt(cfg[key]);
    });
    row.appendChild(lab); row.appendChild(input); row.appendChild(val);
    parent.appendChild(row);
    sliderRefs[key] = { input: input, val: val, fmt: fmt };
    return input;
  }
  function refreshSliders() {
    Object.keys(sliderRefs).forEach(function (k) {
      var r = sliderRefs[k];
      r.input.value = cfg[k];
      r.val.textContent = r.fmt(cfg[k]);
    });
  }
  function normalizeHex(v) {
    if (v == null) return null;
    var s = String(v).trim().replace(/^#/, '').toLowerCase();
    if (/^[0-9a-f]{3}$/.test(s)) {
      s = s.split('').map(function (c) { return c + c; }).join('');
    }
    return /^[0-9a-f]{6}$/.test(s) ? '#' + s : null;
  }
  function colorRow(parent, label, key, fallback) {
    var onKey = key.replace('Color', 'On');
    var row = el('div', 'diy-row');
    var lab = el('label', '', label);
    var wrap = el('div', 'diy-color-wrap');
    var input = document.createElement('input');
    input.type = 'color';
    input.className = 'diy-color';
    var hex = document.createElement('input');
    hex.type = 'text';
    hex.className = 'diy-hex';
    hex.maxLength = 7;
    hex.spellcheck = false;
    hex.placeholder = '#RRGGBB';
    var active = cfg.colorsOn || cfg[onKey];
    var cur = normalizeHex((active && cfg[key]) ? cfg[key] : (fallback || '#ff0000')) || (fallback || '#ff0000');
    input.value = cur; hex.value = cur;
    function apply(val) { cfg[key] = val; cfg[onKey] = true; cfg.colorsOn = true; }
    input.addEventListener('input', function () {
      apply(input.value);
      hex.value = input.value;
      hex.classList.remove('bad');
    });
    hex.addEventListener('input', function () {
      var n = normalizeHex(hex.value);
      if (n) { input.value = n; apply(n); hex.classList.remove('bad'); }
      else { hex.classList.add('bad'); }
    });
    wrap.appendChild(input); wrap.appendChild(hex);
    row.appendChild(lab); row.appendChild(wrap);
    parent.appendChild(row);
    return input;
  }
  function segRow(parent, label, options, key, onChange) {
    var wrap = el('div', 'diy-row');
    var lab = el('label', '', label);
    var seg = el('div', 'diy-seg');
    options.forEach(function (o) {
      var b = el('button', cfg[key] === o.v ? 'on' : '', o.t);
      b.addEventListener('click', function () {
        cfg[key] = o.v;
        seg.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        if (typeof onChange === 'function') onChange(o.v);
      });
      seg.appendChild(b);
    });
    wrap.appendChild(lab); wrap.appendChild(seg);
    parent.appendChild(wrap);
    return seg;
  }

  var panelBuilt = false;
  var openPanel = null;
  function buildPanel() {
    if (panelBuilt) return openPanel;
    panelBuilt = true;
    var mask = el('div', 'diy-mask');
    var sheet = el('div', 'diy-sheet');
    sheet.innerHTML =
      '<h3>定制你的圣诞树</h3>' +
      '<div class="sub">调好后点「应用并生效」，会在当前这棵树上刷新；主题可直接切换。</div>';

    var gPerf = el('div', 'diy-group');
    gPerf.innerHTML = '<div class="gt">⚡ 性能模式（手机卡顿先选流畅）</div>';
    segRow(gPerf, '档位', [
      { v: 'auto', t: '自动' }, { v: 'smooth', t: '流畅' }, { v: 'ultra', t: '极致省电' }
    ], 'perf', function () { applyPerfPreset(cfg); refreshSliders(); });
    sheet.appendChild(gPerf);

    var gShape = el('div', 'diy-group');
    gShape.innerHTML = '<div class="gt">🌲 树的形态</div>';
    rangeRow(gShape, '粒子数量', 'particles', 1000, 42000, 500, function (v) { return (v / 1000).toFixed(1) + 'k'; });
    rangeRow(gShape, '树高', 'treeHeight', 18, 28, 0.5, function (v) { return v.toFixed(1); });
    rangeRow(gShape, '胖瘦', 'treeRadius', 7, 11, 0.2, function (v) { return v.toFixed(1); });
    rangeRow(gShape, '雪花数量', 'snow', 0, 3000, 50, function (v) { return String(v); });
    rangeRow(gShape, '雪花速度', 'snowSpeed', 0.2, 6, 0.1, function (v) { return v.toFixed(1); });
    segRow(gShape, '树形状', [
      { v: 'fir', t: '冷杉' }, { v: 'round', t: '圆润' },
      { v: 'wide', t: '扁宽' }, { v: 'spiral', t: '螺旋' }
    ], 'treeShape', function () { saveCfg(cfg); });
    sheet.appendChild(gShape);

    var gAtmo = el('div', 'diy-group');
    gAtmo.innerHTML = '<div class="gt">✨ 氛围与光效</div>';
    rangeRow(gAtmo, '发光强度', 'bloom', 0, 1.5, 0.05, function (v) { return v.toFixed(2); });
    rangeRow(gAtmo, '整体亮度', 'exposure', 0.7, 2.5, 0.02, function (v) { return v.toFixed(2); });
    segRow(gAtmo, '主题', [
      { v: 'gold', t: '鎏金' }, { v: 'dream', t: '星夜' },
      { v: 'classic', t: '经典' }, { v: 'ice', t: '冰雪' }
    ], 'theme', function (t) {
      cfg.theme = t;
      saveCfg(cfg);
      location.href = THEME_FILES[t]; // 干净网址，不带任何参数
    });
    sheet.appendChild(gAtmo);

    var native = THEME_NATIVE[cfg.theme] || THEME_NATIVE.gold;
    var cap = THEME_CAP[cfg.theme] || THEME_CAP.gold;
    var ornamentLabel = cfg.theme === 'dream' ? '点缀颜色' : '挂饰颜色';
    var gColor = el('div', 'diy-group');
    gColor.innerHTML = '<div class="gt">🎨 自由配色（' + (THEME_LABEL[cfg.theme] || '当前主题') + '）</div>';
    colorRow(gColor, '树身颜色', 'treeColor', native.tree);
    colorRow(gColor, ornamentLabel, 'ornamentColor', native.ornament);
    colorRow(gColor, '灯光颜色', 'lightColor', native.light);
    segRow(gColor, '挂件类型', [
      { v: 'ball', t: '圆球' }, { v: 'star', t: '五角星' },
      { v: 'gift', t: '礼物盒' }, { v: 'bell', t: '铃铛' }
    ], 'ornamentKind', function () { saveCfg(cfg); });
    if (cap.count) {
      rangeRow(gColor, '挂饰数量', 'ornamentCount', 0, 140, 2, function (v) { return v === 0 ? '自动' : String(v); });
    }
    if (cap.size) {
      rangeRow(gColor, '挂饰大小', 'ornamentSize', 0.5, 1.8, 0.05, function (v) { return v.toFixed(2) + '×'; });
    }
    sheet.appendChild(gColor);

    var gText = el('div', 'diy-group');
    gText.innerHTML = '<div class="gt">💌 祝福语</div>';
    var grow = el('div', 'diy-row');
    var glab = el('label', '', '文字');
    var gin = document.createElement('input');
    gin.type = 'text'; gin.maxLength = 40; gin.value = cfg.greeting || '';
    gin.addEventListener('input', function () { cfg.greeting = gin.value; });
    grow.appendChild(glab); grow.appendChild(gin);
    gText.appendChild(grow);
    sheet.appendChild(gText);

    var gPhoto = el('div', 'diy-group');
    gPhoto.innerHTML = '<div class="gt">📷 照片挂饰（最多 4 张，自动压缩）</div>';
    var photoBox = el('div', 'diy-photos');
    function renderPhotos() {
      photoBox.innerHTML = '';
      cfg.photos.forEach(function (src, idx) {
        var d = el('div', 'diy-photo');
        var im = document.createElement('img'); im.src = src;
        var x = el('button', 'x', '×');
        x.addEventListener('click', function () { cfg.photos.splice(idx, 1); renderPhotos(); });
        d.appendChild(im); d.appendChild(x); photoBox.appendChild(d);
      });
      if (cfg.photos.length < 4) {
        var add = el('button', 'diy-addphoto', '+');
        add.type = 'button';
        add.addEventListener('click', function () { fileInput.click(); });
        photoBox.appendChild(add);
      }
    }
    var fileInput = document.createElement('input');
    fileInput.type = 'file'; fileInput.accept = 'image/*'; fileInput.multiple = true;
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', async function () {
      var files = Array.prototype.slice.call(fileInput.files || []);
      for (var i = 0; i < files.length && cfg.photos.length < 4; i++) {
        var data = await compressImage(files[i], 480);
        if (data) cfg.photos.push(data);
      }
      fileInput.value = '';
      renderPhotos();
    });
    gPhoto.appendChild(photoBox);
    gPhoto.appendChild(fileInput);
    gPhoto.appendChild(el('div', 'diy-note', '照片会保存在本机浏览器；音乐因体积过大暂不支持。'));
    sheet.appendChild(gPhoto);
    renderPhotos();

    var actions = el('div', 'diy-actions');
    var apply = el('button', 'diy-primary', '应用并生效');
    var reset = el('button', 'diy-ghost', '恢复默认');
    actions.appendChild(apply); actions.appendChild(reset);
    sheet.appendChild(actions);
    sheet.appendChild(el('div', 'diy-note', '粒子、树高、照片等改动会在当前树上快速刷新；主题切换会进入对应页面。'));

    var close = el('button', 'diy-ghost diy-close', '关闭');
    close.style.marginTop = '10px';
    sheet.appendChild(close);

    mask.appendChild(sheet);
    document.body.appendChild(mask);

    function open() { mask.classList.add('open'); sheet.classList.add('open'); }
    function shut() { mask.classList.remove('open'); sheet.classList.remove('open'); }
    close.addEventListener('click', shut);
    mask.addEventListener('click', function (e) { if (e.target === mask) shut(); });

    apply.addEventListener('click', function () {
      saveCfg(cfg);
      toast('正在应用…');
      setTimeout(function () { location.reload(); }, 450);
    });
    reset.addEventListener('click', function () {
      try { sessionStorage.removeItem(CFG_KEY); } catch (e) {}
      toast('已恢复默认，正在刷新…');
      setTimeout(function () { location.reload(); }, 400);
    });

    return open;
  }

  /* ---------- 启动 ---------- */
  function init() {
    if (!$('#diy-toast')) {
      var t = el('div', 'diy-toast');
      t.id = 'diy-toast';
      document.body.appendChild(t);
    }

    if (!isThemePage()) {
      // 首页：打赏 + 输码入口；输码成功后直接进鎏金
      buildDonate();
      var fab0 = el('div', '', '🎨 定制我的树');
      fab0.id = 'diy-fab';
      fab0.classList.add('show');
      fab0.addEventListener('click', function () {
        if (unlocked()) {
          toast('已解锁，选一棵树进入即可定制');
        } else {
          openGate(function () { toast('解锁成功，选一棵树进入即可定制'); });
        }
      });
      document.body.appendChild(fab0);
      return;
    }

    // 树页面：仅解锁后显示定制按钮
    if (!unlocked()) return;
    var fab = el('div', '', '🎨 定制我的树');
    fab.id = 'diy-fab';
    fab.classList.add('show');
    fab.addEventListener('click', function () {
      if (!openPanel) openPanel = buildPanel();
      openPanel();
    });
    document.body.appendChild(fab);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else init();
})();
