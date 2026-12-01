/* VFORGE · 무료 타로 & 2027 신년운세 — UI */
(function () {
  'use strict';

  var D = window.VFData, EX = window.VFEXTRA, PS = window.VFPERSONAS, SHOP = window.VF_SHOP || {};
  var E = window.VFManseryeok;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SITE = 'https://dondo9700-png.github.io/2027-tarot/';

  var DAILY_HELLO = {
    starlight: '오늘의 별이 이렇게 빛나고 있어요. 카드를 한 장 눌러 볼까요?',
    dosa: '오늘 기운부터 보자. 카드 한 장 뽑아 뒀다.',
    buddy: '오늘 기운 나왔어! 카드 눌러봐ㅋㅋ',
    analyst: '오늘 날짜와 일진으로 계산한 결과입니다. 카드를 확인해 주세요.'
  };

  var DAILY_GOD = {
    '비견': '내 페이스대로 밀어붙이기 좋은 날이에요. 남과 비교하면 하루가 길어집니다.',
    '겁재': '돈과 사람이 함께 움직이는 날. 지갑을 열기 전에 한 번만 세어 보세요.',
    '식신': '먹고 만들고 나누기 좋은 날. 결과물 하나를 남겨 보세요.',
    '상관': '말이 잘 나오는 날이에요. 한 마디가 오래 남으니 골라서 하세요.',
    '편재': '뜻밖의 연락이 오는 날. 작은 기회는 그냥 지나갑니다.',
    '정재': '꾸준히 해온 일이 숫자로 남는 날. 정산과 정리에 좋아요.',
    '편관': '압박이 오는 날. 미뤄둔 어려운 일을 오전에 끝내면 편해집니다.',
    '정관': '자리가 잡히는 날. 윗사람 앞에서 한 마디 해도 좋아요.',
    '편인': '혼자만의 생각이 깊어지는 날. 답은 조용한 곳에 있어요.',
    '정인': '도움을 받는 날. 부탁할 게 있다면 오늘이 좋습니다.'
  };
  var DAILY_EL = {
    목: '새로 시작하는 기운이 도는 날. 아침에 하나만 시작해 보세요.',
    화: '드러내는 기운이 강한 날. 표현이 곧 기회가 됩니다.',
    토: '가운데를 잡는 날. 정리와 식사가 운을 만들어요.',
    금: '끊어내는 기운. 미뤄둔 결정을 오늘 처리하세요.',
    수: '흐르는 기운. 기록하고 잠을 채우면 좋습니다.'
  };
  var POS = [
    { name: '지금의 나', desc: '지금 내 마음' },
    { name: '흐르는 기운', desc: '오늘의 흐름' },
    { name: '한마디', desc: '오늘 챙길 것' }
  ];

  /* ---------------- util ---------------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }
  function copyText(text, ok) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(ok); }, function () { fb(text, ok); });
    } else fb(text, ok);
  }
  function fb(text, ok) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(ok); } catch (e) { toast('복사가 안 되면 주소를 직접 복사해 주세요.'); }
    document.body.removeChild(ta);
  }
  function shareText(title, text) {
    if (navigator.share) navigator.share({ title: title, text: text, url: SITE }).catch(function () {});
    else copyText(text + '\n' + SITE, '요약과 링크를 복사했어요. 붙여넣기만 하면 돼요.');
  }
  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  var typingTimer = null;
  function speak(el, text) {
    if (!el) return;
    if (typingTimer) { clearInterval(typingTimer); typingTimer = null; }
    el.classList.remove('is-typing');
    if (reduceMotion) { el.textContent = text; return; }
    el.textContent = '';
    el.classList.add('is-typing');
    var i = 0;
    typingTimer = setInterval(function () {
      i += 1; el.textContent = text.slice(0, i);
      if (i >= text.length) { clearInterval(typingTimer); typingTimer = null; el.classList.remove('is-typing'); }
    }, 20);
  }

  /* ---------------- 아트 ---------------- */
  var ART = {
    fool: '<circle cx="50" cy="25" r="9"/><path d="M50 34v27"/><path d="M50 43l-13 10M50 43l13-6"/><path d="M50 61l-9 21M50 61l10 20"/><path d="M75 18l1.7 4.6 4.6 1.7-4.6 1.7L75 30l-1.7-4.4-4.6-1.7 4.6-1.7z" fill="#f0d7a4" stroke="none"/>',
    magician: '<circle cx="50" cy="22" r="8"/><path d="M50 30v18"/><path d="M50 48c-8 0-13 6-13 12s5 12 13 12 13-6 13-12-5-12-13-12z"/><path d="M50 48c-6 0-9 5-9 10"/><path d="M72 26v22M66 37h12"/><circle cx="72" cy="20" r="3" fill="#f0d7a4" stroke="none"/>',
    priestess: '<path d="M60 20a30 30 0 1 0 0 60a24 24 0 1 1 0-60z"/><path d="M28 26v48M72 26v48" opacity=".55"/><path d="M22 22h12M66 22h12" opacity=".55"/><circle cx="50" cy="50" r="3" fill="#f0d7a4" stroke="none"/>',
    empress: '<path d="M50 78S24 62 24 44c0-9 12-14 26 2 14-16 26-11 26-2 0 18-26 34-26 34z"/><circle cx="38" cy="24" r="3" fill="#f0d7a4" stroke="none"/><circle cx="50" cy="18" r="3" fill="#f0d7a4" stroke="none"/><circle cx="62" cy="24" r="3" fill="#f0d7a4" stroke="none"/>',
    emperor: '<rect x="30" y="36" width="40" height="40" rx="3"/><path d="M22 76h56"/><path d="M50 36V22"/><path d="M36 30c0-8 4-12 8-12s4 6 6 6 2-6 6-6 8 4 8 12" opacity=".8"/><path d="M50 16v-6" opacity=".8"/>',
    hierophant: '<circle cx="50" cy="30" r="14"/><path d="M50 44v38"/><path d="M50 58h14M50 66h10M50 74h14"/><path d="M22 76h56" opacity=".5"/><path d="M50 12v6M32 20l4 4M68 20l-4 4" opacity=".7"/>',
    lovers: '<circle cx="41" cy="50" r="18"/><circle cx="59" cy="50" r="18"/><path d="M50 20l1.6 4.4 4.4 1.6-4.4 1.6L50 32l-1.6-4.4L44 26l4.4-1.6z" fill="#f0d7a4" stroke="none"/><path d="M18 80h64" opacity=".5"/>',
    chariot: '<rect x="28" y="34" width="44" height="26" rx="4"/><circle cx="38" cy="72" r="8"/><circle cx="62" cy="72" r="8"/><path d="M50 30V16M36 22h28" opacity=".7"/><path d="M50 34v26" opacity=".5"/>',
    strength: '<circle cx="35" cy="42" r="12"/><circle cx="65" cy="42" r="12"/><path d="M35 54c0 10 6 20 15 24c9-4 15-14 15-24"/><path d="M50 18l1.6 4.4 4.4 1.6-4.4 1.6L50 30l-1.6-4.4L44 26l4.4-1.6z" fill="#f0d7a4" stroke="none"/>',
    hermit: '<rect x="36" y="44" width="28" height="30" rx="4"/><path d="M50 44V32"/><path d="M38 32h24l-4-8H42z"/><path d="M50 52v14M44 59h12" opacity=".7"/><path d="M24 80h52" opacity=".4"/><circle cx="50" cy="24" r="2" fill="#f0d7a4" stroke="none"/>',
    wheel: '<circle cx="50" cy="50" r="28"/><circle cx="50" cy="50" r="8"/><path d="M50 22v56M22 50h56M30 30l40 40M70 30L30 70"/>',
    justice: '<path d="M50 20v58M30 78h40M50 28l-22 8M50 28l22 8"/><path d="M18 44a10 10 0 0 0 20 0" opacity=".9"/><path d="M62 44a10 10 0 0 0 20 0" opacity=".9"/><circle cx="50" cy="20" r="3" fill="#f0d7a4" stroke="none"/>',
    hanged: '<path d="M50 14v22"/><path d="M64 36L36 36 50 84z"/><path d="M28 36h44" opacity=".6"/><path d="M36 84h28" opacity=".4"/>',
    death: '<path d="M30 20h40M30 80h40"/><path d="M30 20c0 18 20 22 20 30s-20 12-20 30"/><path d="M70 20c0 18-20 22-20 30s20 12 20 30"/><path d="M42 74h16" opacity=".6"/>',
    temperance: '<path d="M26 34h20l-10 20z"/><path d="M54 66h20l-10-20z"/><path d="M46 54c8-6 8-14 8-20" stroke-dasharray="3 3"/><path d="M24 24h24M52 76h24" opacity=".5"/><circle cx="50" cy="20" r="2.5" fill="#f0d7a4" stroke="none"/>',
    devil: '<circle cx="40" cy="54" r="12"/><circle cx="60" cy="54" r="12"/><path d="M40 42c0-8 4-12 10-12"/><path d="M34 26l-8-10M66 26l8-10" opacity=".8"/><path d="M50 66v10M44 76h12" opacity=".6"/>',
    tower: '<path d="M34 78V38l16-14 16 14v40z"/><path d="M30 78h40"/><path d="M54 42l-9 14h9l-5 12" fill="none" stroke="#f0d7a4"/><path d="M42 78v-12h8v12" opacity=".6"/>',
    star: '<path d="M50 14l10.6 24.4 26.4.6-20.4 16.6 8.2 25.4L50 65.6 25.2 81l8.2-25.4L13 39l26.4-.6z"/><circle cx="50" cy="14" r="2.4" fill="#f0d7a4" stroke="none"/>',
    moon: '<path d="M62 18a34 34 0 1 0 0 64a27 27 0 1 1 0-64z"/><circle cx="78" cy="30" r="2" fill="#f0d7a4" stroke="none"/><circle cx="84" cy="44" r="1.4" fill="#f0d7a4" stroke="none"/><circle cx="72" cy="14" r="1.4" fill="#f0d7a4" stroke="none"/>',
    sun: '<circle cx="50" cy="50" r="18"/><path d="M50 18v-8M50 82v8M18 50h-8M82 50h8M28 28l-6-6M72 72l6 6M72 28l6-6M28 72l-6 6"/><circle cx="50" cy="50" r="6" fill="#f0d7a4" stroke="none" opacity=".7"/>',
    judgement: '<path d="M22 62a28 28 0 0 1 56 0"/><path d="M50 34V14"/><path d="M40 22l10-8 10 8"/><path d="M18 74h64M26 84h48" opacity=".45"/><circle cx="50" cy="62" r="6" opacity=".7"/>',
    world: '<ellipse cx="50" cy="50" rx="26" ry="34"/><ellipse cx="50" cy="50" rx="12" ry="16" opacity=".6"/><circle cx="50" cy="10" r="3" fill="#f0d7a4" stroke="none"/><circle cx="50" cy="90" r="3" fill="#f0d7a4" stroke="none"/><circle cx="16" cy="50" r="3" fill="#f0d7a4" stroke="none"/><circle cx="84" cy="50" r="3" fill="#f0d7a4" stroke="none"/>'
  };
  function artSvg(name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 100 100" fill="none" stroke="#d9b06a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'
      + (ART[name] || ART.star) + '</svg>';
  }
  var BACK = '<svg viewBox="0 0 100 100" fill="none" stroke="#d9b06a" stroke-width="1.1">'
    + '<circle cx="50" cy="50" r="36" opacity=".55"/><circle cx="50" cy="50" r="28" opacity=".4"/>'
    + '<g opacity=".7"><path d="M50 20c6 8 6 22 0 30c-6-8-6-22 0-30z"/><path d="M50 80c6-8 6-22 0-30c-6 8-6 22 0 30z"/>'
    + '<path d="M20 50c8 6 22 6 30 0c-8-6-22-6-30 0z"/><path d="M80 50c-8 6-22 6-30 0c8-6 22-6 30 0z"/>'
    + '<path d="M29 29c10 2 20 10 21 21c-11-1-19-11-21-21z"/><path d="M71 71c-10-2-20-10-21-21c11 1 19 11 21 21z"/>'
    + '<path d="M71 29c-2 10-10 20-21 21c1-11 11-21 21-21z"/><path d="M29 71c2-10 10-20 21-21c-1 11-11 21-21 21z"/></g>'
    + '<circle cx="50" cy="50" r="4.5" fill="#d9b06a" stroke="none"/>'
    + '<path d="M50 6v6M50 88v6M6 50h6M88 50h6" opacity=".6"/></svg>';

  /* ---------------- state ---------------- */
  var state = {
    persona: PS[0],
    name: '',
    solar: null,
    hourBranch: null,
    note: '',
    f: null,
    tarot: null,
    tab: 'daily'
  };

  /* ---------------- personas ---------------- */
  var castRow = $('castRow');
  function renderCast() {
    castRow.innerHTML = PS.map(function (p) {
      return '<button class="cast-item' + (p.id === state.persona.id ? ' is-on' : '') + '" type="button" data-p="' + p.id + '" aria-pressed="' + (p.id === state.persona.id) + '">'
        + '<img src="' + p.avatar + '" alt="" width="52" height="52" loading="lazy">'
        + '<b>' + esc(p.name) + '</b><span>' + esc(p.tagline) + '</span></button>';
    }).join('');
    Array.prototype.forEach.call(castRow.querySelectorAll('.cast-item'), function (b) {
      b.addEventListener('click', function () { setPersona(b.dataset.p); });
    });
  }
  function guideEls(tab) {
    var cap = tab.charAt(0).toUpperCase() + tab.slice(1);
    return { img: $('avatar' + cap), name: $('name' + cap), role: $('role' + cap), bubble: $('bubble' + cap) };
  }
  function setPersona(id) {
    var p = PS.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    state.persona = p;
    renderCast();
    ['daily', 'tarot', 'fortune'].forEach(function (t) {
      var g = guideEls(t);
      if (g.img) g.img.src = p.avatar;
      if (g.name) g.name.textContent = p.name;
      if (g.role) g.role.textContent = p.role;
    });
    var active = guideEls(state.tab).bubble;
    if (state.tab === 'daily') { renderDaily(); }
    else if (state.tab === 'tarot') speak(active, state.tarot ? p.drawPrompt : p.welcomeTarot);
    else speak(active, state.f ? p.resultIntro : (state.step === 2 ? p.step2 : state.step === 3 ? p.step3 : p.welcomeFortune));
    if (state.f) renderFortune();
    if (state.tab === 'tarot' && window.__vforgeTarotRedraw) window.__vforgeTarotRedraw();
  }

  /* ---------------- tabs ---------------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      tabs.forEach(function (o) {
        var on = o === t;
        o.classList.toggle('is-active', on);
        o.setAttribute('aria-selected', on ? 'true' : 'false');
        $('panel-' + o.dataset.tab).classList.toggle('is-active', on);
      });
      state.tab = t.dataset.tab;
      var g = guideEls(state.tab);
      if (state.tab === 'daily') renderDaily();
      else if (state.tab === 'tarot') speak(g.bubble, state.tarot ? state.persona.drawPrompt : state.persona.welcomeTarot);
      else speak(g.bubble, state.f ? state.persona.resultIntro : state.persona.welcomeFortune);
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ================= 오늘의 기운 ================= */
  function todayDate() {
    var d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), dow: d.getDay() };
  }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];

  function dailySeed(t) {
    var s = t.y * 10000 + t.m * 100 + t.d;
    if (state.solar) s = s * 31 + state.solar.y * 7 + state.solar.m * 13 + state.solar.d * 17 + (state.hourBranch == null ? 0 : state.hourBranch + 1) * 101;
    return hashSeed('vforge-daily-' + s);
  }

  function renderDaily() {
    var t = todayDate();
    var p = state.persona;
    var info = E.computeFortune({ y: t.y, m: t.m, d: t.d });
    var todayEl = info.dayElement;
    var rnd = mulberry32(dailySeed(t));
    var card = D.cards[Math.floor(rnd() * D.cards.length)];
    var rev = rnd() < 0.42;
    var reading = rev ? card.rev : card.up;
    var line, who = p.call(state.name);

    if (state.solar) {
      var b = E.computeFortune(state.solar, { hourBranch: state.hourBranch });
      var god = E.tenGod(b.dayElement, b.dayYy, todayEl, info.dayYy);
      line = who + '에게 오늘은 ‘' + god + '’의 기운이 흐릅니다. ' + (DAILY_GOD[god] || '');
      state.dailyGod = god;
    } else {
      line = '오늘은 ' + todayEl + ' 기운이 도는 날이에요. ' + DAILY_EL[todayEl];
      state.dailyGod = null;
    }
    var color = D.elements[todayEl].color, num = ((t.y + t.m + t.d) % 9) + 1;

    var body = $('dailyBody');
    body.innerHTML = ''
      + '<div class="daily-head">'
      + '<p class="daily-date">' + t.y + '년 ' + t.m + '월 ' + t.d + '일 ' + DOW[t.dow] + '요일</p>'
      + '<p class="daily-iljin">오늘의 일진 <b>' + esc(info.pillars.dayGanzhi) + '</b> · ' + todayEl + ' 기운</p>'
      + '</div>'
      + '<button class="card3d daily-card' + (state.dailyOpen ? ' flipped' : '') + '" id="dailyCard" type="button" aria-label="오늘의 타로 카드 보기">'
      + '<span class="face face--back">' + BACK + '</span>'
      + '<span class="face face--front' + (rev ? ' is-rev' : '') + '"></span></button>'
      + '<p class="daily-tap' + (state.dailyOpen ? ' is-off' : '') + '">카드를 눌러 오늘의 카드를 확인하세요</p>'
      + '<div class="daily-line"><p>' + esc(line) + '</p></div>'
      + '<div class="lucky daily-lucky">'
      + '<div><span>오늘의 색</span><b>' + esc(color) + '</b></div>'
      + '<div><span>오늘의 숫자</span><b>' + num + '</b></div>'
      + '</div>'
      + '<div class="daily-advice"><span>오늘 챙길 것</span><p>' + esc(reading.act) + '</p></div>'
      + shopOne(todayEl, '오늘의 기운을 채우는 한 가지')
      + '<p class="disclosure">이 페이지에는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받는 링크가 포함되어 있습니다.</p>'
      + '<div class="share-row"><button class="btn btn--ghost" id="dailyShare" type="button">오늘 기운 공유</button>'
      + '<button class="btn btn--ghost" id="dailyGo" type="button">2027년 내 운세 →</button></div>';

    var cardBtn = $('dailyCard');
    function fillDailyFront() {
      var fr = cardBtn.querySelector('.face--front');
      if (!fr || fr.childNodes.length || !cardBtn.classList.contains('flipped')) return;
      fr.innerHTML = '<span class="num">' + esc(card.n) + '</span>'
        + '<span class="art">' + artSvg(card.art) + '</span>'
        + '<span class="nm">' + esc(card.kr) + '</span>'
        + '<span class="kw">' + esc(reading.kw) + '</span>'
        + '<span class="badge">' + (rev ? '역방향' : '정방향') + '</span>';
    }
    if (state.dailyOpen) setTimeout(fillDailyFront, 60);
    cardBtn.addEventListener('click', function () {
      state.dailyOpen = true;
      cardBtn.classList.add('flipped');
      setTimeout(fillDailyFront, reduceMotion ? 0 : 180);
      var tap = body.querySelector('.daily-tap');
      if (tap) tap.classList.add('is-off');
      speak($('bubbleDaily'), tarotLine(p, card, rev, '오늘'));
    });
    $('dailyShare').addEventListener('click', function () {
      shareText(p.shareTitle, '오늘의 기운: ' + info.pillars.dayGanzhi + '일 · ' + todayEl + ' 기운, 카드는 ' + card.kr + '(' + (rev ? '역' : '정') + '). ' + reading.act);
    });
    $('dailyGo').addEventListener('click', function () {
      document.querySelector('.tab[data-tab="fortune"]').click();
    });
    speak($('bubbleDaily'), DAILY_HELLO[p.id] || DAILY_HELLO.starlight);
  }

  function shopOne(el, title) {
    var s = SHOP[el];
    if (!s) return '';
    return '<div class="shop-head"><h3>' + esc(title) + '</h3><p>' + el + ' 기운에 맞춰 골랐어요. 안 사도 괜찮습니다.</p></div>'
      + '<div class="shop-list"><a class="shop-item is-match" href="' + esc(s.url) + '" target="_blank" rel="sponsored noopener noreferrer">'
      + '<span class="glyph">' + el + '</span><span class="tx"><b>' + esc(s.name) + '</b><span>' + esc(s.note)
      + ' <em>오늘의 추천</em></span></span>'
      + '<span class="go">보기 →</span></a></div>';
  }

  /* ================= 타로 3장 ================= */
  var spread = $('spread'), drawBtn = $('drawBtn'), tResult = $('tarotResult');
  var tState = { picked: [], flipped: [false, false, false], drawn: false };

  function shuffled(n) {
    var a = [], i, j, t;
    for (i = 0; i < n; i++) a.push(i);
    for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function renderSlots() {
    spread.innerHTML = '';
    POS.forEach(function (p, i) {
      var slot = document.createElement('div');
      slot.className = 'slot';
      slot.innerHTML = '<button class="card3d" type="button" data-i="' + i + '" aria-label="' + (i + 1) + '번째 카드, ' + esc(p.name) + '">'
        + '<span class="face face--back">' + BACK + '</span><span class="face face--front" aria-hidden="true"></span></button>'
        + '<p class="pos"><b>' + esc(p.name) + '</b>' + esc(p.desc) + '</p>';
      spread.appendChild(slot);
    });
    Array.prototype.forEach.call(spread.querySelectorAll('.card3d'), function (btn) {
      btn.addEventListener('click', function () { onFlip(parseInt(btn.dataset.i, 10)); });
    });
  }
  function draw() {
    var deck = shuffled(D.cards.length);
    tState.picked = [0, 1, 2].map(function () {
      return { card: D.cards[deck.pop()], rev: Math.random() < 0.42 };
    });
    tState.flipped = [false, false, false];
    tState.drawn = true;
    tResult.hidden = true; tResult.innerHTML = '';
    renderSlots();
    Array.prototype.forEach.call(spread.querySelectorAll('.card3d'), function (btn, i) {
      var p = tState.picked[i], front = btn.querySelector('.face--front');
      if (p.rev) front.classList.add('is-rev');
      front.innerHTML = '<span class="num">' + esc(p.card.n) + '</span><span class="art">' + artSvg(p.card.art) + '</span>'
        + '<span class="nm">' + esc(p.card.kr) + '</span><span class="kw">' + esc(p.rev ? p.card.rev.kw : p.card.up.kw) + '</span>'
        + '<span class="badge">' + (p.rev ? '역방향' : '정방향') + '</span>';
      front.setAttribute('aria-hidden', 'false');
      setTimeout(function () { btn.classList.add('dealt'); }, reduceMotion ? 0 : i * 100);
    });
    drawBtn.textContent = '다시 뽑기';
    speak($('bubbleTarot'), state.persona.drawPrompt);
  }
  function onFlip(i) {
    var p = state.persona;
    if (!tState.drawn) { speak($('bubbleTarot'), p.welcomeTarot); return; }
    if (tState.flipped[i]) return;
    var btn = spread.querySelector('.card3d[data-i="' + i + '"]');
    tState.flipped[i] = true;
    btn.classList.add('flipped');
    var left = tState.flipped.filter(function (f) { return !f; }).length;
    if (left === 2) speak($('bubbleTarot'), p.flip1);
    else if (left === 1) speak($('bubbleTarot'), p.flip2);
    else {
      speak($('bubbleTarot'), p.flipDone);
      setTimeout(renderTarotReading, reduceMotion ? 60 : 560);
    }
  }
  function tarotLine(p, card, rev, pos) {
    var r = rev ? card.rev : card.up;
    var tpl = p.cardTpl[Math.floor((card.n.length + pos.length) % p.cardTpl.length)];
    return tpl.replace('{kr}', card.kr).replace('{pos}', pos).replace('{kw}', r.kw).replace('{act}', r.act);
  }
  function renderTarotReading() {
    var p = state.persona, pk = tState.picked;
    var colors = {}, best = 0, color = pk[0].card.color;
    pk.forEach(function (x) { colors[x.card.color] = (colors[x.card.color] || 0) + 1; });
    Object.keys(colors).forEach(function (c) { if (colors[c] > best) { best = colors[c]; color = c; } });
    var num = (pk.reduce(function (a, x) { return a + parseInt(x.card.num, 10); }, 0) % 9) || 9;
    var rows = pk.map(function (x, i) {
      var r = x.rev ? x.card.rev : x.card.up;
      return '<article class="rcard">'
        + '<h3><span class="dot"></span>' + esc(POS[i].name) + ' · ' + esc(x.card.kr)
        + '<span class="badge" style="margin-left:auto">' + (x.rev ? '역방향' : '정방향') + '</span></h3>'
        + '<p class="meta">' + esc(x.card.en) + ' · ' + esc(r.kw) + '</p>'
        + '<p>' + esc(tarotLine(p, x.card, x.rev, POS[i].name)) + '</p>'
        + '<p class="meta">카드의 속뜻 · ' + esc(r.msg) + '</p>'
        + '</article>';
    }).join('');
    tResult.innerHTML = '<div class="lucky"><div><span>오늘의 색</span><b>' + esc(color) + '</b></div>'
      + '<div><span>오늘의 숫자</span><b>' + num + '</b></div></div>'
      + rows
      + '<div class="share-row"><button class="btn btn--ghost" id="tarotShare" type="button">결과 공유</button>'
      + '<button class="btn btn--ghost" id="tarotCopy" type="button">요약 복사</button></div>';
    tResult.hidden = false;
    var txt = '오늘의 타로: ' + pk.map(function (x) { return x.card.kr + '(' + (x.rev ? '역' : '정') + ')'; }).join(' · ');
    $('tarotShare').addEventListener('click', function () { shareText(p.shareTitle, txt); });
    $('tarotCopy').addEventListener('click', function () { copyText(txt + '\n' + SITE, '요약을 복사했어요.'); });
  }
  drawBtn.addEventListener('click', draw);
  window.__vforgeTarotRedraw = function () {
    if (!tState.drawn) return;
    if (tState.flipped.filter(function (x) { return x; }).length === 3) renderTarotReading();
  };

  /* ================= 2027 운세 ================= */
  var ySel = $('bYear'), mSel = $('bMonth'), dSel = $('bDay'), tSel = $('bTime');
  var leapWrap = $('leapWrap'), leapBox = $('bLeap'), formError = $('formError');
  var fResult = $('fortuneResult');
  var cal = 'solar';
  state.step = 1;

  (function fill() {
    var html = '', y;
    for (y = 2027; y >= 1930; y--) html += '<option value="' + y + '">' + y + '</option>';
    ySel.innerHTML = '<option value="">선택</option>' + html;
    html = '';
    for (y = 1; y <= 12; y++) html += '<option value="' + y + '">' + y + '</option>';
    mSel.innerHTML = '<option value="">선택</option>' + html;
    rebuildDays();
  })();
  var dayVal = '';
  function rebuildDays() {
    var y = +ySel.value, m = +mSel.value;
    var max = cal === 'lunar' ? 30 : (y && m ? new Date(y, m, 0).getDate() : 31);
    var html = '<option value="">선택</option>';
    for (var d = 1; d <= max; d++) html += '<option value="' + d + '">' + d + '</option>';
    dSel.innerHTML = html;
    dSel.value = (dayVal && +dayVal <= max) ? dayVal : '';
  }
  ySel.addEventListener('change', function () { rebuildDays(); });
  mSel.addEventListener('change', function () { rebuildDays(); });
  dSel.addEventListener('change', function () { dayVal = dSel.value; });
  Array.prototype.forEach.call(document.querySelectorAll('.seg'), function (b) {
    b.addEventListener('click', function () {
      cal = b.dataset.cal;
      Array.prototype.forEach.call(document.querySelectorAll('.seg'), function (o) {
        var on = o === b;
        o.classList.toggle('is-active', on);
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      leapWrap.hidden = cal !== 'lunar';
      rebuildDays();
    });
  });

  function goStep(n) {
    state.step = n;
    Array.prototype.forEach.call(document.querySelectorAll('.step'), function (s) {
      s.classList.toggle('is-on', +s.dataset.step === n);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.steps .st'), function (s, i) {
      s.classList.toggle('is-on', i < n);
    });
    var p = state.persona;
    if (n === 2) speak($('bubbleFortune'), p.step2);
    else if (n === 3) speak($('bubbleFortune'), p.step3);
    else speak($('bubbleFortune'), p.step1);
    if (n === 1) { var u = $('uName'); if (u && !reduceMotion) setTimeout(function () { u.focus(); }, 260); }
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-next]'), function (b) {
    b.addEventListener('click', function () {
      state.name = ($('uName').value || '').trim().slice(0, 12);
      if (+b.dataset.next === 3 && (!ySel.value || !mSel.value || !dSel.value)) {
        formError.hidden = false;
        formError.textContent = '생년월일을 연도·월·일 모두 골라 주세요.';
        return;
      }
      formError.hidden = true;
      goStep(+b.dataset.next);
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-prev]'), function (b) {
    b.addEventListener('click', function () { goStep(+b.dataset.prev); });
  });

  $('fortuneForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    formError.hidden = true;
    state.name = ($('uName').value || '').trim().slice(0, 12);
    var y = +ySel.value, m = +mSel.value, d = +dSel.value;
    if (!y || !m || !d) {
      formError.hidden = false;
      formError.textContent = '생년월일을 연도·월·일 모두 골라 주세요.';
      return;
    }
    var solar = { y: y, m: m, d: d }, note = '';
    if (cal === 'lunar') {
      var conv = E.lunarToSolar(y, m, d, leapBox.checked);
      if (!conv) {
        formError.hidden = false;
        formError.textContent = '음력 ' + y + '년 ' + m + '월 ' + d + '일' + (leapBox.checked ? '(윤달)' : '') + '은 달력에 없는 날짜예요. 윤달 표시나 날짜를 확인해 주세요.';
        speak($('bubbleFortune'), state.persona.step3);
        return;
      }
      solar = conv;
      note = '음력 ' + y + '년 ' + m + '월 ' + d + '일' + (leapBox.checked ? ' (윤달)' : '') + ' → 양력 ' + conv.y + '년 ' + conv.m + '월 ' + conv.d + '일';
    }
    var hb = parseInt(tSel.value, 10);
    state.solar = solar;
    state.note = note;
    state.hourBranch = hb >= 0 ? hb : null;
    state.f = E.computeFortune(solar, { hourBranch: state.hourBranch });
    renderFortune();
    speak($('bubbleFortune'), state.persona.resultIntro);
    setTimeout(function () { fResult.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }, 140);
  });

  function birthSeed() {
    if (!state.solar) return hashSeed('vforge-' + new Date().toDateString());
    return hashSeed('vforge-' + state.solar.y + '-' + state.solar.m + '-' + state.solar.d + '-' + (state.hourBranch == null ? 'x' : state.hourBranch));
  }

  function renderFortune() {
    var f = state.f, p = state.persona;
    if (!f) return;
    var dm = D.dayMaster[f.dayStemIdx];
    var god = D.sipsin[f.god2027] || { title: '', line: '' };
    var weak = f.weak.filter(function (el) { return f.counts[el] === 0; });
    var weakList = weak.length ? weak : f.weak;
    var weakEl = weakList[0];
    var maxN = Math.max.apply(null, E.EL_ORDER.map(function (el) { return f.counts[el]; }));
    var who = p.call(state.name);
    var title = state.name ? esc(state.name) + '님의 2027' : esc(p.call('')) + '의 2027';

    var bars = E.EL_ORDER.map(function (el) {
      var n = f.counts[el], pct = Math.round((n / f.letterCount) * 100), isW = weakList.indexOf(el) >= 0;
      return '<div class="bar-row' + (isW ? ' is-weak' : '') + '"><span class="el">' + el + '</span>'
        + '<span class="track"><span class="fill" style="width:' + pct + '%;background:' + D.elements[el].hex + '"></span></span>'
        + '<span class="n">' + n + '</span></div>';
    }).join('');

    var pillarBox = '<div class="pillar-box">'
      + '<div class="pillar"><span>연주</span><b>' + esc(f.pillars.yearGanzhi) + '</b><i>' + esc(f.zodiac) + '띠</i></div>'
      + '<div class="pillar"><span>월주</span><b>' + esc(f.pillars.monthGanzhi) + '</b><i>절기 기준</i></div>'
      + '<div class="pillar"><span>일주</span><b>' + esc(f.pillars.dayGanzhi) + '</b><i>나의 중심</i></div>'
      + (f.hasHour ? '<div class="pillar"><span>시주</span><b>' + esc(f.hourGanzhi) + '</b><i>태어난 때</i></div>' : '')
      + '</div>';

    var seed = birthSeed();
    var rnd = mulberry32(seed);
    var idxs = [], k;
    while (idxs.length < 3) { k = Math.floor(rnd() * D.cards.length); if (idxs.indexOf(k) < 0) idxs.push(k); }
    var cards = idxs.map(function (ci, i) {
      var card = D.cards[ci], rev = rnd() < 0.42, r = rev ? card.rev : card.up;
      return '<div class="mini-card"><div class="mini-art' + (rev ? ' is-rev' : '') + '">' + artSvg(card.art) + '</div>'
        + '<div class="mini-tx"><p class="mini-pos">' + esc(POS[i].name) + '</p>'
        + '<p class="mini-name">' + esc(card.kr) + ' <span>' + (rev ? '역방향' : '정방향') + '</span></p>'
        + '<p class="mini-line">' + esc(tarotLine(p, card, rev, POS[i].name)) + '</p></div></div>';
    }).join('');

    fResult.innerHTML = ''
      + '<div class="result-head">'
      + '<p class="eyebrow">2027 정미년 · 붉은 양의 해</p>'
      + '<h2>' + title + '</h2>'
      + '<p class="sub">' + esc(D.yearText.body) + '</p>'
      + '<div class="chip-row"><span class="chip">일간 ' + dm.hanja + ' · ' + dm.name + '</span>'
      + '<span class="chip">' + esc(f.zodiac) + '띠</span><span class="chip">2027 ' + esc(f.god2027) + ' · ' + esc(god.title) + '</span>'
      + '<span class="chip">' + (weakList.length ? esc(weakList.join('·')) + ' 부족' : '오행 고름') + '</span>'
      + (state.note ? '<span class="chip">' + esc(state.note) + '</span>' : '') + '</div>'
      + '</div>'
      + pillarBox
      + '<section class="sec"><h3><span class="no">01</span>그대라는 사람</h3>'
      + '<p class="narr">' + esc(p.s1) + '</p>'
      + '<p>' + esc(EX.person[f.dayStemIdx].text) + '</p>'
      + '<div class="tag-wrap"><span class="tag good">강점 ' + esc(EX.person[f.dayStemIdx].good.join(' · ')) + '</span>'
      + '<span class="tag warn">주의 ' + esc(EX.person[f.dayStemIdx].bad.join(' · ')) + '</span></div>'
      + '</section>'
      + '<section class="sec"><h3><span class="no">02</span>2027년 흐름</h3>'
      + '<p class="narr">' + esc(p.s2) + '</p>'
      + '<div class="sub"><h4>재물 <span class="chip mini">' + esc(f.god2027) + '</span></h4>'
      + '<p class="lead-in">' + esc(p.money) + '</p><p>' + esc(dm.money) + '</p></div>'
      + '<div class="sub"><h4>일 · 사업</h4><p class="lead-in">' + esc(p.work) + '</p><p>' + esc(dm.work) + '</p></div>'
      + '<div class="sub"><h4>관계</h4><p class="lead-in">' + esc(p.people) + '</p><p>' + esc(dm.people) + '</p>'
      + '<p class="meta">' + esc(f.relation.desc) + '</p></div>'
      + '<p class="meta">올해의 키워드 · ' + esc(god.line) + '</p>'
      + '</section>'
      + '<section class="sec"><h3><span class="no">03</span>타로 3장 조언</h3>'
      + '<p class="narr">' + esc(p.s3) + '</p><div class="mini-cards">' + cards + '</div></section>'
      + '<section class="sec"><h3><span class="no">04</span>부족한 오행 개운템</h3>'
      + '<p class="narr">' + esc(p.s4) + '</p>'
      + '<div class="chart">' + bars + '</div>'
      + '<div class="weak-box"><span class="swatch" style="background:' + D.elements[weakEl].hex + '"></span>'
      + '<div><h4>' + esc(weakList.join('·')) + ' 기운 채우기</h4>'
      + weakList.map(function (el) { return '<p>' + esc(EX.elementLine[el]) + '</p>'; }).join('')
      + '<p class="kv">행운의 색 ' + esc(D.elements[weakEl].color) + ' · 방향 ' + esc(D.elements[weakEl].dir) + ' · 숫자 ' + esc(D.elements[weakEl].nums) + '</p></div></div>'
      + '<p class="disclosure">이 페이지에는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받는 링크가 포함되어 있습니다.</p>'
      + '<div class="shop-list">' + shopList(weakList) + '</div>'
      + '</section>'
      + '<div class="share-row"><button class="btn btn--ghost" id="fShare" type="button">친구에게 공유</button>'
      + '<button class="btn btn--ghost" id="fCopy" type="button">요약 복사</button></div>'
      + '<p class="closing">“' + esc(p.closing) + '”</p>';

    fResult.hidden = false;

    $('fShare').addEventListener('click', function () {
      shareText(p.shareTitle, who + '의 2027: ‘' + f.god2027 + ' — ' + god.title + '’. ' + dm.name + '의 해래요. 무료로 봤어요.');
    });
    $('fCopy').addEventListener('click', function () {
      copyText('2027 정미년 · ' + (state.name ? state.name + '님' : '나') + '의 운세\n'
        + '일간 ' + dm.name + ' · 2027 ' + f.god2027 + ' — ' + god.title + '\n'
        + '부족한 오행: ' + weakList.join('·') + '\n무료로 보기 → ' + SITE, '요약을 복사했어요.');
    });
  }

  function shopList(weakList) {
    return ['목', '화', '토', '금', '수'].map(function (el) {
      var s = SHOP[el];
      if (!s) return '';
      var match = weakList.indexOf(el) >= 0;
      return '<a class="shop-item' + (match ? ' is-match' : '') + '" href="' + esc(s.url) + '" target="_blank" rel="sponsored noopener noreferrer">'
        + '<span class="glyph">' + el + '</span><span class="tx"><b>' + esc(s.name) + '</b><span>' + esc(s.note)
        + (match ? ' <em>지금 필요한 기운</em>' : '') + '</span></span>'
        + '<span class="go">보기 →</span></a>';
    }).join('');
  }

  /* ---------------- init ---------------- */
  renderCast();
  renderSlots();
  renderDaily();
  setPersona(PS[0].id);
  void D.yearText.intro;
})();
