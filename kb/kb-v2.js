/* ── 03_keytools.js ── */
/* KEYTOOLS (2026-10-21, Aissa): ABC key next to the PC-keyboard icon (type English without leaving the
   page, on screen and on the physical keyboard, Ctrl+Space) and the key-feedback control next to the mic
   (tap: the sound panel - sound / vibration / mute, packs, volume). Every key has its own voice, like a
   real keyboard: top row brighter, bottom row deeper, never "tic tic tic". Packs = one WAV sprite each
   in /sounds/, fetched only when chosen; Classic and Melody are generated, so the default costs nothing. */
(function () {
  var T = window.KB_T || function (k) { return k; };
  var ABC_ROWS = [['q','w','e','r','t','y','u','i','o','p'], ['a','s','d','f','g','h','j','k','l'],
                  ['SHIFT','z','x','c','v','b','n','m','BSP']];
  var nativeRows = ROWS.map(function (r) { return r.slice(); });
  window.abcOn = false;
  window.KEYTOOLS = true;   /* the feedback control below owns vibration */

  /* ---------- ABC: English on screen + physical keyboard passes Latin through ---------- */
  var origBuild = buildKB, origShift = toggleShift, origIns = ins, origBsp = bsp;
  function setRows(rows) { ROWS.length = 0; rows.forEach(function (r) { ROWS.push(r.slice()); }); }
  function abcKeys() {
    var kb = document.getElementById('kbrows');
    kb.querySelectorAll('.key[data-ch]').forEach(function (b) {
      var c = b.dataset.ch, shown = shiftOn ? c.toUpperCase() : c;
      b.innerHTML = shown;
      b.onclick = function () { ins(shown); if (shiftOn) toggleShift(); };
    });
    var sp = kb.querySelector('.k-space');
    if (sp) sp.innerHTML = '<span class="sp-lbl">English</span>';
  }
  buildKB = function () { origBuild(); if (window.abcOn) abcKeys(); };
  toggleShift = function () {
    if (!window.abcOn) return origShift();
    shiftOn = !shiftOn;
    document.querySelectorAll('.k-shift').forEach(function (b) { b.classList.toggle('active', shiftOn); });
    abcKeys();
  };
  window.toggleAbc = function () {
    window.abcOn = !window.abcOn;
    var ctrl = nativeRows[nativeRows.length - 1];
    setRows(window.abcOn ? ABC_ROWS.concat([ctrl]) : nativeRows);
    shiftOn = false;
    buildKB();
    document.getElementById('abc-btn').classList.toggle('on', window.abcOn);
    if (typeof toast === 'function') toast(window.abcOn ? '🔤 ' + T('English (ABC)') + ' · Ctrl+' + T('Space') : '⌨\uFE0F ' + T('Back to your keyboard'));
    document.getElementById('arabic-text').focus({preventScroll: true});
  };
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'Space') { e.preventDefault(); window.toggleAbc(); }
  }, true);

  /* ---------- key feedback: sound / vibration / mute + packs ---------- */
  /* desktop Chrome has navigator.vibrate but never vibrates; iPhone has none: phones with touch only */
  var canVibrate = 'vibrate' in navigator && !/iPhone|iPad|iPod/.test(navigator.userAgent)
                   && window.matchMedia('(pointer:coarse)').matches;
  var VOL = {low: 0.35, medium: 0.65, high: 1};
  var st = {mode: 'sound', pack: 'melody', level: 'medium'};   /* Melody = the default sound for new visitors (Aissa 2026-11-23); a saved choice is kept */
  try { var saved = JSON.parse(localStorage.getItem('kactylFeedback') || 'null'); if (saved) st = Object.assign(st, saved); } catch (e) {}
  if (!VOL[st.level]) st.level = 'medium';
  if (st.mode === 'vibrate' && !canVibrate) st.mode = 'sound';
  if (st.pack === 'cartoon' || st.pack === 'duck') { st.pack = 'classic'; try { localStorage.setItem('kactylFeedback', JSON.stringify(st)); } catch (e) {} }   /* packs removed 2026-11-09 */
  function save() { try { localStorage.setItem('kactylFeedback', JSON.stringify(st)); } catch (e) {} }

  var ac = null, master = null, verb = null, sprites = {}, manifest = null;
  function ctx() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    master.gain.cancelScheduledValues(ac.currentTime); master.gain.value = VOL[st.level];
    return ac;
  }
  /* start the audio engine while the visitor reads, never on the first tap: creating it blocks the page
     (measured 2.7-4.3 s on the first key, often the Roman key). Created suspended; the first tap only resumes it. */
  (window.requestIdleCallback || function (f) { return setTimeout(f, 1500); })(function () { try { ctx(); } catch (e) {} }, { timeout: 4000 });
  function loadManifest() {
    if (manifest) return Promise.resolve(manifest);
    return fetch('/sounds/packs.json').then(function (r) { return r.json(); }).then(function (m) { manifest = m; return m; });
  }
  function loadPack(id) {
    if (sprites[id] || id === 'classic' || id === 'melody' || GEN[id]) return Promise.resolve(sprites[id]);
    return loadManifest().then(function (m) {
      return fetch('/sounds/' + id + '.wav').then(function (r) { return r.arrayBuffer(); })
        .then(function (buf) { return new Promise(function (ok, no) { ctx().decodeAudioData(buf, ok, no); }); })
        .then(function (audio) { sprites[id] = {audio: audio, map: m[id].sprite}; return sprites[id]; });
    });
  }

  /* ---- where the key sits: row 0 = top (bright "tic") ... last row = bottom (deep "toc") ---- */
  var PHYS_ROW = {}, pos = {row: 1, rows: 3, col: 0}, lastT = 0, speed = 1, role = 'key', lastCh = '';
  ['qwertyuiop[]', "asdfghjkl;'", 'zxcvbnm,./'].forEach(function (r, i) {
    r.split('').forEach(function (c, j) { PHYS_ROW[c] = [i + 1, j]; });
  });
  '1234567890-='.split('').forEach(function (c, j) { PHYS_ROW[c] = [0, j]; });
  function screenPos(ch) {
    for (var i = 0; i < ROWS.length - 1; i++) {
      var j = ROWS[i].indexOf(ch);
      if (j >= 0) return {row: i, rows: ROWS.length - 1, col: j};
    }
    return null;
  }

  var lastV = -1;
  function voice(n) {             /* which of n variations, pitch and gain for THIS press */
    /* the row sets the register (top brighter, bottom deeper), and EVERY press picks another voice in
       that register, never the same twice in a row: "tic tac toc tic", even on one key (Aissa 2026-10-21:
       one fixed voice per key sounded "tic tic tic tic") */
    var f = pos.rows > 1 ? pos.row / (pos.rows - 1) : 0.5, c = f * (n - 1), opts = [];
    for (var i = 0; i < n; i++) if (Math.abs(i - c) <= 1.6 && i !== lastV) opts.push(i);
    if (!opts.length) opts = [Math.round(c)];
    var v = opts[Math.floor(Math.random() * opts.length)]; lastV = v;
    return {v: v, rate: 1 + (0.5 - f) * 0.07 + (Math.random() - 0.5) * 0.06,
            gain: (0.8 + Math.random() * 0.2) * speed, f: f, h: Math.random()};
  }


  /* Classic: a warm "tock" (soft attack, wooden body, short natural decay), different per key */
  var noiseBuf = null;
  function noise() {
    var a = ctx();
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, Math.ceil(a.sampleRate * 0.03), a.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = a.createBufferSource(); s.buffer = noiseBuf; return s;
  }
  function tone(freq, t, peak, decay, type) {
    var a = ctx(), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq * 1.04, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.012);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + decay + 0.01);
  }
  function classic(r) {
    var a = ctx(), t = a.currentTime + 0.001, k = voice(6), g = k.gain;
    var low = {key: 150 + (1 - k.f) * 70 + k.h * 25, space: 105, del: 135, enter: 120}[r];
    var mid = {key: 820 + (1 - k.f) * 420 + k.h * 160, space: 520, del: 700, enter: 640}[r];
    var n = noise(), bp = a.createBiquadFilter(), ng = a.createGain();
    bp.type = 'bandpass'; bp.frequency.value = {key: 2600 + (1 - k.f) * 1200 + k.h * 500, space: 1700, del: 2100, enter: 1900}[r]; bp.Q.value = 1.1;
    ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.16 * g, t + 0.0008);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + (r === 'space' ? 0.03 : 0.012));
    n.connect(bp); bp.connect(ng); ng.connect(master); n.start(t); n.stop(t + 0.035);
    tone(low, t, 0.20 * g, r === 'space' ? 0.075 : 0.042);
    tone(mid, t, 0.055 * g, r === 'space' ? 0.03 : 0.018, 'triangle');
    if (r === 'enter') { tone(low * 0.8, t + 0.045, 0.16 * g, 0.06); tone(mid * 1.3, t + 0.045, 0.05 * g, 0.02, 'triangle'); }
  }

  /* Melody: a warm plucked string + a small room, walking the page language's own scale like a tune */
  var LANG = (document.documentElement.lang || 'en').toLowerCase().split('-')[0];
  var SCALES = {hijaz: [0, 1, 4, 5, 7, 8, 10], bhairav: [0, 1, 4, 5, 7, 8, 11], in: [0, 1, 5, 7, 8],
                penta: [0, 2, 4, 7, 9], minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11]};
  var SCALE_NAME = {hijaz: 'Maqam Hijaz', bhairav: 'Raga Bhairav', in: 'Japanese In', penta: 'Pentatonic',
                    minor: 'Minor', major: 'Major'};
  var SCALE_OF = {ar: 'hijaz', fa: 'hijaz', ur: 'hijaz', ps: 'hijaz', sd: 'hijaz', ckb: 'hijaz', ku: 'hijaz', ug: 'hijaz',
                  hi: 'bhairav', mr: 'bhairav', ne: 'bhairav', bn: 'bhairav', gu: 'bhairav', pa: 'bhairav', kn: 'bhairav',
                  te: 'bhairav', ta: 'bhairav', ml: 'bhairav', as: 'bhairav', or: 'bhairav', si: 'bhairav',
                  ja: 'in', zh: 'penta', ko: 'penta', th: 'penta', lo: 'penta', km: 'penta', my: 'penta', vi: 'penta',
                  am: 'penta', ti: 'penta', ha: 'penta', yo: 'penta', ig: 'penta', so: 'penta',
                  ru: 'minor', uk: 'minor', be: 'minor', bg: 'minor', sr: 'minor', mk: 'minor', el: 'minor', hy: 'minor', ka: 'minor'};
  var scaleKey = SCALE_OF[LANG] || 'major', scale = SCALES[scaleKey], plucks = {}, degree = 4;
  /* Melody (Aissa 2026-11-09: "so lovely nobody wants to mute it"): a music-box / kalimba tine - a round sine body,
     a quiet octave and a small metallic shimmer that fades first - walking the page language's own scale in short
     phrases that lean back home, in a small warm room. Space breathes on a low note, Enter plays a little cadence. */
  function room() {
    if (verb) return verb;
    var a = ctx(), len = Math.floor(a.sampleRate * 0.8), ir = a.createBuffer(2, len, a.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = ir.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    }
    var cv = a.createConvolver(); cv.buffer = ir;
    var wet = a.createGain(); wet.gain.value = 0.14; cv.connect(wet); wet.connect(master);
    verb = cv; return verb;
  }
  var tineOut = null;
  function tineBus() {                                   /* one shared soft filter + room for every note */
    if (tineOut) return tineOut;
    var a = ctx(), lp = a.createBiquadFilter(), g = a.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.3;
    g.gain.value = 0.9; lp.connect(g); g.connect(master); g.connect(room());
    tineOut = lp; return tineOut;
  }
  function tine(freq, vel, t) {
    var a = ctx(), bus = tineBus(), dur = 0.85 + (440 / freq) * 0.35;   /* low notes ring a little longer */
    t = t || a.currentTime + 0.002;
    [[1, 1, dur], [2, 0.16, dur * 0.55], [4.07, 0.07, 0.18]].forEach(function (p) {   /* body, octave, shimmer */
      var o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = freq * p[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * vel * p[1], t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + p[2] + 0.02);
    });
  }
  function note(d) { var n = scale.length, o = Math.floor(d / n); return 392 * Math.pow(2, (scale[((d % n) + n) % n] + 12 * o) / 12); }
  var home = 0, phrase = 0;
  function melody(r, ch) {
    var a = ctx(), t = a.currentTime + 0.002, n = scale.length, vel = (0.8 + Math.random() * 0.15) * speed;
    if (r === 'space') {                                 /* a breath: the phrase ends on a low, soft note */
      phrase = 0; degree = Math.round(degree / n) * n;
      tine(note(degree - n), vel * 0.6, t); tine(note(degree - n + 4), vel * 0.22, t + 0.06); return;
    }
    if (r === 'enter') {                                 /* a small cadence up to home */
      [0, 2, 4, n].forEach(function (s, i) { tine(note(s), vel * (0.7 + i * 0.08), t + i * 0.09); });
      degree = 2; phrase = 0; return;
    }
    if (r === 'del') { degree = Math.max(-2, degree - 1); return tine(note(degree), vel * 0.45, t); }
    /* mostly neighbour steps, an occasional leap, and a pull back home as the phrase grows: a tune, not noise */
    var cp = (ch || 'a').codePointAt(0) || 97, step = [1, -1, 1, 2, -1, -2, 1, 3][cp % 8];
    phrase++;
    if (phrase > 4 && Math.abs(degree - home) > 2) step = degree > home ? -1 : 1;
    degree += step;
    if (degree < -2) degree = 0; if (degree > n + 3) degree = n;
    tine(note(degree), vel, t);
  }

  /* Cartoon + Rubber Duck were synthesized beeps beside real recordings: removed (Aissa 2026-11-09).
     GEN stays as the hook for generated packs. */
  var GEN = {};

  function sprite(id, r) {
    var p = sprites[id];
    if (!p) { loadPack(id); return classic(r); }       /* first press while loading */
    var list = p.map[r] || p.map.key, k = voice(list.length);
    var seg = r === 'key' ? list[k.v] : list[Math.floor(Math.random() * list.length)];
    var s = ctx().createBufferSource(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = p.audio; s.playbackRate.value = r === 'key' ? k.rate : 1 + (Math.random() - 0.5) * 0.02;
    g.gain.value = k.gain; s.connect(g); g.connect(master); s.start(0, seg[0], seg[1]);
    if (manifest[id].choke) {                          /* long animal calls: one at a time, the previous fades out */
      if (choked && choked.g) { try { choked.g.gain.setTargetAtTime(0, t, 0.012); choked.s.stop(t + 0.06); } catch (e) {} }
      choked = {s: s, g: g};
    }
  }
  var choked = null;

  playClick = function () {
    var now = performance.now(), dt = now - lastT;
    if (dt < 25) return;                               /* physical key: textarea + handler both fire */
    lastT = now;
    speed = dt < 90 ? 0.72 : (dt < 150 ? 0.86 : 1);    /* fast typing = softer, never tiring */
    var r = role; role = 'key';
    if (st.mode === 'mute') return;
    if (st.mode === 'vibrate') { try { navigator.vibrate({key: 8, space: 10, del: 12, enter: 18}[r] || 8); } catch (e) {} return; }
    try {
      if (st.pack === 'classic') classic(r);
      else if (st.pack === 'melody') melody(r, lastCh);
      else if (GEN[st.pack]) { var a0 = ctx(); GEN[st.pack].play(r, voice(6), a0.currentTime + 0.001); }
      else sprite(st.pack, r);
    } catch (e) {}
  };
  ins = function (ch, snd) {
    role = ch === ' ' ? 'space' : (ch === '\n' ? 'enter' : 'key'); lastCh = ch;
    pos = screenPos(ch) || pos;
    return origIns(ch, snd);
  };
  bsp = function () { role = 'del'; return origBsp(); };
  document.addEventListener('keydown', function (e) {        /* physical keyboard: role + key position */
    role = e.key === ' ' ? 'space' : e.key === 'Backspace' ? 'del' : e.key === 'Enter' ? 'enter' : 'key';
    var c = (CODE2CHAR[e.code] || e.key || '').toLowerCase(), pr = PHYS_ROW[c];
    if (pr) pos = {row: pr[0], rows: 4, col: pr[1]};
    lastCh = e.key && e.key.length === 1 ? e.key : lastCh;
  }, true);

  /* ---------- the button + the panel (tap opens / closes; anchored to the page) ---------- */
  var ICON = {
    sound: '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18.2 6.5a7.6 7.6 0 0 1 0 11"/>',
    vibrate: '<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M11 17.5h2M4.5 9v6M19.5 9v6M2 10.5v3M22 10.5v3"/>',
    mute: '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'
  };
  var TIP = {sound: 'Key sound', vibrate: 'Key vibration', mute: 'Key sound off'};
  var CHECK = '<svg class="kt-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var btn = document.getElementById('snd-btn'), panel = null;
  /* the page's language switch: the panel is rebuilt in the new language next time it opens */
  document.addEventListener('kb:lang', function () { if (panel && !panel.classList.contains('show')) { panel.remove(); panel = null; } if (typeof paint === 'function') paint(); });
  function paint() {
    btn.querySelector('svg').innerHTML = ICON[st.mode];
    btn.classList.toggle('on', st.mode !== 'mute');
    btn.dataset.tip = T(TIP[st.mode]);
    btn.setAttribute('aria-label', T(TIP[st.mode]));
    if (panel) refresh();
  }
  function modes() { return canVibrate ? ['sound', 'vibrate', 'mute'] : ['sound', 'mute']; }
  function seg(el, i) { el.querySelector('.kt-pill').style.transform = 'translateX(' + (i * 100) + '%)'; }
  function refresh() {
    var ms = modes(), lv = ['low', 'medium', 'high'];
    seg(panel.querySelector('.kt-modes'), ms.indexOf(st.mode));
    seg(panel.querySelector('.kt-levels'), lv.indexOf(st.level));
    panel.querySelectorAll('.kt-modes button').forEach(function (b) { b.classList.toggle('on', b.dataset.m === st.mode); });
    panel.querySelectorAll('.kt-levels button').forEach(function (b) { b.classList.toggle('on', b.dataset.l === st.level); });
    panel.querySelectorAll('.kt-row').forEach(function (b) { b.classList.toggle('on', b.dataset.p === st.pack); });
    panel.classList.toggle('kt-muted', st.mode !== 'sound');
  }
  function preview() { role = 'key'; lastT = 0; lastCh = 'k'; pos = {row: 1, rows: 3, col: 4}; playClick(); }
  function build(m) {
    panel = document.createElement('div'); panel.id = 'snd-panel';
    var packs = [{id: 'classic', name: 'Classic', emoji: '⌨\uFE0F', group: 'serious'}]
      .concat(Object.keys(m).map(function (k) { return {id: k, name: m[k].name, emoji: m[k].emoji, group: m[k].group}; }))
      .concat(Object.keys(GEN).map(function (k) { return {id: k, name: GEN[k].name, emoji: GEN[k].emoji, group: 'funny'}; }))
      .concat([{id: 'melody', name: 'Melody', emoji: '🎵', group: 'music'}]);
    var ms = modes(), h = '<div class="kt-title">' + T('Key sound') + '</div>';
    h += '<div class="kt-seg kt-modes" style="--n:' + ms.length + '"><span class="kt-pill"></span>' + ms.map(function (x) {
      return '<button data-m="' + x + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICON[x] + '</svg>' + T({sound: 'Sound', vibrate: 'Vibrate', mute: 'Mute'}[x]) + '</button>';
    }).join('') + '</div>';
    [['serious', 'Serious'], ['calm', 'Calm'], ['funny', 'Funny'], ['fun', 'Gaming'], ['music', 'Music']].forEach(function (g) {
      var ps = packs.filter(function (p) { return p.group === g[0]; });
      if (!ps.length) return;
      h += '<div class="kt-sec">' + T(g[1]) + '</div><div class="kt-list">' + ps.map(function (p) {
        return '<button class="kt-row" data-p="' + p.id + '" data-g="' + g[0] + '"><span class="kt-ico">' + p.emoji + '</span><span class="kt-txt"><b>' + T(p.name) + '</b>' + (p.id === 'melody' ? '<small>' + T('Music box') + ' · ' + T(SCALE_NAME[scaleKey]) + '</small>' : '') + '</span>' + CHECK + '</button>';
      }).join('') + '</div>';
    });
    h += '<div class="kt-sec">' + T('Volume') + '</div><div class="kt-seg kt-levels" style="--n:3"><span class="kt-pill"></span>'
      + ['low', 'medium', 'high'].map(function (l, i) {   /* icons, no words (string audit 2026-11-20): 0 / 1 / 2 sound waves */
          return '<button data-l="' + l + '" aria-label="' + T('Volume') + ' ' + (i + 1) + '/3"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'
            + '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/>' + (i > 0 ? '<path d="M15.5 9a4 4 0 0 1 0 6"/>' : '') + (i > 1 ? '<path d="M18.2 6.5a7.6 7.6 0 0 1 0 11"/>' : '') + '</svg></button>';
        }).join('') + '</div>';
    panel.innerHTML = h;
    /* the card (Aissa 2026-11-23): the sounds as one grid of tiles, icons on a soft tint per group (cool family) */
    panel.classList.add('kt-tiles', 'kt-skin-tint', 'kt-tone-cool');
    var lists = [].slice.call(panel.querySelectorAll('.kt-list')), first = lists[0];   /* one continuous grid, in group order */
    lists.slice(1).forEach(function (l) { while (l.firstChild) first.appendChild(l.firstChild); l.remove(); });
    [].slice.call(panel.querySelectorAll('.kt-sec')).forEach(function (s) { if (!(s.nextElementSibling && s.nextElementSibling.classList.contains('kt-levels'))) s.remove(); });
    document.body.appendChild(panel);
    panel.addEventListener('click', function (e) {
      e.stopPropagation();
      var mb = e.target.closest('.kt-modes button'), lb = e.target.closest('.kt-levels button'), pb = e.target.closest('.kt-row');
      if (mb) { st.mode = mb.dataset.m; save(); paint();
        if (st.mode !== 'sound' && master) master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.015);   /* Mute = silence now, ringing notes too */
        if (st.mode === 'sound') preview(); else if (st.mode === 'vibrate') try { navigator.vibrate(15); } catch (x) {} }
      if (lb) { st.level = lb.dataset.l; save(); paint(); if (master) master.gain.value = VOL[st.level]; preview(); }
      if (pb) { st.pack = pb.dataset.p; st.mode = 'sound'; save(); paint(); loadPack(st.pack).then(preview); }
    });
  }
  function place(glide) {
    if (!panel || !panel.classList.contains('show')) return;
    glide = glide === true;   /* only an explicit open glides; resize / step changes just re-place */
    /* the card hangs from its button, downward (Aissa 2026-11-23: "the dropdown should be to the downside"). When the
       room below is short, the page glides up just enough to show the whole card, the button still in view above
       it; only a window too small for even that lets the card scroll inside. Never cut off, never off screen. */
    var r = btn.getBoundingClientRect(), w = panel.offsetWidth, vh = window.innerHeight;
    panel.style.maxHeight = '';
    var ph = panel.offsetHeight + 12, need = r.bottom + 8 + ph - (vh - 20), canScroll = Math.max(0, r.top - 12);   /* +12: emoji tiles settle a little taller */
    var shift = glide && need > 0 ? Math.min(need, canScroll) : 0;
    if (r.bottom - shift + 8 + ph > vh - 20) panel.style.maxHeight = Math.max(180, vh - 20 - (r.bottom - shift + 8)) + 'px';
    var left = Math.min(Math.max(r.right - w, 8), document.documentElement.clientWidth - w - 8);
    panel.style.left = (left + window.scrollX) + 'px';
    panel.style.top = (r.bottom + 8 + window.scrollY) + 'px';
    panel.style.transformOrigin = (r.left + r.width / 2 - left) + 'px 0';
    if (shift > 0) glidePage(shift);
  }
  /* our own glide (~300 ms, the card's own easing): the browser's smooth scroll was cancelled or delayed by the page */
  function glidePage(dy) {
    var y0 = window.scrollY, t0 = 0, D = 300;
    var ease = function (x) { return 1 - Math.pow(1 - x, 3); };
    (function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / D);
      window.scrollTo(window.scrollX, y0 + dy * ease(k));
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  function openPanel() {
    loadManifest().then(function (m) {
      if (!panel) build(m);
      refresh();
      if (sheet.matches) {                           /* phones: bottom sheet over a dimmed page */
        if (!dim) { dim = document.createElement('div'); dim.id = 'kt-dim'; document.body.appendChild(dim);
                    dim.addEventListener('click', function (e) { e.stopPropagation(); closePanel(); }); }
        dim.classList.add('show');
      }
      panel.classList.add('show'); btn.classList.add('open');
      if (!sheet.matches) place(true);
    });
  }
  var dim = null, sheet = window.matchMedia('(max-width:600px)');
  function closePanel() { if (panel) panel.classList.remove('show'); if (dim) dim.classList.remove('show'); btn.classList.remove('open'); }
  window.addEventListener('resize', place);
  btn.addEventListener('click', function (e) {                   /* tap = open / close the panel */
    e.stopPropagation();
    if (panel && panel.classList.contains('show')) closePanel(); else openPanel();
  });
  document.addEventListener('click', function (e) { if (panel && !e.target.closest('#snd-panel') && !e.target.closest('#snd-btn')) closePanel(); });
  document.addEventListener('keydown', function (e) {             /* Escape closes the sheet, focus goes back to its button */
    if (e.key === 'Escape' && panel && panel.classList.contains('show')) { closePanel(); btn.focus({preventScroll: true}); }
  });
  paint();
  if (st.mode === 'sound' && st.pack !== 'classic' && st.pack !== 'melody' && !GEN[st.pack]) {   /* preload a chosen pack on first touch */
    document.addEventListener('pointerdown', function once() { loadPack(st.pack); document.removeEventListener('pointerdown', once); });
  }
})();;
/* ── 04_emojipanel.js ── */
/* the v2 emoji panel owns the popup: the page's old emoji popup functions become no-ops (from 00_core.js, 2026-11-21) */
(function () {
  window.buildEmoji = function () {};
  window.showEmojiCat = function () {};
  if (typeof ins === 'function') window.insertEmoji = function (em) { ins(em); };
})();
(function () {
  'use strict';
  var T = window.KB_T || function (k) { return k; };
  var CFG = window.EP_CFG || {};
  var LANG = CFG.lang || (document.documentElement.getAttribute('lang') || 'en').split('-')[0];
  var SCRIPT = CFG.script || null;
  var BASE = CFG.base || '/emoji-data/';
  var ep = document.getElementById('epop');
  if (!ep || typeof ins !== 'function') return;

  var KEY = { recent: 'arabi-recent', favs: 'kb-emoji-favs', tones: 'kb-emoji-tones' };
  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var I = {
    recent: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>',
    smileys: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.6"/>',
    people: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20.2c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/>',
    nature: '<path d="M5 19.5C5 11 10 5.5 19.5 4.5 19.5 14 14 19 6.5 19"/><path d="M5 19.5c3-4.2 6.2-6.8 9.8-8.6"/>',
    food: '<path d="M4.5 9.5h12v4.2a5.3 5.3 0 0 1-5.3 5.3H9.8a5.3 5.3 0 0 1-5.3-5.3z"/><path d="M16.5 11.2h1.3a2.6 2.6 0 0 1 0 5.2h-1.6"/><path d="M8.6 3.6c0 1 .9 1.5.9 2.6M12.2 3.6c0 1 .9 1.5.9 2.6"/>',
    activities: '<circle cx="12" cy="12" r="9"/><path d="m12 7.6 3.9 2.8-1.5 4.5H9.6l-1.5-4.5z"/><path d="M12 3v4.6M15.9 10.4l4.4-1.4M14.4 14.9l2.7 3.8M9.6 14.9l-2.7 3.8M8.1 10.4 3.7 9"/>',
    travel: '<path d="M2.8 13.2 21 6.4c.6-.2 1.1.5.6 1L12.4 17l-1.7 4.1c-.2.5-.9.4-1-.1l-.8-4.6-4.7-.9c-.5-.1-.6-.8-.1-1z"/><path d="M8.9 16.4 21.4 7"/>',
    objects: '<path d="M9.2 18h5.6M10.2 21.2h3.6"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2v.2h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
    symbols: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
    flags: '<path d="M5.5 21V4"/><path d="M5.5 4.5h11.8l-2.4 4.3 2.4 4.3H5.5"/>',
    search: '<circle cx="11" cy="11" r="6.8"/><path d="m20 20-4-4"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    star: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
    kaomoji: '<path d="M4.6 5.2 8.4 9h7.2l3.8-3.8V13a7.4 7.4 0 0 1-14.8 0z"/><path d="M9.2 13.2h.01M14.8 13.2h.01" stroke-width="2.6"/><path d="M10.8 16.4c.8.5 1.6.5 2.4 0"/>'
  };
  var DEL = '<svg class="fill" viewBox="0 0 92 92" style="width:22px;height:22px"><path fill-rule="evenodd" d="M83.7,15H30.9c-1.8,0-3.5.8-4.7,2.1L3.6,41.6c-2.3,2.5-2.3,6.3,0,8.7l22.6,24.6c1.2,1.3,2.9,2.1,4.7,2.1h52.7c3.6,0,6.4-2.9,6.4-6.4V21.4c0-3.6-2.9-6.4-6.4-6.4ZM59.6,45.2l9.4-9.4c1.3-1.3,1.3-3.3,0-4.6s-3.3-1.3-4.6,0l-9.4,9.4-9.4-9.4c-1.3-1.3-3.3-1.3-4.6,0s-1.3,3.3,0,4.6l9.4,9.4-9.4,9.4c-1.3,1.3-1.3,3.3,0,4.6s1.5,1,2.3,1,1.7-.3,2.3-1l9.4-9.4,9.4,9.4c.6.6,1.5,1,2.3,1s1.7-.3,2.3-1c1.3-1.3,1.3-3.3,0-4.6l-9.4-9.4Z"/></svg>';
  var LOGO = '<span aria-hidden="true">🌵</span>';
  function svg(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>'; }
  var LABEL = { recent: 'Recent', smileys: 'Smileys & Emotion', people: 'People & Body', nature: 'Animals & Nature',
    food: 'Food & Drink', activities: 'Activities', travel: 'Travel & Places', objects: 'Objects', symbols: 'Symbols', flags: 'Flags' };
  var TITLE = { emoji: 'Emoji', kaomoji: 'Kaomoji', favs: 'Favorites' };

  ep.className = 'e-popup ep';
  ep.setAttribute('role', 'dialog'); ep.setAttribute('aria-label', T('Emoji'));
  ep.innerHTML =
    '<div class="ep-hd">' +
      '<button class="ep-back" type="button" aria-label="' + T('Back') + '" data-kbt-al="Back">' + svg('back') + '</button>' +
      '<div class="ep-title"><i>' + LOGO + '</i><span>' + T('Emoji') + '</span></div>' +
      '<label class="ep-search">' + svg('search') +
        '<input type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="' + T('Search emoji…') + '" aria-label="' + T('Search emoji…') + '">' +
        '<button class="ep-clear" type="button" aria-label="' + T('Clear') + '" data-kbt-al="Clear">' + svg('x') + '</button></label>' +
      '<button class="ep-x" type="button" aria-label="' + T('Close') + '" data-kbt-al="Close">' + svg('x') + '</button>' +
    '</div>' +
    '<div class="ep-tabs" role="tablist"></div>' +
    '<div class="ep-body"></div>' +
    '<div class="ep-ft">' +
      '<button class="ep-mode on" data-m="emoji" type="button">' + svg('smileys') + '<span data-kbt="Emoji">' + T('Emoji') + '</span></button>' +
      '<button class="ep-mode" data-m="kaomoji" type="button">' + svg('kaomoji') + '<span data-kbt="Kaomoji">' + T('Kaomoji') + '</span></button>' +
      '<button class="ep-mode" data-m="favs" type="button">' + svg('star') + '<span data-kbt="Favorites">' + T('Favorites') + '</span></button>' +
      '<button class="ep-del" type="button" aria-label="' + T('Delete') + '" data-kbt-al="Delete">' + DEL + '</button>' +
    '</div>';
  var $ = function (s) { return ep.querySelector(s); };
  var tabs = $('.ep-tabs'), body = $('.ep-body'), q = $('.ep-search input'), sbox = $('.ep-search');
  var titleTxt = $('.ep-title span'), titleIco = $('.ep-title i');

  /* ── what this device can draw ── */
  var FONT = '32px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  function draws(ch) {
    try {
      var c = document.createElement('canvas'); c.width = c.height = 44;
      var x = c.getContext('2d', { willReadFrequently: true }); x.font = FONT; x.textBaseline = 'top';
      if (x.measureText(ch).width > x.measureText('😀').width * 1.5) return false;   // ZWJ split in two
      x.fillText(ch, 2, 2);
      var d = x.getImageData(0, 0, 44, 44).data;
      for (var i = 0; i < d.length; i += 4)
        if (d[i + 3] > 60 && (Math.abs(d[i] - d[i + 1]) > 24 || Math.abs(d[i + 1] - d[i + 2]) > 24)) return true;
      return false;                                                                           // tofu is grey
    } catch (e) { return true; }
  }
  var maxVer = 99, flagsOK = true;
  function probe() {
    if (!draws('😀')) return;               // no reliable readback: show everything
    var P = [[16, '🫩'], [15.1, '🐦‍🔥'], [15, '🫨'], [14, '🫠'],
             [13.1, '😮‍💨'], [13, '🥲'], [12, '🥱'], [11, '🥰']];
    maxVer = 5;
    for (var i = 0; i < P.length; i++) if (draws(P[i][1])) { maxVer = P[i][0]; break; }
    flagsOK = draws('🇺🇦');
  }
  var FLAG_RX = /^(?:\uD83C[\uDDE6-\uDDFF]){2}$|^🏴\uDB40/;
  function twemoji(ch) {
    var cps = []; for (var c of ch) { var h = c.codePointAt(0).toString(16); if (h !== 'fe0f') cps.push(h); }
    return 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/' + cps.join('-') + '.svg';
  }
  function glyph(el, ch) {
    if (!flagsOK && FLAG_RX.test(ch)) el.innerHTML = '<img loading="lazy" alt="' + ch + '" src="' + twemoji(ch) + '">';
    else el.textContent = ch;
  }

  /* ── data (one shared file per kind, fetched on first open; cached by the browser across keyboards) ── */
  var groups = null, kmo = null, idx = null, idxP = null;
  function fallback() {
    var map = { '😀': 'smileys', '👋': 'people', '❤\uFE0F': 'symbols', '🌿': 'nature', '🍎': 'food',
      '⚽': 'activities', '✈\uFE0F': 'travel', '📱': 'objects', '🚩': 'flags' }, out = [];
    try { Object.keys(EMOJI_CATS_DATA).forEach(function (k) { if (map[k]) out.push({ id: map[k], e: EMOJI_CATS_DATA[k].emojis.map(function (c) { return [c, 0]; }) }); }); } catch (e) {}
    return out;
  }
  function loadEmoji() {
    if (groups) return Promise.resolve();
    return fetch(BASE + 'emoji.json').then(function (r) { return r.json(); }).then(function (d) {
      groups = d.groups.map(function (g) { return { id: g.id, e: g.e.filter(function (x) { return x[1] <= maxVer; }) }; });
    }).catch(function () { groups = fallback(); });
  }
  function loadKm() {
    if (kmo) return Promise.resolve();
    return fetch(BASE + 'kaomoji.json').then(function (r) { return r.json(); }).then(function (d) {
      var own = function (x) { return !x[3] || x[3].every(function (s) { return s === SCRIPT; }); };
      var by = {}; d.k.filter(own).forEach(function (x) { (by[x[2]] = by[x[2]] || []).push(x); });
      kmo = d.cats.filter(function (c) { return by[c]; }).map(function (c) { return { id: c, e: by[c] }; });
    }).catch(function () { kmo = []; });
  }
  /* katakana folds to hiragana: CLDR names Japanese emoji in katakana and kanji, the kana keyboard types hiragana */
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036F\u064B-\u065F\u0670]/g, '').replace(/[\u30a1-\u30f6]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); }); }
  function loadNames() {
    if (idxP) return idxP;
    var langs = [LANG, (window.KB_LANG && KB_LANG()) || 'en', 'en'].filter(function (l, i, a) { return a.indexOf(l) === i; });
    idxP = Promise.all(langs.map(function (l) {
      return fetch(BASE + 'names/' + l + '.json').then(function (r) { return r.json(); }).catch(function () { return {}; });
    })).then(function (all) {
      idx = {};
      all.forEach(function (m) { for (var k in m) idx[k] = (idx[k] ? idx[k] + '|' : '') + norm(m[k]); });
    });
    return idxP;
  }
  function key(ch) { return ch.replace(/\uFE0F/g, ''); }

  /* ── state ── */
  var searchAt = 0, mode = 'emoji', searching = false, tones = get(KEY.tones, {}), favs = get(KEY.favs, []), lastTarget = null, ready = false;
  function shown(base, tl) { return tl && tones[base] ? tones[base] : base; }

  /* ── cells ── */
  function eCell(item) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ep-e' + (item[2] ? ' tone' : '');
    b.dataset.e = item[0]; if (item[2]) b.dataset.t = item[2].join(',');
    glyph(b, shown(item[0], item[2]));
    return b;
  }
  function kCell(face, name) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ep-k'; b.dataset.k = face;
    b.textContent = face; if (name) b.title = name; if ([...face].length > 11) b.className += ' w'; return b;
  }
  function section(id, label, kids, km) {
    var s = document.createElement('div'); s.className = 'ep-sec'; s.dataset.s = id;
    var h = document.createElement('div'); h.className = 'ep-sec-h'; h.textContent = label;
    var g = document.createElement('div'); g.className = 'ep-grid' + (km ? ' km' : '');
    kids.forEach(function (k) { g.appendChild(k); }); s.appendChild(h); s.appendChild(g); return s;
  }
  function empty(icon, text) {
    var d = document.createElement('div'); d.className = 'ep-empty'; d.innerHTML = svg(icon); d.appendChild(document.createTextNode(text)); return d;
  }
  var EMOJI_SET = null;
  function isEmoji(s) {
    if (!EMOJI_SET) { EMOJI_SET = {}; (groups || []).forEach(function (g) { g.e.forEach(function (x) { EMOJI_SET[key(x[0])] = x; (x[2] || []).forEach(function (t) { EMOJI_SET[key(t)] = x; }); }); }); }
    return EMOJI_SET[key(s)];
  }
  function anyCell(s) { var x = isEmoji(s); if (x) { var b = eCell(x); glyph(b, s); return b; } return kCell(s); }

  /* ── render ── */
  function setTitle() {
    titleTxt.textContent = T(TITLE[mode]); titleIco.innerHTML = LOGO;
    q.placeholder = T(mode === 'kaomoji' ? 'Search kaomoji…' : 'Search emoji…'); q.setAttribute('aria-label', q.placeholder);
    ep.querySelectorAll('.ep-mode').forEach(function (m) { m.classList.toggle('on', m.dataset.m === mode); });
  }
  function render() {
    setTitle(); body.textContent = ''; tabs.textContent = ''; body.scrollTop = 0;
    var frag = document.createDocumentFragment(), recent = get(KEY.recent, []);
    if (mode === 'emoji') {
      var secs = (recent.length ? [{ id: 'recent' }] : []).concat(groups);
      secs.forEach(function (g) {
        var t = document.createElement('button'); t.type = 'button'; t.className = 'ep-tab'; t.dataset.s = g.id;
        t.title = T(LABEL[g.id]); t.setAttribute('aria-label', t.title); t.innerHTML = svg(g.id); tabs.appendChild(t);
        var kids = g.id === 'recent' ? recent.map(anyCell) : g.e.map(eCell);
        frag.appendChild(section(g.id, T(LABEL[g.id]), kids, false));
      });
    } else if (mode === 'kaomoji') {
      kmo.forEach(function (g) {
        var t = document.createElement('button'); t.type = 'button'; t.className = 'ep-chip'; t.dataset.s = g.id; t.textContent = T(g.id); tabs.appendChild(t);
        frag.appendChild(section(g.id, T(g.id), g.e.map(function (x) { return kCell(x[0], x[1]); }), true));
      });
    } else {
      if (!favs.length) frag.appendChild(empty('star', T('Long-press any emoji or kaomoji to add it here.')));
      else {
        var em = favs.filter(isEmoji), km = favs.filter(function (f) { return !isEmoji(f); });
        if (em.length) frag.appendChild(section('fe', T('Emoji'), em.map(anyCell), false));
        if (km.length) frag.appendChild(section('fk', T('Kaomoji'), km.map(function (f) { return kCell(f); }), true));
      }
    }
    body.appendChild(frag); spy();
  }
  var spyLock = null, spyLockT = 0;
  function spy() {
    var secs = body.querySelectorAll('.ep-sec'), cur = secs[0] && secs[0].dataset.s, top = body.scrollTop + 8;
    secs.forEach(function (s) { if (s.offsetTop <= top) cur = s.dataset.s; });
    if (secs.length && body.scrollTop + body.clientHeight >= body.scrollHeight - 2) cur = secs[secs.length - 1].dataset.s;
    if (spyLock) cur = spyLock;
    tabs.querySelectorAll('[data-s]').forEach(function (t) {
      var on = t.dataset.s === cur; if (on !== t.classList.contains('on')) { t.classList.toggle('on', on); if (on && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    });
  }
  var spyRaf = 0;
  body.addEventListener('scroll', function () { if (!searching && !spyRaf) spyRaf = requestAnimationFrame(function () { spyRaf = 0; spy(); }); }, { passive: true });
  tabs.addEventListener('click', function (e) {
    var t = e.target.closest('[data-s]'); if (!t) return;
    var s = body.querySelector('.ep-sec[data-s="' + t.dataset.s + '"]'); if (!s) return;
    spyLock = t.dataset.s; clearTimeout(spyLockT); spyLockT = setTimeout(function () { spyLock = null; }, 700);
    spy(); body.scrollTo({ top: s.offsetTop, behavior: 'smooth' });
  });

  /* ── insert, recent, favorites, tones ── */
  var realIns = ins, realBsp = bsp;
  function pushRecent(s) { var r = get(KEY.recent, []); r = [s].concat(r.filter(function (x) { return x !== s; })).slice(0, 32); put(KEY.recent, r); }
  function insert(s, cell) {
    realIns(s, 'normal'); pushRecent(s);
    if (cell) { cell.classList.add('hit'); setTimeout(function () { cell.classList.remove('hit'); }, 120); }
  }
  function toggleFav(s) {
    var i = favs.indexOf(s); if (i >= 0) favs.splice(i, 1); else favs.unshift(s); put(KEY.favs, favs);
    if (typeof toast === 'function') toast(i >= 0 ? T('Removed from favorites') : '★ ' + T('Added to favorites'));
    if (mode === 'favs' && !searching) render();
  }
  var pop = null;
  function hidePop() { if (pop) { pop.remove(); pop = null; } }
  function openPop(cell) {
    hidePop();
    var val = cell.dataset.k || cell.textContent || (cell.querySelector('img') || {}).alt;
    pop = document.createElement('div'); pop.className = 'ep-pop';
    if (cell.dataset.t) {
      var base = cell.dataset.e, all = [base].concat(cell.dataset.t.split(','));
      all.forEach(function (t) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'ep-e' + (t === val ? ' cur' : ''); glyph(b, t);
        b.onclick = function (e) {
          e.stopPropagation(); if (t === base) delete tones[base]; else tones[base] = t; put(KEY.tones, tones);
          body.querySelectorAll('.ep-e[data-e="' + base + '"]').forEach(function (c) { glyph(c, t); });
          insert(t); hidePop();
        };
        pop.appendChild(b);
      });
    }
    var on = favs.indexOf(val) >= 0, st = document.createElement('button'); st.type = 'button';
    st.className = 'ep-star' + (on ? ' on' : ''); st.innerHTML = svg('star') + '<span>' + (on ? 'Saved' : 'Favorite') + '</span>';
    if (!cell.dataset.t) st.style.cssText = 'border-left:0;margin-left:0;border-radius:10px';
    st.onclick = function (e) { e.stopPropagation(); toggleFav(val); hidePop(); };
    pop.appendChild(st); ep.appendChild(pop);
    var er = ep.getBoundingClientRect(), cr = cell.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.min(Math.max(cr.left - er.left + cr.width / 2 - pw / 2, 6), er.width - pw - 6);
    var top = cr.top - er.top - ph - 6; if (top < 6) top = cr.bottom - er.top + 6;
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
  }
  var lpT = 0, lpFired = false;
  body.addEventListener('pointerdown', function (e) {
    var c = e.target.closest('.ep-e,.ep-k'); lpFired = false; clearTimeout(lpT); if (!c) return;
    lpT = setTimeout(function () { lpFired = true; if (navigator.vibrate) navigator.vibrate(10); openPop(c); }, 430);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { body.addEventListener(n, function () { clearTimeout(lpT); }); });
  body.addEventListener('scroll', function () { clearTimeout(lpT); }, { passive: true });
  body.addEventListener('contextmenu', function (e) { var c = e.target.closest('.ep-e,.ep-k'); if (c) { e.preventDefault(); clearTimeout(lpT); lpFired = true; openPop(c); } });
  body.addEventListener('click', function (e) {
    var c = e.target.closest('.ep-e,.ep-k'); if (!c) { hidePop(); return; }
    if (lpFired) { lpFired = false; return; }
    hidePop();
    insert(c.dataset.k || (c.querySelector('img') ? c.querySelector('img').alt : c.textContent), c);
    if (searching) return;
    if (mode === 'emoji' && body.querySelector('.ep-sec[data-s="recent"]') === null) return;   // Recent appears on next open
  });

  /* ── search: typed with the page keyboard (touch) or the real one (desktop) ── */
  function place() {
    var par = ep.offsetParent || ep.parentNode, rows = document.querySelectorAll('#kbrows .kb-row');
    if (!rows.length) return;
    var pr = par.getBoundingClientRect(), first = rows[0].getBoundingClientRect(), last = rows[rows.length - 1].getBoundingClientRect();
    ep.style.bottom = (pr.bottom - last.top + 6) + 'px';
    if (searching) { ep.style.top = 'auto'; ep.style.bottom = (pr.bottom - first.top + 8) + 'px'; return; }
    var want = Math.max(last.top - first.top - 6, Math.min(window.innerWidth < 641 ? 330 : 360, last.top - 12));
    ep.style.top = (last.top - pr.top - 6 - want) + 'px';
  }
  function run() {
    var v = norm(q.value.trim()); sbox.classList.toggle('has', !!q.value);
    body.textContent = '';
    if (!v) { body.appendChild(empty('search', '')); return; }
    var terms = v.split(/\s+/), hits = [];
    if (mode === 'kaomoji') {
      kmo.forEach(function (g) { g.e.forEach(function (x, i) {
        var hay = norm(x[1] + ' ' + x[2]); if (terms.every(function (t) { return hay.indexOf(t) >= 0; })) hits.push([hay.indexOf(terms[0]) === 0 ? 0 : 1, hits.length, kCell(x[0], x[1])]);
      }); });
    } else if (idx) {
      groups.forEach(function (g) { g.e.forEach(function (x) {
        var hay = idx[key(x[0])]; if (!hay) return;
        var ok = terms.every(function (t) { return hay.indexOf(t) >= 0; }); if (!ok) return;
        var t0 = terms[0], score = hay.indexOf(t0) === 0 ? 0 : (hay.indexOf('|' + t0) >= 0 || hay.indexOf(' ' + t0) >= 0) ? 1 : 2;
        hits.push([score, hits.length, eCell(x)]);
      }); });
    }
    hits.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    if (!hits.length) { body.appendChild(empty('search', T('Nothing for “{q}”', { q: q.value.trim() }))); return; }
    var g = document.createElement('div'); g.className = 'ep-grid' + (mode === 'kaomoji' ? ' km' : '');
    hits.slice(0, 150).forEach(function (h) { g.appendChild(h[2]); }); body.appendChild(g); body.scrollLeft = 0;
  }
  var coarse = window.matchMedia && matchMedia('(pointer:coarse)').matches;
  if (coarse) q.setAttribute('inputmode', 'none');            // the on-screen keyboard types the query
  function enterSearch() {
    if (searching) return; searching = true; searchAt = Date.now(); hidePop(); if (mode === 'favs') { mode = 'emoji'; setTitle(); }
    ep.classList.add('searching'); sbox.classList.add('act'); place(); run();
    if (mode !== 'kaomoji') loadNames().then(function () { if (searching) run(); });
  }
  function exitSearch() {
    if (!searching) return; searching = false; q.value = ''; sbox.classList.remove('has'); q.blur();
    ep.classList.remove('searching'); sbox.classList.remove('act'); place(); render();
  }
  q.addEventListener('focus', enterSearch);
  sbox.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.ep-clear')) return;
    enterSearch(); if (coarse) e.preventDefault(); else setTimeout(function () { q.focus(); }, 0);
  });
  q.addEventListener('input', run);
  q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); exitSearch(); } if (e.key === 'Enter') { e.preventDefault(); q.blur(); } });
  $('.ep-clear').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); q.value = ''; if (searching) run(); else sbox.classList.remove('has'); if (!coarse) q.focus(); });
  $('.ep-back').addEventListener('click', exitSearch);
  window.ins = function (ch, snd) {
    if (searching && ep.classList.contains('show')) {
      if (ch === '\n') { exitSearch(); return; }
      q.value += ch; run(); if (typeof playClick === 'function') playClick(snd || 'normal'); return;
    }
    return realIns.apply(this, arguments);
  };
  /* ⌫ removes a whole emoji (👋🏽 🇺🇦 ❤\uFE0F‍🔥 are several code units) - never half of one, which shows as �.
     Letters keep deleting one sign at a time (Indic/Arabic users expect the last mark to go first). */
  var SEG = window.Intl && Intl.Segmenter ? new Intl.Segmenter() : null;
  var PICT = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
  function lastEmoji(s) {
    if (!SEG || !s) return 0;
    var last = ''; for (var g of SEG.segment(s.slice(-40))) last = g.segment;
    return PICT.test(last) ? last.length : 0;
  }
  function delEmoji() {
    var ta = document.getElementById('arabic-text'); if (!ta || ta.selectionStart !== ta.selectionEnd) return false;
    var s = ta.selectionStart, n = lastEmoji(ta.value.slice(0, s)); if (n < 2) return false;
    ta.value = ta.value.slice(0, s - n) + ta.value.slice(s); ta.selectionStart = ta.selectionEnd = s - n;
    ta.focus({ preventScroll: true }); (window.kbUI ? kbUI() : (updateStats(), updateSugs()));
    if (typeof playClick === 'function') playClick('special'); return true;
  }
  window.bsp = function () {
    if (searching && ep.classList.contains('show')) { q.value = q.value.slice(0, -1); run(); if (typeof playClick === 'function') playClick('special'); return; }
    if (delEmoji()) return;
    return realBsp.apply(this, arguments);
  };

  /* ── footer, open/close ── */
  ep.querySelectorAll('.ep-mode').forEach(function (m) {
    m.addEventListener('click', function () {
      if (mode === m.dataset.m) return; mode = m.dataset.m; hidePop();
      (mode === 'kaomoji' ? loadKm() : loadEmoji()).then(render);
    });
  });
  var delT = 0, delI = 0;
  function delStop() { clearTimeout(delT); clearInterval(delI); }
  $('.ep-del').addEventListener('pointerdown', function (e) { e.preventDefault(); window.bsp(); delT = setTimeout(function () { delI = setInterval(function () { window.bsp(); }, 70); }, 380); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { $('.ep-del').addEventListener(n, delStop); });
  $('.ep-x').addEventListener('click', function () { closeEmoji(); });
  document.addEventListener('click', function (e) { lastTarget = e.target; }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ep.classList.contains('show') && !searching) closeEmoji(); });
  window.addEventListener('resize', function () { if (ep.classList.contains('show')) place(); });

  function open() {
    place();
    if (!ready) { ready = true; probe(); body.appendChild(empty('smileys', T('Loading…'))); }
    (mode === 'kaomoji' ? loadKm() : loadEmoji()).then(function () { EMOJI_SET = null; if (!searching) render(); });
  }
  window.toggleEmoji = function () {
    emojiOpen = !emojiOpen; ep.classList.toggle('show', emojiOpen);
    if (emojiOpen) { try { closeTashkeel(); closeSpec(); closeNum(); } catch (e) {} open(); }
    else { hidePop(); if (searching) exitSearch(); }
  };
  window.closeEmoji = function () {
    /* the panel shrinks into the search strip under the finger: that tap's click lands outside it */
    if (searching && Date.now() - searchAt < 500) { lastTarget = null; return; }
    if (searching && lastTarget && lastTarget.closest && (lastTarget.closest('#kbrows') || lastTarget.closest('#epop'))) { lastTarget = null; return; }
    lastTarget = null; hidePop(); if (searching) exitSearch();
    emojiOpen = false; ep.classList.remove('show');
  };
})();;
/* ── 05_numpanel.js ── */
(function () {
  var T = window.KB_T || function (k) { return k; };
  var np = document.getElementById('npop');
  if (!np || typeof ins !== 'function') return;
  var CFG = window.NP_CFG || {}, BASE_URL = (window.EP_CFG || {}).base || '/emoji-data/';
  var LANG = (window.EP_CFG || {}).lang || 'en';

  /* what the page already has, read before the popup is rebuilt: its own marks (LANG_SYMBOLS, after the shared
     base list) and its own digits (NATIVE_DIGITS) */
  var BASE = '?!,.():;@#+-×÷=%°½¼¾&*"\'/\\|_~^<>[]{}€$£¥©®™•…—«»§';
  var own = [];
  np.querySelectorAll('#ngrid-s .n-key').forEach(function (k) { var c = k.textContent; if (BASE.indexOf(c) < 0 && own.indexOf(c) < 0) own.push(c); });
  var natG = document.getElementById('ngrid-n'), native = null;
  if (natG && natG.children.length === 10) native = { d: [].map.call(natG.children, function (k) { return k.textContent; }), font: natG.style.fontFamily || '' };
  var CUR = /\p{Sc}/u, ownCur = own.filter(function (c) { return CUR.test(c); }), ownPunct = own.filter(function (c) { return !CUR.test(c); });

  var I = {
    recent: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>',
    punct: '<path d="M6.5 8.6a3.1 3.1 0 1 1 4.4 2.8c-.8.4-1.3 1.1-1.3 2v.4"/><path d="M9.6 17.6h.01M17 17.6h.01" stroke-width="2.7"/><path d="M17 5v8.6"/>',
    brackets: '<path d="M8.5 4C6.5 4 5.6 5 5.6 7v2.4c0 1.3-.7 2.1-2 2.6 1.3.5 2 1.3 2 2.6V17c0 2 .9 3 2.9 3"/><path d="M15.5 4c2 0 2.9 1 2.9 3v2.4c0 1.3.7 2.1 2 2.6-1.3.5-2 1.3-2 2.6V17c0 2-.9 3-2.9 3"/>',
    math: '<path d="M17.5 5h-11l6 7-6 7h11"/>',
    currency: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9.3c-.5-.9-1.6-1.5-2.8-1.5-1.6 0-2.8.8-2.8 2.1 0 2.9 5.8 1.5 5.8 4.3 0 1.3-1.3 2.1-3 2.1-1.3 0-2.5-.6-3-1.5M12 6.2v1.6M12 16.3v1.5"/>',
    signs: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
    arrows: '<path d="M4 12h15M14 7l5 5-5 5"/>',
    search: '<circle cx="11" cy="11" r="6.8"/><path d="m20 20-4-4"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>'
  };
  function svg(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>'; }
  var DEL = '<svg class="fill" viewBox="0 0 92 92" style="width:22px;height:22px"><path fill-rule="evenodd" d="M83.7,15H30.9c-1.8,0-3.5.8-4.7,2.1L3.6,41.6c-2.3,2.5-2.3,6.3,0,8.7l22.6,24.6c1.2,1.3,2.9,2.1,4.7,2.1h52.7c3.6,0,6.4-2.9,6.4-6.4V21.4c0-3.6-2.9-6.4-6.4-6.4ZM59.6,45.2l9.4-9.4c1.3-1.3,1.3-3.3,0-4.6s-3.3-1.3-4.6,0l-9.4,9.4-9.4-9.4c-1.3-1.3-3.3-1.3-4.6,0s-1.3,3.3,0,4.6l9.4,9.4-9.4,9.4c-1.3,1.3-1.3,3.3,0,4.6s1.5,1,2.3,1,1.7-.3,2.3-1l9.4-9.4,9.4,9.4c.6.6,1.5,1,2.3,1s1.7-.3,2.3-1c1.3-1.3,1.3-3.3,0-4.6l-9.4-9.4Z"/></svg>';
  var LABEL = { recent: 'Recent', num: 'Numbers', punct: 'Punctuation', brackets: 'Brackets & quotes', math: 'Math',
    currency: 'Currency', signs: 'Symbols', arrows: 'Arrows & shapes' };
  var TAB = { recent: 'Recent', num: 'Numbers', punct: 'Punctuation', brackets: 'Brackets', math: 'Math', currency: 'Currency',
    signs: 'Symbols', arrows: 'Arrows' };
  /* long-press variants (iPhone style); a corner mark shows the keys that have them */
  var ALT = { '-': ['–', '—', '−'], '"': ['“', '”', '„', '«', '»'], "'": ['‘', '’', '‚'], '?': ['¿', '‽'], '!': ['¡', '‼'],
    '.': ['…', '·', '•'], '$': ['€', '£', '¥', '₹', '¢'], '%': ['‰'], '=': ['≠', '≈'], '+': ['±'], '/': ['÷', '\\'],
    '*': ['×', '•'], '<': ['≤', '«', '‹'], '>': ['≥', '»', '›'], '0': ['°'], '1': ['¹', '½', '⅓', '¼'], '2': ['²', '⅔'],
    '3': ['³', '¾'], '&': ['§'], '(': ['[', '{'], ')': [']', '}'] };
  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var bare = function (c) { return c.replace(/[\uFE0E\uFE0F]/g, ''); };

  np.className = 'n-popup np';
  np.innerHTML =
    '<div class="np-hd">' +
      '<button class="np-back" type="button" aria-label="' + T('Back') + '" data-kbt-al="Back">' + svg('back') + '</button>' +
      '<div class="np-title"><i>123</i><span data-kbt="Symbols & Numbers">' + T('Symbols & Numbers') + '</span></div>' +
      '<label class="np-search">' + svg('search') + '<input type="text" placeholder="' + T('Search symbols…') + '" data-kbt-ph="Search symbols…" autocomplete="off" spellcheck="false" aria-label="' + T('Search symbols…') + '">' +
        '<button class="np-clear" type="button" aria-label="' + T('Clear') + '" data-kbt-al="Clear">' + svg('x') + '</button></label>' +
      '<button class="np-x" type="button" aria-label="' + T('Close') + '" data-kbt-al="Close">' + svg('x') + '</button>' +
    '</div>' +
    '<div class="np-tabs"></div><div class="np-body"></div>' +
    '<div class="np-ft">' +
      '<button class="np-abc" type="button"></button>' +
      '<button class="np-space" type="button" aria-label="' + T('Space') + '" data-kbt-al="Space"></button>' +
      '<button class="np-del" type="button" aria-label="' + T('Delete') + '" data-kbt-al="Delete">' + DEL + '</button>' +
    '</div>';
  var $ = function (s) { return np.querySelector(s); };
  var tabs = $('.np-tabs'), body = $('.np-body'), q = $('.np-search input'), sbox = $('.np-search');
  $('.np-abc').textContent = CFG.abc || 'ABC';

  /* data: section sets from the shared file (one source with the build tool), the page's own marks lead */
  var secs = null, dataP = null;
  function withOwn(list, extra) {
    var seen = {}; extra.forEach(function (c) { seen[bare(c)] = 1; });
    return extra.concat(list.filter(function (c) { return !seen[bare(c)]; }));
  }
  function load() {
    if (dataP) return dataP;
    dataP = fetch(BASE_URL + 'symbols.json').then(function (r) { return r.json(); }).then(function (d) { return d.s; })
      .catch(function () { return [{ id: 'punct', k: '.,?!:;\'"…-–—/_&@#*'.split('') }, { id: 'brackets', k: '()[]{}<>«»“”'.split('') },
        { id: 'math', k: '+−×÷=≠≈±≤≥%°√∞\u03C0'.split('') }, { id: 'currency', k: '$€£¥¢'.split('') }]; })
      .then(function (s) {
        secs = s.map(function (x) {
          return { id: x.id, k: x.id === 'punct' ? withOwn(x.k, ownPunct) : x.id === 'currency' ? withOwn(x.k, ownCur) : x.k };
        });
      });
    return dataP;
  }
  var idx = null, idxP = null;
  function loadNames() {
    if (idxP) return idxP;
    var langs = [LANG, (window.KB_LANG && KB_LANG()) || 'en', 'en'].filter(function (l, i, a) { return a.indexOf(l) === i; });
    idxP = Promise.all(langs.map(function (l) { return fetch(BASE_URL + 'names/' + l + '.json').then(function (r) { return r.json(); }).catch(function () { return {}; }); }))
      .then(function (all) { idx = {}; all.forEach(function (m) { for (var k in m) idx[k] = idx[k] ? idx[k] + '|' + norm(m[k]) : norm(m[k]); }); });
    return idxP;
  }
  /* katakana folds to hiragana: CLDR names Japanese emoji in katakana and kanji, the kana keyboard types hiragana */
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036F\u064B-\u065F\u0670]/g, '').replace(/[\u30a1-\u30f6]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); }); }

  var recent = get('kb-sym-recent', []);
  function key(ch, cls) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'np-k' + (cls ? ' ' + cls : '') + (ALT[ch] ? ' alt' : '');
    b.textContent = ch; b.dataset.k = ch; return b;
  }
  function grid(chars, cls, font, keyCls) {
    var g = document.createElement('div'); g.className = 'np-grid' + (cls ? ' ' + cls : '');
    chars.forEach(function (c) { var k = key(c, keyCls && keyCls(c)); if (font) k.style.fontFamily = font; g.appendChild(k); });
    return g;
  }
  function section(id, nodes) {
    var s = document.createElement('div'); s.className = 'np-sec'; s.dataset.s = id;
    var h = document.createElement('div'); h.className = 'np-sec-h'; h.textContent = T(LABEL[id]); s.appendChild(h);
    nodes.forEach(function (n) { s.appendChild(n); }); return s;
  }
  /* the lists may still be on their way (slow phone network): say so, fill in when they land - never an empty
     panel, never a crash (2026-11-22, numbers lab: opening / searching before symbols.json arrived threw) */
  function waiting(then) {
    body.textContent = ''; var d = document.createElement('div'); d.className = 'np-empty'; d.textContent = T('Loading…');
    body.appendChild(d); load().then(then);
  }
  function render() {
    if (!secs) return waiting(function () { if (!searching && np.classList.contains('show')) render(); });
    body.textContent = ''; body.scrollTop = 0; tabs.textContent = '';
    var ids = (recent.length ? ['recent'] : []).concat(['num']).concat(secs.map(function (s) { return s.id; }));
    ids.forEach(function (id) {
      var t = document.createElement('button'); t.type = 'button'; t.className = 'np-tab'; t.dataset.s = id;
      t.innerHTML = (id === 'num' ? '<b>123</b>' : svg(id)) + '<span>' + T(TAB[id]) + '</span>';
      t.setAttribute('aria-label', T(LABEL[id])); tabs.appendChild(t);
    });
    var isOwn = function (c) { return own.indexOf(bare(c)) >= 0 ? 'own' : ''; };
    if (recent.length) body.appendChild(section('recent', [grid(recent)]));
    var dg = [];
    if (native) dg.push(grid(native.d.slice(1).concat(native.d[0]), 'dg', native.font));
    dg.push(grid(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], 'dg'));
    body.appendChild(section('num', dg));
    secs.forEach(function (s) { body.appendChild(section(s.id, [grid(s.k, '', '', isOwn)])); });
    spy();
  }

  /* tabs jump, the list scrolls freely and the tab follows */
  var spyLock = null, spyT = 0;
  function spy() {
    var all = body.querySelectorAll('.np-sec'), cur = all[0] && all[0].dataset.s, top = body.scrollTop + 8;
    all.forEach(function (s) { if (s.offsetTop <= top) cur = s.dataset.s; });
    if (all.length && body.scrollTop + body.clientHeight >= body.scrollHeight - 2) cur = all[all.length - 1].dataset.s;
    if (spyLock) cur = spyLock;
    tabs.querySelectorAll('.np-tab').forEach(function (t) {
      var on = t.dataset.s === cur; if (on !== t.classList.contains('on')) { t.classList.toggle('on', on); if (on) t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    });
  }
  body.addEventListener('scroll', function () { if (!searching) spy(); clearTimeout(lpT); }, { passive: true });
  tabs.addEventListener('click', function (e) {
    var t = e.target.closest('.np-tab'); if (!t) return; e.stopPropagation(); hidePop();
    var s = body.querySelector('.np-sec[data-s="' + t.dataset.s + '"]'); if (!s) return;
    spyLock = t.dataset.s; clearTimeout(spyT); spyT = setTimeout(function () { spyLock = null; }, 700);
    spy(); body.scrollTo({ top: s.offsetTop, behavior: 'smooth' });
  });

  /* typing: tap inserts (and remembers), long-press or right-click opens the variants */
  var realIns = window.ins, realBsp = window.bsp;
  function insert(ch, k) {
    realIns(ch); if (k) { k.classList.add('hit'); setTimeout(function () { k.classList.remove('hit'); }, 110); }
    if (/^[0-9]$/.test(ch) || (native && native.d.indexOf(ch) >= 0)) return;     // digits have their own row
    recent = [ch].concat(recent.filter(function (c) { return c !== ch; })).slice(0, 24); put('kb-sym-recent', recent);
  }
  var pop = null;
  function hidePop() { if (pop) { pop.remove(); pop = null; } }
  function openPop(k) {
    hidePop(); var base = k.dataset.k, list = [base].concat(ALT[base] || []); if (list.length < 2) return false;
    pop = document.createElement('div'); pop.className = 'np-pop';
    list.forEach(function (ch, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = ch; if (!i) b.className = 'cur';
      b.onclick = function (e) { e.stopPropagation(); insert(ch); hidePop(); };
      pop.appendChild(b);
    });
    np.appendChild(pop);
    var er = np.getBoundingClientRect(), cr = k.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = Math.min(Math.max(cr.left - er.left + cr.width / 2 - pw / 2, 6), er.width - pw - 6) + 'px';
    var top = cr.top - er.top - ph - 6; pop.style.top = (top < 6 ? cr.bottom - er.top + 6 : top) + 'px';
    return true;
  }
  var lpT = 0, lpFired = false;
  body.addEventListener('pointerdown', function (e) {
    var k = e.target.closest('.np-k'); lpFired = false; clearTimeout(lpT); if (!k || !ALT[k.dataset.k]) return;
    lpT = setTimeout(function () { lpFired = openPop(k); if (lpFired && navigator.vibrate) navigator.vibrate(10); }, 430);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { body.addEventListener(n, function () { clearTimeout(lpT); }); });
  body.addEventListener('contextmenu', function (e) { var k = e.target.closest('.np-k'); if (k) { e.preventDefault(); clearTimeout(lpT); lpFired = openPop(k); } });
  body.addEventListener('click', function (e) {
    var k = e.target.closest('.np-k'); if (!k) { hidePop(); return; }
    if (lpFired) { lpFired = false; return; }
    hidePop(); insert(k.dataset.k, k);
  });
  np.addEventListener('mousedown', function (e) { if (!e.target.closest('input')) e.preventDefault(); });   // keep the caret in the text

  /* search: by name in the page language + English; on touch the page keyboard types it */
  var searching = false, searchAt = 0, lastTarget = null;
  function run() {
    var v = norm(q.value.trim()); sbox.classList.toggle('has', !!q.value); body.textContent = '';
    var msg = function (t) { var d = document.createElement('div'); d.className = 'np-empty'; d.textContent = t; body.appendChild(d); };
    if (!v) { msg(T('Type a name: dash, euro, arrow…')); return; }
    if (!secs) return waiting(function () { if (searching) run(); });
    var terms = v.split(/\s+/), hits = [], seen = {};
    secs.forEach(function (s) { s.k.forEach(function (c) {
      var b = bare(c); if (seen[b]) return; seen[b] = 1;
      var hay = (idx && idx[b]) || ''; if (c === v || b === v) { hits.push([-1, hits.length, c]); return; }
      if (!hay || !terms.every(function (t) { return hay.indexOf(t) >= 0; })) return;
      var t0 = terms[0]; hits.push([hay.indexOf(t0) === 0 ? 0 : (hay.indexOf('|' + t0) >= 0 || hay.indexOf(' ' + t0) >= 0) ? 1 : 2, hits.length, c]);
    }); });
    hits.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    if (!hits.length) { msg(T('Nothing for “{q}”', { q: q.value.trim() })); return; }
    body.appendChild(grid(hits.slice(0, 80).map(function (h) { return h[2]; }))); body.scrollLeft = 0;
  }
  var coarse = window.matchMedia && matchMedia('(pointer:coarse)').matches;
  if (coarse) q.setAttribute('inputmode', 'none');
  function enterSearch() {
    if (searching) return; searching = true; searchAt = Date.now(); hidePop();
    np.classList.add('searching'); sbox.classList.add('act'); place(); run();
    loadNames().then(function () { if (searching) run(); });
  }
  function exitSearch() {
    if (!searching) return; searching = false; q.value = ''; sbox.classList.remove('has'); q.blur();
    np.classList.remove('searching'); sbox.classList.remove('act'); place(); render();
  }
  q.addEventListener('focus', enterSearch);
  sbox.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.np-clear')) return;
    enterSearch(); if (coarse) e.preventDefault(); else setTimeout(function () { q.focus(); }, 0);
  });
  q.addEventListener('input', run);
  q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); exitSearch(); } if (e.key === 'Enter') { e.preventDefault(); q.blur(); } });
  $('.np-clear').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); q.value = ''; run(); if (!coarse) q.focus(); });
  $('.np-back').addEventListener('click', function (e) { e.stopPropagation(); exitSearch(); });
  window.ins = function (ch, snd) {
    if (searching && np.classList.contains('show')) {
      if (ch === '\n') { exitSearch(); return; }
      q.value += ch; run(); if (typeof playClick === 'function') playClick(snd || 'normal'); return;
    }
    return realIns.apply(this, arguments);
  };
  window.bsp = function () {
    if (searching && np.classList.contains('show')) { q.value = q.value.slice(0, -1); run(); if (typeof playClick === 'function') playClick('special'); return; }
    return realBsp.apply(this, arguments);
  };

  $('.np-x').addEventListener('click', function (e) { e.stopPropagation(); closeNum(); });
  $('.np-abc').addEventListener('click', function (e) { e.stopPropagation(); closeNum(); });
  $('.np-space').addEventListener('click', function (e) { e.stopPropagation(); realIns(' '); });
  var delT = 0, delI = 0, del = $('.np-del');
  function delStop() { clearTimeout(delT); clearInterval(delI); }
  del.addEventListener('pointerdown', function (e) { e.preventDefault(); realBsp(); delT = setTimeout(function () { delI = setInterval(function () { realBsp(); }, 70); }, 380); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { del.addEventListener(n, delStop); });
  document.addEventListener('click', function (e) { lastTarget = e.target; }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && np.classList.contains('show') && !searching) { hidePop(); closeNum(); } });

  /* same placement as the emoji panel: it covers the letter rows, the bottom row stays visible */
  function place() {
    var par = np.offsetParent || np.parentNode, rows = document.querySelectorAll('#kbrows .kb-row');
    if (!rows.length) return;
    var pr = par.getBoundingClientRect(), first = rows[0].getBoundingClientRect(), last = rows[rows.length - 1].getBoundingClientRect();
    np.style.bottom = (pr.bottom - last.top + 6) + 'px';
    if (searching) { np.style.top = 'auto'; np.style.bottom = (pr.bottom - first.top + 8) + 'px'; return; }
    var want = Math.max(last.top - first.top - 6, Math.min(window.innerWidth < 641 ? 330 : 360, last.top - 12));
    np.style.top = (last.top - pr.top - 6 - want) + 'px';
  }
  window.addEventListener('resize', function () { if (np.classList.contains('show')) place(); });

  /* fetch the lists while the page is idle, so the panel opens instantly */
  (window.requestIdleCallback || function (f) { setTimeout(f, 1500); })(function () { load(); });

  window.toggleNum = function () {
    numOpen = !numOpen; np.classList.toggle('show', numOpen);
    if (numOpen) {
      try { closeEmoji(); closeTashkeel(); closeSpec(); } catch (e) {}
      place(); load().then(function () { if (!searching) render(); });
    } else { hidePop(); if (searching) exitSearch(); }
  };
  window.closeNum = function () {
    /* the panel shrinks into the search strip under the finger: that tap's click lands outside it */
    if (searching && Date.now() - searchAt < 500) { lastTarget = null; return; }
    if (searching && lastTarget && lastTarget.closest && (lastTarget.closest('#kbrows') || lastTarget.closest('#npop'))) { lastTarget = null; return; }
    lastTarget = null; hidePop(); if (searching) exitSearch();
    numOpen = false; np.classList.remove('show');
  };
})();;
/* ── 06_sppanel.js ── */
(function () {
  var T = window.KB_T || function (k) { return k; };
  var tp = document.getElementById('tpop');
  if (!tp || typeof TASH === 'undefined' || typeof ins !== 'function') return;
  var CFG = window.NP_CFG || {};
  var DEL = '<svg class="fill" viewBox="0 0 92 92" style="width:22px;height:22px"><path fill-rule="evenodd" d="M83.7,15H30.9c-1.8,0-3.5.8-4.7,2.1L3.6,41.6c-2.3,2.5-2.3,6.3,0,8.7l22.6,24.6c1.2,1.3,2.9,2.1,4.7,2.1h52.7c3.6,0,6.4-2.9,6.4-6.4V21.4c0-3.6-2.9-6.4-6.4-6.4ZM59.6,45.2l9.4-9.4c1.3-1.3,1.3-3.3,0-4.6s-3.3-1.3-4.6,0l-9.4,9.4-9.4-9.4c-1.3-1.3-3.3-1.3-4.6,0s-1.3,3.3,0,4.6l9.4,9.4-9.4,9.4c-1.3,1.3-1.3,3.3,0,4.6s1.5,1,2.3,1,1.7-.3,2.3-1l9.4-9.4,9.4,9.4c.6.6,1.5,1,2.3,1s1.7-.3,2.3-1c1.3-1.3,1.3-3.3,0-4.6l-9.4-9.4Z"/></svg>';
  var SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>';

  /* the page's script, from its own letters: decides which punctuation is "its own" and how marks are shown */
  var SCRIPTS = ['Arabic', 'Cyrillic', 'Devanagari', 'Bengali', 'Gurmukhi', 'Gujarati', 'Oriya', 'Tamil', 'Telugu', 'Kannada',
    'Malayalam', 'Sinhala', 'Thai', 'Lao', 'Tibetan', 'Myanmar', 'Georgian', 'Armenian', 'Hebrew', 'Ethiopic', 'Khmer',
    'Mongolian', 'Greek', 'Thaana', 'Tifinagh', 'Hangul', 'Han', 'Hiragana', 'Katakana', 'Latin'];
  /* the script comes from the Special letters, else from the keyboard's own keys (Georgian / Hebrew / Armenian Special
     lists hold no letters at all) */
  var letters = TASH.map(function (t) { return t.c; });
  document.querySelectorAll('#kbrows .key[data-ch]').forEach(function (k) { letters.push(k.dataset.ch); });
  letters = letters.filter(function (c) { return c && /\p{L}/u.test(c); });
  var script = SCRIPTS.filter(function (s) { var rx = new RegExp('\\p{Script=' + s + '}', 'u'); return letters.some(function (c) { return rx.test(c); }); })[0] || null;
  /* a mark alone has nothing to sit on: Arabic-family marks go on a tatweel (always in the page font), others on a dotted circle */
  var markBase = script === 'Arabic' || script === 'Syriac' ? '\u0640' : '\u25CC';

  /* EVERY character of the page's Special list gets a key - it is the page's own curated list, and for many pages
     the only place a sign lives (Slovak low quotes, the Armenian hyphen, Khmer colon, the Lao word space). Sorted, never filtered. */
  var marks = [], lets = [], punct = [], syms = [], seen = {};
  TASH.forEach(function (t) {
    var c = t.c; if (!c || seen[c]) return; seen[c] = 1;
    var lbl = (t.l || '').replace(/\u25CC/g, '').trim();
    if (!lbl || lbl === c || lbl.toLowerCase() === c.toLowerCase()) lbl = '';
    /* invisible signs (ZWJ, ZWNJ, word space) show their name on a dashed key; joiners sit with the marks */
    if (/^\p{Cf}+$/u.test(c)) { (/^[\u200C\u200D]$/.test(c) ? marks : punct).push({ c: c, show: lbl || 'U+' + c.codePointAt(0).toString(16).toUpperCase(), l: '', inv: 1 }); return; }
    /* a mark whose label is a sample letter carrying it (Hebrew, Khmer, Sinhala) is shown ON that letter, large and in
       the page font - the dotted circle comes from a fallback font there and the mark floats loose under it */
    if (/^\p{M}+$/u.test(c) && lbl.indexOf(c) >= 0 && /^\p{L}$/u.test(lbl.replace(c, ''))) marks.push({ c: c, show: lbl, l: '' });
    else if (/^\p{M}+$/u.test(c)) marks.push({ c: c, show: markBase + c, l: lbl });
    else if (KB_IS_LETTER(c)) lets.push({ c: c, l: lbl });   /* the one letter test (00_core.js): R$ zl kr. = symbols */
    else if (/[\p{S}\p{L}]/u.test(c)) syms.push({ c: c, l: lbl });   /* + currency abbreviations kr. / R$ / som. */
    else punct.push({ c: c, l: lbl });
  });
  /* letters that come as lower + upper pairs collapse into one key that follows Shift */
  var hasCase = false, lowerLets = [];
  lets.forEach(function (x) {
    var lo = x.c.toLowerCase(), up = x.c.toUpperCase();
    if (lo !== up && x.c === up && seen[lo]) { hasCase = true; return; }   // the capital of a pair: Shift shows it
    lowerLets.push(x);
  });
  var keyLabel = (document.querySelector('.k-tashkeel') || {}).childNodes;
  /* the key's own word (Special / Tashkeel / Matra), in the interface language when the label table has it */
  var titleSrc = 'Special';
  if (keyLabel && keyLabel.length) { var first = keyLabel[0].textContent.trim(); if (first) titleSrc = first; }

  /* keys and labels use the keyboard's own font: marks need the script font to sit right on their base */
  var kf = document.querySelector('#kbrows .key[data-ch]'), KEYFONT = kf ? getComputedStyle(kf).fontFamily : '';
  var aiBtn = tp.querySelector('.ai-tash-btn');   // Arabic: the AI auto-tashkeel button keeps its handler and text
  tp.className = 't-popup sp';
  tp.innerHTML =
    '<div class="sp-hd">' +
      '<div class="sp-title"><i>' + SPARK + '</i><span></span></div>' +
      '<button class="sp-case" type="button" aria-label="' + T('Capital letters') + '" data-kbt-al="Capital letters"><svg viewBox="0 0 24 24"><path d="M12 4 4.5 12H9v7h6v-7h4.5z"/></svg><span></span></button>' +
      '<button class="sp-x" type="button" aria-label="' + T('Close') + '" data-kbt-al="Close"><svg viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>' +
    '</div><div class="sp-body"></div>' +
    '<div class="sp-ft"><button class="sp-abc" type="button"></button><button class="sp-space" type="button" aria-label="' + T('Space') + '" data-kbt-al="Space"></button>' +
      '<button class="sp-del" type="button" aria-label="' + T('Delete') + '" data-kbt-al="Delete">' + DEL + '</button></div>';
  var $ = function (s) { return tp.querySelector(s); };
  var body = $('.sp-body'), caseBtn = $('.sp-case');
  $('.sp-abc').textContent = CFG.abc || 'ABC';
  if (hasCase) caseBtn.classList.add('has');
  if (aiBtn) {
    aiBtn.className = 'ai-tash-btn sp-ai';
    var ico = aiBtn.querySelector('.ai-tash-icon'); if (ico) ico.innerHTML = SPARK;
    if (KEYFONT) aiBtn.style.fontFamily = KEYFONT;
  }

  var upper = false;
  function key(ch, show, lbl, plain, inv) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sp-k' + (inv ? ' inv' : ''); b.dataset.k = ch;
    if (inv) b.setAttribute('aria-label', show);
    if (KEYFONT) b.style.fontFamily = KEYFONT;
    var g = document.createElement('b'); g.textContent = show; b.appendChild(g);
    if (lbl && !plain) { var s = document.createElement('small'); s.textContent = lbl; b.appendChild(s); }
    return b;
  }
  function section(name, items, plain) {
    if (!items.length) return;
    var h = document.createElement('div'); h.className = 'sp-sec-h'; h.textContent = name; body.appendChild(h);
    var g = document.createElement('div'); g.className = 'sp-grid' + (plain ? ' plain' : '');
    items.forEach(function (x) { g.appendChild(key(x.c, x.show || x.c, x.l, plain, x.inv)); });
    body.appendChild(g);
  }
  function render() {
    var top = body.scrollTop; body.textContent = '';
    /* the key's own word (Vowels, Matra) when the interface language has it, else the translated "Special" -
       never an English word in a Burmese or French interface (2026-11-22) */
    var tt = T(titleSrc), ui = window.KB_LANG ? KB_LANG() : 'en';
    $('.sp-title span').textContent = (tt === titleSrc && ui !== 'en') ? T('Special') : tt;
    caseBtn.classList.toggle('on', upper);
    var sample = lowerLets.filter(function (x) { return x.c.toLowerCase() !== x.c.toUpperCase(); })[0];
    $('.sp-case span').textContent = sample ? (upper ? sample.c.toUpperCase() : sample.c.toLowerCase()) + (upper ? sample.c.toLowerCase() : sample.c.toUpperCase()) : '';
    var anyLabel = function (a) { return a.some(function (x) { return x.l; }); };
    section(T(script === 'Arabic' ? 'Tashkeel' : 'Marks'), marks, !anyLabel(marks));
    if (aiBtn && marks.length) body.appendChild(aiBtn);
    var L = lowerLets.map(function (x) { var c = upper ? x.c.toUpperCase() : x.c; return { c: c, l: x.l }; });
    section(T('Letters'), L, !anyLabel(L));
    section(T('Punctuation'), punct, !anyLabel(punct));
    section(T('Symbols'), syms, !anyLabel(syms));
    if (aiBtn && !marks.length) body.appendChild(aiBtn);
    body.scrollTop = top;
  }
  body.addEventListener('click', function (e) {
    var k = e.target.closest('.sp-k'); if (!k) return;
    ins(k.dataset.k); k.classList.add('hit'); setTimeout(function () { k.classList.remove('hit'); }, 110);
  });
  tp.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the caret in the text
  caseBtn.addEventListener('click', function (e) { e.stopPropagation(); upper = !upper; render(); });
  $('.sp-x').addEventListener('click', function (e) { e.stopPropagation(); closeTashkeel(); });
  $('.sp-abc').addEventListener('click', function (e) { e.stopPropagation(); closeTashkeel(); });
  $('.sp-space').addEventListener('click', function (e) { e.stopPropagation(); ins(' '); });
  var delT = 0, delI = 0, del = $('.sp-del');
  function delStop() { clearTimeout(delT); clearInterval(delI); }
  del.addEventListener('pointerdown', function (e) { e.preventDefault(); bsp(); delT = setTimeout(function () { delI = setInterval(function () { bsp(); }, 70); }, 380); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { del.addEventListener(n, delStop); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tp.classList.contains('show')) closeTashkeel(); });

  /* same placement as the other panels, but no taller than its content (Ukrainian has six keys) */
  function place() {
    var par = tp.offsetParent || tp.parentNode, rows = document.querySelectorAll('#kbrows .kb-row');
    if (!rows.length) return;
    var pr = par.getBoundingClientRect(), first = rows[0].getBoundingClientRect(), last = rows[rows.length - 1].getBoundingClientRect();
    tp.style.bottom = (pr.bottom - last.top + 6) + 'px';
    var want = Math.max(last.top - first.top - 6, Math.min(window.innerWidth < 641 ? 330 : 360, last.top - 12));
    var need = $('.sp-hd').offsetHeight + body.scrollHeight + $('.sp-ft').offsetHeight + 2;
    tp.style.top = (last.top - pr.top - 6 - Math.min(want, need)) + 'px';
  }
  window.addEventListener('resize', function () { if (tp.classList.contains('show')) place(); });
  document.addEventListener('kb:lang', function () { if (tp.classList.contains('show')) render(); });

  window.toggleTash = function () {
    tashOpen = !tashOpen; tp.classList.toggle('show', tashOpen);
    if (tashOpen) { try { closeEmoji(); closeSpec(); closeNum(); } catch (e) {} upper = typeof shiftOn !== 'undefined' && !!shiftOn; render(); place(); }
  };
  window.closeTashkeel = function () { tashOpen = false; tp.classList.remove('show'); };
})();;
/* ── 07_hovercards.js ── */
(function () {
  if (!(window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches)) return;   // mouse only
  var T = window.KB_T || function (k, v) { return k.replace(/\{(\w+)\}/g, function (m, n) { return v && v[n] != null ? v[n] : m; }); };
  var CFG = window.HC_CFG || {}, NAME = CFG.name || T('your language');
  var first = (typeof ROWS !== 'undefined' && ROWS[0] && ROWS[0][0]) || 'a';
  var physKey = (typeof PHYS !== 'undefined' && Object.keys(PHYS).filter(function (k) { return PHYS[k] === first; })[0]) || 'q';
  var esc = function (s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
  var keyFont = (function () { var k = document.querySelector('#kbrows .key[data-ch]'); return k ? getComputedStyle(k).fontFamily : ''; })();
  var F = esc(keyFont).replace(/"/g, "'");
  var nk = function (s, cls) { return '<span class="hc-key ' + (cls || '') + '" style="font-family:' + F + '">' + esc(s) + '</span>'; };
  var arrow = '<span class="hc-arrow"></span>';
  function morph(a, b) { return '<span class="hc-press">' + a + '</span>' + arrow + '<span class="hc-out">' + b + '</span>'; }
  function cycle(list) {
    return '<span class="hc-cycle">' + list.slice(0, 4).map(function (c, i) {
      return '<span class="hc-key" style="animation-delay:' + i + 's;font-family:' + F + '">' + esc(c) + '</span>';
    }).join('') + '</span>';
  }
  var bars = '<span class="hc-bars"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  var RTL = /\p{Script=Arabic}|\p{Script=Hebrew}|\p{Script=Thaana}|\p{Script=Syriac}|\p{Script=Nko}/u.test(first);
  var WORD = (CFG.roman && CFG.romanMode !== 'sound' && CFG.roman[1]) || first;   /* sound mode: roman[1] is a hint ("ay"), not text */
  var nativeABC = Array.from(((window.NP_CFG || {}).abc) || (ROWS && ROWS[0] ? ROWS[0].slice(0, 3).join('') : 'abc')).slice(0, 3);
  function abcFlip() {
    return '<span class="hc-flip"><span class="hc-rot">' +
      '<span class="hc-face" dir="' + (RTL ? 'rtl' : 'ltr') + '">' + nativeABC.map(function (c) { return nk(c); }).join('') + '</span>' +
      '<span class="hc-face back" dir="ltr"><span class="hc-key">A</span><span class="hc-key">B</span><span class="hc-key">C</span></span>' +
      '</span></span>';
  }
  /* PC card (Aissa 2026-11-21 "premium, high level"): three real keycaps - YOUR physical keys - press in turn; as each
     sinks, the letter it really types (the page's own PHYS map) fades in big and the English legend moves to the
     corner, like a localized keyboard's two legends. Calm: transform + opacity only, no bounce, no glow loop. */
  function caps() {
    var P = typeof PHYS !== 'undefined' ? PHYS : {}, row = 'qwertyuiopasdfghjkl1234567890[];'.split(''), pick = [];
    /* letters outside plain a-z first (Latin pages: the accented letters on the number row - not AZERTY q -> a), then any remap */
    row.forEach(function (k) { var v = P[k]; if (pick.length < 3 && v && v !== k && /\p{L}/u.test(v) && !/^[a-z]$/i.test(v)) pick.push([k, v]); });
    row.forEach(function (k) { var v = P[k]; if (pick.length < 3 && v && v !== k && /\p{L}/u.test(v) && !pick.some(function (p) { return p[0] === k; })) pick.push([k, v]); });
    if (pick.length < 3) row.forEach(function (k) { if (pick.length < 3 && P[k] && !pick.some(function (p) { return p[0] === k; })) pick.push([k, P[k]]); });
    if (!pick.length) return laptop();
    return '<span class="hc-caps">' + pick.map(function (p, i) {
      return '<span class="hc-cap" style="--d:' + (i * 0.55).toFixed(2) + 's"><b class="hc-en">' + esc(p[0].toUpperCase()) + '</b>' +
        '<span class="hc-nat" style="font-family:' + F + '">' + esc(p[1]) + '</span></span>';
    }).join('') + '</span>';
  }
  function laptop() {
    var n = Array.from(WORD).length, keys = '', hit = [12, 4, 17, 8, 11, 14, 2, 15].slice(0, Math.min(n, 8));   // top two rows: the hand stays inside the stage
    for (var i = 0; i < 24; i++) {
      var j = hit.indexOf(i);
      keys += i === 23 ? '' : '<i' + (j >= 0 ? ' class="hl" style="animation-delay:' + (j * 2.2 / hit.length).toFixed(2) + 's"' : '') + '></i>';
    }
    /* a hand taps each lit key in time with the letter it types (keyframes built from the same key list) */
    var KW = 12.6, cx = function (i) { return 7 + (i % 10) * (KW + 2) + KW / 2; }, cy = function (i) { return 44 + Math.floor(i / 10) * 8 + 3; };
    var name = 'hcHand' + hit.join('_'), fr = [], dur = 3.6, tip = [11.5, 1];   /* fingertip of the 22px hand */
    var at = function (i, dy) { return 'transform:translate(' + (cx(i) - tip[0]).toFixed(1) + 'px,' + (cy(i) - tip[1] + dy).toFixed(1) + 'px)'; };
    hit.forEach(function (k, j) {
      var pc = (j * 2.2 / hit.length) / dur * 100;
      fr.push(Math.max(pc - 3, 0).toFixed(1) + '%{' + at(k, -4) + '}', pc.toFixed(1) + '%{' + at(k, 1) + '}', (pc + 2.5).toFixed(1) + '%{' + at(k, -3) + '}');
    });
    fr.push('100%{' + at(hit[hit.length - 1], -4) + '}');
    var hand = '<style>@keyframes ' + name + '{' + fr.join('') + '}</style>' +
      '<svg class="hc-hand" viewBox="0 0 24 32" style="animation:' + name + ' ' + dur + 's linear infinite" aria-hidden="true">' +
      '<path d="M10 2.6a2.5 2.5 0 0 1 5 0V13.4a2.2 2.2 0 0 1 4.4.4v1.3a2.1 2.1 0 0 1 4.1.6v6.4c0 5.4-3.3 9.4-8.8 9.4h-2.6c-3.9 0-6.4-2.3-7.9-5.8L1 18.6a2.1 2.1 0 0 1 3.5-2.1L10 22.5z"/>' +
      '<path d="M15 13.4v4.8M19.4 15.1v3.4" style="fill:none"/></svg>';
    return '<span class="hc-lap"><span class="hc-scr"><span class="hc-field' + (RTL ? ' rtl' : '') + '" style="font-family:' + F + '">' +
      '<span class="hc-typed" style="animation-timing-function:steps(' + n + ', end)">' + esc(WORD) + '</span><span class="hc-caret"></span></span></span>' +
      '<span class="hc-base">' + keys + '<i class="sp"></i></span>' + hand + '</span>';
  }
  var SOUND = '<svg class="hc-snd" viewBox="0 0 170 84" aria-hidden="true"><defs>' +
    '<linearGradient id="hcWave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cb0ff"/><stop offset="1" stop-color="#0a6ce8"/></linearGradient>' +
    '<linearGradient id="hcCapTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef3fa"/></linearGradient>' +
    '<linearGradient id="hcCapSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6e0ec"/><stop offset="1" stop-color="#b9c7da"/></linearGradient></defs>' +
    '<ellipse cx="85" cy="70" rx="30" ry="5" fill="rgba(15,23,42,.10)"/>' +
    '<rect x="60" y="34" width="50" height="34" rx="10" fill="url(#hcCapSide)"/>' +
    '<g class="cap"><rect x="60" y="24" width="50" height="36" rx="10" fill="url(#hcCapTop)" stroke="#e3e8f1"/>' +
    '<text x="85" y="49" text-anchor="middle" font-size="18" font-weight="700" fill="#142239" style="font-family:' + F + '">' + esc(first) + '</text></g>' +
    '<path class="w l" d="M50 32 a 16 16 0 0 0 0 22"/><path class="w l w2" d="M41 26 a 24 24 0 0 0 0 34"/><path class="w l w3" d="M32 20 a 32 32 0 0 0 0 46"/>' +
    '<path class="w r" d="M120 32 a 16 16 0 0 1 0 22"/><path class="w r w2" d="M129 26 a 24 24 0 0 1 0 34"/><path class="w r w3" d="M138 20 a 32 32 0 0 1 0 46"/>' +
    '<g class="note"><ellipse cx="150" cy="38" rx="4.5" ry="3.5"/><rect x="153.5" y="22" width="2" height="16" rx="1"/><path d="M154.5 22 q7 2 6 9" stroke="#0a6ce8" stroke-width="2" fill="none"/></g>' +
    '<g class="note n2"><ellipse cx="18" cy="40" rx="4" ry="3"/><rect x="21" y="26" width="2" height="14" rx="1"/></g>' +
    '</svg>';
  var MIC = '<span class="hc-mic"><svg viewBox="0 0 24 24"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/></svg></span>' +
    '<span class="hc-bars v"><i></i><i></i><i></i><i></i><i></i></span>' + arrow +
    '<span class="hc-out"><span class="hc-chip" style="font-family:' + F + '">' + esc(WORD) + '</span></span>';

  /* the page's own marks / letters for the Special card, read from its TASH list */
  var tash = typeof TASH !== 'undefined' ? TASH : [];
  var marks = tash.filter(function (t) { return /^\p{M}+$/u.test(t.c); });
  var lets = tash.filter(function (t) { return KB_IS_LETTER(t.c) && t.c === t.c.toLowerCase(); }).map(function (t) { return t.c; });
  var base = /\p{Script=Arabic}/u.test(first) ? '\u0628' : '';

  /* built at show time, so the text follows the page's language switch (KB_T / KB_NAME, kb_v2 prelude) */
  var keyText = function (sel) {   /* the key's own word - only in the page's own interface language (it is not translated) */
    if (window.KB_LANG && window.KB_CFG && KB_CFG.ui && KB_LANG() !== KB_CFG.ui) return '';
    var k = document.querySelector(sel); return k && k.firstChild ? k.firstChild.textContent.trim() : ''; };
  function cards() {
    var N = (window.KB_NAME && KB_NAME()) || NAME, v = { name: N };
    var R = CFG.roman, rv = R ? { name: N, a: R[0], b: R[1], community: CFG.community ? T(CFG.community) : '' } : v;
    var sound = CFG.romanMode === 'sound';   /* Latin keyboards: the Roman key shows how each letter is read */
    var romanD = sound ? T('Each {name} letter shows how it sounds, written the English way: {a} sounds like {b}.', rv)
      : !R ? T('Type with Latin letters and get {name}.', v)
      : T(CFG.romanMode === 'key' ? 'Type {name} with Latin letters: {a} gives {b}.' : 'Type {name} with Latin letters: {a} becomes {b} when you press Space.', rv)
        + (CFG.community ? ' ' + T('Also known as {community}.', rv) : '');
    return {
      pc: { t: T('Physical keyboard'), d: T('Type {name} with your computer keys, even on an English keyboard.', v),
        demo: caps },
      abc: { t: T('English (ABC)'), k: ['Ctrl', T('Space')], d: T('Type English letters. Tap again for {name}.', v),
        demo: abcFlip },
      snd: { t: T('Key sound'), d: T('Pick a key sound, or turn it off.'), demo: function () { return SOUND; } },
      mic: { t: T('Voice typing'), d: T('Speak and your words appear in {name}.', v), demo: function () { return MIC; } },
      special: marks.length && base ? {
        t: keyText('.k-tashkeel') || T('Tashkeel'),
        d: T('Add vowel marks like {a} or {b} one by one, or let AI mark the whole text.', { a: marks[0].l, b: (marks[2] || marks[0]).l }),
        demo: function () { return morph(nk(base), nk(base + marks[0].c)); } }
      /* the Special popup holds letters (Serbian dzhe / dje / tshe), vowel marks (Hebrew niqqud, Kannada vowel signs) or only
         punctuation and signs (Georgian „ ₾ №) - each gets its own true sentence (2026-11-21: Georgian said "()") */
      : lets.length ? { t: T('Special letters'), d: T('The letters that make {name} different ({letters}), one tap each.', { name: N, letters: lets.slice(0, 5).join(' ') }),
        demo: function () { return cycle(lets); } }
      : marks.length ? { t: keyText('.k-tashkeel') || T('Special'), d: T('Vowel marks for {name}, like {a} or {b}, one tap each.', { name: N, a: marks[0].l, b: (marks[2] || marks[0]).l }),
        demo: function () { return cycle(marks.slice(0, 6).map(function (t) { return t.l; })); } }
      : { t: keyText('.k-tashkeel') || T('Special'), d: T('Punctuation and signs of {name} ({letters}), one tap each.', { name: N, letters: tash.slice(0, 5).map(function (t) { return t.c; }).join(' ') }),
        demo: function () { return cycle(tash.length ? tash.slice(0, 6).map(function (t) { return t.c; }) : [first]); } },
      roman: { t: sound ? T('How letters sound') : keyText('.k-franco') ? T('{key} typing', { key: keyText('.k-franco') }) : T('Roman typing'),
        d: romanD,
        /* no verified example (non-Latin canary pages): Latin letters becoming the page's own alphabet - true everywhere,
           and never an empty stage (2026-11-21) */
        demo: function () { return !R ? '<span class="hc-tight">' + morph('<span class="hc-key sm">abc</span>', nk(nativeABC.join(''), 'sm')) + '</span>' : sound ? '<span class="hc-tight">' + morph(nk(R[0], 'sm'), '<span class="hc-key sm">' + esc(R[1]) + '</span>') + '</span>'
          : '<span class="hc-tight">' + morph('<span class="hc-key sm">' + esc(R[0]) + '</span>', nk(R[1], 'sm')) + '</span>'; } },
      num: { t: T('Symbols & Numbers'), d: T('Digits, punctuation, math and currency, with search.'),
        demo: function () { return cycle(['1', '€', '%', '→']); } }
    };
  }
  function which(el) {
    if (el.id === 'pc-btn') return 'pc'; if (el.id === 'abc-btn') return 'abc'; if (el.id === 'snd-btn') return 'snd'; if (el.id === 'micbtn') return 'mic';
    if (el.classList.contains('k-tashkeel')) return 'special'; if (el.classList.contains('k-franco')) return 'roman'; if (el.classList.contains('k-123')) return 'num';
    return null;
  }

  var card = document.createElement('div'); card.id = 'hcard'; card.setAttribute('role', 'tooltip'); document.body.appendChild(card);
  var timer = 0, cur = null;
  function show(el, id) {
    var c = cards()[id]; if (!c) return;
    card.innerHTML = '<div class="hc-stage">' + c.demo() + '</div><div class="hc-body"><div class="hc-title"><span>' + esc(c.t) + '</span>' +
      (c.k ? '<span class="hc-kbd">' + c.k.map(function (k) { return '<kbd>' + k + '</kbd>'; }).join('') + '</span>' : '') +
      '</div><div class="hc-desc">' + esc(c.d) + '</div></div>';
    var typed = card.querySelector('.hc-typed'); if (typed) typed.style.setProperty('--w', typed.scrollWidth + 'px');
    var r = el.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    var left = Math.min(Math.max(r.left + r.width / 2 - w / 2, 8), window.innerWidth - w - 8);
    var below = r.top - h - 12 < 8;
    card.classList.toggle('below', below);
    card.style.left = left + 'px'; card.style.top = (below ? r.bottom + 12 : r.top - h - 12) + 'px';
    card.style.setProperty('--ax', Math.min(Math.max(r.left + r.width / 2 - left, 18), w - 18) + 'px');
    requestAnimationFrame(function () { card.classList.add('show'); });
  }
  function hide() { clearTimeout(timer); cur = null; card.classList.remove('show'); }
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    var el = e.target.closest && e.target.closest('#pc-btn, #abc-btn, #snd-btn, #micbtn, #kbc .k-tashkeel, #kbc .k-franco, #kbc .k-123');
    if (el === cur) return;
    hide(); if (!el) return;
    var id = which(el); if (!id) return;
    cur = el; timer = setTimeout(function () {
      /* an open panel or sound sheet already explains itself: the card would sit on top of it */
      if (cur === el && !document.querySelector('#snd-panel.show, #epop.show, #npop.show, #tpop.show')) show(el, id);
    }, 300);   /* 300 + build/measure ~200 ms = the card lands at ~0.5 s, macOS-tooltip feel (measured in Brave 2026-11-21) */
  });
  document.addEventListener('pointerdown', hide, true);
  /* only a REAL scroll hides the card: late fonts / images nudge the layout by a pixel or two, and trackpads send tiny
     accidental scrolls - neither should close a card the visitor is reading (2026-11-21) */
  var lastY = window.scrollY;
  window.addEventListener('scroll', function () { if (Math.abs(window.scrollY - lastY) > 2) hide(); lastY = window.scrollY; }, { passive: true });
  document.addEventListener('keydown', hide);
})();;
/* ── 08_sugbar.js ── */
(function () {
  if (typeof updateSugs !== 'function') return;
  var els = ['s0', 's1', 's2'].map(function (id) { return document.getElementById(id); });
  if (els.some(function (e) { return !e; })) return;
  var ta = document.getElementById('arabic-text'), box = els[0].parentNode;
  if (ta && getComputedStyle(ta).direction === 'rtl') box.classList.add('rtl');   // the typed word sits on the reading-start side
  var Q = box.classList.contains('rtl') ? ['«', '»'] : ['“', '”'];   // curly quotes come out reversed in RTL text
  var realUpdate = updateSugs;
  function set(el, word, typed) {
    el.classList.remove('sug-live'); el.classList.toggle('sug-typed', !!typed); el.classList.toggle('sug-empty', !word); el.classList.remove('sug-current');
    if (typed && word) { el.innerHTML = ''; var q1 = document.createElement('span'), q2 = document.createElement('span');
      q1.className = q2.className = 'q'; q1.textContent = Q[0]; q2.textContent = Q[1]; el.append(q1, word, q2); }
    else el.textContent = word || '';
  }
  window.updateSugs = function () {
    if (window.abcOn) return;                                               // hidden in ABC: skip the word search
    var before = els.map(function (e) { return e.textContent; });
    realUpdate.apply(this, arguments);
    var pre = typeof currentPrefix === 'string' ? currentPrefix : '';
    if (typeof francoOn !== 'undefined' && francoOn && typeof window.romanCands === 'function' && /[a-z]/i.test(pre) && /^[a-z0-9'~^.]+$/i.test(pre)) {
      /* Roman word in progress: the middle shows what Space will turn it into, live (Aissa 2026-11-09); the other side
         the engine's next choice, so a word it cannot guess is one tap away (sabr: the seen and the sad spellings, Aissa 2026-11-19).
         window.romanCands = the page's typing engine (tools/arabizi_engine.py, tools/translit_engines.py) */
      var c = window.romanCands(pre, 2) || [];
      set(els[0], pre, true); set(els[1], c[0] || pre); set(els[2], c[1] || ''); els[1].classList.add('sug-live');
      sugs = [pre, c[0] || pre, c[1] || ''];
    } else if (els[1].classList.contains('sug-current')) {
      /* typing: best guess in the middle, the typed word at the side, second guess on the other side */
      /* the original already put its two guesses in the side slots: reuse them (calling getSuggestions again
         doubled the cost of every keystroke - it does fuzzy matching over the whole word list) */
      var typed = currentPrefix, alts = [els[0].textContent, els[2].textContent].filter(function (w, i, a) { return w && w !== typed && a.indexOf(w) === i; });
      if (alts.length) { set(els[0], typed, true); set(els[1], alts[0]); set(els[2], alts[1] || ''); sugs = [typed, alts[0], alts[1] || '']; }
      else { set(els[0], ''); set(els[1], typed, true); set(els[2], ''); sugs = ['', typed, '']; }
    } else els.forEach(function (e) { e.classList.remove('sug-typed', 'sug-live'); e.classList.toggle('sug-empty', !e.textContent); });
    els.forEach(function (e, i) {
      /* Web Animations: no forced layout (the old class restart cost 3 full layouts per tap) */
      if (e.textContent !== before[i] && e.textContent && e.animate) e.animate([{ opacity: .25, transform: 'translateY(2px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' });
    });
  };
  if (typeof window.toggleAbc === 'function') {
    var realAbc = window.toggleAbc;
    window.toggleAbc = function () {
      var r = realAbc.apply(this, arguments);
      box.classList.toggle('sug-off', !!window.abcOn);
      if (!window.abcOn) window.updateSugs();                               // back on the native keyboard: fresh guesses
      return r;
    };
  }
  window.updateSugs();
})();;
/* ── 09_roman.js ── */
(function () {
  if (typeof buildKB !== 'function') return;
  var T = window.KB_T || function (k) { return k; };
  /* Franco digits (2 3 5 7 9) are letters in this alphabet, not numbers: give them a soft chip */
  function chips() {
    document.querySelectorAll('#kbrows .fl').forEach(function (f) {
      if (f.dataset.rv || !/\d/.test(f.textContent)) return;
      f.dataset.rv = 1; f.innerHTML = f.textContent.replace(/\d/g, '<i>$&</i>');
    });
  }
  var realBuild = buildKB;
  window.buildKB = function () { var r = realBuild.apply(this, arguments); chips(); return r; };
  chips();

  /* ONE INPUT MODE AT A TIME (Aissa 2026-11-10): "your keyboard", Roman and ABC exclude each other.
     Entering Roman or ABC switches "your keyboard" off (the visitor types Latin and sees it); leaving them
     switches it back on if it was on; tapping "your keyboard" during Roman/ABC leaves them. */
  var roman = function () { return typeof francoOn !== 'undefined' && francoOn; };
  var other = function () { return roman() || !!window.abcOn; };
  var pcWas = false;
  function setPc(on) { if (typeof qwertyOn === 'undefined') return; qwertyOn = on; var pb = document.getElementById('pc-btn'); if (pb) pb.classList.toggle('on', on); }
  var realRoman = typeof toggleFranco === 'function' ? toggleFranco : null;
  var realAbc = typeof window.toggleAbc === 'function' ? window.toggleAbc : null;
  function switchTo(fn, turningOn, rival, rivalOn) {
    var before = other();
    if (turningOn && rival && rivalOn()) rival();             // Roman and ABC exclude each other
    var r = fn();
    var after = other();
    if (!before && after) { pcWas = typeof qwertyOn !== 'undefined' && qwertyOn; if (pcWas) setPc(false); }
    if (before && !after && pcWas) { setPc(true); pcWas = false; }
    return r;
  }
  if (realRoman) {
    window.toggleFranco = function () {
      var r = switchTo(realRoman, !roman(), realAbc, function () { return !!window.abcOn; });
      /* first time on: one short toast instead of the banner (the hover card covers desktop after that) */
      var seen = false; try { seen = localStorage.getItem('kactyl-roman-tip') === '1'; } catch (e) {}
      if (roman() && !seen && typeof toast === 'function') {
        var HC = window.HC_CFG || {}, ex = HC.roman, word = !HC.romanMode || HC.romanMode === 'word';   // 'key' / 'sound' (Latin keyboards): no Space step
        var iso = function (s) { return '⁨' + s + '⁩'; };      // keep Latin and the page script in reading order
        toast(ex ? iso(ex[0]) + '  →  ' + iso(ex[1]) + (word ? '  ·  ' + T('Space') : '') : T('Type in Latin letters') + (word ? '  ·  ' + T('Space') : ''));
        try { localStorage.setItem('kactyl-roman-tip', '1'); } catch (e) {}
      }
      return r;
    };
    var fk = document.querySelector('#kbrows .k-franco'); if (fk) fk.onclick = window.toggleFranco;   // built before this block
  }
  if (realAbc) window.toggleAbc = function () { return switchTo(realAbc, !window.abcOn, realRoman, roman); };
  if (typeof toggleQwerty === 'function') {
    var realQwerty = toggleQwerty;
    window.toggleQwerty = function () {
      if (other() && !qwertyOn) {                               // leave Roman / ABC, back to your keyboard
        pcWas = true;
        if (roman()) window.toggleFranco(); else window.toggleAbc();
        var ta = document.getElementById('arabic-text'); if (ta) ta.focus({ preventScroll: true });
        return;
      }
      return realQwerty.apply(this, arguments);
    };
  }

  /* the bar learns only words written in this page's alphabet: numbers ("2026"), Franco and ABC words
     were being learned and then offered as the best guess */
  if (typeof recordWord === 'function' && typeof WORDS !== 'undefined') {
    var abc = new Set(WORDS.join('').replace(/[\s\d\p{P}]/gu, ''));
    var realRecord = recordWord;
    window.recordWord = function (w) {
      if (!Array.from(String(w || '')).some(function (c) { return abc.has(c); })) return;
      return realRecord.apply(this, arguments);
    };
    /* and forget what was already learned that way */
    var dirty = false;
    for (var w in userFreq) if (!Array.from(w).some(function (c) { return abc.has(c); })) { delete userFreq[w]; dirty = true; }
    var key = (String(realRecord).match(/setItem\('([^']+)'/) || [])[1];      // each page saves under its own key
    if (dirty && key) try { localStorage.setItem(key, JSON.stringify(userFreq)); } catch (e) {}
  }
})();;
/* ── 10_keyfx.js ── */
(function () {
  var rows = document.getElementById('kbrows');
  if (!rows || typeof updateSugs !== 'function') return;
  var lc = function (s) { return (s || '').toLocaleLowerCase(document.documentElement.lang || undefined); };

  /* ---------- predictive glow ---------- */
  var words = (typeof WORDS !== 'undefined' ? WORDS : []).map(lc);           // lowercased ONCE (locale lowercasing per tap cost ~40 ms)
  function nextLetters(prefix) {
    var p = lc(prefix), score = {}, total = 0;
    var add = function (w, weight) {
      if (w.length <= p.length || w.lastIndexOf(p, 0) !== 0) return;
      var ch = Array.from(w.slice(p.length))[0]; score[ch] = (score[ch] || 0) + weight; total += weight;
    };
    words.forEach(function (w, i) { add(w, 1 / (i + 20)); });                 // list order = frequency
    if (typeof userFreq === 'object') for (var w in userFreq) add(lc(w), userFreq[w] * 0.05);   // the visitor's own words
    if (!total) return [];
    return Object.keys(score).sort(function (a, b) { return score[b] - score[a]; })
      .filter(function (c, i) { return i === 0 || score[c] / total >= 0.12; }).slice(0, 3);
  }
  var lit = [];
  function clear() { lit.forEach(function (k) { k.classList.remove('kg', 'kg1'); }); lit = []; }
  function glow() {
    var want = [];
    if (!window.abcOn && !(typeof francoOn !== 'undefined' && francoOn)) {
      var pre = typeof currentPrefix === 'string' ? currentPrefix : '';
      if (pre) want = nextLetters(pre);                                       // only inside a word
    }
    var next = [];
    if (want.length) rows.querySelectorAll('.key[data-ch]').forEach(function (k) {
      var i = want.indexOf(lc(k.dataset.ch)); if (i < 0) return;
      next.push(k); k.classList.add('kg'); k.classList.toggle('kg1', i === 0);
    });
    lit.forEach(function (k) { if (next.indexOf(k) < 0) k.classList.remove('kg', 'kg1'); });   // touch only what changed
    lit = next;
  }
  var realUpdate = updateSugs;
  window.updateSugs = function () { var r = realUpdate.apply(this, arguments); glow(); return r; };
  rows.addEventListener('pointerdown', clear, true);                          // the halo leaves as soon as a key is hit

  /* ---------- key preview bubble (touch only) ---------- */
  var pv = document.createElement('div'); pv.id = 'kpv'; pv.innerHTML = '<b></b><i></i>'; document.body.appendChild(pv);
  var kf = rows.querySelector('.key[data-ch]'); if (kf) pv.firstChild.style.fontFamily = getComputedStyle(kf).fontFamily;
  var pvT = 0, watch = 0;
  function hidePv() { clearTimeout(pvT); clearInterval(watch); pv.classList.remove('show'); }
  rows.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return;
    var k = e.target.closest('.key[data-ch]'); if (!k) return;
    /* the key's own letter only: its text nodes, not the small hint span (Roman / Franco letter) printed on it */
    var label = [].filter.call(k.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.textContent; }).join('').trim() || k.dataset.ch;
    if (!label) return;
    pv.firstChild.textContent = label;
    /* centred by CSS transform from the key's own box: the bubble never measures itself (no forced layout per tap) */
    var r = k.getBoundingClientRect(), half = Math.max(30, r.width / 2 + 6);
    pv.style.left = Math.min(Math.max(r.left + r.width / 2, half), window.innerWidth - half) + 'px';
    pv.style.top = (r.top - 6) + 'px';
    pv.classList.add('show');
    clearInterval(watch);                                                     // a long-press menu takes over: hide the bubble
    watch = setInterval(function () { var a = document.getElementById('kb-altpop'); if (a && a.offsetParent) hidePv(); }, 60);
  }, true);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
    rows.addEventListener(n, function () { clearTimeout(pvT); pvT = setTimeout(hidePv, 70); }, true);
  });
})();;
/* ── 11_perf.js ── */
/* The ticker + flag strips animate forever; off screen they only cost battery and frames while typing.
   They pause when not visible and resume when scrolled back into view. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.style.animationPlayState = e.isIntersecting ? '' : 'paused'; });
  });
  document.querySelectorAll('.ticker-track, .kb-discover-flags-inner').forEach(function (el) { io.observe(el); });
})();;
/* ── 13_metrics.js ── */
/* Product metrics (feature "metrics", Aissa 2026-11-21: "choose the pro option"). Anonymous GA4 events so every
   feature is judged by data, not taste. NEVER the typed text, never a keystroke's content, never personal data -
   only which control was used. Uses the page's own gtag (GA4 already on every keyboard); does nothing without it.
     kb_typing_start  first key pressed on this page view (activation)
     kb_copy          Copy pressed - THE success metric of every keyboard feature
     kb_suggestion    a suggested word was tapped
     kb_panel         panel: emoji | numbers | special opened
     kb_roman         Roman / Franco switched on
     kb_ui_language   ui_lang: the interface language picked (decides whether more translation is worth it) */
(function () {
  if (typeof window.gtag !== 'function') return;
  var rows = document.getElementById('kbrows');
  var last = {};
  function send(name, params, gap) {                      // gap: the same event at most once per gap ms
    var now = Date.now();
    if (gap && last[name] && now - last[name] < gap) return;
    last[name] = now;
    try { window.gtag('event', name, params || {}); } catch (e) {}
  }
  var typed = false;
  function first() { if (!typed) { typed = true; send('kb_typing_start'); } }
  if (rows) rows.addEventListener('click', function (e) {
    var k = e.target.closest('.key');
    if (!k) return;
    if (k.classList.contains('k-emoji')) send('kb_panel', {panel: 'emoji'}, 3000);
    else if (k.classList.contains('k-123')) send('kb_panel', {panel: 'numbers'}, 3000);
    else if (k.classList.contains('k-tashkeel')) send('kb_panel', {panel: 'special'}, 3000);
    else if (k.classList.contains('k-franco')) setTimeout(function () {
      if (typeof francoOn !== 'undefined' && francoOn) send('kb_roman', {state: 'on'}, 3000);
    }, 0);
    else first();
  }, true);
  var ta = document.getElementById('arabic-text');
  if (ta) ta.addEventListener('keydown', first, {once: true});
  ['s0', 's1', 's2'].forEach(function (id) {
    var s = document.getElementById(id);
    if (s) s.addEventListener('click', function () { if (s.textContent) send('kb_suggestion', {}, 800); });
  });
  if (typeof window.cpText === 'function') {
    var cp = window.cpText;
    window.cpText = function () { send('kb_copy', {}, 1500); return cp.apply(this, arguments); };
  }
  if (typeof window.setLang === 'function') {
    var sl = window.setLang;
    window.setLang = function (code) { if (code) send('kb_ui_language', {ui_lang: String(code)}, 1000); return sl.apply(this, arguments); };
  }
})();;
