/* themes.js — calligraphy themes, shared by every calligraphy page (signed off by Aissa 2026-11-20,
   board _kblab/calligraphy-themes/, test page _kblab/calligraphy-premium/).

   Rules (memory: feedback_calligraphy_theme_rules):
   · Theme dot = the whole look (background + ink + its font). Colour dot = that theme's colours ONLY:
     a colour never changes the font.
   · Every colour is registered as a theme key in the page's own colour maps, so the ONE painter
     (paintBase / drawDesignText / _buildVectorSVG) draws it in the preview, the PNG, the SVG and the PDF.
   · Colour Ink fonts (COLRv1) are recoloured by rewriting their CPAL palette into a copy of the font —
     a canvas has no font-palette — so the downloaded PNG is exactly the preview.

   Language-aware: a theme whose font this page does not carry is not shown (Ink themes) or keeps the
   page's font (the others). Every word shown comes from the page's THEME_UI object, so a language page
   swaps its own wording and this shared file holds no language at all.
   Loaded as /arabic-calligraphy/themes.js?v=<md5> (stamped by tools/build_calligraphy.py, like photo-mode.js). */
(function(){
if (typeof STYLES === 'undefined' || !document.getElementById('th-dots')) return;
// the page declares `const THEME_UI` (a top-level const is shared between scripts but is not on window)
const UI = (typeof THEME_UI !== 'undefined' && THEME_UI) || {t:{}, c:{}};
const has = id => STYLES.some(s => s.id === id);
const R2 = (a,b) => [a,b];
// Colour Ink pairs: paper + palette per Ink font (ruq: ink, accent · kufi: deep, mid, bright · blaka: face, side, side)
const INK3 = {
  orig: {bg:R2('#FBF7EF','#EDE5D5'), native:1},
  gold: {bg:R2('#241C12','#0E0B08'), ink:'#E2B85C', ruq:['#E2B85C','#F6E3A8'], kufi:['#7A5418','#C9963A','#F6D98C'], blaka:['#F6D98C','#6B4A12','#6B4A12']},
  navy: {bg:R2('#1B3478','#0A1636'), ink:'#F4EAD5', ruq:['#F4EAD5','#D9B467'], kufi:['#9DB0E6','#E6ECFF','#FFFFFF'], blaka:['#F4EAD5','#2A3F7A','#2A3F7A']},
  parch:{bg:R2('#F8F1E2','#DFCDA8'), ink:'#2C1810', ruq:['#2C1810','#A82A1C'], kufi:['#000000','#3A2210','#7A4A22'], blaka:['#6B4424','#1E1006','#1E1006']},
  plum: {bg:R2('#3B2382','#170A3A'), ink:'#E3D5FF', ruq:['#E3D5FF','#F5C2E7'], kufi:['#7C5CD6','#C4B5FD','#F6F1FF'], blaka:['#EADFFF','#4C2E9A','#4C2E9A']},
  white:{bg:R2('#FFFFFF','#F6F5F2'), ink:'#14111F', ruq:['#14111F','#A82A1C'], kufi:['#14111F','#3A3550','#6E6880'], blaka:['#2B2640','#0A0910','#0A0910']},
};
const inkCols = nativeInk => Object.entries(INK3).map(([id,c]) => ({id, ...c, ink: c.native ? nativeInk : c.ink}));
const IVORY = R2('#FBF7EF','#EDE5D5'), NIGHT = R2('#241C12','#0E0B08');
const GOLD = ['#FFF3C4','#C9963A','#F8DE8E'];
const ALL = [
 {id:'paper', font:'aref-ruqaa', dot:'#F4EEE2', cols:[
   {id:'black',bg:IVORY,ink:'#16120E'},{id:'verm',bg:IVORY,ink:'#A82A1C'},{id:'indigo',bg:IVORY,ink:'#1F2B5E'},{id:'sepia',bg:IVORY,ink:'#5A3A1E'}]},
 {id:'ruq',   font:'ruqaa-ink', ink:1, dot:'#F4EEE2', cols:inkCols('#D22E1F')},
 {id:'kufi',  font:'kufi-ink',  ink:1, dot:'#EBDCC4', cols:inkCols('#8E0B14')},
 {id:'blaka', font:'blaka-ink', ink:1, dot:'#1A150F', cols:inkCols('#B1A163')},
 {id:'foil',  font:'reem-kufi', dot:'#0E0B08', cols:[
   {id:'gold',bg:NIGHT,metal:GOLD},{id:'champ',bg:NIGHT,metal:['#FFFAEE','#B9A27E','#F3E6CC']},
   {id:'rose',bg:NIGHT,metal:['#FFEDE3','#B97660','#F6CDBB']},{id:'plat',bg:NIGHT,metal:['#FFFFFF','#9A9EA8','#E9EBEF']}]},
 {id:'jewel', font:'amiri', frame:'ott-rule', langs:['ar','ur','fa'], dot:'#0C1B45', cols:[
   {id:'lapis',bg:R2('#1B3478','#0A1636'),metal:GOLD},{id:'emerald',bg:R2('#0F5444','#052720'),metal:GOLD},
   {id:'garnet',bg:R2('#5E1424','#2A0710'),metal:GOLD},{id:'peacock',bg:R2('#0D4C5A','#04232B'),metal:GOLD}]},
// Signature themes (Aissa 2026-11-29, board _kblab/calligraphy-signature-themes/): each script's own paper and mark,
// shown only on its own pages (langs). font:null = the page keeps its own default font. sig = the paper + mark the
// signature painter draws (paintSig, below): ONE canvas painter for the preview, PNG, SVG and PDF.
 {id:'washi', font:null, langs:['ja'], sig:'washi', dot:'#F5EFE4', cols:[
   {id:'sumi',bg:R2('#F5EFE4','#E8DFCE'),ink:'#1A1714',seal:'#C23B22'},{id:'shu',bg:R2('#F5EFE4','#E8DFCE'),ink:'#B4321F',seal:'#7E1F14'},
   {id:'ai',bg:R2('#F3EFE6','#E4DDCF'),ink:'#1E3456',seal:'#C23B22'},{id:'kin',bg:R2('#211D19','#120F0D'),metal:GOLD,seal:'#B4321F'}]},
 {id:'hanji', font:null, langs:['ko'], sig:'hanji', dot:'#F0E8DA', cols:[
   {id:'meok',bg:R2('#F0E8DA','#E3D8C4'),ink:'#1C1A17',seal:'#B5301F'},{id:'dak',bg:R2('#E4D5B8','#D4C19F'),ink:'#1E1912',seal:'#A42B1C'},
   {id:'gam',bg:R2('#C88A4E','#A86B37'),ink:'#24170D',seal:'#7A1A10'},{id:'cheong',bg:R2('#2C3E5D','#1B293F'),ink:'#F1EADB',seal:'#C9473A'}]},
 {id:'pothi', font:null, langs:['hi','mr','gu'], sig:'pothi', dot:'#EBD5A6', cols:[
   {id:'ochre',bg:R2('#EBD5A6','#DABD84'),ink:'#24160C',rule:'#A3311F'},{id:'kumkum',bg:R2('#EBD5A6','#DABD84'),ink:'#8C1D17',rule:'#3A2412'},
   {id:'kalpa',bg:R2('#8E1E18','#66110D'),metal:GOLD,rule:'#E2B85C'},{id:'lapis',bg:R2('#213674','#13204D'),metal:GOLD,rule:'#E2B85C'}]},
 {id:'alpana', font:null, langs:['bn'], sig:'alpana', dot:'#A7432C', cols:[
   {id:'terra',bg:R2('#A7432C','#8A3220'),ink:'#F6EFE3'},{id:'red',bg:R2('#7C2B1D','#5C1E14'),ink:'#F4ECDF'},
   {id:'clay',bg:R2('#6D4A33','#533624'),ink:'#F3EBDD'},{id:'sindoor',bg:R2('#F4EDE2','#E7DDCC'),ink:'#B12E1E'}]},
 {id:'olai', font:null, langs:['ta','ml'], sig:'olai', dot:'#E6CC92', cols:[
   {id:'olai',bg:R2('#E6CC92','#D6B677'),ink:'#2A1C10'},{id:'aged',bg:R2('#D2AA68','#BC9150'),ink:'#20150B'},
   {id:'fresh',bg:R2('#EAD69E','#DCC486'),ink:'#33240F'},{id:'cover',bg:R2('#3C2518','#25160D'),metal:GOLD}]},
 {id:'mineral', font:'aref-ruqaa', dot:'#B5644A', cols:[
   {id:'terra',bg:R2('#C47458','#A2543B'),ink:'#F8EDE0'},{id:'sage',bg:R2('#9AA58A','#7A8569'),ink:'#F6F3E8'},
   {id:'sand',bg:R2('#E3D4BC','#CDB997'),ink:'#3B2E22'},{id:'dusk',bg:R2('#5E6A7D','#424C5C'),ink:'#EFE8DC'}]},
 {id:'mono',  font:'qahiri', dot:'#0A0A0A', cols:[
   {id:'black',bg:R2('#1C1C1E','#050505'),ink:'#FFFFFF'},{id:'white',bg:R2('#FFFFFF','#F7F7F8'),ink:'#0A0A0A'},
   {id:'graphite',bg:R2('#3A3A3F','#232326'),ink:'#EDEAE3'},{id:'bone',bg:R2('#F5F2EC','#E6E1D7'),ink:'#1C1C1E'}]},
 {id:'clear', clear:1, dot:'clear', cols:[
   {id:'black',ink:'#14111F'},{id:'white',ink:'#FFFFFF'},{id:'gold',metal:GOLD},{id:'verm',ink:'#A82A1C'}]},
];
// Ink themes only where this page carries the Ink font; names from the page (THEME_UI)
// a script's own themes only on its own pages (TEXT_LANG = the language this page writes)
const LANG = typeof TEXT_LANG !== 'undefined' ? TEXT_LANG : 'ar';
const TH = ALL.filter(t => (!t.ink || has(t.font)) && (!t.langs || t.langs.includes(LANG)));
TH.forEach(t => { if (t.sig) t.frame = 'sig-' + t.sig; });
TH.forEach(t => { t.n = UI.t[t.id] || t.id;
  t.cols.forEach(c => { c.n = UI.c[t.id + '.' + c.id] || (t.ink && UI.c['ink.' + c.id]) || c.id; }); });

const lum = hex => { const n = parseInt(hex.slice(1,7),16); return (.299*(n>>16) + .587*(n>>8&255) + .114*(n&255)) / 255; };
const inkOf = c => c.metal ? c.metal[1] : c.ink;
// register every colour as a theme key in the page's colour maps → the shared painter draws it everywhere
let css = '';
TH.forEach(t => t.cols.forEach(c => {
  if (t.clear) { c.key = 'transparent'; return; }
  const k = c.key = `th-${t.id}-${c.id}`, ink = inkOf(c), dark = lum(c.bg[0]) < .5;
  defTextColors[k] = THEME_TX[k] = ink; defBgColors[k] = THEME_BG[k] = c.bg[0]; THEME_GRADS[k] = c.bg;
  THEME_FRAMES[k] = THEME_PATTERN[k] = ink;
  LOOKS[k] = {lt: dark ? 'rgba(255,255,255,.07)' : lum(c.bg[0]) > .85 ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.14)',
              dp: dark ? ['rgba(0,0,0,.5)',.06] : null};
  css += `.stage-${k}{background:radial-gradient(90% 75% at 50% 0%,${LOOKS[k].lt},transparent 70%),linear-gradient(to bottom right,${c.bg[0]},${c.bg[1]})}\n`;
}));
const st = document.createElement('style'); st.id = 'th-stages'; st.textContent = css; document.head.appendChild(st);

// ── Signature painter: paper texture + the script's mark, drawn on ONE canvas ──
// Registered as a hidden frame type 'sig' (not in the frame menu): drawFrame() draws it for the PNG, and the SVG/PDF
// rasterise drawFrame() as their frame layer, so the preview canvas below is the same drawing as every download.
// Plain source-over only (no blend modes): the preview overlay sits on its own canvas above the stage.
const SIGS = [...new Set(TH.filter(t => t.sig).map(t => t.sig))];
SIGS.forEach(id => { if (!FRAMES.some(f => f.id === 'sig-' + id)) FRAMES.push({id:'sig-' + id, name:'None', type:'sig', sig:id}); });
let sigCol = null;                                          // the signature colour in use (kept when a colour is changed by hand)
const SEAL_FONT = {washi:"'Yuji Boku'", hanji:"'Song Myung'"};
function rng(seed){ let r = seed; return () => (r = (r * 16807) % 2147483647) / 2147483647; }
let _grain = null;
function grainTile(){                                       // seeded noise tile: the same grain at any size
  if (_grain) return _grain;
  const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'), d = x.createImageData(160, 160), r = rng(11);
  for (let i = 0; i < d.data.length; i += 4){ const v = r(); d.data[i] = d.data[i+1] = d.data[i+2] = v > .5 ? 255 : 0; d.data[i+3] = Math.round(Math.abs(v - .5) * 2 * 90); }
  x.putImageData(d, 0, 0); return (_grain = c);
}
function sealText(sig){
  const t = (document.getElementById('stage-text').textContent || '').replace(/\s+/g, '');
  if (sig === 'washi'){ const m = t.match(/\p{Script=Han}/u) || t.match(/[\p{Script=Hiragana}\p{Script=Katakana}]/u); return m ? [m[0]] : []; }
  const h = [...t].filter(ch => /\p{Script=Hangul}/u.test(ch));
  // a 3-syllable full name (김서연) = the nakgwan pair: given name, family name; a word (사랑) = one seal, top to bottom
  return h.length === 3 ? [h.slice(1).join(''), h[0]] : h.length && h.length <= 2 ? [h.join('')] : h.length ? [h[0]] : [];
}
function paintSig(ctx, W, H){
  const f = frameById(currentBorderStyle), c = sigCol; if (!f || f.type !== 'sig' || !c) return;
  const id = f.sig, stageW = (document.getElementById('preview-stage') || {}).clientWidth || 600;
  const px = W / stageW, u = W / 600, dark = lum(c.bg[0]) < .5;   // px = one stage CSS pixel at this size
  ctx.save(); ctx.beginPath(); ctx.roundRect(0, 0, W, H, 20 * px); ctx.clip();
  // paper grain on every signature surface
  const g = ctx.createPattern(grainTile(), 'repeat'); g.setTransform(new DOMMatrix([px, 0, 0, px, 0, 0]));
  ctx.globalAlpha = dark ? .16 : .10; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  const fibres = (seed, n, len, op, col) => {                // washi = short and curly, hanji = long and visible
    const r = rng(seed); ctx.strokeStyle = col; ctx.globalAlpha = op; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++){
      const x = r()*600, y = r()*260, a = r()*Math.PI*2, L = len*(.5+r()), x2 = x + Math.cos(a)*L, y2 = y + Math.sin(a)*L;
      const cx = (x+x2)/2 + (r()-.5)*L*.8, cy = (y+y2)/2 + (r()-.5)*L*.8, sx = W/600, sy = H/260;
      ctx.lineWidth = (.4 + r()*.9) * u; ctx.beginPath(); ctx.moveTo(x*sx, y*sy); ctx.quadraticCurveTo(cx*sx, cy*sy, x2*sx, y2*sy); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  if (id === 'washi') fibres(7, 70, 26, dark ? .10 : .13, dark ? '#E9DFC8' : '#8A7454');
  if (id === 'hanji') fibres(21, 26, 110, dark ? .08 : .10, dark ? '#DCD3BF' : '#7C6545');
  if (id === 'pothi'){                                       // double red rules at both margins, as on a folio
    ctx.fillStyle = c.rule; const lw = Math.max(1, 1.5 * px), gap = 5 * px, y0 = H * .09, y1 = H * .91;
    ctx.globalAlpha = .9; [W*.07, W*.07 + gap, W*.93 - lw, W*.93 - lw - gap].forEach(x => ctx.fillRect(x, y0, lw, y1 - y0));
    ctx.globalAlpha = .55; [y0, y1 - Math.max(1, px)].forEach(y => ctx.fillRect(W*.07, y, W*.86, Math.max(1, px))); ctx.globalAlpha = 1;
  }
  if (id === 'olai'){                                        // grain along the leaf, darker edges, two string holes
    const r = rng(3);
    for (let i = 0; i < 140; i++){ const y = r()*H, a = (dark ? .05 : .035) + r()*.05, x0 = r()*W*.3, x1 = W - r()*W*.3;
      const lg = ctx.createLinearGradient(x0, 0, x1, 0); lg.addColorStop(0, 'rgba(90,56,20,0)'); lg.addColorStop(.5, `rgba(90,56,20,${a})`); lg.addColorStop(1, 'rgba(90,56,20,0)');
      ctx.fillStyle = lg; ctx.fillRect(x0, y, x1 - x0, Math.max(1, (.6 + r()*1.4) * px)); }
    const e = 40 * px, edge = `rgba(110,70,25,${dark ? .5 : .22})`;
    // darker edges, like the inset shadow on the board: [gradient from -> to, the band it fills]
    [[0,0,0,e, 0,0,W,e], [0,H,0,H-e, 0,H-e,W,e], [0,0,e,0, 0,0,e,H], [W,0,W-e,0, W-e,0,e,H]].forEach(([x0,y0,x1,y1, rx,ry,rw,rh]) => {
      const lg = ctx.createLinearGradient(x0,y0,x1,y1); lg.addColorStop(0, edge); lg.addColorStop(1, 'rgba(110,70,25,0)');
      ctx.fillStyle = lg; ctx.fillRect(rx, ry, rw, rh); });
    const rad = 6 * px;
    [W*.13, W*.87].forEach(x => { ctx.beginPath(); ctx.arc(x, H/2, rad + 2.5*px, 0, Math.PI*2); ctx.fillStyle = `rgba(120,80,35,${dark ? .5 : .28})`; ctx.fill();
      ctx.beginPath(); ctx.arc(x, H/2, rad, 0, Math.PI*2); ctx.fillStyle = dark ? '#0E0805' : '#5A3D1E'; ctx.fill(); });
  }
  if (id === 'washi' || id === 'hanji'){                    // the seal: Japanese one, Korean the nakgwan pair
    const chars = sealText(id), pct = id === 'washi' ? .06 : .046, min = id === 'washi' ? 26 : 20;
    const box = Math.max(min * px, pct * W), font = SEAL_FONT[id];
    chars.forEach((ch, i) => {
      const white = id === 'washi' || i === 0, x = W * .95 - box;
      const y = H * .88 - box - (id === 'hanji' && i === 0 && chars.length > 1 ? box * 1.15 : 0);
      ctx.save(); ctx.translate(x + box/2, y + box/2); ctx.rotate((i ? 1.5 : -2) * Math.PI / 180); ctx.globalAlpha = .94;
      const rr = Math.max(1, box * .05);
      ctx.beginPath(); ctx.roundRect(-box/2, -box/2, box, box, rr);
      if (white){ ctx.fillStyle = c.seal; ctx.fill(); } else { ctx.lineWidth = Math.max(1.5 * px, box * .07); ctx.strokeStyle = c.seal; ctx.stroke(); }
      ctx.fillStyle = white ? '#FBF3EA' : c.seal; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr';
      const multi = [...ch].length > 1, fs = box * (multi ? .36 : .62); ctx.font = `${fs}px ${font}, serif`;
      if (multi) [...ch].forEach((k, j, a) => ctx.fillText(k, 0, (j - (a.length - 1) / 2) * fs * 1.02));   // written top to bottom
      else ctx.fillText(ch, 0, box * .03);
      ctx.restore();
    });
  }
  ctx.restore();
}
const _drawFrame = window.drawFrame;
window.drawFrame = function(ctx, W, H){ const f = frameById(currentBorderStyle); if (f && f.type === 'sig') return paintSig(ctx, W, H); return _drawFrame(ctx, W, H); };
// preview: the same painter on a canvas in the frame overlay
document.head.insertAdjacentHTML('beforeend', '<style id="th-sig">.preview-stage[data-frame-type="sig"] .stage-frame-overlay{display:block}.sig-cv{position:absolute;inset:0;width:100%;height:100%}</style>');
let _sigT = 0;
function paintSigPreview(){
  cancelAnimationFrame(_sigT); _sigT = requestAnimationFrame(() => {
    const stage = document.getElementById('preview-stage'), ov = document.getElementById('stage-frame-overlay'), f = frameById(currentBorderStyle);
    if (!stage || !ov || !f || f.type !== 'sig') return;
    let cv = ov.querySelector('.sig-cv'); if (!cv){ cv = document.createElement('canvas'); cv.className = 'sig-cv'; ov.appendChild(cv); }
    const d = Math.min(2, devicePixelRatio || 1), w = stage.clientWidth, h = stage.clientHeight;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    paintSig(cv.getContext('2d'), cv.width, cv.height);
    // CJK web fonts come in unicode-range slices: load the slice that holds THIS seal's glyphs, then redraw once
    const fn = SEAL_FONT[f.sig], txt = sealText(f.sig).join('');
    if (fn && txt && document.fonts && !document.fonts.check(`40px ${fn}`, txt))
      document.fonts.load(`40px ${fn}`, txt).then(() => document.fonts.check(`40px ${fn}`, txt) && paintSigPreview(), () => {});
  });
}
const _setFrameSig = window.setFrame;
window.setFrame = function(id){ _setFrameSig(id); if (frameById(id).type === 'sig') paintSigPreview(); queueRound(); };   // the text finish follows the mark
// Text finish: Alpana's letters take the soft, hand-painted edge of rice paste (the board's rough-paint). index.html
// moves the OUTLINE points (_fxMap), so the PNG, SVG and PDF carry the same edge as the preview. Font units at the
// shaping size (200 = 1 em): amp = how far the edge wanders, wave = the size of its swells. On while the mark is on.
const FINISH = {alpana:{id:'paint', amp:3.2, wave:22, seed:4, step:1.2}};
window.textFinish = () => { if (window.isPhotoMode && isPhotoMode()) return null;
  const f = frameById(currentBorderStyle); return (f && f.type === 'sig' && FINISH[f.sig]) || null; };
new ResizeObserver(paintSigPreview).observe(document.getElementById('preview-stage'));
new MutationObserver(paintSigPreview).observe(document.getElementById('stage-text'), {childList:true, characterData:true, subtree:true});


// ── Colour Ink: recolour by rewriting the font's own palette (CPAL) into a copy ──
window.INKFAM = {};
const INKKEY = {'ruqaa-ink':'ruq', 'kufi-ink':'kufi', 'blaka-ink':'blaka'};
const _buf = {}, _fam = {};
const shade = (hex, f) => { const n = parseInt(hex.slice(1,7),16), m = x => Math.max(0, Math.min(255, Math.round(f < 0 ? x*(1+f) : x + (255-x)*f)));
  return '#' + [n>>16, n>>8&255, n&255].map(m).map(x => x.toString(16).padStart(2,'0')).join(''); };
function paletteFor(styleId, c){
  const k = INKKEY[styleId]; if (!k || c.native) return null;
  if (c[k]) { const p = c[k]; return k === 'ruq' ? [p[0]+'80', p[0], p[1], p[1]+'80', p[1]] : p; }
  const ink = inkOf(c), lite = c.metal ? c.metal[0] : shade(ink, .35), deep = shade(ink, -.45);   // any colour on any Ink font
  return k === 'ruq' ? [ink+'80', ink, lite, lite+'80', lite] : k === 'kufi' ? [deep, ink, lite] : [c.metal ? c.metal[0] : ink, deep, deep];
}
function patchFont(buf, cols){
  // ONE recoloured copy that is valid for every engine. A colour font carries its colours twice: CPAL (read by COLRv1:
  // Chrome, Edge, Firefox) and literal "#RRGGBB" in its OT-SVG table (read by Safari = every iPhone browser, which has no
  // COLRv1). Both are recoloured IN PLACE, same byte length, so the font's structure is byte-for-byte the original's.
  // (Until 2026-12-02 the SVG table was renamed away instead: Safari then fell back to COLRv1 it can't draw → a blank
  // or "+" preview on every iPhone.)
  const dv = new DataView(buf), n = dv.getUint16(4), tables = {};
  for (let i = 0; i < n; i++) { const r = 12 + i*16;
    tables[String.fromCharCode(dv.getUint8(r), dv.getUint8(r+1), dv.getUint8(r+2), dv.getUint8(r+3))] = [dv.getUint32(r+8), dv.getUint32(r+12)]; }
  if (!tables.CPAL) return buf;
  const [o] = tables.CPAL, entries = dv.getUint16(o+2), recs = o + dv.getUint32(o+8), first = dv.getUint16(o+12);
  const hx = v => v.toString(16).padStart(2, '0').toUpperCase(), map = {};
  cols.slice(0, entries).forEach((hex, j) => { const v = parseInt(hex.slice(1,7),16), a = hex.length > 7 ? parseInt(hex.slice(7,9),16) : 255, p = recs + (first+j)*4;
    const was = hx(dv.getUint8(p+2)) + hx(dv.getUint8(p+1)) + hx(dv.getUint8(p));           // CPAL stores BGRA
    if (!map[was] || a === 255) map[was] = hex.slice(1,7).toUpperCase();                    // a shared colour takes the opaque ink
    dv.setUint8(p, v&255); dv.setUint8(p+1, v>>8&255); dv.setUint8(p+2, v>>16); dv.setUint8(p+3, a); });
  if (tables['SVG ']) {                                         // the SVG glyphs: every palette colour, same length, in place
    const [so, sl] = tables['SVG '], u8 = new Uint8Array(buf, so, sl), isHex = c => (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102);
    for (let i = 0; i + 7 <= sl; i++) {
      if (u8[i] !== 35) continue;                                // '#'
      let k = ''; for (let j = 1; j <= 6; j++) { const c = u8[i+j]; if (!isHex(c)) { k = null; break; } k += String.fromCharCode(c); }
      if (!k || isHex(u8[i+7] || 0)) continue;
      const to = map[k.toUpperCase()]; if (!to) continue;
      for (let j = 0; j < 6; j++) u8[i+1+j] = to.charCodeAt(j);
      i += 6;
    }
  }
  return buf;
}
async function inkFamily(styleId, cols){
  const key = styleId + cols.join('');
  if (_fam[key]) return _fam[key];
  _buf[styleId] = _buf[styleId] || fetch(FONT_DIR + styleId + '.ttf').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  const s = STYLES.find(x => x.id === styleId), fam = 'kp' + Math.abs([...key].reduce((h,ch) => (h*31 + ch.charCodeAt(0))|0, 7)).toString(36);
  const ff = new FontFace(fam, patchFont((await _buf[styleId]).slice(0), cols), {weight: String(s.wt || 400)});
  await ff.load(); document.fonts.add(ff);
  return (_fam[key] = fam);
}
let cur = {t:0, c:0};
// the palette an Ink font wears right now, for the SVG/PDF colour glyphs (index.html _colourLine): the same colours as the
// recoloured copy the screen draws — null when the font shows its own colours (no copy), so the file keeps them too
window.inkPalette = styleId => { if (!INKFAM[styleId]) return null; const t = TH[cur.t], c = t && t.cols[cur.c]; return c ? paletteFor(styleId, c) : null; };
async function syncInk(){
  const s = STYLES[currentStyle], c = TH[cur.t].cols[cur.c], pal = paletteFor(s.id, c);
  if (!pal) { if (INKFAM[s.id]) { delete INKFAM[s.id]; queueRound(); } return; }
  try { INKFAM[s.id] = await inkFamily(s.id, pal); queueRound(); } catch(e){ console.error(e); delete INKFAM[s.id]; }
}
// ── apply: a theme (its look + its font, if this page has it) or a colour (colours only) ──
window.applyTheme = function(ti, ci, fromTheme){
  const t = TH[ti], c = t.cols[ci]; cur = {t:ti, c:ci};
  setColorTheme(c.key);                                    // background + ink; clears custom colours
  if (t.clear && !c.metal) { customTextColor = c.ink; applyTextColor(); }
  if (c.metal) { customTextColor = c.metal[0]; lookMid = c.metal[1]; customTextColor2 = c.metal[2]; textGradMode = true; textGradAuto = false; applyTextColor(); }
  if (fromTheme) {
    setBackground(null);
    setFrame(t.frame && FRAMES.some(f => f.id === t.frame) ? t.frame : 'none');
    const i = STYLES.findIndex(s => s.id === t.font); if (t.font && i >= 0 && i !== currentStyle) selectStyle(i, true);
  }
  customFrameColor = inkOf(c); applyFrameColor();          // a frame always takes the ink colour
  if (t.sig) { sigCol = c; paintSigPreview(); }               // a signature theme: its paper + mark follow the colour
  syncColorUI(); drawDots(); syncInk(); queueRound();
};
function dot(bg, inner, title, onclick){
  const clear = bg === 'clear';
  return `<button type="button" class="th-dot${clear ? ' clear' : ''}" role="radio" aria-checked="false" title="${title}" aria-label="${title}" style="${clear ? '' : `--db:${bg};`}--di:${inner}" onclick="${onclick}"></button>`;
}
const swatch = c => c.metal ? `linear-gradient(135deg,${c.metal[0]},${c.metal[1]} 55%,${c.metal[2]})` : c.ink;
function drawDots(){
  const t = TH[cur.t], dots = document.getElementById('th-dots'), cols = document.getElementById('th-cols');
  // built once and only re-marked: the tapped button is never replaced (a phone may move the page for a lost focus)
  if (!dots.children.length) dots.innerHTML = TH.map((x,i) => dot(x.dot, swatch(x.cols[0]), x.n, `applyTheme(${i},0,1)`)).join('');
  [...dots.children].forEach((b,i) => { b.classList.toggle('on', i === cur.t); b.setAttribute('aria-checked', i === cur.t); });
  if (cols.dataset.t !== String(cur.t)) { cols.dataset.t = cur.t;
    cols.innerHTML = t.cols.map((c,i) => dot(t.clear ? 'clear' : c.bg[0], swatch(c), c.n, `applyTheme(${cur.t},${i})`)).join(''); }
  [...cols.children].forEach((b,i) => { b.classList.toggle('on', i === cur.c); b.setAttribute('aria-checked', i === cur.c); });
  document.getElementById('th-name').textContent = t.n;
  document.getElementById('th-cname').textContent = t.cols[cur.c].n;
}
document.getElementById('th-dots').style.setProperty('--th-n', TH.length);
// a font picked by hand keeps the theme colours (an Ink font gets the matching palette)
new MutationObserver(() => syncInk()).observe(document.getElementById('stage-text'), {attributes:true, attributeFilter:['style']});
// the frame menu's button shows the real frame
const _setFrame = window.setFrame;
window.setFrame = function(id){ _setFrame(id); const it = document.querySelector(`.fr-item[data-id="${id}"] .fr-thumb`), sw = document.getElementById('fr-dd-sw');
  if (sw) { sw.innerHTML = it ? it.innerHTML : ''; sw.classList.toggle('has-fr', !!it && id !== 'none'); } };
// counted, never typed: the stats line follows the real font list
const hsF = document.getElementById('hs-fonts'), hsG = document.getElementById('hs-fams');
if (hsF) hsF.textContent = STYLES.length; if (hsG) hsG.textContent = GROUPS.length;
// opens on a finished piece in the page's OWN default font (FEATURED[0]): an Ink theme only when that font is an
// Ink font (the Arabic pages); otherwise Paper & Ink keeping the page's font (Urdu/Persian stay Nastaliq first)
const lead = (typeof FEATURED !== 'undefined' && FEATURED[0]) || STYLES[currentStyle].id;
const inkLead = TH.findIndex(t => t.ink && t.font === lead);
if (inkLead >= 0) applyTheme(inkLead, 0, 1);
else { const ft = TH[0].font; TH[0].font = null; applyTheme(0, 0, 1); TH[0].font = ft; }
// the box holds the word the preview shows (the page's own default word); the first tap selects it so typing replaces it
const ta = document.getElementById('arabic-input'), word = (document.getElementById('stage-text').textContent || '').trim();
if (ta && !ta.value && word) { ta.value = word; ta.dispatchEvent(new Event('input')); ta.addEventListener('focus', () => ta.select(), {once:true}); }
})();
