/* VFORGE · 만세력 엔진 (100% 브라우저 계산, 서버 호출 없음) */
(function () {
  'use strict';

  var STEMS = '갑을병정무기경신임계';
  var BRANCHES = '자축인묘진사오미신유술해';
  var STEM_H = '甲乙丙丁戊己庚辛壬癸';
  var BRANCH_H = '子丑寅卯辰巳午未申酉戌亥';
  var STEM_EL = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
  var BRANCH_EL = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];
  var STEM_YY = ['양', '음', '양', '음', '양', '음', '양', '음', '양', '음'];
  var BRANCH_YY = ['양', '음', '양', '음', '양', '음', '양', '음', '양', '음', '양', '음'];
  var EL_ORDER = ['목', '화', '토', '금', '수'];
  var EL_SAENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };   // 생
  var EL_GEUK = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };     // 극

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function mod(a, b) { return ((a % b) + b) % b; }

  /* ---------- Julian day ---------- */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4)
      - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function jdFromDate(y, m, d, hour) {
    hour = hour || 0;
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 + hour / 24;
  }
  function jdnToYmd(j) {
    var a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4),
      d2 = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d2 / 4),
      m = Math.floor((5 * e + 2) / 153), day = e - Math.floor((153 * m + 2) / 5) + 1,
      month = m + 3 - 12 * Math.floor(m / 10), year = 100 * b + d2 - 4800 + Math.floor(m / 10);
    return { y: year, m: month, d: day };
  }

  /* ---------- Sun apparent longitude (Meeus 25) ---------- */
  var RAD = Math.PI / 180;
  function sunLong(jd) {
    var T = (jd - 2451545.0) / 36525;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * RAD;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
    var om = (125.04 - 1934.136 * T) * RAD;
    var lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om);
    return mod(lam, 360);
  }
  function findLongitude(target, guess) {
    function f(jd) { var d = sunLong(jd) - target; while (d > 180) d -= 360; while (d < -180) d += 360; return d; }
    var lo = guess - 6, hi = guess + 6, flo = f(lo), fhi = f(hi);
    if (flo * fhi > 0) { lo = guess - 12; hi = guess + 12; flo = f(lo); fhi = f(hi); }
    for (var i = 0; i < 70; i++) {
      var mid = (lo + hi) / 2, fm = f(mid);
      if (flo * fm <= 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
    }
    return (lo + hi) / 2;
  }

  /* 절(節) — 12개, 월 경계 */
  var JEOL = [
    { name: '소한', lon: 285, m: 1, d: 6 },
    { name: '입춘', lon: 315, m: 2, d: 4 },
    { name: '경칩', lon: 345, m: 3, d: 6 },
    { name: '청명', lon: 15, m: 4, d: 5 },
    { name: '입하', lon: 45, m: 5, d: 6 },
    { name: '망종', lon: 75, m: 6, d: 6 },
    { name: '소서', lon: 105, m: 7, d: 7 },
    { name: '입추', lon: 135, m: 8, d: 8 },
    { name: '백로', lon: 165, m: 9, d: 8 },
    { name: '한로', lon: 195, m: 10, d: 8 },
    { name: '입동', lon: 225, m: 11, d: 7 },
    { name: '대설', lon: 255, m: 12, d: 7 }
  ];
  var JEOL_ORDER = { 315: 0, 345: 1, 15: 2, 45: 3, 75: 4, 105: 5, 135: 6, 165: 7, 195: 8, 225: 9, 255: 10, 285: 11 };

  function jeolKst(year, def) {
    return findLongitude(def.lon, jdFromDate(year, def.m, def.d, 0)) + 9 / 24;
  }

  /* ---------- 사주 (연·월·일) ---------- */
  function pillars(y, m, d) {
    var birth = jdFromDate(y, m, d, 12) - 9 / 24; // KST 정오 기준
    // 연주: 입춘 기준
    var lichun = jeolKst(y, JEOL[1]);
    var yearY = birth >= lichun ? y : y - 1;
    var yIdx = mod(yearY - 4, 60);

    // 월주: 출생일 이전 마지막 절
    var list = [];
    [y - 1, y].forEach(function (yy) {
      JEOL.forEach(function (def) { list.push({ t: jeolKst(yy, def), lon: def.lon }); });
    });
    list.sort(function (a, b) { return a.t - b.t; });
    var prev = list[0];
    for (var i = 0; i < list.length; i++) { if (list[i].t <= birth) prev = list[i]; }
    var mo = JEOL_ORDER[prev.lon];
    var mBranch = (2 + mo) % 12;
    var mStem = mod(2 + 2 * (yIdx % 10) + mo, 10);

    var dIdx = mod(jdn(y, m, d) + 49, 60);

    return {
      yearStem: yIdx % 10, yearBranch: yIdx % 12,
      monthStem: mStem, monthBranch: mBranch,
      dayStem: dIdx % 10, dayBranch: dIdx % 12,
      yearGanzhi: STEM_H[yIdx % 10] + BRANCH_H[yIdx % 12],
      monthGanzhi: STEM_H[mStem] + BRANCH_H[mBranch],
      dayGanzhi: STEM_H[dIdx % 10] + BRANCH_H[dIdx % 12],
      monthTerm: prev.lon
    };
  }

  /* ---------- 음력 (삭 + 중기 규칙, KST) ---------- */
  function newMoonJde(k) {
    var T = k / 1236.85;
    var JDE = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T
      - 0.000000150 * T * T * T + 0.00000000073 * T * T * T * T;
    var E = 1 - 0.002516 * T - 0.0000074 * T * T;
    var M = (2.5534 + 29.10535670 * k - 0.0000014 * T * T) * RAD;
    var Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T * T * T) * RAD;
    var F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * RAD;
    var Om = (124.7746 - 1.56375588 * k + 0.0020672 * T * T) * RAD;
    var c = -0.40720 * Math.sin(Mp) + 0.17241 * E * Math.sin(M)
      + 0.01608 * Math.sin(2 * Mp) + 0.01039 * Math.sin(2 * F)
      + 0.00739 * E * Math.sin(Mp - M) - 0.00514 * E * Math.sin(Mp + M)
      + 0.00208 * E * E * Math.sin(2 * M) - 0.00111 * Math.sin(Mp - 2 * F)
      - 0.00057 * Math.sin(Mp + 2 * F) + 0.00056 * E * Math.sin(2 * Mp + M)
      - 0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F)
      + 0.00038 * E * Math.sin(M - 2 * F) - 0.00024 * E * Math.sin(2 * Mp - M)
      - 0.00017 * Math.sin(Om) - 0.00007 * Math.sin(Mp + 2 * M)
      + 0.00004 * Math.sin(2 * Mp - 2 * F) + 0.00004 * Math.sin(3 * M)
      + 0.00003 * Math.sin(Mp + M - 2 * F) + 0.00003 * Math.sin(2 * Mp + 2 * F)
      - 0.00003 * Math.sin(Mp + M + 2 * F) + 0.00003 * Math.sin(Mp - M + 2 * F)
      - 0.00002 * Math.sin(Mp - M - 2 * F) - 0.00002 * Math.sin(3 * Mp + M)
      + 0.00002 * Math.sin(4 * Mp);
    return JDE + c;
  }
  function deltaTDays(y) {
    var t, s;
    if (y < 1986) { t = y - 1975; s = 45.45 + 1.067 * t - t * t / 260 - t * t * t / 718; }
    else if (y < 2005) { t = y - 2000; s = 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t * t * t; }
    else { t = y - 2000; s = 62.92 + 0.32217 * t + 0.005589 * t * t; }
    return s / 86400;
  }
  function kstDayNum(jdUt) { return Math.floor(jdUt + 9 / 24 + 0.5); }

  function newMoonDays(y0, y1) {
    var lo = jdFromDate(y0, 1, 1, 0) - 45, hi = jdFromDate(y1, 12, 31, 0) + 45;
    var k = Math.floor((lo - 2451550.09766) / 29.530588861) - 1, out = [];
    for (;;) {
      var jde = newMoonJde(k);
      var yr = 2000 + (jde - 2451545) / 365.25;
      var jdUt = jde - deltaTDays(yr);
      if (jdUt > hi) break;
      if (jdUt >= lo) out.push(kstDayNum(jdUt));
      k += 1;
    }
    return out;
  }
  var JUNGKI = [300, 330, 0, 30, 60, 90, 120, 150, 180, 210, 240, 270];
  var JUNGKI_MD = [[1, 20], [2, 19], [3, 20], [4, 20], [5, 21], [6, 21], [7, 23], [8, 23], [9, 23], [10, 23], [11, 22], [12, 22]];
  function jungkiDays(y0, y1) {
    var s = {};
    for (var y = y0 - 1; y <= y1 + 2; y++) {
      for (var i = 0; i < 12; i++) {
        var t = findLongitude(JUNGKI[i], jdFromDate(y, JUNGKI_MD[i][0], JUNGKI_MD[i][1], 0));
        s[kstDayNum(t)] = 1;
      }
    }
    return s;
  }
  var lunarCache = {};
  function lunarRows(birthYear) {
    if (lunarCache[birthYear]) return lunarCache[birthYear];
    var y0 = birthYear - 1, y1 = birthYear + 1;
    var starts = newMoonDays(y0 - 1, y1 + 1);
    var jungs = jungkiDays(y0, y1);
    var dj = [];
    for (var y = y0 - 1; y <= y1 + 1; y++) {
      var dnum = kstDayNum(findLongitude(270, jdFromDate(y, 12, 22, 0)));
      var idx = 0;
      for (var i = 0; i < starts.length; i++) { if (starts[i] <= dnum) idx = i; }
      dj.push({ y: y, i: idx });
    }
    var rows = [];
    for (var b = 0; b < dj.length - 1; b++) {
      var i0 = dj[b].i, i1 = dj[b + 1].i;
      if (i1 - i0 <= 0) continue;
      var leapIdx = -1;
      if (i1 - i0 === 13) {
        for (var j = i0; j < i1; j++) {
          var has = false;
          for (var dday = starts[j]; dday < starts[j + 1]; dday++) { if (jungs[dday]) { has = true; break; } }
          if (!has) { leapIdx = j; break; }
        }
      }
      var num = 11, yr2 = dj[b].y, prevNum = 11;
      for (var j2 = i0; j2 < i1; j2++) {
        if (j2 === leapIdx) { rows.push({ start: starts[j2], y: yr2, m: prevNum, leap: true }); continue; }
        rows.push({ start: starts[j2], y: yr2, m: num, leap: false });
        prevNum = num; num += 1;
        if (num > 12) { num = 1; yr2 += 1; }
      }
    }
    lunarCache[birthYear] = rows;
    return rows;
  }
  function solarToLunar(y, m, d) {
    var j = jdn(y, m, d), rows = lunarRows(y);
    for (var i = 0; i < rows.length - 1; i++) {
      if (rows[i].start <= j && j < rows[i + 1].start) {
        return { y: rows[i].y, m: rows[i].m, d: j - rows[i].start + 1, leap: rows[i].leap };
      }
    }
    return null;
  }
  function lunarToSolar(y, m, d, leap) {
    var rows = lunarRows(y);
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].y === y && rows[i].m === m && !!rows[i].leap === !!leap) {
        return jdnToYmd(rows[i].start + d - 1);
      }
    }
    return null;
  }

  /* ---------- 오행 / 십신 ---------- */
  function elementOfStem(s) { return STEM_EL[s]; }
  function elementOfBranch(b) { return BRANCH_EL[b]; }

  // 십신: 다른 글자(other: {el, yy})가 일간(day: {el, yy})에게 하는 관계
  function tenGod(dayEl, dayYy, otherEl, otherYy) {
    var same = dayYy === otherYy;
    if (otherEl === dayEl) return same ? '비견' : '겁재';
    if (EL_SAENG[dayEl] === otherEl) return same ? '식신' : '상관';
    if (EL_GEUK[dayEl] === otherEl) return same ? '편재' : '정재';
    if (EL_GEUK[otherEl] === dayEl) return same ? '편관' : '정관';
    return same ? '편인' : '정인'; // 생을 받는 경우
  }

  // 지지 관계 (내 일지 vs 2027 미토)
  var YUKHAP = { 자: '축', 축: '자', 인: '해', 해: '인', 묘: '술', 술: '묘', 진: '유', 유: '진', 사: '신', 신: '사', 오: '미', 미: '오' };
  var CHUNG = { 자: '오', 오: '자', 축: '미', 미: '축', 인: '신', 신: '인', 묘: '유', 유: '묘', 진: '술', 술: '진', 사: '해', 해: '사' };
  var SAMHAP = [{ set: ['신', '자', '진'], el: '수' }, { set: ['해', '묘', '미'], el: '목' }, { set: ['인', '오', '술'], el: '화' }, { set: ['사', '유', '축'], el: '금' }];

  function branchRelation(myBranch) {
    var me = BRANCHES[myBranch];
    if (YUKHAP[me] === '미') return { type: '합', label: '오미 육합', desc: '내 일지와 2027년 미토가 육합(六合)으로 묶입니다. 사람과 인연이 자연스럽게 이어지고, 도와주는 손길이 생기는 자리예요.' };
    if (CHUNG[me] === '미') return { type: '충', label: '축미 충', desc: '내 일지와 2027년 미토가 충(沖)입니다. 변화가 크게 느껴질 수 있지만, 그만큼 묵은 것을 정리하기 좋은 해예요.' };
    for (var i = 0; i < SAMHAP.length; i++) {
      if (SAMHAP[i].set.indexOf(me) >= 0 && SAMHAP[i].set.indexOf('미') >= 0) {
        return { type: '삼합', label: '해묘미 삼합(목)', desc: '내 일지가 2027년 미토와 삼합(三合)의 한 자리를 이룹니다. 목(木) 기운이 모여 배움과 성장 쪽으로 힘이 실리는 해예요.' };
      }
    }
    if (me === '미') return { type: '본인', label: '미미(未未)', desc: '2027년이 내 일지와 같은 자리입니다. 내 색이 진해지는 해라, 고집과 소신을 구분해서 쓰면 좋아요.' };
    if (me === '술') return { type: '형', label: '축술미 삼형', desc: '내 일지가 2027년 미토와 형(刑)의 자리에 놓입니다. 말과 서류에서 오해가 생기기 쉬우니 계약·메시지는 한 번 더 확인하세요.' };
    return { type: '무관', label: '특별한 합·충 없음', desc: '내 일지와 2027년 미토 사이에 큰 합이나 충은 없습니다. 튀지 않게, 내 페이스대로 쌓기 좋은 해예요.' };
  }

  function computeFortune(solar, opts) {
    opts = opts || {};
    var p = pillars(solar.y, solar.m, solar.d);
    var hasHour = (typeof opts.hourBranch === 'number' && opts.hourBranch >= 0 && opts.hourBranch <= 11);
    var hb = hasHour ? opts.hourBranch : null;
    var hourStem = hasHour ? mod(p.dayStem * 2 + hb, 10) : null;

    var counts = {}; EL_ORDER.forEach(function (el) { counts[el] = 0; });
    var letters = [[p.yearStem, 'stem'], [p.yearBranch, 'branch'], [p.monthStem, 'stem'],
      [p.monthBranch, 'branch'], [p.dayStem, 'stem'], [p.dayBranch, 'branch']];
    if (hasHour) letters.push([hourStem, 'stem'], [hb, 'branch']);
    letters.forEach(function (x) {
      counts[x[1] === 'stem' ? STEM_EL[x[0]] : BRANCH_EL[x[0]]] += 1;
    });
    var dayEl = STEM_EL[p.dayStem], dayYy = STEM_YY[p.dayStem];

    // 2027 정미년
    var s2027 = { stem: 3, branch: 7 }; // 丁 未
    var god2027 = tenGod(dayEl, dayYy, STEM_EL[s2027.stem], STEM_YY[s2027.stem]);
    var godBranch = tenGod(dayEl, dayYy, BRANCH_EL[s2027.branch], BRANCH_YY[s2027.branch]);

    // 부족한 오행 (0인 것 우선, 없으면 최소)
    var zero = EL_ORDER.filter(function (el) { return counts[el] === 0; });
    var min = Math.min.apply(null, EL_ORDER.map(function (el) { return counts[el]; }));
    var weak = zero.length ? zero : EL_ORDER.filter(function (el) { return counts[el] === min; });
    var maxN = Math.max.apply(null, EL_ORDER.map(function (el) { return counts[el]; }));
    var strong = EL_ORDER.filter(function (el) { return counts[el] === maxN; });

    return {
      solar: solar,
      pillars: p,
      hasHour: hasHour,
      hourBranch: hb,
      hourStem: hourStem,
      hourGanzhi: hasHour ? STEM_H[hourStem] + BRANCH_H[hb] : null,
      letterCount: hasHour ? 8 : 6,
      dayStemIdx: p.dayStem,
      dayElement: dayEl,
      dayYy: dayYy,
      counts: counts,
      weak: weak,
      strong: strong,
      god2027: god2027,
      godBranch: godBranch,
      relation: branchRelation(p.dayBranch),
      zodiac: BRANCHES[p.yearBranch],
      zodiacHanja: BRANCH_H[p.yearBranch]
    };
  }

  window.VFManseryeok = {
    computeFortune: computeFortune,
    solarToLunar: solarToLunar,
    lunarToSolar: lunarToSolar,
    STEMS: STEMS, BRANCHES: BRANCHES, STEM_H: STEM_H, BRANCH_H: BRANCH_H,
    STEM_EL: STEM_EL, BRANCH_EL: BRANCH_EL, STEM_YY: STEM_YY, EL_ORDER: EL_ORDER,
    tenGod: tenGod
  };
})();
