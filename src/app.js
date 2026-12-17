(function () {
  'use strict';
  var Q = window.Qimen;
  var DAY = 86400000;
  var STORE_KEY = 'qimen_mingpan_v1';
  var CITIES = [
    ['', '不使用（按北京时间）'],
    ['116.40', '北京 (116.40°E)'], ['121.47', '上海 (121.47°E)'], ['113.26', '广州 (113.26°E)'],
    ['114.06', '深圳 (114.06°E)'], ['104.07', '成都 (104.07°E)'], ['120.15', '杭州 (120.15°E)'],
    ['118.80', '南京 (118.80°E)'], ['114.30', '武汉 (114.30°E)'], ['108.94', '西安 (108.94°E)'],
    ['106.55', '重庆 (106.55°E)'], ['117.20', '天津 (117.20°E)'], ['120.58', '苏州 (120.58°E)'],
    ['112.94', '长沙 (112.94°E)'], ['113.62', '郑州 (113.62°E)'], ['120.38', '青岛 (120.38°E)'],
    ['123.43', '沈阳 (123.43°E)'], ['126.53', '哈尔滨 (126.53°E)'], ['102.83', '昆明 (102.83°E)'],
    ['119.30', '福州 (119.30°E)'], ['118.09', '厦门 (118.09°E)'], ['87.62', '乌鲁木齐 (87.62°E)'],
    ['91.11', '拉萨 (91.11°E)'], ['114.17', '香港 (114.17°E)'], ['121.56', '台北 (121.56°E)'],
    ['103.82', '新加坡 (103.82°E)'], ['139.69', '东京 (139.69°E)']
  ];
  var S = {
    tab: 'today', ms: Math.floor(Date.now() / 60000) * 60000, layer: 'all', palace: null,
    calY: 0, calM: 0,
    bDate: '1990-06-01', bTime: '12:00', bLon: '', bGender: 'M', vDate: '',
    zwYear: 0, zwPalace: null,
    profiles: [], activeProfile: '', profName: '',
    meiMode: 'num', meiUp: 3, meiLow: 5,
    method: 'chaibu', chaoLimit: 9, yuanShichen: 60
  };
  var WD = ['日', '一', '二', '三', '四', '五', '六'];
  var CLS = { '大吉': 'c-g2', '小吉': 'c-g1', '吉': 'c-g1', '平': 'c-m', '小凶': 'c-b1', '凶': 'c-b2', '大凶': 'c-b2' };
  var WXCOL = { '木': '#8fbf7f', '火': '#d9482f', '土': '#c9a25a', '金': '#e8e1cf', '水': '#6aa9d8' };
  var POS = { 4: [0, 0], 9: [1, 0], 2: [2, 0], 3: [0, 1], 5: [1, 1], 7: [2, 1], 8: [0, 2], 1: [1, 2], 6: [2, 2] };
  var LAYER = [['all', '全部'], ['earth', '地盘'], ['heaven', '天盘'], ['door', '八门'], ['deity', '八神']];
  var LAYER_CAP = {
    all: '全部层级同时显示。点任一宫，可查看它的星、门、神与吉凶依据。',
    earth: '地盘：三奇六仪，固定在九宫不动。',
    heaven: '天盘：九星随值符星转动，每宫带着天盘干。',
    door: '八门：值使门从旬首宫起，按时辰数走宫位。',
    deity: '八神：值符神随值符星转动，阳遁顺布、阴遁逆布。'
  };
  var app = document.getElementById('app');
  var toastTimer = null;

  /* ───── 工具 ───── */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function bj(ms) { return Q.beijingParts(ms); }
  function dayOf(ms) { var b = bj(ms); return b.y + '-' + pad(b.mo) + '-' + pad(b.d); }
  function hmOf(ms) { var b = bj(ms); return pad(b.h) + ':' + pad(b.mi); }
  function toMs(d, t) {
    var a = d.split('-').map(Number), h = t.split(':').map(Number);
    return Q.utcFromBeijing(a[0], a[1], a[2], h[0], h[1], 0);
  }
  function okDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var y = +s.slice(0, 4);
    return y >= 1900 && y <= 2100 && !isNaN(new Date(s).getTime());
  }
  function okTime(s) { return /^\d{2}:\d{2}$/.test(s); }
  function vOf(pct) { return Q.verdictOf(pct); }
  function cls(label) { return CLS[label] || 'c-m'; }
  function PN(p) { return Q.PALACE_NAME[p]; }
  function nowMin() { return Math.floor(Date.now() / 60000) * 60000; }
  function tagClass(c) { return c === 'good' ? 'g' : c === 'bad' ? 'b' : ''; }
  function vColor(c) { return c === 'good' ? 'var(--good-text)' : c === 'bad' ? 'var(--bad-text)' : 'var(--muted)'; }

  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }
  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(okMsg || '已复制到剪贴板'); }, function () { fallbackCopy(text, okMsg); });
    } else {
      fallbackCopy(text, okMsg);
    }
  }
  function fallbackCopy(text, okMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(okMsg || '已复制到剪贴板');
    } catch (e) {
      showToast('复制失败，请手动复制');
    }
  }

  /* ───── 持久化与 URL 分享 ───── */
  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        bDate: S.bDate, bTime: S.bTime, bLon: S.bLon, bGender: S.bGender,
        method: S.method, chaoLimit: S.chaoLimit, yuanShichen: S.yuanShichen,
        profiles: S.profiles, activeProfile: S.activeProfile
      }));
    } catch (e) {}
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d.bDate && okDate(d.bDate)) S.bDate = d.bDate;
        if (d.bTime && okTime(d.bTime)) S.bTime = d.bTime;
        if (typeof d.bLon === 'string') S.bLon = d.bLon;
        if (d.bGender === 'M' || d.bGender === 'F' || d.bGender === '') S.bGender = d.bGender;
        if (d.method && Q.METHODS[d.method]) S.method = d.method;
        if (d.chaoLimit) S.chaoLimit = d.chaoLimit;
        if (d.yuanShichen) S.yuanShichen = d.yuanShichen;
        if (Array.isArray(d.profiles)) S.profiles = d.profiles.slice(0, 20);
        if (typeof d.activeProfile === 'string') S.activeProfile = d.activeProfile;
      }
    } catch (e) {}
    // URL hash 优先级高于本地存储，支持分享链接直达对应盘面
    try {
      var h = (location.hash || '').replace(/^#/, '');
      if (h) {
        var p = new URLSearchParams(h);
        var tab = p.get('tab');
        if (tab && /^(today|birth|calendar|mei|rules)$/.test(tab)) S.tab = tab;
        var m = p.get('m');
        if (m && Q.METHODS[m]) S.method = m;
        var dt = p.get('d'), tm = p.get('t');
        if (dt && okDate(dt)) S.ms = toMs(dt, tm && okTime(tm) ? tm : '12:00');
        var bd = p.get('bd'), bt = p.get('bt');
        if (bd && okDate(bd)) S.bDate = bd;
        if (bt && okTime(bt)) S.bTime = bt;
        if (p.has('bg')) { var bg = p.get('bg'); if (bg === 'M' || bg === 'F' || bg === '') S.bGender = bg; }
        if (p.has('bl')) S.bLon = p.get('bl') || '';
      }
    } catch (e) {}
    S.zwYear = bj(nowMin()).y;
  }
  function buildShareURL() {
    var p = new URLSearchParams();
    p.set('tab', S.tab);
    p.set('m', S.method);
    if (S.tab === 'birth') {
      p.set('bd', S.bDate); p.set('bt', S.bTime);
      if (S.bGender) p.set('bg', S.bGender);
      if (S.bLon !== '') p.set('bl', S.bLon);
    } else {
      p.set('d', dayOf(S.ms)); p.set('t', hmOf(S.ms));
    }
    var base = location.href.split('#')[0];
    return base + '#' + p.toString();
  }
  function formatTodaySummary(c) {
    var an = c.analysis, pl = c.plate, J = c.ju, P = c.pillars;
    var lines = [
      '【奇门命盘】' + dayOf(c.utMs) + ' ' + hmOf(c.utMs) + '（北京时间）',
      '四柱：' + P.year.gz + '年 ' + P.month.gz + '月 ' + P.day.gz + '日 ' + P.hour.gz + '时',
      '定局：' + J.methodName + ' · ' + J.termName + ' · ' + (J.yang ? '阳' : '阴') + '遁' + J.ju + '局 · ' + J.yuanName + '（符头 ' + J.futou.gz + '）',
      '值符：' + pl.zhifu.star + '落' + PN(pl.zhifu.land) + ' ｜ 值使：' + pl.zhishi.door + '门临' + PN(pl.zhishi.land),
      '综合：' + an.verdict.word + '（' + an.overall + ' 分）— ' + an.verdict.advice,
      '── 九宫盘面 ──'
    ];
    [4, 9, 2, 3, 5, 7, 8, 1, 6].forEach(function (p) {
      var pa = an.palaces[p];
      if (pa.center) { lines.push('中五宫：地盘' + pa.earthStem + '（寄坤二）'); return; }
      var tags = [];
      if (pa.isZhifu) tags.push('值符');
      if (pa.isZhishi) tags.push('值使');
      if (pa.isKong) tags.push('空亡');
      if (pa.isHorse) tags.push('驿马');
      if (pa.isMenpo) tags.push('门迫');
      if (pa.isJixing) tags.push('击刑');
      var hStem = pa.heavenStem + (pa.heavenStem2 ? '/' + pa.heavenStem2 : '');
      lines.push(pa.name + '：' + pa.deity + ' / ' + pa.star + (pa.rider ? '+禽' : '') + ' / ' + pa.door + '门 / 天' + hStem + '地' + pa.earthStem + (tags.length ? ' [' + tags.join('·') + ']' : ''));
    });
    return lines.join('\n');
  }
  function formatBirthSummary(prof, zc, lu) {
    var P = prof.chart.pillars;
    var lines = [
      '【奇门生辰命盘】' + S.bDate + ' ' + S.bTime + (S.bLon ? '（经度 ' + S.bLon + '°E 真太阳时）' : '（北京时间）'),
      '农历：' + lu.year + '年' + (lu.leap ? '闰' : '') + lu.month + '月' + lu.day + '日',
      '八字：' + P.year.gz + ' ' + P.month.gz + ' ' + P.day.gz + ' ' + P.hour.gz + '（' + prof.shengxiao + '，日主' + prof.dayMaster.stem + prof.dayMaster.el + '）',
      '奇门年命宫：' + PN(prof.mingPalace) + (prof.gua ? ' ｜ 八宅命卦：' + prof.gua.name + '卦（' + prof.gua.group + '）' : ''),
      '紫微斗数：命宫' + zc.ming + ' · 身宫' + zc.shen + ' · ' + zc.juName + ' · ' + zc.sihua.join(' ')
    ];
    return lines.join('\n');
  }

  // 一天十二时辰，每个时辰取其中点起盘（子时中点即当日 00:00）
  function daySlots(y, mo, d) {
    return Q.SHICHEN.map(function (s, i) {
      var ms = Q.utcFromBeijing(y, mo, d, 0, 0, 0) + (s.startH + 1) * 3600000;
      var c = Q.chart(ms);
      return { i: i, name: s.name, range: s.range.replace(/:00/g, ''), ms: ms, c: c, pct: c.analysis.overall };
    });
  }
  function dayAvg(y, mo, d) {
    var s = daySlots(y, mo, d);
    return Math.round(s.reduce(function (a, x) { return a + x.pct; }, 0) / 12);
  }


  /* ───── 定局方法 ───── */
  var METHOD_DESC = {
    chaibu: '节气按交节时刻切换，元按当天符头定。默认方法。',
    zhirun: '按符头成块，超神超过上限在芒种或大雪后置闰，重复使用该节气三元。',
    maoshan: '不看符头，从交节时刻起每 N 个时辰转一元，下元用到下一节气交节为止。'
  };
  function clampInt(v, lo, hi, dflt) { v = Math.round(Number(v)); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt; }
  function applyMethod() {
    S.chaoLimit = clampInt(S.chaoLimit, 5, 14, 9);
    S.yuanShichen = clampInt(S.yuanShichen, 12, 120, 60);
    Q.setMethod(S.method, { chaoLimit: S.chaoLimit, yuanShichen: S.yuanShichen });
  }
  function methodBar() {
    var btns = ['chaibu', 'zhirun', 'maoshan'].map(function (m) {
      return '<button type="button" class="btn" data-method="' + m + '" aria-pressed="' + (S.method === m) + '">' + Q.METHODS[m] + '</button>';
    }).join('');
    var par = S.method === 'zhirun'
      ? '<label class="mp">超神上限（天）<input type="number" min="5" max="14" step="1" data-mparam="chaoLimit" value="' + S.chaoLimit + '"></label>'
      : S.method === 'maoshan'
        ? '<label class="mp">每元时辰数<input type="number" min="12" max="120" step="1" data-mparam="yuanShichen" value="' + S.yuanShichen + '"></label>' : '';
    return '<div class="mbar"><span class="lb">定局方法</span><div class="layerbar">' + btns + '</div>' + par +
      '<span class="hint">' + METHOD_DESC[S.method] + '</span></div>';
  }
  // 当前盘的定局信息：方法、超神/接气、闰期
  function methodPills(J) {
    var t = '';
    if (J.method === 'chaibu') t = '参考：交节日' + (J.chao.kind === '正授' ? '与上元符头同日（正授）' : '距上元符头 ' + J.chao.days + ' 天（' + J.chao.kind + '）') + '，不影响定局';
    else if (J.method === 'zhirun') t = J.chao.kind === '正授' ? '正授（符头与节气同日）' : J.chao.kind + ' ' + J.chao.days + ' 天';
    else t = '交节后第 ' + (J.usedShichen + 1) + ' 时辰（每元 ' + J.params.yuanShichen + ' 个）';
    var out = '<span class="pill">' + J.methodName + '<b>' + esc(t) + '</b></span>';
    if (J.method === 'zhirun') out += '<span class="pill' + (J.run ? ' hot' : '') + '">闰期<b>' + (J.run ? '是，重复' + J.termName + '三元' : '否') + '</b></span>';
    if (J.actualTerm !== J.termName) out += '<span class="pill">实际节气<b>' + J.actualTerm + '</b><span>已用' + J.termName + '局</span></span>';
    if (J.fallback) out += '<span class="pill hot">超出置闰法表范围<b>已退回拆补法</b></span>';
    return out;
  }

  /* ───── 盘面 SVG ───── */
  function plateSVG(c) {
    var an = c.analysis, out = [];
    Object.keys(POS).forEach(function (k) {
      var p = +k, x = POS[p][0] * 104, y = POS[p][1] * 104, pa = an.palaces[p];
      var center = p === 5;
      var fill = center ? 'rgba(226,187,104,0.05)'
        : pa.pct >= 58 ? 'rgba(226,187,104,0.12)'
        : pa.pct <= 42 ? 'rgba(217,72,47,0.13)' : 'rgba(140,196,230,0.05)';
      var extra = pa.isZhifu ? ' style="stroke:var(--gold);stroke-width:2.6"'
        : pa.isZhishi ? ' style="stroke:var(--cinnabar);stroke-width:2.6;stroke-dasharray:5 3"' : '';
      out.push('<g class="cell' + (S.palace === p ? ' sel' : '') + '" data-p="' + p + '" tabindex="0" role="button" aria-label="' + esc(pa.name + (pa.star ? '，' + pa.star : '') + (pa.door ? '，' + pa.door + '门' : '')) + '">');
      out.push('<rect class="cellbg" x="' + x + '" y="' + y + '" width="100" height="100" rx="6" fill="' + fill + '"' + extra + '/>');
      out.push('<text class="t-dim" x="' + (x + 7) + '" y="' + (y + 15) + '" font-size="11">' + esc(pa.name) + '</text>');
      if (pa.isZhifu || pa.isZhishi) {
        var tags = '';
        if (pa.isZhifu) tags += '<tspan style="fill:var(--gold)">值符</tspan>';
        if (pa.isZhishi) tags += '<tspan style="fill:var(--cinnabar)">' + (pa.isZhifu ? ' ' : '') + '值使</tspan>';
        out.push('<text x="' + (x + 7) + '" y="' + (y + 28) + '" font-size="10">' + tags + '</text>');
      }
      if (!center) {
        out.push('<text class="l-deity c-m" x="' + (x + 93) + '" y="' + (y + 15) + '" text-anchor="end" font-size="11">' + esc(pa.deity) + '</text>');
        // 右上角标：旬空 / 驿马
        if (pa.isKong || pa.isHorse) {
          var rt = '';
          if (pa.isKong) rt += '<tspan style="fill:var(--ice)">空</tspan>';
          if (pa.isHorse) rt += '<tspan style="fill:var(--gold)">' + (pa.isKong ? ' ' : '') + '马</tspan>';
          out.push('<text x="' + (x + 93) + '" y="' + (y + 28) + '" text-anchor="end" font-size="10">' + rt + '</text>');
        }
        out.push('<text class="l-star kai ' + cls(pa.starLabel) + '" x="' + (x + 50) + '" y="' + (y + 50) + '" text-anchor="middle" font-size="16">' + esc(pa.star) + '</text>');
        if (pa.rider) out.push('<text class="t-dim" x="' + (x + 86) + '" y="' + (y + 50) + '" text-anchor="middle" font-size="10">+禽</text>');
        out.push('<text class="t-stem kai" x="' + (x + 22) + '" y="' + (y + 72) + '" text-anchor="middle" font-size="18">' + esc(pa.heavenStem) + '</text>');
        if (pa.heavenStem2) out.push('<text class="t-dim kai" x="' + (x + 37) + '" y="' + (y + 72) + '" text-anchor="middle" font-size="11">' + esc(pa.heavenStem2) + '</text>');
        out.push('<text class="l-earth t-earth kai" x="' + (x + 78) + '" y="' + (y + 72) + '" text-anchor="middle" font-size="16">' + esc(pa.earthStem) + '</text>');
        out.push('<text class="l-door kai ' + cls(pa.doorLabel) + '" x="' + (x + 50) + '" y="' + (y + 93) + '" text-anchor="middle" font-size="15">' + esc(pa.door) + '门</text>');
        // 下方左右角标：击刑 / 门迫
        if (pa.isJixing) out.push('<text x="' + (x + 7) + '" y="' + (y + 93) + '" font-size="10" style="fill:var(--bad-text)">刑</text>');
        if (pa.isMenpo) out.push('<text x="' + (x + 93) + '" y="' + (y + 93) + '" text-anchor="end" font-size="10" style="fill:var(--bad-text)">迫</text>');
      } else {
        out.push('<text class="l-earth t-earth kai" x="' + (x + 50) + '" y="' + (y + 58) + '" text-anchor="middle" font-size="18">' + esc(pa.earthStem) + '</text>');
        out.push('<text class="t-dim" x="' + (x + 50) + '" y="' + (y + 90) + '" text-anchor="middle" font-size="11">中宫 寄坤二</text>');
      }
      out.push('</g>');
    });
    return '<svg viewBox="-2 -2 312 312" data-layer="' + S.layer + '" role="group" aria-label="奇门盘">' + out.join('') + '</svg>';
  }

  /* ───── 读盘面板 ───── */
  function dirTag(an, p, good) {
    return '<span class="tag ' + (good ? 'g' : 'b') + '">' + Q.PALACE_DIR[p] + '（' + Q.PALACE_SHORT[p] + '宫 · ' + an.palaces[p].door + '门）</span>';
  }
  function palaceDetailHTML(an, pNum) {
    if (!pNum || !an.palaces[pNum] || an.palaces[pNum].center) return '';
    var pa = an.palaces[pNum];
    var badges = [];
    if (pa.isZhifu) badges.push('<span class="tag g">值符</span>');
    if (pa.isZhishi) badges.push('<span class="tag b">值使</span>');
    if (pa.isHorse) badges.push('<span class="tag g">驿马</span>');
    if (pa.isKong) badges.push('<span class="tag b">空亡</span>');
    if (pa.isMenpo) badges.push('<span class="tag b">门迫</span>');
    if (pa.isJixing) badges.push('<span class="tag b">击刑</span>');
    return '<div class="pal"><div class="pal-head"><span class="nm">' + pa.name + '</span><span class="muted">' + pa.dir + '方</span>' +
      '<span class="tag ' + tagClass(vOf(pa.pct).cls) + '">' + vOf(pa.pct).word + '</span>' + badges.join('') + '</div>' +
      '<div class="trio">' +
      '<div class="row"><span class="k">星</span><b>' + pa.star + (pa.rider ? ' + 天禽' : '') + '</b><span>' + pa.starLabel + '</span><span class="d">' + Q.STAR_INFO[pa.star] + '</span></div>' +
      '<div class="row"><span class="k">门</span><b>' + pa.door + '门</b><span>' + pa.doorLabel + '</span><span class="d">' + Q.DOOR_INFO[pa.door] + '</span></div>' +
      '<div class="row"><span class="k">神</span><b>' + pa.deity + '</b><span>' + pa.deityLabel + '</span><span class="d">' + Q.DEITY_INFO[pa.deity] + '</span></div>' +
      '<div class="row"><span class="k">干</span><b>' + pa.heavenStem + (pa.heavenStem2 ? ' / ' + pa.heavenStem2 : '') + '</b><span>天盘干' + (pa.heavenStem2 ? '（含中宫寄干）' : '') + '</span></div>' +
      '<div class="row"><span class="k">干</span><b>' + pa.earthStem + '</b><span>地盘干</span></div>' +
      '</div>' +
      (pa.notes.length ? '<div class="notes">' + pa.notes.map(function (n) {
        return '<div class="note ' + n.kind + '">' + esc(n.text) + '</div>';
      }).join('') + '</div>' : '<p class="hint">此宫没有额外的格局或刑害。</p>') + '</div>';
  }
  function readingHTML(c) {
    var an = c.analysis, pl = c.plate, J = c.ju, v = an.verdict;
    var zf = an.palaces[pl.zhifu.land];
    var doms = an.domains.map(function (d) {
      var vv = vOf(d.pct);
      return '<span class="tag ' + tagClass(vv.cls) + '" title="' + esc(d.basis) + '">' + d.name + ' · ' + vv.word + '</span>';
    }).join('');
    var flags = an.flags.length ? '<div class="flags">' + an.flags.map(function (f) {
      return '<div class="flag"><b>' + f.name + '</b>' + esc(f.text) + '</div>';
    }).join('') + '</div>' : '';
    var edge = '';
    if (c.edge) {
      edge = '<div class="flag edge"><b>交节临界</b>' + (c.edge.before
        ? '距「' + c.edge.term + '」交节还有 ' + c.edge.minutes + ' 分钟'
        : '「' + c.edge.term + '」交节刚过 ' + c.edge.minutes + ' 分钟') + '，节气按精确交节时刻划分。</div>';
    }
    var trio = '<div class="trio">' +
      '<div class="row"><span class="k">值符</span><b>' + pl.zhifu.star + '</b><span>' + PN(pl.zhifu.land) + ' · ' + esc(zf.deity) + '</span><span class="d">' + Q.STAR_INFO[pl.zhifu.star] + '</span></div>' +
      '<div class="row"><span class="k">值使</span><b>' + pl.zhishi.door + '门</b><span>' + PN(pl.zhishi.land) + ' · ' + Q.DOOR_LABEL[pl.zhishi.door] + '</span><span class="d">' + Q.DOOR_INFO[pl.zhishi.door] + '</span></div>' +
      '<div class="row"><span class="k">时干</span><b>' + pl.effStem + '</b><span>' + (an.hourPalace ? PN(an.hourPalace) : '—') + '</span></div>' +
      '</div>';
    var dirs = '<div class="dirs">' +
      '<div><span class="k">较吉</span>' + an.goodDirs.map(function (p) { return dirTag(an, p, true); }).join('') + '</div>' +
      '<div><span class="k">较凶</span>' + an.badDirs.map(function (p) { return dirTag(an, p, false); }).join('') + '</div></div>';
    var pd = palaceDetailHTML(an, S.palace);
    var why = '<details class="why"><summary>判断依据（' + an.reasons.length + ' 条）</summary><ul>' +
      an.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></details>';
    return '<aside class="reading v-' + v.cls + '" aria-label="读盘">' +
      '<div class="rd-top"><div class="big"><span class="vw">' + v.word + '</span><span class="vs">综合 ' + an.overall + ' 分</span></div>' +
      '<div class="meter" role="img" aria-label="综合 ' + an.overall + ' 分"><i style="left:' + an.overall + '%"></i></div>' +
      '<div class="meter-scale"><span>凶</span><span>平</span><span>吉</span></div></div>' +
      '<p class="advice">' + v.advice + '</p>' +
      '<p class="narrate">' + esc(Q.narrate(c)) + '</p>' +
      '<div class="facts"><span class="pill">' + J.termName + '<b>' + (J.yang ? '阳' : '阴') + '遁' + J.ju + '局</b></span>' +
      '<span class="pill">' + J.yuanName + '<b>符头 ' + J.futou.gz + '</b></span>' + methodPills(J) + '</div>' +
      edge + flags +
      '<div><h3>吉凶领域</h3><div>' + doms + '</div></div>' +
      '<div><h3>关键落位</h3>' + trio + '</div>' +
      '<div><h3>方位</h3>' + dirs + '</div>' +
      pd + why +
      '<p class="hint">综合分由本页规则计算（门、星、神的基础分加格局与刑害），不是经典文献的固定评分。奇门遁甲未经科学验证，结果仅供文化研究参考。</p>' +
      '</aside>';
  }

  /* ───── 今日 ───── */
  function viewToday() {
    var ms = S.ms, c = Q.chart(ms), an = c.analysis, b = bj(ms);
    var slots = daySlots(b.y, b.mo, b.d);
    var avg = Math.round(slots.reduce(function (a, s) { return a + s.pct; }, 0) / 12);
    var cur = Q.shichenIndexOf(ms);
    var best = slots.slice().sort(function (x, y) { return y.pct - x.pct; })[0];
    var worst = slots.slice().sort(function (x, y) { return x.pct - y.pct; })[0];
    var P = c.pillars;
    var slotHTML = slots.map(function (s) {
      var vv = vOf(s.pct);
      return '<button type="button" class="slot' + (s.i === cur ? ' now' : '') + '" aria-pressed="' + (s.i === cur) + '" data-ms="' + s.ms + '" title="' + s.name + '时 ' + s.range + '">' +
        '<b>' + s.name + '</b><small>' + s.range + '</small><span class="sc" style="color:' + vColor(vv.cls) + '">' + vv.word + '</span></button>';
    }).join('');
    var layerHTML = '<div class="seg" role="group" aria-label="显示层">' + LAYER.map(function (l) {
      return '<button type="button" data-layer="' + l[0] + '" aria-pressed="' + (S.layer === l[0]) + '">' + l[1] + '</button>';
    }).join('') + '</div>';
    var pill = function (k, v) { return '<span class="pill">' + k + '<b>' + v + '</b></span>'; };
    var bar = '<div class="daybar">' +
      '<div class="datenav"><button type="button" class="btn sq" data-nav="-1" aria-label="前一天">‹</button>' +
      '<input id="dIn" type="date" value="' + dayOf(ms) + '" aria-label="日期">' +
      '<button type="button" class="btn sq" data-nav="1" aria-label="后一天">›</button></div>' +
      '<input id="tIn" type="time" value="' + hmOf(ms) + '" step="60" aria-label="时间">' +
      '<button type="button" class="btn primary" data-nav="now">现在</button>' +
      '<span class="hint">北京时间 · 周' + WD[b.wd] + '</span>' +
      '<div class="actions"><button type="button" class="btn sm" data-action="copy-today">复制排盘</button>' +
      '<button type="button" class="btn sm" data-action="share">分享链接</button></div></div>';
    var pillars = '<div class="pillars">' + pill('年', P.year.gz) + pill('月', P.month.gz) + pill('日', P.day.gz) + pill('时', P.hour.gz) + '</div>';
    var daysum = '<section class="daysum v-' + vOf(avg).cls + '" aria-label="今日概览">' +
      '<div class="big"><span class="vw">' + vOf(avg).word + '</span><span class="vs">当日均分 ' + avg + '</span></div>' +
      '<div class="txt"><div><b>此刻</b>' + an.verdict.word + '，' + an.verdict.advice + '</div>' +
      '<div><b>当日</b>最吉在' + best.name + '时（' + best.range + '），最凶在' + worst.name + '时（' + worst.range + '）。</div></div></section>';
    var stage = '<div class="stage">' +
      '<div class="slots" role="group" aria-label="十二时辰">' + slotHTML + '</div>' +
      '<div class="layerbar">' + layerHTML + '<span class="layercap">' + LAYER_CAP[S.layer] + '</span></div>' +
      '<div class="plate-wrap">' + plateSVG(c) + '</div>' +
      '<p class="hint" style="margin-top:6px">角标说明：<span style="color:var(--ice)">空</span> 旬空 · <span style="color:var(--gold)">马</span> 驿马 · <span style="color:var(--bad-text)">刑</span> 六仪击刑 · <span style="color:var(--bad-text)">迫</span> 门迫</p></div>';
    return bar + pillars + daysum + '<div class="main">' + stage + readingHTML(c) + '</div>';
  }

  /* ───── 生辰 ───── */
  function viewBirth() {
    var cityOpts = CITIES.map(function (c) {
      return '<option value="' + c[0] + '"' + (S.bLon === c[0] ? ' selected' : '') + '>' + c[1] + '</option>';
    }).join('');
    var lonNum = S.bLon !== '' && isFinite(Number(S.bLon)) ? Number(S.bLon) : null;
    var lonOffsetTxt = lonNum === null
      ? '不填则按北京时间起盘。'
      : '真太阳时相对北京时间约偏移 ' + ((lonNum - 120) * 4 >= 0 ? '+' : '') + Math.round((lonNum - 120) * 4) + ' 分钟。';
    var profListHTML = S.profiles.length
      ? '<div class="proflist">' + S.profiles.map(function (pr, idx) {
          return '<span class="profchip' + (S.activeProfile === pr.name ? ' on' : '') + '">' +
            '<button type="button" data-prof-load="' + idx + '">' + esc(pr.name) + '</button>' +
            '<button type="button" class="del" data-prof-del="' + idx + '" aria-label="删除档案 ' + esc(pr.name) + '">×</button></span>';
        }).join('') + '</div>'
      : '<span class="hint">尚无已存档案，填好生辰后可保存在本地浏览器。</span>';
    var form = '<form class="formcard" id="bform" onsubmit="return false">' +
      '<div class="field"><label for="bd">出生日期（北京时间）</label><input id="bd" type="date" data-bind="bDate" value="' + esc(S.bDate) + '"></div>' +
      '<div class="field"><label for="bt">出生时间</label><input id="bt" type="time" data-bind="bTime" value="' + esc(S.bTime) + '" step="60"></div>' +
      '<div class="field"><span class="lb">性别（用于八宅命卦、大运与紫微）</span><div class="row">' +
      '<label><input type="radio" name="g" value="M" data-bind="bGender"' + (S.bGender === 'M' ? ' checked' : '') + '>男</label>' +
      '<label><input type="radio" name="g" value="F" data-bind="bGender"' + (S.bGender === 'F' ? ' checked' : '') + '>女</label>' +
      '<label><input type="radio" name="g" value="" data-bind="bGender"' + (S.bGender === '' ? ' checked' : '') + '>不填</label></div></div>' +
      '<div class="field"><label for="citySel">常用城市（快捷填入经度）</label><select id="citySel">' + cityOpts + '</select></div>' +
      '<div class="field"><label for="bl">出生地经度（可选，用于真太阳时）</label><input id="bl" type="number" step="0.01" min="-180" max="180" placeholder="如 116.40" data-bind="bLon" value="' + esc(S.bLon) + '"><span class="hint">' + lonOffsetTxt + '</span></div>' +
      '<div class="field"><label for="vd">查看哪一天的个人运势</label><input id="vd" type="date" data-bind="vDate" value="' + esc(S.vDate || dayOf(S.ms)) + '"></div>' +
      '<div class="profbox"><span class="lb">本地生辰档案</span>' +
      '<div class="profsave"><input id="profName" type="text" maxlength="20" placeholder="档案名称（如：自己）" value="' + esc(S.profName) + '">' +
      '<button type="button" class="btn sm" data-action="save-prof">保存</button></div>' + profListHTML + '</div>' +
      '<div class="actions"><button type="button" class="btn sm" data-action="copy-birth">复制命盘</button>' +
      '<button type="button" class="btn sm" data-action="share">分享链接</button></div>' +
      (S.bDate === '1990-06-01' && S.bTime === '12:00' && !S.profiles.length ? '<p class="example">当前为示例生辰（1990-06-01 12:00，男）。请改成你的真实出生信息。</p>' : '') +
      '</form>';
    if (!okDate(S.bDate) || !okTime(S.bTime)) {
      return '<div class="bgrid">' + form + '<div class="bout"><p class="flag">请填写有效的出生日期（1900–2100 年）和时间。</p></div></div>';
    }
    var ms = toMs(S.bDate, S.bTime);
    var prof = Q.birthProfile(ms, { lon: lonNum, gender: S.bGender || undefined });
    var bc = prof.chart, P = bc.pillars;
    var names = [['年', P.year], ['月', P.month], ['日', P.day], ['时', P.hour]];
    var pil = '<div class="bpil">' + names.map(function (x, i) {
      var sub = i === 0 ? prof.shengxiao + '年' : i === 2 ? '日主' + prof.dayMaster.stem : '';
      return '<div class="bp' + (i === 2 ? ' me' : '') + '"><span class="cap">' + x[0] + '柱</span><span class="gz">' + x[1].gz + '</span><span class="sub2">' + sub + '</span></div>';
    }).join('') + '</div>';
    var wx = prof.wuxing, mx = Math.max.apply(null, ['木', '火', '土', '金', '水'].map(function (k) { return wx[k]; })) || 1;
    var wxHTML = '<div class="wx">' + ['木', '火', '土', '金', '水'].map(function (k) {
      return '<div class="wxr"><span>' + k + '</span><div class="tr"><i style="width:' + (wx[k] / mx * 100) + '%;background:' + WXCOL[k] + '"></i></div><span class="num">' + wx[k] + '</span></div>';
    }).join('') + '</div>';
    var mingP = bc.analysis.palaces[prof.mingPalace];
    var gua = prof.gua ? '<p>八宅命卦 <b>' + prof.gua.name + '卦</b>（' + prof.gua.group + '），' + (S.bGender === 'M' ? '男' : '女') + '命。<span class="hint">八宅是风水体系，与奇门的年命宫分开展示。</span></p>' : '';
    var info = '<div class="sec"><h2>八字与命卦</h2>' + pil +
      '<p>生肖 <b>' + prof.shengxiao + '</b> · 日主 <b>' + prof.dayMaster.stem + prof.dayMaster.el + '</b>（' + (prof.dayMaster.yin ? '阴' : '阳') + '）· 奇门年命宫 <b>' + PN(prof.mingPalace) + '</b></p>' +
      gua + wxHTML + '</div>';
    var birthPalDetail = palaceDetailHTML(bc.analysis, S.palace);
    var chartSec = '<div class="sec"><h2>生辰奇门盘</h2><p class="hint">按出生时刻起盘（' + S.bDate + ' ' + S.bTime + '，' + (lonNum === null ? '北京时间' : '真太阳时') + '）。点击盘中任一宫查看星、门、神与格局细节。</p>' +
      '<div class="facts">' + methodPills(bc.ju) + '</div>' +
      '<div class="layerbar">' + LAYER.map(function (l) {
        return '<button type="button" class="btn" data-layer="' + l[0] + '" aria-pressed="' + (S.layer === l[0]) + '">' + l[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="plate-wrap" style="max-width:520px;margin:0">' + plateSVG(bc) + '</div>' +
      '<p class="muted">年命宫 ' + PN(prof.mingPalace) + ' 在出生时刻的盘中：' + mingP.star + ' · ' + mingP.door + '门 · ' + mingP.deity + '，' + vOf(mingP.pct).word + '。</p>' +
      (birthPalDetail ? '<div class="reading">' + birthPalDetail + '</div>' : '') + '</div>';
    var vDate = okDate(S.vDate) ? S.vDate : dayOf(S.ms);
    var vb = bj(toMs(vDate, '12:00'));
    var pers = Q.SHICHEN.map(function (s) {
      var m = Q.utcFromBeijing(vb.y, vb.mo, vb.d, 0, 0, 0) + (s.startH + 1) * 3600000;
      var ps = Q.personalScore(Q.chart(m), prof);
      return { name: s.name, pct: ps.pct, word: ps.verdict.word, cls: ps.verdict.cls };
    });
    var bars = '<div class="pbars" role="img" aria-label="' + vDate + ' 十二时辰个人运势">' + pers.map(function (p) {
      var col = p.cls === 'good' ? 'var(--gold)' : p.cls === 'bad' ? 'var(--cinnabar)' : 'var(--ice)';
      return '<div class="pb" title="' + p.name + '时 ' + p.word + ' ' + p.pct + ' 分"><i style="height:' + p.pct + '%;background:' + col + '"></i></div>';
    }).join('') + '</div>' +
      '<div class="pblab">' + pers.map(function (p) { return '<span>' + p.name + '<br><small style="font:12px var(--f-body);color:var(--muted)">' + p.word + '</small></span>'; }).join('') + '</div>';
    var personal = '<div class="sec"><h2>个人运势 · ' + vDate + '</h2>' +
      '<p class="hint">取出生年命宫与出生日干在当时盘中的落宫表现，与盘面整体分各半计算。这是本页的个人化规则，不是经典固定公式，仅作参考。</p>' +
      bars + '</div>';
    var BZ = window.QimenBazi;
    var dI = P.day.stemI;
    var tenRow = function (lbl, p) {
      return '<div class="row"><span class="k">' + lbl + '</span><b>' + p.gz + '</b><span>' + (p === P.day ? '日主' : BZ.shishen(dI, p.stemI)) + '</span><span class="d">纳音 ' + BZ.nayin(p.stemI, p.branchI) + '</span></div>';
    };
    var forwardDir = (P.year.stemI % 2 === 0) === (S.bGender === 'M');
    var jieDays = (function () {
      var t = Q.termAt(ms), best = null;
      t.list.forEach(function (x) {
        if (!x.jie) return;
        if (forwardDir && x.ms > ms && (best === null || x.ms < best)) best = x.ms;
        if (!forwardDir && x.ms <= ms && (best === null || x.ms > best)) best = x.ms;
      });
      return best === null ? 0 : Math.abs(best - ms) / DAY;
    })();
    var dy = S.bGender ? BZ.daYun({ yearStemI: P.year.stemI, monthIdx60: P.month.idx, male: S.bGender === 'M', days: jieDays }) : null;
    var bazi = '<div class="sec"><h2>八字细看</h2><div class="trio">' +
      tenRow('年干', P.year) + tenRow('月干', P.month) + tenRow('日干', P.day) + tenRow('时干', P.hour) + '</div>' +
      '<p class="hint">十神以日干为准。纳音是六十甲子两两一组的五行意象，只作参考。</p>' +
      (dy ? '<h3>大运</h3><p class="muted">' + (dy.forward ? '顺排' : '逆排') + '，' + dy.years + ' 岁 ' + dy.months + ' 个月 ' + dy.days + ' 天起运（按传统口诀“三天折一年、一天折四个月”，从出生时刻到最近的节精确折算）。</p><div class="facts">' +
        dy.list.map(function (d) { return '<span class="pill">' + d.startAge + ' 岁<b>' + d.gz + '</b></span>'; }).join('') + '</div>'
        : '<p class="hint">选择男或女后，这里显示大运排列。</p>') + '</div>';
    var zwSec = (function () {
      var LN = window.QimenLunar, ZW = window.QimenZiwei, bp = bj(ms);
      var lu = LN.fromSolar(bp.y, bp.mo, bp.d);
      var zc = ZW.chart({ lunarYear: lu.year, month: lu.month, leap: lu.leap, day: lu.day, hourIdx: P.hour.branchI, male: S.bGender !== 'F' });
      var lnYear = clampInt(S.zwYear || bj(nowMin()).y, 1900, 2100, bj(nowMin()).y);
      var ln = ZW.liunian(zc, lnYear);
      var sf = S.zwPalace !== null ? ZW.sanfang(S.zwPalace) : null;
      var dayCN = lu.day <= 10 ? '初' + '一二三四五六七八九十'.charAt(lu.day - 1) : lu.day < 20 ? '十' + '一二三四五六七八九'.charAt(lu.day - 11) : lu.day === 20 ? '二十' : lu.day < 30 ? '廿' + '一二三四五六七八九'.charAt(lu.day - 21) : '三十';
      var posMap = { 5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4], 4: [2, 1], 9: [2, 4], 3: [3, 1], 10: [3, 4], 2: [4, 1], 1: [4, 2], 0: [4, 3], 11: [4, 4] };
      var brCls = function (br) { return (br === '庙' || br === '旺') ? ' hi' : (br === '陷' || br === '不') ? ' lo' : ''; };
      var cells = zc.palaces.map(function (p) {
        var rc = posMap[p.branchI];
        var isSel = sf && sf.self === p.branchI;
        var isSf = sf && (sf.dui === p.branchI || sf.tri1 === p.branchI || sf.tri2 === p.branchI);
        var stars = p.stars.map(function (s) {
          var stCls = s.type === 'lucky' ? ' mi' : s.type === 'sha' ? ' sha' : '';
          var br = s.bright ? '<span class="br' + brCls(s.bright) + '">' + s.bright + '</span>' : '';
          var lh = ln.huaMap[s.name] ? '<span class="lh">流' + ln.huaMap[s.name] + '</span>' : '';
          return '<div class="st' + stCls + '">' + s.name + br + (s.hua ? '<i>化' + s.hua + '</i>' : '') + lh + '</div>';
        }).join('');
        var lnTag = ln.roles[p.branchI] === '流命' ? '<span class="tag-ln">流命</span>' : '<span class="muted" style="font-size:10px">' + ln.roles[p.branchI] + '</span>';
        var dxTag = ln.daxianBranchI === p.branchI ? '<span class="tag-dx">大限</span>' : '';
        return '<div class="zwc' + (p.role === '命宫' ? ' ming' : '') + (isSel ? ' sel' : isSf ? ' sf' : '') + '" data-zwp="' + p.branchI + '" tabindex="0" role="button" style="grid-row:' + rc[0] + ';grid-column:' + rc[1] + '">' +
          '<div class="hd"><b>' + p.role + (p.isShen ? '·身' : '') + '</b><span>' + p.stem + p.branch + '</span></div>' + stars +
          '<div class="ft"><span>' + p.daxian[0] + '–' + p.daxian[1] + '岁 ' + dxTag + '</span>' + lnTag + '</div></div>';
      }).join('');
      var mid = '<div class="zwmid"><div>农历 <b>' + lu.year + ' 年' + (lu.leap ? '闰' : '') + lu.month + ' 月' + dayCN + '</b>（' + zc.yearGZ + '年）</div>' +
        '<div>命宫 <b>' + zc.ming + '</b> · 身宫 <b>' + zc.shen + '</b> · <b>' + zc.juName + '</b></div>' +
        '<div>紫微在 <b>' + zc.ziwei + '</b> · 大限' + (S.bGender ? (zc.forward ? '顺行' : '逆行') : '按男命顺逆') + '</div>' +
        '<div>本命四化：' + zc.sihua.join(' ') + '</div>' +
        '<div><b>' + ln.year + ' ' + ln.gz + '年</b>（虚岁 ' + ln.age + '）· 流命在 <b>' + ln.mingBranch + '</b></div>' +
        '<div style="color:var(--ice)">流年四化：' + ln.sihua.join(' ') + '</div></div>';
      var zwBar = '<div class="zwbar"><span class="muted" style="font-size:13px">流年年份</span>' +
        '<div class="datenav"><button type="button" class="btn sq" data-zwyear="-1" aria-label="上一年">‹</button>' +
        '<input id="zwYearIn" type="number" min="1900" max="2100" value="' + lnYear + '" aria-label="流年年份">' +
        '<button type="button" class="btn sq" data-zwyear="1" aria-label="下一年">›</button></div>' +
        '<button type="button" class="btn sm" data-zwyear="now">今年</button>' +
        '<span class="hint">点击任一宫位，高亮其三方四正（本宫、对宫与三合宫）并查看星曜解读。</span></div>';
      var sfDetail = '';
      if (sf) {
        var box = function (label, bIdx, isSelf) {
          var pp = zc.palaces[bIdx];
          var list = pp.stars.length
            ? pp.stars.map(function (s) {
                return '<div><b>' + s.name + '</b>' + (s.bright ? '（' + s.bright + '）' : '') + (s.hua ? ' <span style="color:var(--gold)">化' + s.hua + '</span>' : '') +
                  (ln.huaMap[s.name] ? ' <span style="color:var(--ice)">流' + ln.huaMap[s.name] + '</span>' : '') +
                  ' <span class="muted">' + s.mean + '</span></div>';
              }).join('')
            : '<div class="muted">空宫（可借对宫主星参看）</div>';
          return '<div class="zwsf-box' + (isSelf ? ' self' : '') + '"><div class="hd"><span>' + label + ' · ' + pp.role + (pp.isShen ? '·身' : '') + '</span><span>' + pp.stem + pp.branch + ' · ' + ln.roles[bIdx] + '</span></div>' + list + '</div>';
        };
        sfDetail = '<div class="zwdetail"><h3>三方四正解读 · ' + zc.palaces[sf.self].role + '（' + zc.palaces[sf.self].stem + zc.palaces[sf.self].branch + '）</h3>' +
          '<div class="zwsf-grid">' + box('本宫', sf.self, true) + box('对宫', sf.dui, false) + box('三合宫', sf.tri1, false) + box('三合宫', sf.tri2, false) + '</div></div>';
      }
      return '<div class="sec"><h2>紫微斗数</h2><p class="hint">三合派排法：十四主星、六吉星（辅弼昌曲魁钺）、禄存、天马、六煞星（羊陀火铃空劫）、庙旺亮度、本命/流年四化与大限。庚干四化取“太阳禄、武曲权、太阴科、天同忌”。</p>' +
        zwBar + '<div class="zwgrid">' + cells + mid + '</div>' + sfDetail + '</div>';
    })();
    return '<div class="bgrid">' + form + '<div class="bout">' + info + bazi + zwSec + chartSec + personal + '</div></div>';
  }

  /* ───── 月历 ───── */
  function viewCal() {
    if (!S.calY) { var b0 = bj(S.ms); S.calY = b0.y; S.calM = b0.mo; }
    var y = S.calY, m = S.calM;
    var first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    var days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var todayKey = dayOf(nowMin()), selKey = dayOf(S.ms);
    var cells = WD.map(function (w) { return '<div class="wd">' + w + '</div>'; }).join('');
    for (var i = 0; i < first; i++) cells += '<div class="pad"></div>';
    for (var d = 1; d <= days; d++) {
      var key = y + '-' + pad(m) + '-' + pad(d);
      var avg = dayAvg(y, m, d), vv = vOf(avg);
      var bg = vv.cls === 'good' ? 'rgba(226,187,104,0.16)' : vv.cls === 'bad' ? 'rgba(217,72,47,0.16)' : 'rgba(140,196,230,0.06)';
      cells += '<button type="button" data-day="' + key + '" class="' + (key === selKey ? 'on' : '') + (key === todayKey ? ' today' : '') +
        '" style="background:' + bg + '" aria-label="' + key + ' ' + vv.word + '，均分 ' + avg + '"><b>' + d + '</b><small style="color:' + vColor(vv.cls) + '">' + vv.word + '</small></button>';
    }
    return '<div class="sec"><div class="datenav"><button type="button" class="btn sq" data-cal="-1" aria-label="上个月">‹</button>' +
      '<span class="pill"><b>' + y + ' 年 ' + m + ' 月</b></span><button type="button" class="btn sq" data-cal="1" aria-label="下个月">›</button></div>' +
      '<div class="cal">' + cells + '</div>' +
      '<p class="hint">每格是当天十二时辰的平均分。点任一天，跳到当天的盘。今日加粗标记。</p></div>';
  }

  /* ───── 梅花易数与易经 ───── */
  function viewMei() {
    var M = window.QimenMei, LN = window.QimenLunar;
    var mode = S.meiMode === 'time' ? 'time' : 'num';
    var up = Math.max(0, Math.floor(+S.meiUp) || 0), low = Math.max(0, Math.floor(+S.meiLow) || 0);
    var r, lunarInfo = '';
    if (mode === 'time') {
      // 23:00 后为次日子时，按次日农历日期起卦
      var b = bj(S.ms);
      var effMs = b.h >= 23 ? S.ms + 3600000 : S.ms;
      var eb = bj(effMs);
      var lu = LN.fromSolar(eb.y, eb.mo, eb.d);
      var scIdx = Q.shichenIndexOf(S.ms);
      r = M.fromLunarTime(lu.year, lu.month, lu.day, scIdx);
      var yz = Q.DZ[(r.yNum - 1) % 12];
      lunarInfo = '使用「今日吉凶」选定时刻 ' + dayOf(S.ms) + ' ' + hmOf(S.ms) + '，对应农历 ' +
        lu.year + ' 年' + (lu.leap ? '闰' : '') + lu.month + ' 月 ' + lu.day + ' 日 ' + Q.SHICHEN[scIdx].name + '时' +
        '（年支' + yz + '=' + r.yNum + '，月=' + lu.month + '，日=' + lu.day + '，时=' + (scIdx + 1) + '）。';
    } else {
      r = M.fromNumbers(up, low);
    }
    var hexCard = function (title, h, movePos) {
      var out = '';
      for (var i = 5; i >= 0; i--) {
        out += '<div class="hx-line' + (movePos === i + 1 ? ' mov' : '') + '"><i class="' + (h.lines[i] ? 'yang' : 'yin') + '"></i></div>';
      }
      return '<div class="hxcard"><h3>' + title + '</h3><div class="hx">' + out + '</div>' +
        '<div class="hxname">' + h.name + ' <span class="muted">（' + h.upper.name + '上' + h.lower.name + '下）</span></div>' +
        '<p class="hint">' + h.mean + '</p></div>';
    };
    var form = '<form class="formcard" onsubmit="return false">' +
      '<div class="field"><span class="lb">起卦方式</span><div class="row">' +
      '<label><input type="radio" name="mm" value="num" data-bind="meiMode"' + (mode === 'num' ? ' checked' : '') + '>数字起卦</label>' +
      '<label><input type="radio" name="mm" value="time" data-bind="meiMode"' + (mode === 'time' ? ' checked' : '') + '>用农历时间起卦</label></div></div>' +
      (mode === 'num'
        ? '<div class="field"><label for="mu">上数（决定上卦）</label><input id="mu" type="number" min="0" data-bind="meiUp" value="' + up + '"></div>' +
          '<div class="field"><label for="ml">下数（决定下卦；上下两数之和决定动爻）</label><input id="ml" type="number" min="0" data-bind="meiLow" value="' + low + '"></div>'
        : '<p class="hint">' + esc(lunarInfo) + '</p>') +
      '</form>';
    var cards = '<div class="hxrow">' + hexCard('本卦', r.ben, r.mv) + hexCard('变卦', r.bian, r.mv) + hexCard('互卦', r.hu, 0) + '</div>';
    var rel = r.rel;
    var tiyong = '<div class="trio">' +
      '<div class="row"><span class="k">动爻</span><b>' + r.yao + '</b><span>第 ' + r.mv + ' 爻（自下而上）</span></div>' +
      '<div class="row"><span class="k">用卦</span><b>' + r.yong.name + '</b><span>' + r.yong.el + '行</span><span class="d">动爻在' + (r.mv <= 3 ? '下' : '上') + '卦，所以' + r.yong.name + '为用。</span></div>' +
      '<div class="row"><span class="k">体卦</span><b>' + r.ti.name + '</b><span>' + r.ti.el + '行</span><span class="d">另一卦为体，代表问事的人自己。</span></div>' +
      '</div>';
    var verdict = '<div class="sec v-' + (rel.level === 'good' ? 'good' : 'bad') + '"><span class="vw">' + rel.kind + '</span><p class="advice">' + rel.text + '</p></div>';
    var note = '<p class="hint">梅花易数是北宋邵雍传下的起卦法。卦象和体用关系按古法算出；体用生克的判语是常见说法，不构成预测。卦义是本页的简述，不是卦辞原文。</p>';
    return '<div class="bgrid">' + form + '<div class="bout">' + cards + tiyong + verdict + note + '</div></div>';
  }

  /* ───── 说明 ───── */
  function viewRules() {
    return '<div class="rules">' +
      '<section><h2>排盘方法</h2><div class="twocol">' +
      '<div><h3>时间与换日</h3><ul><li>按北京时间起盘，可选填出生地经度换算真太阳时。</li><li>23:00 换日，晚子时计入次日。</li><li>立春交节换年，节（不含气）交节换月。</li></ul></div>' +
      '<div><h3>定局（三选一，默认拆补法）</h3><ul><li>符头：甲子、己卯、甲午、己酉日为上元符头，每隔 5 天一个符头；符头地支子午卯酉为上元，寅申巳亥为中元，辰戌丑未为下元。</li><li><b>拆补法</b>：节气取精确交节时刻，元由当天所属符头定。</li><li><b>置闰法</b>：局按符头成块，每 5 天一块，三块为一个节气。符头早于节气叫超神，晚于叫接气。超神超过上限（默认 9 天）后，在芒种（阳遁）或大雪（阴遁）之后重复使用该节气三元（闰期，15 天），芒种用 6/3/9，大雪用 4/7/1。</li><li><b>茅山法</b>：不置闰不拆补，也不看符头。从交节时刻起用该节气上元，每 60 个时辰（5 天）转一元；下元用满而下一节气未到，继续用下元，下元未用满而新节气已到，则舍弃剩余部分。</li><li>三种方法共用同一张节气局数表，只是“哪一刻用哪个节气的哪一元”不同。2000–2030 年三者不全相同的日子约占七成，见仓库里的对比表。</li></ul></div>' +
      '<div><h3>布盘</h3><ul><li>地盘：戊起局数宫，阳遁顺布、阴遁逆布。</li><li>天盘：九星随值符星整体转动，每宫带地盘干。</li><li>值使门：从旬首宫起，按时辰数走九宫。其余七门随之转动。</li><li>八神：值符神随值符星，阳遁顺、阴遁逆。</li></ul></div>' +
      '</div></section>' +
      '<section><h2>三种定局方法待确认的细节</h2><ul>' +
      '<li class="warn">茅山法：我查到的两份公开资料都说它“不置闰、不拆补、从交节起用上元”，并没有“以接气为主”这一说法，所以按资料实现。若你指的是另一种“以接气为主”的茅山法，请告诉我规则。</li>' +
      '<li class="warn">茅山法：“60 个时辰”按交节时刻起算的 120 小时，不按整时辰对齐；交节落在时辰中间如何计，资料没有说明。</li>' +
      '<li class="warn">置闰法：超神上限默认 9 天，超过才置闰（即超神最多 9 天、接气最多 5 天）；资料没有给出天数门槛，这个数是按你的说明设的，可以在页面里改。真实节气间隔不均匀，所以实际超神、接气天数会略超出这个理想范围。</li>' +
      '<li class="warn">置闰法：闰期长度取 15 天（重复整个三元）；闰期只能出现在芒种或大雪之后；起点用 1880 年冬至往后推，之后的置闰位置由规则本身决定。置闰法没有统一的历史起点，不同软件可能差一轮。</li></ul></section>' +
      '<section><h2>吉凶怎么算</h2><ul>' +
      '<li>每宫：门、星、神各有基础分，再加上天遁、地遁、人遁等格局，以及门迫、击刑、空亡的扣分。</li>' +
      '<li>整盘：值符宫 35%、值使宫 25%、时干宫 20%、日干宫 20%，伏吟、反吟、五不遇时另作扣分。</li>' +
      '<li>领域：财运看生门，事业看开门与值符，人缘看六合与太阴，学业看景门与天辅，健康看天心与休门，出行看开门与驿马。</li>' +
      '<li>分数以当日同类时辰的中位数为 50 分校准，所以颜色表示相对平常的好坏。</li></ul></section>' +
      '<section><h2>其他理论</h2><ul>' +
      '<li>梅花易数：数字起卦用上下两数分别除以八取余，定上卦和下卦；两数之和除以六取余，定动爻。时间起卦采用天文农历的年支数、农历月、农历日与时辰数起卦。</li>' +
      '<li>易经六十四卦：按文王卦序排列，卦名与上下卦的对应已逐一核对；卦义是本页简述，不是卦辞原文。</li>' +
      '<li>四柱八字：十神以日干为准；纳音按六十甲子两两一组；大运的起运年龄按“三天折一年、一天折四个月”从出生时刻到最近的节精确折算；这是传统折算口诀，不是天文事实。</li>' +
      '<li class="ok">紫微斗数：已实现命宫、身宫、五行局、十四主星、六吉星（左辅右弼、文昌文曲、天魁天钺）、禄存天马、六煞星（擎羊陀罗、火星铃星、地空地劫）、星曜庙旺亮度、本命与流年四化、大限与三方四正查看。农历由天文方法实时算出；排法按三合派常见规则，不同流派（如庚干四化、闰月、晚子时）存在差异。</li></ul></section>' +
      '<section><h2>验证与局限</h2><ul>' +
      '<li class="ok">节气时刻：与香港天文台 2026 年 12 个中气逐一比对，偏差不超过 0.6 分钟，超过官方一分钟精度的部分只有 0.58 分。</li>' +
      '<li class="ok">盘面结构：全年 4380 个时辰，检查九星、八门、八神各 8 个互异，值符神落在值符星所在宫等不变量，全部通过。</li>' +
      '<li class="warn">版本差异：拆补法在不同门派中细节不完全一致，本页采用一种读法；页面上方亦支持切换置闰法与茅山法进行对照。</li>' +
      '<li class="warn">阴遁八神的排列，公开资料只确认了阳顺阴逆的方向，我试着查过两处公开页面，都没有给出完整的阴遁排法，所以这部分仍未核对，欢迎有古籍或实盘的人帮忙核对。</li>' +
      '<li>奇门遁甲没有经过科学验证。页面展示的吉凶是按上述规则算出的结果，仅供文化研究参考，不要用于重大决策。</li></ul></section>' +
      '</div>';
  }

  /* ───── 渲染与交互 ───── */
  function render() {
    document.querySelectorAll('[data-tab]').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === S.tab));
    });
    var sm = document.getElementById('subm'); if (sm) sm.textContent = Q.METHODS[S.method];
    var html;
    try {
      html = S.tab === 'today' ? viewToday() : S.tab === 'birth' ? viewBirth() : S.tab === 'calendar' ? viewCal() : S.tab === 'mei' ? viewMei() : viewRules();
    } catch (err) {
      console.error(err);
      html = '<p class="flag">排盘出错：' + esc(err.message) + '</p>';
    }
    app.innerHTML = (S.tab === 'today' || S.tab === 'birth' || S.tab === 'calendar' ? methodBar() : '') + html;
  }
  function go(tab) { S.tab = tab; S.palace = null; S.zwPalace = null; render(); }

  document.addEventListener('click', function (e) {
    var el;
    if ((el = e.target.closest('[data-tab]'))) { go(el.getAttribute('data-tab')); return; }
    if ((el = e.target.closest('[data-ms]'))) { S.ms = +el.getAttribute('data-ms'); render(); return; }
    if ((el = e.target.closest('[data-method]'))) { S.method = el.getAttribute('data-method'); applyMethod(); saveState(); render(); return; }
    if ((el = e.target.closest('[data-p]'))) { var p = +el.getAttribute('data-p'); S.palace = S.palace === p ? null : p; render(); return; }
    if ((el = e.target.closest('button[data-layer]'))) { S.layer = el.getAttribute('data-layer'); render(); return; }
    if ((el = e.target.closest('[data-zwp]'))) { var zp = +el.getAttribute('data-zwp'); S.zwPalace = S.zwPalace === zp ? null : zp; render(); return; }
    if ((el = e.target.closest('[data-zwyear]'))) {
      var zv = el.getAttribute('data-zwyear');
      S.zwYear = zv === 'now' ? bj(nowMin()).y : clampInt((S.zwYear || bj(nowMin()).y) + (+zv), 1900, 2100, bj(nowMin()).y);
      render(); return;
    }
    if ((el = e.target.closest('[data-action]'))) {
      var act = el.getAttribute('data-action');
      if (act === 'copy-today') { copyText(formatTodaySummary(Q.chart(S.ms)), '已复制奇门排盘摘要'); return; }
      if (act === 'copy-birth') {
        if (!okDate(S.bDate) || !okTime(S.bTime)) { showToast('请先填写有效的出生日期与时间'); return; }
        var lonNum = S.bLon !== '' && isFinite(Number(S.bLon)) ? Number(S.bLon) : null;
        var bms = toMs(S.bDate, S.bTime), prof = Q.birthProfile(bms, { lon: lonNum, gender: S.bGender || undefined });
        var bp = bj(bms), lu = window.QimenLunar.fromSolar(bp.y, bp.mo, bp.d);
        var zc = window.QimenZiwei.chart({ lunarYear: lu.year, month: lu.month, leap: lu.leap, day: lu.day, hourIdx: prof.chart.pillars.hour.branchI, male: S.bGender !== 'F' });
        copyText(formatBirthSummary(prof, zc, lu), '已复制生辰命盘摘要');
        return;
      }
      if (act === 'share') {
        var url = buildShareURL();
        try { history.replaceState(null, '', '#' + url.split('#')[1]); } catch (err) {}
        copyText(url, '已复制分享链接');
        return;
      }
      if (act === 'save-prof') {
        if (!okDate(S.bDate) || !okTime(S.bTime)) { showToast('请先填写有效的出生日期与时间'); return; }
        var inp = document.getElementById('profName');
        var nm = (inp && inp.value.trim()) || (S.bDate + ' ' + S.bTime);
        var item = { name: nm, bDate: S.bDate, bTime: S.bTime, bLon: S.bLon, bGender: S.bGender };
        var idx = S.profiles.findIndex(function (x) { return x.name === nm; });
        if (idx >= 0) S.profiles[idx] = item; else S.profiles.unshift(item);
        if (S.profiles.length > 20) S.profiles.length = 20;
        S.activeProfile = nm; S.profName = '';
        saveState(); render(); showToast('已保存档案「' + nm + '」');
        return;
      }
    }
    if ((el = e.target.closest('[data-prof-load]'))) {
      var li = +el.getAttribute('data-prof-load'), lp = S.profiles[li];
      if (lp) {
        S.bDate = lp.bDate; S.bTime = lp.bTime; S.bLon = lp.bLon || ''; S.bGender = lp.bGender || '';
        S.activeProfile = lp.name; S.palace = null; S.zwPalace = null;
        saveState(); render(); showToast('已加载档案「' + lp.name + '」');
      }
      return;
    }
    if ((el = e.target.closest('[data-prof-del]'))) {
      var di = +el.getAttribute('data-prof-del'), dp = S.profiles[di];
      if (dp) {
        S.profiles.splice(di, 1);
        if (S.activeProfile === dp.name) S.activeProfile = '';
        saveState(); render(); showToast('已删除档案「' + dp.name + '」');
      }
      return;
    }
    if ((el = e.target.closest('[data-nav]'))) {
      var n = el.getAttribute('data-nav');
      S.ms = n === 'now' ? nowMin() : S.ms + (+n) * DAY;
      render(); return;
    }
    if ((el = e.target.closest('[data-cal]'))) {
      S.calM += +el.getAttribute('data-cal');
      if (S.calM < 1) { S.calM = 12; S.calY--; }
      if (S.calM > 12) { S.calM = 1; S.calY++; }
      render(); return;
    }
    if ((el = e.target.closest('[data-day]'))) {
      S.ms = toMs(el.getAttribute('data-day'), '12:00');
      S.palace = null; S.tab = 'today'; render();
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'dIn' || t.id === 'tIn') {
      var d = document.getElementById('dIn').value, tt = document.getElementById('tIn').value;
      if (okDate(d) && okTime(tt)) { S.ms = toMs(d, tt); render(); }
      return;
    }
    if (t.id === 'citySel') { S.bLon = t.value; saveState(); render(); return; }
    if (t.id === 'zwYearIn') { S.zwYear = clampInt(t.value, 1900, 2100, bj(nowMin()).y); render(); return; }
    if (t.hasAttribute('data-mparam')) { S[t.getAttribute('data-mparam')] = t.value; applyMethod(); saveState(); render(); return; }
    if (t.hasAttribute('data-bind')) {
      var k = t.getAttribute('data-bind');
      S[k] = t.value;
      if (k === 'bDate' || k === 'bTime' || k === 'bLon' || k === 'bGender') { S.activeProfile = ''; saveState(); }
      render();
    }
  });

  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.hasAttribute && (e.target.hasAttribute('data-p') || e.target.hasAttribute('data-zwp'))) {
      e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  });

  /* 背景星空：静态绘制，不做动画 */
  function drawSky() {
    var cv = document.getElementById('sky');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = ctx.createRadialGradient(W * 0.5, H * 0.22, 0, W * 0.5, H * 0.22, Math.max(W, H) * 0.7);
    g.addColorStop(0, '#16243f'); g.addColorStop(0.5, '#0b1326'); g.addColorStop(1, '#070b17');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 260; i++) {
      var x = rnd() * W, y = rnd() * H, r = rnd() * 1.1 + 0.2, a = rnd() * 0.6 + 0.2;
      ctx.fillStyle = 'rgba(241,231,208,' + a.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  window.addEventListener('resize', drawSky);
  drawSky();
  loadState();
  applyMethod();
  render();
})();
