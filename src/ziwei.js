/* 紫微斗数（三合派常见排法）：命宫、身宫、十二宫、五行局、紫微与十四主星、
 * 六吉星（左辅、右弼、文昌、文曲、天魁、天钺）、禄存、天马、六煞星（擎羊、陀罗、火星、铃星、地空、地劫）、
 * 星曜亮度（庙旺得利平不陷）、四化、大限、三方四正与流年。
 * 四化表中庚干一项各派有差异，页面会注明。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./bazi-extra.js'));
  else root.QimenZiwei = factory(root.QimenBazi);
})(typeof self !== 'undefined' ? self : this, function (BZ) {
  'use strict';
  var DZ = '子丑寅卯辰巳午未申酉戌亥'.split('');
  var TG = '甲乙丙丁戊己庚辛壬癸'.split('');
  var ROLES = ['命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '交友', '官禄', '田宅', '福德', '父母'];
  var LN_ROLES = ['流命', '流兄', '流夫', '流子', '流财', '流疾', '流迁', '流友', '流官', '流田', '流福', '流父'];
  var JU_NAME = { 水: 2, 木: 3, 金: 4, 土: 5, 火: 6 };
  var JU_LABEL = { 2: '水二局', 3: '木三局', 4: '金四局', 5: '土五局', 6: '火六局' };
  var mod = function (n, m) { return ((n % m) + m) % m; };

  // 四化：[化禄, 化权, 化科, 化忌]
  var SIHUA = {
    甲: ['廉贞', '破军', '武曲', '太阳'], 乙: ['天机', '天梁', '紫微', '太阴'],
    丙: ['天同', '天机', '文昌', '廉贞'], 丁: ['太阴', '天同', '天机', '巨门'],
    戊: ['贪狼', '太阴', '右弼', '天机'], 己: ['武曲', '贪狼', '天梁', '文曲'],
    庚: ['太阳', '武曲', '太阴', '天同'], 辛: ['巨门', '太阳', '文曲', '文昌'],
    壬: ['天梁', '紫微', '左辅', '武曲'], 癸: ['破军', '巨门', '太阴', '贪狼']
  };
  var SH_NAME = ['禄', '权', '科', '忌'];

  // 十四主星及主要辅煞星在十二地支宫（子..亥）的传统亮度（庙/旺/得/利/平/不/陷）
  var BRIGHT = {
    紫微: '平庙庙旺得旺庙庙旺旺得旺',
    天机: '庙陷得旺利平庙陷得旺利平',
    太阳: '陷不旺庙旺旺庙得得平陷陷',
    武曲: '旺庙得利庙平旺庙得利庙平',
    天同: '旺不利平平庙陷不旺平平庙',
    廉贞: '平利庙平利陷平利庙平利陷',
    天府: '庙庙庙得庙得旺庙得旺庙得',
    太阴: '庙庙陷陷陷陷陷平利旺旺庙',
    贪狼: '旺庙平利庙陷旺庙平利庙陷',
    巨门: '旺不庙庙陷旺旺不庙庙陷旺',
    天相: '庙庙庙陷得得庙得庙陷得得',
    天梁: '庙旺庙庙旺陷庙旺陷得旺陷',
    七杀: '旺庙庙旺旺平旺庙庙平旺平',
    破军: '庙旺得陷旺平庙旺得陷旺平',
    文昌: '得庙陷利得庙陷利得庙陷利',
    文曲: '得庙平旺得庙陷旺得庙陷旺',
    擎羊: '陷庙·陷庙·平庙·陷庙·',
    陀罗: '·庙陷·庙陷·庙陷·庙陷',
    火星: '平得庙利陷得庙利陷得庙平',
    铃星: '陷陷庙庙得得庙得得陷庙陷'
  };

  // 天魁、天钺（按年干：甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸兔蛇藏，六辛逢马虎）
  var KUI_YUE = {
    甲: [1, 7], 戊: [1, 7], 庚: [1, 7],
    乙: [0, 8], 己: [0, 8],
    丙: [11, 9], 丁: [11, 9],
    壬: [3, 5], 癸: [3, 5],
    辛: [6, 2]
  };
  // 禄存（按年干）
  var LUCUN = { 甲: 2, 乙: 3, 丙: 5, 丁: 6, 戊: 5, 己: 6, 庚: 8, 辛: 9, 壬: 11, 癸: 0 };

  var STAR_MEAN = {
    紫微: '尊贵、统领', 天机: '机智、善变', 太阳: '光明、外放', 武曲: '财星、刚毅', 天同: '福星、温和', 廉贞: '原则、多情',
    天府: '稳重、守成', 太阴: '细腻、内敛', 贪狼: '多才、欲望', 巨门: '口才、是非', 天相: '辅佐、重礼', 天梁: '荫庇、清高',
    七杀: '孤勇、果决', 破军: '开创、耗变',
    左辅: '平辈助力、辅佐', 右弼: '贵人助力、机敏', 文昌: '文才、科甲', 文曲: '才艺、口才',
    天魁: '阳贵人、机遇', 天钺: '阴贵人、暗助', 禄存: '财禄、稳守', 天马: '变动、奔波生财',
    擎羊: '刚烈、冲动刑伤', 陀罗: '拖延、纠缠固执', 火星: '急躁、爆发力', 铃星: '隐忍、突发波折',
    地空: '空想、波动耗散', 地劫: '劫耗、起伏突破'
  };

  // 紫微星位置：局数 ju，农历日 day（1..30），返回地支序（子=0）
  function ziweiPos(ju, day) {
    var x = 0;
    while ((day + x) % ju !== 0) x++;
    var q = (day + x) / ju;
    var base = 2 + (q - 1);                       // 以寅宫为 1
    return mod(x % 2 === 1 ? base - x : base + x, 12);
  }

  function brightOf(name, b) {
    var s = BRIGHT[name];
    if (!s) return '';
    var ch = s.charAt(b);
    return ch === '·' ? '' : ch;
  }

  // 三方四正：本宫、对宫(+6)、三合宫(+4, +8)
  function sanfang(branchI) {
    var b = mod(branchI, 12);
    return { self: b, dui: mod(b + 6, 12), tri1: mod(b + 4, 12), tri2: mod(b + 8, 12) };
  }

  // o: { lunarYear, month(1..12), leap, day, hourIdx(子=0..亥=11), male }
  function chart(o) {
    var ys = mod(o.lunarYear - 4, 10), yb = mod(o.lunarYear - 4, 12);
    var yStem = TG[ys];
    var m = o.month;
    if (o.leap && o.day > 15) m = m % 12 + 1;     // 闰月：十五日以后按下个月算
    var h = o.hourIdx;
    var ming = mod(2 + (m - 1) - h, 12), shen = mod(2 + (m - 1) + h, 12);
    // 五虎遁：寅宫天干
    var yin = (mod(ys, 5) * 2 + 2) % 10;
    var stemOf = function (b) { return (yin + mod(b - 2, 12)) % 10; };
    var nay = BZ.nayin(stemOf(ming), ming);
    var el = nay.charAt(nay.length - 1);
    var ju = JU_NAME[el];
    var zw = ziweiPos(ju, o.day);
    var tf = mod(4 - zw, 12);
    var stars = {};   // 地支序 → { name, type } 数组
    var put = function (b, n, type) { b = mod(b, 12); (stars[b] = stars[b] || []).push({ name: n, type: type }); };
    // 紫微系（逆行）
    put(zw, '紫微', 'main'); put(zw - 1, '天机', 'main'); put(zw - 3, '太阳', 'main');
    put(zw - 4, '武曲', 'main'); put(zw - 5, '天同', 'main'); put(zw - 8, '廉贞', 'main');
    // 天府系（顺行）
    put(tf, '天府', 'main'); put(tf + 1, '太阴', 'main'); put(tf + 2, '贪狼', 'main');
    put(tf + 3, '巨门', 'main'); put(tf + 4, '天相', 'main'); put(tf + 5, '天梁', 'main');
    put(tf + 6, '七杀', 'main'); put(tf + 10, '破军', 'main');
    // 六吉星：左辅右弼（按月）、文昌文曲（按时）、天魁天钺（按年干）
    put(4 + (m - 1), '左辅', 'lucky'); put(10 - (m - 1), '右弼', 'lucky');
    put(10 - h, '文昌', 'lucky'); put(4 + h, '文曲', 'lucky');
    var ky = KUI_YUE[yStem];
    put(ky[0], '天魁', 'lucky'); put(ky[1], '天钺', 'lucky');
    // 禄存（按年干）与天马（按年支三合）
    var lc = LUCUN[yStem];
    put(lc, '禄存', 'lucky');
    var maPos = [2, 11, 8, 5][yb % 4]; // 申子辰→寅(2), 巳酉丑→亥(11), 寅午戌→申(8), 亥卯未→巳(5)
    put(maPos, '天马', 'lucky');
    // 六煞星：擎羊陀罗（禄存前后）、火星铃星（年支三合+时辰）、地空地劫（亥起子时逆顺）
    put(lc + 1, '擎羊', 'sha'); put(lc - 1, '陀罗', 'sha');
    var huoStart = [2, 3, 1, 9][yb % 4]; // 申子辰→寅(2), 巳酉丑→卯(3), 寅午戌→丑(1), 亥卯未→酉(9)
    var lingStart = [10, 10, 3, 10][yb % 4]; // 寅午戌→卯(3), 其余→戌(10)
    put(huoStart + h, '火星', 'sha'); put(lingStart + h, '铃星', 'sha');
    put(11 - h, '地空', 'sha'); put(11 + h, '地劫', 'sha');
    // 四化
    var sh = SIHUA[yStem], hua = {};
    sh.forEach(function (st, i) { hua[st] = SH_NAME[i]; });
    // 大限：阳男阴女顺行，阴男阳女逆行
    var forward = (ys % 2 === 0) === !!o.male;
    var palaces = [];
    for (var b = 0; b < 12; b++) {
      var role = ROLES[mod(ming - b, 12)];
      var step = forward ? mod(b - ming, 12) : mod(ming - b, 12);
      palaces.push({
        branch: DZ[b], branchI: b, stem: TG[stemOf(b)], role: role, isShen: b === shen,
        stars: (stars[b] || []).map(function (st) {
          return { name: st.name, type: st.type, bright: brightOf(st.name, b), hua: hua[st.name] || '', mean: STAR_MEAN[st.name] || '' };
        }),
        daxian: [ju + 10 * step, ju + 10 * step + 9]
      });
    }
    return {
      lunarYear: o.lunarYear, yearGZ: yStem + DZ[yb], ming: DZ[ming], mingI: ming, shen: DZ[shen], shenI: shen,
      ju: ju, juName: JU_LABEL[ju], nayin: nay, ziwei: DZ[zw], forward: forward,
      sihua: sh.map(function (st, i) { return '化' + SH_NAME[i] + '：' + st; }),
      usedMonth: m, palaces: palaces
    };
  }

  // 流年：根据公历/农历年份推流年命宫、流年十二宫、流年四化与对应虚岁大限
  function liunian(zc, year) {
    var ys = mod(year - 4, 10), yb = mod(year - 4, 12);
    var sh = SIHUA[TG[ys]], huaMap = {};
    sh.forEach(function (st, i) { huaMap[st] = SH_NAME[i]; });
    var roles = {};
    for (var b = 0; b < 12; b++) roles[b] = LN_ROLES[mod(yb - b, 12)];
    var age = year - zc.lunarYear + 1;
    var daxianP = null;
    for (var i = 0; i < zc.palaces.length; i++) {
      var p = zc.palaces[i];
      if (age >= p.daxian[0] && age <= p.daxian[1]) { daxianP = p.branchI; break; }
    }
    return {
      year: year, gz: TG[ys] + DZ[yb], age: age,
      mingBranchI: yb, mingBranch: DZ[yb],
      daxianBranchI: daxianP, roles: roles, huaMap: huaMap,
      sihua: sh.map(function (st, i) { return '化' + SH_NAME[i] + '：' + st; })
    };
  }

  return {
    chart: chart, ziweiPos: ziweiPos, brightOf: brightOf, sanfang: sanfang, liunian: liunian,
    SIHUA: SIHUA, BRIGHT: BRIGHT, STAR_MEAN: STAR_MEAN, ROLES: ROLES, LN_ROLES: LN_ROLES
  };
});
