import '@fontsource/rubik/400.css';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/700.css';
import '@fontsource/rubik/900.css';
import './style.css';
import { PARTS, PART, GROUPS as SHAPED, EXTRAS, COLORS, ANY, isClear, colorName, total, totalAll, change, readList, writeList } from './catalog.js';
import { attempt, generate, isBig, steps as makeSteps, replace, missing, stockColor } from './engine.js';
import { store, save, take } from './store.js';
import { cleanNr, findSet, known, boxed, apply, fresher } from './sets.js';
import { searchSets } from './names.js';
import { megaNr } from './mega.js';
import { advise } from './advise.js';
import { readWish } from './wish.js';
import { order, better, again, review, readIdea } from './idea.js';
import * as ai from './gemini.js';
import { show, pic, blank, draw } from './view.js';
import { EXTRA_GROUPS, CDN } from './extra.js';
import * as sound from './sound.js';

const app = document.getElementById('app'), sheet = document.getElementById('sheet');
const $ = (q, el = app) => el.querySelector(q), all = (q, el = app) => [...el.querySelectorAll(q)];
const GROUPS = [...new Set([...SHAPED, ...EXTRA_GROUPS])];
// Fotos der Sonderteile kommen aus dem Internet. Ohne Verbindung steht dort ein Kästchen.
document.addEventListener('error', (e) => { const i = e.target; if (i.tagName === 'IMG' && i.src.startsWith(CDN)) i.src = i.dataset.p ? draw(i.dataset.p, i.dataset.c) : blank(i.dataset.c); }, true);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const BACK = '<button class="back" aria-label="Zurück"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg></button>';
const TYPES = { haus: 'Haus', turm: 'Turm', auto: 'Auto', totem: 'Totem', villa: 'Großes Haus', burg: 'Burg', lkw: 'Lastwagen', schiff: 'Segelschiff', flugzeug: 'Flugzeug', dino: 'Dinosaurier', motorrad: 'Motorrad', blume: 'Blume', pilz: 'Fliegenpilz', knubbel: 'Knubbel', brummel: 'Brummel', reisemobil: 'Reisemobil', kamerawagen: 'Kamerawagen', baum: 'Baum', rakete: 'Rakete', roboter: 'Roboter', hund: 'Hund', katze: 'Katze', herz: 'Herz' };
// Eigener Schriftzug: jeder Buchstabe ist ein Stein.
const LOGO = `<h1 class="logo" aria-label="Steinwerk">${[...'Steinwerk'].map((l, i) => `<span aria-hidden="true" class="l${i % 4}">${l}</span>`).join('')}</h1>`;
const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#cfeafa" d="M0 52h150v-22h-22V12H64v14H34v10H0z"/><path fill="#fff" d="M0 40h150v-22h-22V0H64v14H34v10H0z"/><path fill="#fff" d="M72-6h14v8H72zM100-6h14v8h-14zM8 18h14v8H8z"/></g>`;
const SKY = `<svg class="sky" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${cloud(140, 170, 1)}${cloud(900, 130, 1.15)}${cloud(560, 210, 0.6)}${cloud(350, 120, 0.5)}</svg>`;
const SIZES = ['klein', 'mittel', 'groß'];

let leave = () => {}, goBack = home, views = [];
function page(html, back) {
  leave(); leave = () => {}; for (const v of views) v.dispose(); views = [];
  if (sheet.open) sheet.close();
  app.innerHTML = `<div class="view">${html}</div>`;
  goBack = back ?? home;
  const b = $('.back'); if (b) b.onclick = () => { sound.click(); goBack(); };
}
const stage = (el, pieces, o) => { const v = show(el, pieces, o); views.push(v); return v; };
window.steinwerkBack = () => { if (sheet.open) { sheet.close(); return true; } if ($('.home')) return false; goBack(); return true; };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.open) window.steinwerkBack(); });
addEventListener('pointerdown', sound.wake, { capture: true });
let toastT;
function toast(t) { const e = document.getElementById('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); }
function dialog(html) { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); const c = $('.close', sheet); if (c) c.onclick = () => sheet.close(); }

/** Beispielmodell mit unbegrenzten Steinen, für Startbild und Auswahl. */
const samples = {};
function sample(kind, n) { return (samples[kind + n] ??= (() => { for (let s = 3; s < 200; s++) { const m = attempt({ kind, size: n, stock: kind === 'haus' ? { 3040: { [ANY]: 90 }, 3039: { [ANY]: 90 }, 3062: { [ANY]: 4 }, 60592: { weiss: 9 } } : kind === 'totem' ? { 3941: { [ANY]: 4 }, 3040: { [ANY]: 30 }, 4589: { [ANY]: 4 }, 87580: { [ANY]: 1 } } : { 3039: { [ANY]: 9 }, 4589: { [ANY]: 4 }, 6141: { gelb: 2, rot: 2 } }, free: true, seed: s * 31 }); if (m) return m.pieces; } })()); }
function still(pieces, w = 360, h = 360) {
  const el = document.createElement('div'); el.style.cssText = `position:fixed;left:-2000px;width:${w}px;height:${h}px`; document.body.append(el);
  try { const v = show(el, pieces, { still: true }), u = v.picture?.() ?? ''; v.dispose(); return u; } catch { return ''; } finally { el.remove(); }
}

/** Die kleine Stadt auf dem Startbild, ganz aus Steinen. */
let city;
function town() {
  if (city) return city;
  const put = (list, x, z, y = 0) => list.map((a) => ({ ...a, x: a.x + x, z: a.z + z, y: a.y + y }));
  const one = (p, c, x, y, z, r = 0) => ({ p, c, x, y, z, r });
  const tree = (x, z, c = 'gruen') => [one('3062', 'braun', x + 1, 0, z + 1), one('3062', 'braun', x + 1, 3, z + 1), one('3031', c, x, 6, z), one('3003', c, x + 1, 7, z + 1), one('3020', c, x, 10, z + 1), one('3022', c, x + 1, 11, z + 1), one('4589', c, x + 1, 12, z + 1)];
  const bloom = (x, z, c) => [one('3062', 'gruen', x, 0, z), one('6141', c, x, 3, z)];
  const robot = (x, z) => [one('3004', 'dunkelgrau', x, 0, z, 1), one('3004', 'dunkelgrau', x + 2, 0, z, 1), one('3021', 'hellgrau', x, 3, z), one('3002', 'rot', x, 4, z), one('3002', 'rot', x, 7, z), one('3005', 'hellgrau', x - 1, 7, z), one('3005', 'hellgrau', x + 3, 7, z), one('3710', 'rot', x - 1, 10, z), one('3022', 'hellgrau', x + 1, 10, z + 1), one('3941', 'gelb', x + 0.5, 11, z), one('4032', 'blau', x + 0.5, 14, z), one('4589', 'blau', x + 1, 15, z + 0.5)];
  const paint = (l, m) => l.map((a) => ({ ...a, c: m[a.c] ?? a.c }));
  const car = (sample('auto', 1) ?? []);
  return (city = [...put(paint(sample('haus', 1), { weiss: 'weiss' }), -2, 0), ...put(paint(sample('turm', 1), { gelb: 'hellgrau', weiss: 'rot' }), 10, 5), ...put(car, -3, -8, 0), ...tree(-9, 3), ...tree(-7, 9, 'dunkelgruen'), ...tree(18, 3), ...robot(8, -1), ...bloom(7, 2, 'rot'), ...bloom(-4, -1, 'gelb'), ...bloom(13, -1, 'weiss'), ...bloom(14, 0, 'rot'), ...bloom(-6, 0, 'rosa')]);
}

/* ---------- Start ---------- */
function home() {
  const n = totalAll(store.stock);
  page(`<div class="home world">${SKY}<div class="stage" aria-hidden="true"></div><div class="bar">${LOGO}<button class="flat" id="info">Infos</button></div><div id="news"></div>
  <div class="menu"><button class="brick red" id="new">Neues Modell<small>entwerfen lassen</small></button><button class="brick yellow" id="parts">Meine Steine<small>${n ? many(n, 'Teil', 'Teile') : 'hier geht es los'}</small></button><button class="brick blue" id="saved">Gemerkt<small>${many(store.saved.length, 'Modell', 'Modelle')}</small></button></div></div>`);
  stage($('.stage'), town(), { spin: true, plate: true, low: true, zoom: innerWidth < innerHeight ? 0.62 : 0.66, lift: innerWidth < innerHeight ? 0.09 : 0.04, road: [-9, -3] });
  for (const [id, f] of [['new', design], ['parts', parts], ['saved', savedList], ['info', info]]) $('#' + id).onclick = () => { sound.click(); f(); };
  news();
}

/* ---------- Steine eintragen ---------- */
let paint = ANY;
/* Drei Bereiche: was da ist, von Hand zählen, Sets. Suche und Filter gelten für die ersten beiden. */
let tab = null, find = '', art = '', tint = '';
const opened = new Set(); // aufgeklappte Arten
const plain = (t) => t.toLowerCase().replace(/(\d)\s*[x×*]\s*(?=\d)/g, '$1x');
const words = {}, wordsOf = (p) => (words[p.id] ??= `${plain(`${p.name} ${p.group} ${p.en ?? ''}`)} ${p.extra ? p.id.slice(2) : `${p.w}x${p.d} ${p.d}x${p.w} ${p.nr ?? ''}`}`);
function parts(to) {
  tab = to ?? tab ?? (totalAll(store.stock) ? 'mine' : 'sets');
  const sum = () => { const n = totalAll(store.stock); $('#sum').textContent = `${many(n, 'Teil', 'Teile')} eingetragen`; };
  page(`<div class="page"><div class="bar">${BACK}<h2>Meine Steine</h2></div>
  <div class="paint"><div class="seg tabs">${[['mine', 'Meine Teile'], ['count', 'Zählen'], ['sets', `Sets${store.sets.length ? ` (${store.sets.length})` : ''}`]].map(([k, t]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${t}</button>`).join('')}</div>${tab === 'sets' ? '' : `<div class="sift"><input type="search" id="find" placeholder="Suchen" aria-label="Teil suchen, zum Beispiel 2x4 oder Fliese" autocomplete="off" spellcheck="false"><select id="art" aria-label="Art"></select>${tab === 'mine' ? '<select id="tint" aria-label="Farbe"></select>' : ''}</div>`}${tab === 'count' ? `<p>Farbe wählen, dann zählen: <b id="pname"></b></p><div class="dots"><button class="dot any" data-c="${ANY}">Farbe egal</button>${Object.entries(COLORS).map(([c, [n, k]]) => `<button class="dot" data-c="${c}" style="--k:${k}" aria-label="${n}" title="${n}"></button>`).join('')}</div>` : ''}</div>
  <div class="body"></div>
  <div class="dock"><p id="sum"></p><button class="brick red" id="go">Modell entwerfen</button></div></div>`);
  for (const b of all('[data-tab]')) b.onclick = () => { sound.click(); parts(b.dataset.tab); };
  $('#go').onclick = () => { sound.click(); design(); };
  sum(); ({ mine: mineTab, count: countTab, sets: setsTab })[tab](sum);
}
/** Suche und Filter verbinden. Ruft draw, sobald sich etwas ändert. */
function sift(draw) {
  const words = () => plain(find).split(/\s+/).filter(Boolean), f = $('#find'), a = $('#art'), t = $('#tint');
  const go = () => { draw(); $('.body').scrollTop = 0; };
  f.value = find; f.oninput = () => { find = f.value; go(); }; f.onkeydown = (e) => { if (e.key === 'Enter') f.blur(); };
  a.onchange = () => { art = a.value; go(); }; if (t) t.onchange = () => { tint = t.value; go(); };
  return (p) => (!art || p.group === art) && words().every((w) => wordsOf(p).includes(w));
}
/** Was da ist, als kurze Zeilen mit allen Farben. */
function mineTab(sum) {
  const sumOf = (p) => (tint ? store.stock[p.id]?.[tint] ?? 0 : total(store.stock, p.id));
  const fits = sift(() => draw()), seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); e.target.src = pic(e.target.dataset.p, e.target.dataset.c); } }, { root: $('.body'), rootMargin: '300px' });
  leave = () => seen.disconnect();
  const options = () => {
    const g = {}, c = {}; for (const [id, s] of Object.entries(store.stock)) for (const [k, n] of Object.entries(s)) { c[k] = (c[k] ?? 0) + n; g[PART[id].group] = (g[PART[id].group] ?? 0) + n; }
    if (!g[art]) art = ''; if (!c[tint]) tint = '';
    $('#art').innerHTML = `<option value="">Alle Arten</option>${GROUPS.filter((x) => g[x]).map((x) => `<option value="${x}">${x} (${g[x]})</option>`).join('')}`; $('#art').value = art;
    $('#tint').innerHTML = `<option value="">Alle Farben</option>${[...Object.keys(COLORS), ANY].filter((x) => c[x]).map((x) => `<option value="${x}">${colorName(x)} (${c[x]})</option>`).join('')}`; $('#tint').value = tint;
  };
  const row = (p) => {
    const s = Object.entries(store.stock[p.id]).sort((a, b) => b[1] - a[1]), list = tint ? s.filter(([c]) => c === tint) : s, few = list.length > 7 ? list.slice(0, 6) : list;
    return `<li><button data-p="${p.id}"><img alt="" data-p="${p.id}" data-c="${tint && tint !== ANY ? tint : s.find(([c]) => c !== ANY)?.[0] ?? 'hellgrau'}"><span>${p.name}${p.en ? `<small class="en">${p.en}</small>` : ''}<small>${few.map(([c, n]) => `<i${c === ANY ? ' class="any"' : ` style="--k:${COLORS[c][1]}"`} role="img" aria-label="${colorName(c)}"></i>${n}`).map((x) => `<em>${x}</em>`).join('')}${few.length < list.length ? `<em>+${list.length - few.length} Farben</em>` : ''}</small></span><b>${sumOf(p)}</b></button></li>`;
  };
  const draw = () => {
    seen.disconnect(); options(); sum();
    const have = [...PARTS, ...EXTRAS].filter((p) => fits(p) && sumOf(p)), n = have.reduce((a, p) => a + sumOf(p), 0), sumAll = totalAll(store.stock);
    if (n !== sumAll) $('#sum').textContent = `${n} von ${many(sumAll, 'Teil', 'Teilen')}`;
    const wide = !find.trim() && !art && !tint; // ohne Filter erst nur die Arten zeigen
    const ask = store.open.length && wide ? `<button class="flat hint" id="ask">${many(store.open.length, 'Teil vom Foto ist', 'Teile vom Foto sind')} noch unklar. Jetzt klären</button>` : '';
    const group = ([g, l]) => {
      const on = !wide || opened.has(g), k = l.reduce((a, p) => a + sumOf(p), 0), top = l.reduce((a, p) => (sumOf(p) > sumOf(a) ? p : a)), c = Object.entries(store.stock[top.id]).filter(([x]) => x !== ANY).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'hellgrau';
      return `<section>${wide ? `<h3 class="fold"><button data-g="${g}" aria-expanded="${on}"><img alt="" data-p="${top.id}" data-c="${c}"><span>${g}<small>${many(l.length, 'Sorte', 'Sorten')}</small></span><b>${k}</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg></button></h3>` : `<h3>${g} <span>${k}</span></h3>`}${on ? `<ul class="lots own">${l.map(row).join('')}</ul>` : ''}</section>`;
    };
    $('.body').innerHTML = ask + (have.length ? GROUPS.map((g) => [g, have.filter((p) => p.group === g)]).filter(([, l]) => l.length).map(group).join('')
      : sumAll ? '<div class="empty"><p>Davon hast du nichts eingetragen.</p><button class="flat" id="more">In allen Teilen suchen</button></div>' : '<div class="empty"><p>Hier ist noch nichts. Am schnellsten geht es mit der Nummer eines Sets.</p><button class="flat" id="more">Set eintragen</button></div>');
    const m = $('#more'), q = $('#ask'); if (m) m.onclick = () => { sound.click(); parts(sumAll ? 'count' : 'sets'); }; if (q) q.onclick = () => { sound.click(); art = find = ''; parts('count'); };
    for (const i of all('.own img, .fold img')) seen.observe(i);
  };
  const keepPlace = () => { const y = $('.body').scrollTop; draw(); $('.body').scrollTop = y; };
  $('.body').onclick = (e) => { const b = e.target.closest('.own button'); if (b) { sound.click(); detail(b.dataset.p, keepPlace); }
    const g = e.target.closest('.fold button')?.dataset.g; if (g) { sound.click(); if (!opened.delete(g)) opened.add(g); keepPlace(); $(`[data-g="${g}"]`).focus({ preventScroll: true }); } };
  draw();
}
/** Alle Teile, um sie von Hand zu zählen. */
function countTab(sum) {
  $('.body').innerHTML = `<div id="asks"></div>${SHAPED.map((g) => `<section><h3>${g}</h3><div class="grid">${PARTS.filter((p) => p.group === g).map((p) => `<div class="part" data-p="${p.id}"></div>`).join('')}</div></section>`).join('')}<div class="empty" id="nix" hidden><p>Von Hand zählen geht nur bei Teilen, mit denen ich baue. Sonderteile kommen über ihre Sets dazu.</p></div>`;
  $('#art').innerHTML = `<option value="">Alle Arten</option>${SHAPED.map((x) => `<option>${x}</option>`).join('')}`; $('#art').value = art;
  const color = () => { for (const b of all('.dot')) b.setAttribute('aria-pressed', b.dataset.c === paint); $('#pname').textContent = colorName(paint); };
  const one = (el) => {
    const p = PART[el.dataset.p], s = store.stock[p.id] ?? {}, n = total(store.stock, p.id), here = s[paint] ?? 0;
    el.classList.toggle('none', !n);
    el.innerHTML = `<button class="top" aria-label="${p.name}: Farben und Wiegen"><img src="${pic(p.id, paint === ANY ? Object.keys(s).find((c) => c !== ANY) ?? 'hellgrau' : paint)}" alt=""><span><b>${p.name}</b><span class="sum">${n}</span></span></button>
    <div class="plus"><button data-d="-1" aria-label="Eins weniger" ${here ? '' : 'disabled'}>−1</button><button data-d="1">+1</button><button data-d="5">+5</button><button data-d="20">+20</button></div>`;
  };
  // Bilder erst zeichnen, wenn die Karte in die Nähe kommt.
  const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); one(e.target); e.target.dataset.on = 1; } }, { root: $('.body'), rootMargin: '300px' });
  for (const el of all('.part')) { el.style.minHeight = '150px'; seen.observe(el); }
  leave = () => seen.disconnect();
  const redraw = (id) => { for (const el of all('.part[data-on]')) if (!id || el.dataset.p === id) one(el); sum(); };
  const draw = () => { for (const el of all('.part')) el.hidden = !fits(PART[el.dataset.p]); for (const x of all('.body section')) x.hidden = !$('.part:not([hidden])', x); $('#nix').hidden = !!$('.part:not([hidden])'); $('#asks').hidden = !!(find || art); };
  const fits = sift(draw);
  $('.body').onclick = (e) => {
    const b = e.target.closest('button'), el = e.target.closest('.part');
    if (!b || !el) return;
    if (!b.dataset.d) { sound.click(); return detail(el.dataset.p, redraw); }
    change(store.stock, el.dataset.p, paint, +b.dataset.d); keep(); +b.dataset.d > 0 ? sound.snap() : sound.click();
    const d = b.dataset.d; redraw(el.dataset.p); $(`[data-d="${d}"]`, el).focus({ preventScroll: true });
  };
  for (const b of all('.dot')) b.onclick = () => { sound.click(); paint = b.dataset.c; color(); redraw(); };
  color(); asks(redraw); draw();
}
let hunt = null; // letzte Suche nach Sets, damit sie nach dem Übernehmen noch dasteht
function setsTab() {
  $('.body').innerHTML = `<form class="setbox" id="setform"><label for="setnr">Hast du ein Set? Such nach Nummer, Name oder Thema.</label><div><input id="setnr" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" maxlength="50" placeholder="Nummer oder Name"><button class="flat">Suchen</button></div><div class="themes">${['Ninjago', 'Friends', 'Minecraft', 'City', 'Star Wars', 'Creator'].map((t) => `<button type="button" data-t="${t}">${t}</button>`).join('')}</div><p class="bad" id="seterr" role="alert"></p><div id="hits" aria-live="polite"></div></form>
  ${store.sets.length ? `<h3>Eingetragene Sets <span>${store.sets.length}</span></h3><ul class="lots own">${store.sets.map((s, i) => [s, i]).reverse().map(([s, i]) => `<li><button data-set="${i}"><span>${esc(s.name)}<small>${esc(s.nr)}, ${s.year}</small></span><b>${known(s)}</b></button></li>`).join('')}</ul>` : ''}
  <div class="tools"><button class="flat" id="list">Liste einlesen</button><button class="flat" id="wipe" ${totalAll(store.stock) || store.sets.length || store.open.length ? '' : 'disabled'}>Alles löschen</button></div>`;
  $('#list').onclick = () => { sound.click(); lists(); };
  $('#wipe').onclick = () => {
    sound.click();
    dialog(`<h3>Alle Steine löschen?</h3><p>${many(totalAll(store.stock), 'Teil wird', 'Teile werden')} gelöscht${store.sets.length ? `, auch ${store.sets.length === 1 ? 'dein Set' : `deine ${store.sets.length} Sets`}` : ''}. Gemerkte Modelle bleiben. Das lässt sich nicht rückgängig machen.</p><div class="row"><button class="flat danger" id="sure">Alles löschen</button><button class="flat close">Behalten</button></div>`);
    $('#sure', sheet).onclick = () => { store.stock = {}; store.sets = []; store.open = []; find = art = tint = ''; hunt = null; keep(); sheet.close(); sound.click(); parts('sets'); toast('Alle Steine sind gelöscht.'); };
  };
  for (const b of all('[data-set]')) b.onclick = (e) => { e.stopPropagation(); sound.click(); setPage(store.sets[+b.dataset.set], true); };
  let busy = false; const err = $('#seterr'), hits = $('#hits'), field = $('#setnr'), BROKEN = 'Die Setlisten lassen sich gerade nicht öffnen. Versuch es noch einmal.';
  const open = async (nr) => {
    if (busy) return; busy = true;
    try { const s = await findSet(nr); if (!field.isConnected) return; if (hunt) hunt.y = $('.body').scrollTop; if (s) setPage(s); else err.textContent = megaNr(nr) ? 'Das klingt nach einem Set von MEGA. Davon kenne ich erst wenige, dieses fehlt noch. Normale Steine daraus kannst du unter „Zählen“ von Hand eintragen.' : `Die Nummer ${nr} kenne ich nicht. Schau noch einmal auf den Karton oder such nach dem Namen.`; }
    catch { if (field.isConnected) err.textContent = BROKEN; } finally { busy = false; }
  };
  const search = async (q, n = 12) => {
    err.textContent = ''; hits.innerHTML = '<p>Ich suche …</p>'; let found;
    try { found = await searchSets(q); } catch { hits.innerHTML = ''; err.textContent = BROKEN; return; }
    if (!field.isConnected || field.value.trim() !== q) return;
    if (!found.length) { hunt = null; hits.innerHTML = ''; err.textContent = /\bmega\b|mattel/i.test(q) ? 'Von MEGA kenne ich erst wenige Sets, dieses fehlt noch. Normale Steine daraus kannst du unter „Zählen“ von Hand eintragen.' : `Zu „${q}“ finde ich kein Set. Die Namen sind meist englisch. Versuch ein anderes Wort oder die Nummer.`; return; }
    const draw = () => {
      hunt = { q, n, y: 0 };
      hits.innerHTML = `<p>${many(found.length, 'Set', 'Sets')} gefunden, neue und größere zuerst.${found.length > 40 ? ` Mit einem Wort oder Jahr dazu wird es weniger, zum Beispiel „${esc(q)} 2021“.` : ''}</p><ul class="lots own">${found.slice(0, n).map((h) => `<li><button type="button" data-nr="${esc(h.nr)}"><span>${esc(h.name)}<small>${esc(h.nr)}, ${esc(h.theme)}${h.year ? `, ${h.year}` : ''}${store.sets.some((x) => x.nr === h.nr) ? ' <strong>schon eingetragen</strong>' : ''}</small></span><b>${h.count}</b></button></li>`).join('')}</ul>${found.length > n ? '<button type="button" class="flat" id="more">Mehr zeigen</button>' : ''}`;
      const m = $('#more'); if (m) m.onclick = () => { sound.click(); n += 24; draw(); };
      for (const b of all('[data-nr]', hits)) b.onclick = () => { sound.click(); open(b.dataset.nr); };
    };
    draw();
  };
  for (const b of all('[data-t]')) b.onclick = () => { sound.click(); field.value = b.dataset.t; search(b.dataset.t); };
  field.oninput = () => { if (!field.value) { hunt = null; hits.innerHTML = err.textContent = ''; } };
  $('#setform').onsubmit = (e) => {
    e.preventDefault(); const q = field.value.trim(), nr = (/^[\d\s-]+$/.test(q) && cleanNr(q)) || megaNr(q); err.textContent = hits.innerHTML = ''; hunt = null;
    if (!q) { err.textContent = 'Gib eine Nummer, einen Namen oder ein Thema ein, zum Beispiel 10698 oder Ninjago.'; return; }
    field.blur(); sound.click(); if (nr) open(nr); else search(q);
  };
  if (hunt) { const { q, n, y } = hunt; field.value = q; search(q, n).then(() => { if (hits.isConnected) $('.body').scrollTop = y; }); }
}
/** Ein Set ansehen: vor dem Übernehmen fehlende Teile abziehen, danach wieder entfernen. */
function setPage(s, mine = false, back = parts) {
  const n = known(s), odd = s.lots.reduce((a, l) => a + (PART[l[0]].extra ? l[2] : 0), 0), have = s.lots.map((l) => l[2]), twice = !mine && store.sets.some((x) => x.nr === s.nr);
  page(`<div class="page"><div class="bar">${BACK}<h2>Set ${esc(s.nr)}</h2></div><div class="body"><div class="setinfo"><h3>${esc(s.name)}</h3><p>${s.year ?? 'Set von MEGA'}, ${many(s.count, 'Teil', 'Teile')} laut Liste. ${mine ? `${many(n, 'Teil', 'Teile')} davon hast du übernommen.` : !n ? 'Welche das sind, weiß ich leider nicht.' : boxed(s) >= s.count ? 'Ich kenne sie alle.' : `Davon kenne ich ${boxed(s)}.`}</p>${odd ? `<p>${many(odd, 'Teil ist ein Sonderteil und steht', 'Teile sind Sonderteile und stehen')} unten. ${s.lots.some((l) => PART[l[0]].extra && PART[l[0]].shape !== 'none') ? 'Mit einigen davon baue ich, wenn du es beim Entwerfen einschaltest. Die anderen zähle ich nur mit.' : 'Ich zähle sie mit, kann damit aber noch nicht bauen.'}</p>` : ''}${twice ? '<p><b>Dieses Set hast du schon eingetragen.</b> Übernimm es nur, wenn du es noch einmal hast.</p>' : ''}${!mine && n ? '<p>Fehlt etwas? Dann zieh es hier ab.</p>' : ''}</div>
  ${[false, true].map((x) => [x, s.lots.map((l, i) => [l, i]).filter(([l]) => !!PART[l[0]].extra === x).sort(([a], [b]) => (x ? GROUPS.indexOf(PART[a[0]].group) - GROUPS.indexOf(PART[b[0]].group) : 0))]).filter(([, l]) => l.length).map(([x, l]) => `${x ? `<h3>Sonderteile und Figuren <span>${odd}</span></h3>` : ''}<ul class="lots">${l.map(([[id, c, k], i]) => `<li data-i="${i}"><img alt="" data-p="${id}" data-c="${c}"><span>${PART[id].name}${PART[id].en ? `<small class="en">${PART[id].en}</small>` : ''}<small>${colorName(c)}</small></span>${mine ? `<b>${k}</b>` : `<button data-d="-1" aria-label="Eins weniger">−</button><b></b><button data-d="1" aria-label="Eins mehr">+</button>`}</li>`).join('')}</ul>`).join('')}</div>
  <div class="dock"><p id="sum"></p>${mine ? '<button class="flat" id="del">Set entfernen</button>' : `<button class="brick red" id="take" ${n ? '' : 'disabled'}>Übernehmen</button>`}</div></div>`, () => back());
  const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); const [id, c] = s.lots[e.target.dataset.i]; $('img', e.target).src = pic(id, c); } }, { root: $('.body'), rootMargin: '300px' });
  for (const li of all('.lots li')) seen.observe(li);
  leave = () => seen.disconnect();
  const sum = () => have.reduce((a, b) => a + b, 0);
  const draw = (i) => { const li = $(`.lots li[data-i="${i}"]`), k = s.lots[i][2]; $('b', li).textContent = have[i] === k ? k : `${have[i]} von ${k}`; li.classList.toggle('less', have[i] < k); $('[data-d="-1"]', li).disabled = !have[i]; $('[data-d="1"]', li).disabled = have[i] === k; };
  const say = () => { const k = sum(); $('#sum').textContent = mine ? 'Beim Entfernen ziehe ich die Teile wieder ab.' : k ? `${many(k, 'Teil kommt', 'Teile kommen')} zu deinen Steinen dazu.` : 'Es ist nichts zum Übernehmen da.'; if (!mine) $('#take').disabled = !k; };
  say();
  if (mine) {
    let sure = false;
    $('#del').onclick = (e) => { if (!sure) { sure = true; e.target.textContent = 'Wirklich entfernen?'; return; } apply(store.stock, s, -1); store.sets = store.sets.filter((x) => x !== s); keep(); sound.click(); parts(); toast(`Set ${s.nr} ist entfernt.`); };
    return;
  }
  s.lots.forEach((_, i) => draw(i));
  $('.body').onclick = (e) => { const b = e.target.closest('.lots button'); if (!b) return; const i = +b.closest('li').dataset.i; have[i] = Math.min(s.lots[i][2], Math.max(0, have[i] + +b.dataset.d)); sound.click(); draw(i); say(); };
  $('#take').onclick = () => {
    const mineSet = { ...s, lots: s.lots.map(([id, c], i) => [id, c, have[i]]).filter((l) => l[2]) };
    apply(store.stock, mineSet, 1); store.sets.push(mineSet); keep(); sound.hooray(); back(); toast(`${many(sum(), 'Teil', 'Teile')} aus Set ${s.nr} übernommen.`);
  };
}
function keep() { if (!save()) toast('Der Speicher ist voll, die Änderung ist nicht gesichert.'); }
/** Fragen zu Teilen, die auf einem Foto nicht eindeutig waren. */
function asks(redraw) {
  const box = $('#asks'), o = store.open[0];
  if (!o) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="ask"><h3>Welches Teil ist es?</h3><p>Auf dem Foto war ${o.n === 1 ? 'ein Teil' : o.n + ' Teile'} in ${colorName(o.color)} nicht eindeutig. ${store.open.length > 1 ? `Danach noch ${store.open.length - 1}.` : ''}</p><div class="alts">${o.ids.map((i) => `<button data-i="${i}"><img src="${pic(i, o.color)}" alt="">${PART[i].name}</button>`).join('')}<button data-i="">Keins davon</button></div></div>`;
  for (const b of all('.alts button', box)) b.onclick = () => { if (b.dataset.i) { change(store.stock, b.dataset.i, o.color, o.n); sound.snap(); } store.open.shift(); keep(); redraw(b.dataset.i); asks(redraw); };
}
/** Ein Teil genau: Farben einzeln und mit der Waage. */
function detail(id, done) {
  const p = PART[id];
  const draw = () => {
    const s = store.stock[id] ?? {}, known = store.weight[id] ?? p.g;
    const y = sheet.open ? sheet.scrollTop : 0;
    dialog(`<img class="big" src="${pic(id, Object.keys(s).find((c) => c !== ANY) ?? 'hellgrau')}" alt="" data-c="${Object.keys(s).find((c) => c !== ANY) ?? 'hellgrau'}"><h3>${p.name}</h3>${p.en ? `<p>${p.en}</p><p>${p.shape === 'none' ? 'Das ist ein Sonderteil. Ich zähle es mit, kann damit aber noch nicht bauen.' : 'Das ist ein Sonderteil. Ich baue damit, wenn du es beim Entwerfen einschaltest.'}</p>` : ''}${p.nr ? `<p>Innen im Teil steht oft die Nummer ${p.nr}.</p>` : ''}
    <ul class="cnt">${Object.entries(s).map(([c, n]) => `<li><i style="--k:${COLORS[c]?.[1] ?? '#fff'}"></i><span>${colorName(c)}</span><button data-c="${c}" data-d="-1" aria-label="${colorName(c)}: eins weniger">−</button><input type="number" min="0" max="9999" inputmode="numeric" value="${n}" data-c="${c}" aria-label="Anzahl ${colorName(c)}"><button data-c="${c}" data-d="1" aria-label="${colorName(c)}: eins mehr">+</button></li>`).join('') || '<li>Davon ist noch nichts eingetragen.</li>'}</ul>
    <div class="scale"><label for="wcol">Farbe zum Dazuzählen</label><select id="wcol">${[ANY, ...Object.keys(COLORS)].map((c) => `<option value="${c}" ${c === paint ? 'selected' : ''}>${colorName(c)}</option>`).join('')}</select><span></span><button class="flat" id="plus1">1 dazu</button></div>
    <h3>Mit der Waage zählen</h3><p>${known ? `Ein Stück wiegt etwa ${String(known).replace('.', ',')} g. Genauer wird es, wenn du einmal 20 Stück wiegst.` : 'Wiege zuerst 20 Stück, damit ich das Gewicht kenne.'}</p>
    <div class="scale"><label for="w20">20 Stück wiegen (g)</label><input id="w20" type="number" min="0" step="any" inputmode="decimal"><label for="wall">Alle zusammen wiegen (g)</label><input id="wall" type="number" min="0" step="any" inputmode="decimal"></div><p id="res" role="status" style="margin-top:8px"></p>
    <div class="row"><button class="flat" id="wok" disabled>Übernehmen</button><button class="flat close">Fertig</button></div>`);
    for (const i of all('.cnt input', sheet)) i.onchange = () => { change(store.stock, id, i.dataset.c, (parseInt(i.value, 10) || 0) - (store.stock[id]?.[i.dataset.c] ?? 0)); keep(); done(id); };
    sheet.scrollTop = y;
    for (const b of all('.cnt button', sheet)) b.onclick = () => { const { c, d } = b.dataset; change(store.stock, id, c, +d); keep(); done(id); +d > 0 ? sound.snap() : sound.click(); draw(); $(`.cnt button[data-c="${c}"][data-d="${d}"]`, sheet)?.focus({ preventScroll: true }); };
    $('#wcol', sheet).onchange = (e) => { paint = e.target.value; calc(); done(id); };
    $('#plus1', sheet).onclick = () => { change(store.stock, id, paint, 1); keep(); done(id); sound.snap(); draw(); };
    let n = 0, each = known;
    const calc = () => { const a = parseFloat($('#w20', sheet).value), b = parseFloat($('#wall', sheet).value); each = a > 0 ? a / 20 : known; n = each && b > 0 ? Math.min(9999, Math.round(b / each)) : 0; $('#res', sheet).textContent = n ? `Das sind ungefähr ${n} Stück (${colorName(paint)}).` : ''; $('#wok', sheet).disabled = !n; };
    $('#w20', sheet).oninput = $('#wall', sheet).oninput = calc;
    $('#wok', sheet).onclick = () => { if (parseFloat($('#w20', sheet).value) > 0) store.weight[id] = Math.round(each * 1000) / 1000; change(store.stock, id, paint, n - (store.stock[id]?.[paint] ?? 0)); keep(); done(id); sound.snap(); toast(`${p.name}: ${n} Stück eingetragen.`); draw(); };
  };
  draw();
}
function lists() {
  dialog(`<h3>Liste einlesen</h3><p>Schick Claude ein Foto deiner Steine, gut beleuchtet und mit den Noppen nach oben. Die Liste aus der Antwort fügst du hier ein. Sie kommt zu deinen Steinen dazu.</p><textarea id="txt" aria-label="Teileliste" placeholder="12 rot 3001&#10;4 egal 3003" spellcheck="false"></textarea><p class="bad" id="err" role="alert"></p>
  <div class="row"><button class="flat" id="add">Dazuzählen</button><button class="flat" id="copy">Meine Liste kopieren</button><button class="flat close">Schließen</button></div>`);
  $('#add', sheet).onclick = () => {
    const { items, bad } = readList($('#txt', sheet).value);
    if (bad.length || !items.length) { $('#err', sheet).textContent = bad.length ? `Diese Zeilen verstehe ich nicht: ${bad.slice(0, 3).join(' / ')}. Es wurde nichts übernommen.` : 'Hier steht noch keine Liste.'; return; }
    take(items); keep(); sound.hooray(); parts('mine'); toast(`${many(items.reduce((a, i) => a + i.n, 0), 'Teil', 'Teile')} dazugezählt.`);
  };
  $('#copy', sheet).onclick = async () => { const t = writeList(store.stock, store.open); try { await navigator.clipboard.writeText(t); toast('Kopiert. Heb den Text gut auf, er ist deine Sicherung.'); } catch { $('#txt', sheet).value = t; $('#txt', sheet).select(); toast('Markiere den Text und kopiere ihn.'); } };
}

/* ---------- Entwerfen ---------- */
/** Auswahl, ob Figuren, Tiere, Pflanzen und Zubehör mit aufs Modell kommen. Gilt auch für Entwürfe mit Gemini. */
const SPECIAL = '<h3>Mit Sonderteilen?</h3><div class="seg" id="special"><button data-s="">Nein</button><button data-s="mine">Ja, nur mit meinen</button><button data-s="all">Ja, mit allen</button></div><p class="tip" id="odd" role="status"></p>';
function special() {
  const own = Object.keys(store.stock).reduce((a, id) => a + (PART[id].shape !== 'none' && PART[id].extra ? total(store.stock, id) : 0), 0);
  const draw = () => {
    for (const b of all('#special button')) b.setAttribute('aria-pressed', b.dataset.s === store.special);
    $('#odd').textContent = !store.special ? 'Figuren, Tiere, Pflanzen und Zubehör bleiben weg.' : store.special === 'all' ? 'Figuren, Tiere, Pflanzen und Zubehör kommen dazu. Was dir davon fehlt, steht in der Teileliste.' : own ? `${many(own, 'Sonderteil', 'Sonderteile')} aus deinem Bestand kann ich verbauen, zum Beispiel Figuren und Zubehör.` : 'Du hast noch keine Sonderteile, die ich verbauen kann. Trag zuerst ein Set ein.';
  };
  for (const b of all('#special button')) b.onclick = () => { sound.click(); store.special = b.dataset.s; save(); draw(); };
  draw();
}
let kind = 'haus', big = 0, free = false, ideas = [], picked = false, hue = '', style = '', wish = '';
const typePics = {};
function design() {
  page(`<div class="page"><div class="bar">${BACK}<h2>Neues Modell</h2></div><div class="body"><form class="setbox" id="wishform"><label for="wish">Was willst du bauen?</label><div><input id="wish" type="text" enterkeyhint="go" autocomplete="off" maxlength="80" placeholder="zum Beispiel: großes rotes Motorrad"></div><p id="got" role="status"></p><button type="button" class="flat" id="own">Etwas anderes mit Gemini entwerfen</button></form><h3>Oder such dir etwas aus</h3><div class="pick">${Object.entries(TYPES).map(([k, n]) => `<button data-k="${k}" class="box-${k}"><i hidden></i><img alt=""><b>${n}</b><small></small></button>`).join('')}</div>
  <h3>Wie groß?</h3><div class="seg" id="size">${SIZES.map((s, i) => `<button data-n="${i}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}</div>
  <h3>Welche Farbe?</h3><select id="hue" aria-label="Hauptfarbe"><option value="">Egal</option>${Object.entries(COLORS).filter(([c]) => !isClear(c)).map(([c, [n]]) => `<option value="${c}">${n}</option>`).join('')}</select>
  <h3>Mit welchen Steinen?</h3><div class="seg" id="free"><button data-f="">Nur mit meinen</button><button data-f="few">Wenig dazu­kaufen</button><button data-f="all">Fehlende auf­schreiben</button></div>${SPECIAL}</div>
  <div class="dock"><p id="say"></p><button class="brick red" id="go">Entwerfen</button></div></div>`);
  const fits = {};
  const draw = () => {
    for (const b of all('.pick button')) { const k = b.dataset.k; b.setAttribute('aria-pressed', k === kind); const f = fits[k]; $(':scope > small', b).textContent = !f ? 'wird geprüft' : f.length ? `geht: ${f.map(([i]) => SIZES[i]).join(', ')}` : 'zu wenig Steine'; }
    for (const b of all('#size button')) b.setAttribute('aria-pressed', +b.dataset.n === big);
    for (const b of all('#free button')) b.setAttribute('aria-pressed', b.dataset.f === (free === true ? 'all' : free || ''));
    const here = fits[kind]?.find(([i]) => i === big);
    $('#say').textContent = free === 'few' ? 'Deine Steine zuerst, nur wenige kommen auf die Liste.' : free ? 'Du bekommst eine Liste, was noch fehlt.' : fits[kind] && !here ? `${TYPES[kind]} in ${SIZES[big]}: Dafür reichen deine Steine wahrscheinlich nicht.` : here ? `Nur mit deinen Steinen, etwa ${here[1]} Teile.` : 'Nur mit deinen Steinen.';
  };
  // Der Text stellt nur die Auswahl darunter ein, so sieht man sofort, was verstanden wurde.
  const field = $('#wish'), got = $('#got'); field.value = wish; $('#hue').value = hue; $('#hue').onchange = () => { hue = $('#hue').value; };
  const read = () => {
    wish = field.value; const w = readWish(wish); got.className = ''; if (!w) { got.textContent = ''; return false; }
    if (!w.kind) {
      const other = w.unknown ? `„${w.unknown}“ kann ich noch nicht.` : 'Was soll es denn werden?'; got.className = 'bad';
      got.innerHTML = `${esc(other)} ${w.near ? `Am nächsten kommt: <button type="button" class="flat" data-near="${w.near}">${TYPES[w.near]}</button>` : ''} ${w.unknown ? 'Mit Gemini kannst du es trotzdem versuchen.' : ''}`;
      const b = $('[data-near]', got); if (b) b.onclick = () => { sound.click(); field.value = TYPES[w.near]; read(); };
      return false;
    }
    kind = w.kind; picked = true; if (w.size !== undefined) big = w.size; hue = w.color ?? ''; style = w.style ?? ''; $('#hue').value = hue;
    got.textContent = `Verstanden: ${TYPES[kind]}, ${SIZES[big]}${hue ? `, ${colorName(hue)}, soweit deine Steine reichen` : ''}.${w.more ? ' Ich baue immer nur ein Modell auf einmal.' : ''}`; draw(); return true;
  };
  field.oninput = read; $('#wishform').onsubmit = (e) => { e.preventDefault(); if (read()) { field.blur(); sound.click(); invent(); } };
  $('#own').onclick = () => { sound.click(); const w = readWish(wish); if (w && !w.kind && w.unknown) about = wish; gemini(); };
  const clear = () => { field.value = wish = got.textContent = style = ''; };
  for (const b of all('.pick button')) b.onclick = () => { sound.click(); clear(); kind = b.dataset.k; picked = true; draw(); };
  for (const b of all('#size button')) b.onclick = () => { sound.click(); big = +b.dataset.n; picked = true; if (wish) got.textContent = ''; draw(); };
  for (const b of all('#free button')) b.onclick = () => { sound.click(); free = b.dataset.f === 'all' || b.dataset.f; draw(); };
  $('#go').onclick = () => { sound.click(); invent(); };
  let gone = false; leave = () => (gone = true);
  draw(); special();
  (async () => {
    const rest = () => new Promise((r) => setTimeout(r));
    // Bilder nacheinander, damit die Seite sofort da ist.
    for (const b of all('.pick button')) { const k = b.dataset.k; if (!typePics[k]) { await rest(); if (gone) return; typePics[k] = [still(sample(k, 0)), sample(k, 0).length]; } $('img', b).src = typePics[k][0]; $('i', b).innerHTML = `ab ${typePics[k][1]}<small>Teile</small>`; $('i', b).hidden = false; }
    while (Object.keys(fits).length < Object.keys(TYPES).length) {
      const k = fits[kind] ? Object.keys(TYPES).find((x) => !fits[x]) : kind, f = []; // das Gewählte zuerst
      for (const n of [0, 1, 2]) { const [m] = await generate({ kind: k, size: n, stock: store.stock }, { ms: isBig(k) ? 1500 : 220, want: 1, stop: () => gone }); if (gone) return; if (m) f.push([n, Math.round(m.pieces.length / 5) * 5 || 5]); else if (isBig(k)) break; }
      fits[k] = f; draw();
    }
    if (!picked && !fits[kind].length) { const k = Object.keys(fits).find((x) => fits[x].length); if (k) { kind = k; big = fits[k][0][0]; draw(); } }
  })();
}
/** Der Kopier-Weg: Auftrag an Gemini, Antwort zurück, Steinwerk baut und prüft. */
let about = '', answer = '';
/** Wartebild mit Abbrechen. Gibt zurück, ob abgebrochen wurde, und räumt auf. */
function waiting(text) {
  const w = document.createElement('div'); w.className = 'wait';
  w.innerHTML = `<div class="stack" aria-hidden="true">${['#d3141b', '#ffcf26', '#1750b0', '#1f8a43'].map((c, i) => `<i style="--k:${c};animation-delay:${(3 - i) * 0.18}s"></i>`).join('')}</div><h2 role="status">${text}</h2><p class="clock" aria-hidden="true">0 Sekunden</p><button class="flat">Abbrechen</button>`;
  const from = Date.now(), tick = setInterval(() => { if (!w.isConnected) return clearInterval(tick); $('.clock', w).textContent = many(Math.round((Date.now() - from) / 1000), 'Sekunde', 'Sekunden'); }, 1000);
  $('.view').append(w); const stop = new AbortController(), before = leave; leave = () => { stop.abort(); before(); };
  $('button', w).onclick = () => { stop.abort(); w.remove(); };
  return { stop: stop.signal, done: () => w.remove() };
}
/** Fragt Gemini direkt und baut die Antwort gleich. */
async function direct(text, shot) {
  second?.abort(); second = null;
  const w = waiting(store.deep ? 'Gemini denkt gründlich nach' : 'Gemini denkt nach');
  try {
    const t = await ai.ask(text, { shot, stop: w.stop, deep: store.deep }); if (w.stop.aborted) return; w.done();
    const r = readIdea(t); if (!r.parts.some((g) => g.kind !== 'punkt')) return toast('Mit dieser Antwort konnte ich nichts bauen. Versuch es noch einmal.');
    answer = t; r.name ||= about.slice(0, 40); if (await invent(r)) polish(r, t);
  } catch (e) { if (w.stop.aborted) return; w.done(); toast(e.shown ? e.message : 'Das hat nicht geklappt. Versuch es noch einmal.'); if (e.bad) connect(); }
}
/** Zusammenspiel: Gemini sieht im Hintergrund, was Steinwerk gebaut hat, und bessert einmal nach. */
let second = null;
async function polish(idea, old) {
  const set = ideas, first = set[0], size = first.size ?? big, job = second = new AbortController(), here = () => second === job && ideas === set, say = (t) => { const e = $('#polish'); if (e && here()) e.textContent = t; };
  say('Gemini schaut sich das Ergebnis an.');
  try {
    const t = await ai.ask(review(about || first.title, store.stock, old.slice(0, 8000), idea.name), { shot: still(first.pieces, 640, 640), stop: job.signal, deep: store.deep }); if (!here()) return;
    const r = readIdea(t); if (!r.parts.some((g) => g.kind !== 'punkt')) return say(/passt/i.test(t) ? 'Gemini findet: Das passt so.' : '');
    r.name ||= idea.name; say('Steinwerk baut die verbesserte Fassung.');
    const [m] = await generate({ kind: 'idee', size, stock: store.stock, free, special: store.special, idea: r.parts }, { ms: 6000, stop: () => !here() }); if (!here()) return;
    // Nur zeigen, was mit den vorhandenen Steinen auch mithält.
    if (!m || m.kept < 0.85 || (first.match !== undefined && m.off > first.match + 0.05)) return say('Die neue Fassung wäre mit deinen Steinen nicht besser.');
    const { kept, off, ...bare } = m; set.push({ ...bare, title: r.name || first.title, idea: r, text: t, tag: 'Verbessert' }); say('');
    if ($('#mend') || $('#more')) { picks(shown); toast('Gemini hat nachgebessert. Tippe oben auf „Verbessert“.'); }
  } catch { say(''); } finally { if (second === job) second = null; }
}
/** Auswahl der Entwürfe oben rechts. */
let shown = 0;
function picks(i) {
  const e = $('#picks'); if (!e) return; e.innerHTML = ideas.map((m, j) => `<button data-j="${j}" aria-pressed="${i === j}" aria-label="Entwurf ${j + 1}${m.tag ? `, ${m.tag}` : ''}">${m.tag ?? j + 1}</button>`).join('');
  e.hidden = ideas.length < 2; for (const b of all('button', e)) b.onclick = () => { sound.click(); model(+b.dataset.j); };
}
/** Den eigenen Schlüssel eintragen, prüfen oder löschen. */
function connect(then = () => {}) {
  const has = ai.key();
  dialog(`<h3>Gemini verbinden</h3><p>Dafür brauchst du einen eigenen Schlüssel von Google:</p><ol class="how"><li>Tippe auf „Schlüssel holen“ und melde dich bei Google an.</li><li>Erstelle dort einen API-Schlüssel und kopiere ihn.</li><li>Füg ihn hier ein.</li></ol>
  <input id="key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Schlüssel" placeholder="${has ? 'Schlüssel ist eingetragen' : 'Schlüssel hier einfügen'}"><p id="keysay" role="status"></p>
  <div class="row"><a class="flat" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Schlüssel holen</a><button class="flat" id="keep-key">Prüfen und speichern</button>${has ? '<button class="flat" id="drop-key">Schlüssel löschen</button>' : ''}<button class="flat close">Schließen</button></div>
  <p class="fine">Der Schlüssel bleibt auf diesem Handy und geht nur an Google. Gib ihn niemandem. Ohne hinterlegte Zahlung ist die Nutzung bei Google kostenlos, aber begrenzt, und Google darf die Anfragen zum Verbessern seiner Dienste auswerten. Gesendet werden dein Wunsch, deine häufigsten Farben und zum Nachbessern ein Bild des Modells. Jeder Entwurf braucht zwei Anfragen.</p>`);
  const say = $('#keysay', sheet), put = $('#keep-key', sheet);
  put.onclick = async () => {
    const k = $('#key', sheet).value.replace(/\s+/g, ''); if (k.length < 20 || !/^[\x21-\x7e]+$/.test(k)) { say.className = 'bad'; say.textContent = 'Das sieht nicht nach einem Schlüssel aus.'; return; }
    put.disabled = true; say.className = ''; say.textContent = 'Wird geprüft';
    try { await ai.test(k); if (!ai.setKey(k)) throw Object.assign(new Error('Der Schlüssel ließ sich nicht speichern.'), { shown: true }); sheet.close(); sound.hooray(); toast('Gemini ist verbunden.'); then(); } catch (e) { say.className = 'bad'; say.textContent = e.shown ? e.message : 'Das hat nicht geklappt.'; } finally { put.disabled = false; }
  };
  const d = $('#drop-key', sheet); if (d) d.onclick = () => { ai.setKey(''); sheet.close(); toast('Schlüssel gelöscht.'); then(); };
}
function gemini() {
  const live = ai.possible() && ai.key();
  page(`<div class="page"><div class="bar">${BACK}<h2>Mit Gemini entwerfen</h2></div><div class="body"><ol class="steps">
  <li><h3>Was soll es werden?</h3><input id="about" type="text" maxlength="200" autocomplete="off" aria-label="Was soll es werden?" placeholder="zum Beispiel: Einhorn mit Flügeln">${live ? '<p>Tippe unten auf „Entwerfen“. Gemini antwortet direkt.</p>' : ''}<div class="row">${live ? '<button class="flat" id="link">Schlüssel ändern</button>' : ai.possible() ? '<button class="flat" id="link">Ohne Kopieren: Gemini verbinden</button>' : ''}<button class="flat" id="order"${live ? ' hidden' : ''}>Auftrag kopieren</button></div><textarea id="full" hidden readonly aria-label="Auftrag zum Kopieren"></textarea></li>
  ${live ? '<li hidden>' : '<li>'}<h3>Zu Gemini und zurück</h3><p>Füg den Auftrag bei Gemini ein und schick ihn ab. Ein Bild als Vorlage kannst du mit anhängen. Kopier dann die Antwort.</p><div class="row"><a class="flat" href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer">Gemini öffnen</a></div></li>
  ${live ? '<li hidden>' : '<li>'}<h3>Antwort einfügen</h3><textarea id="answer" aria-label="Antwort von Gemini" placeholder="Hier lange drücken und „Einfügen“ wählen" spellcheck="false"></textarea><p id="heard" role="status"></p></li></ol>
  <h3>Wie groß?</h3><div class="seg" id="size">${SIZES.map((t, i) => `<button data-n="${i}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
  <h3>Mit welchen Steinen?</h3><div class="seg" id="free"><button data-f="">Nur mit meinen</button><button data-f="few">Wenig dazu­kaufen</button><button data-f="all">Fehlende auf­schreiben</button></div>${SPECIAL}
  ${live ? '<h3>Wie lange nachdenken?</h3><div class="seg" id="deep"><button data-d="">Schnell</button><button data-d="1">Gründlich, dauert länger</button></div>' : ''}</div>
  <div class="dock"><p>${live ? 'Gemini entwirft, Steinwerk baut, Gemini bessert nach.' : 'Gefällt es dir nicht? Sag Gemini, was anders werden soll, und füg die neue Antwort ein.'}</p><button class="brick red" id="go">Entwerfen</button></div></div>`, design);
  const field = $('#about'), box = $('#answer'), heard = $('#heard'); field.value = about; box.value = answer; field.oninput = () => { about = field.value; $('#full').hidden = true; };
  const read = () => {
    answer = box.value; const r = readIdea(answer), ok = r.parts.some((g) => g.kind !== 'punkt'); heard.className = ok || !answer.trim() ? '' : 'bad';
    heard.textContent = !answer.trim() ? '' : ok ? `Verstanden: ${r.name || 'Modell'}, ${many(r.parts.length, 'Form', 'Formen')}.${r.bad.length ? ` ${many(r.bad.length, 'Zeile', 'Zeilen')} konnte ich nicht lesen.` : ''}` : answer.includes('Ein Programm liest die Liste') ? 'Das ist noch der Auftrag. Hier kommt die Antwort von Gemini hin.' : 'Hier finde ich keine Formen. Kopier die ganze Antwort von Gemini, oder bitte es, sich genau an die Schreibweise zu halten.';
    return ok ? r : null;
  };
  box.oninput = read; if (answer) read();
  const link = $('#link'); if (link) link.onclick = () => { sound.click(); connect(gemini); };
  $('#order').onclick = async () => {
    sound.click(); const t = order(about, store.stock);
    try { await navigator.clipboard.writeText(t); toast('Auftrag kopiert. Jetzt bei Gemini einfügen.'); } catch { const f = $('#full'); f.value = t; f.hidden = false; f.focus(); f.select(); toast('Markiere den Text und kopiere ihn.'); }
  };
  const draw = () => { for (const b of all('#size button')) b.setAttribute('aria-pressed', +b.dataset.n === big); for (const b of all('#free button')) b.setAttribute('aria-pressed', b.dataset.f === (free === true ? 'all' : free || '')); for (const b of all('#deep button')) b.setAttribute('aria-pressed', !!b.dataset.d === !!store.deep); };
  for (const b of all('#size button')) b.onclick = () => { sound.click(); big = +b.dataset.n; draw(); };
  for (const b of all('#free button')) b.onclick = () => { sound.click(); free = b.dataset.f === 'all' || b.dataset.f; draw(); };
  for (const b of all('#deep button')) b.onclick = () => { sound.click(); store.deep = !!b.dataset.d; save(); draw(); };
  $('#go').onclick = () => { sound.click(); if (live) { if (!about.trim()) { toast('Schreib zuerst, was es werden soll.'); return field.focus(); } return direct(order(about, store.stock)); } const r = read(); if (r) return invent(r); if (!answer.trim()) toast('Füg zuerst die Antwort von Gemini ein.'); heard.scrollIntoView({ block: 'center' }); };
  draw(); special();
}
/** idea: gelesene Antwort aus dem Kopier-Weg, sonst das gewählte Modell. */
async function invent(idea = null) {
  const w = document.createElement('div'); w.className = 'wait';
  w.innerHTML = `<div class="stack" aria-hidden="true">${['#d3141b', '#ffcf26', '#1750b0', '#1f8a43'].map((c, i) => `<i style="--k:${c};animation-delay:${(3 - i) * 0.18}s"></i>`).join('')}</div><h2 role="status">Steine werden sortiert</h2><button class="flat">Abbrechen</button>`;
  $('.view').append(w);
  let off = false; const before = leave; leave = () => { off = true; before(); };
  $('button', w).onclick = () => { off = true; w.remove(); };
  let r = [], size = big;
  const pause = new Promise((f) => setTimeout(f, 700));
  if (!idea) r = await generate({ kind, size, stock: store.stock, free, special: store.special, color: hue || undefined, style: style || undefined }, { ms: isBig(kind) ? 12000 : 3000, stop: () => off });
  // Reichen die Steine nicht, wird eine eigene Idee eben kleiner.
  else for (const n of [big, ...[2, 1, 0].filter((k) => k < big), ...[1, 2].filter((k) => k > big)]) {
    const t = await generate({ kind: 'idee', size: n, stock: store.stock, free, special: store.special, idea: idea.parts }, { ms: 7000, stop: () => off }); if (off) break;
    // Gehen in dieser Größe die passenden Farben aus, sieht es eine Nummer kleiner besser aus.
    if (t.length && (!r.length || t[0].off < r[0].off - 0.06)) { r = t; size = n; }
    if (r.length && (free || r[0].off < 0.2 || n === 0)) break;
  }
  await pause;
  if (off) return;
  // Kennt Steinwerk das Motiv selbst, kommt ein eigener Entwurf dazu.
  const own = idea && r.length ? readWish(about || idea.name || '') : null, extra = own?.kind && !own.more ? await generate({ kind: own.kind, size, stock: store.stock, free, special: store.special, color: own.color, style: own.style }, { ms: 2500, want: 1, stop: () => off }) : [];
  if (off) return;
  if (!r.length) { w.remove(); toast(free ? 'Das hat diesmal nicht geklappt. Versuch es noch einmal.' : 'Dafür reichen deine Steine nicht. Nimm eine andere Größe oder „Wenig dazukaufen“.'); return false; }
  ideas = (extra.length ? r.slice(0, 2) : r).map(({ kept, off, ...m }) => ({ ...m, ...(idea && { match: off }), title: idea ? idea.name || 'Meine Idee' : TYPES[m.kind], size, ...(idea && { idea, text: answer }) })); for (const { kept, off, ...m } of extra) ideas.push({ ...m, title: TYPES[m.kind], mix: idea, tag: 'Steinwerk' }); sound.hooray(); model(0);
  if (size !== big) toast(`Für ${SIZES[big]} reichen deine Steine nicht gut, deshalb ist es jetzt ${SIZES[size]}.`); else if (r[0].kept < 0.85) toast('Ein Teil der Idee hätte nicht gehalten und fehlt deshalb.');
  else if (size && r[0].off > 0.25) toast('Von der richtigen Farbe fehlen dir Steine. Kleiner wird es einfarbiger.');
  return true;
}

/* ---------- Modell ---------- */
function lots(pieces, idx = pieces.map((_, i) => i)) {
  const m = new Map();
  for (const i of idx) { const a = pieces[i], k = `${a.p}|${a.c}|${a.any ? 1 : ''}`; if (!m.has(k)) m.set(k, { p: a.p, c: a.c, any: a.any, list: [] }); m.get(k).list.push(i); }
  return [...m.values()].sort((a, b) => b.list.length - a.list.length);
}
const ROLLS = new Set(['auto', 'lkw', 'kamerawagen', 'reisemobil', 'brummel', 'knubbel']);
const label = (l) => (l.any ? 'Farbe egal' : colorName(l.c));
function model(i, saved = null) {
  shown = i;
  const m = saved ?? ideas[i], lack = missing(m.pieces, store.stock), short = lack.reduce((a, l) => a + l.n, 0), odd = m.pieces.filter((a) => PART[a.p].extra).length;
  page(`<div class="world">${SKY}<div class="stage"></div></div><div class="hud"><div class="head">${BACK}<div><h2>${esc(m.title)}</h2><p>${m.pieces.length} Teile${odd ? `, davon ${many(odd, 'Sonderteil', 'Sonderteile')}` : ''}. ${short ? `Dir ${short === 1 ? 'fehlt' : 'fehlen'} noch ${short}.` : 'Du hast alles da.'}${totalAll(store.stock) ? '' : ' Es sind noch keine Steine eingetragen.'}${ROLLS.has(m.kind) && !m.pieces.some((a) => a.p === 'axle' || PART[a.p].rad) ? ' Für echte Räder fehlen dir passende Räder mit Halter.' : ''}</p><p id="polish" role="status"></p></div>
  ${saved ? '' : '<div class="seg" id="picks" style="flex:none;pointer-events:auto" hidden></div>'}</div>
  <div class="foot row"><button class="brick red" id="build">Nachbauen</button><button class="flat" id="bom">Teileliste</button>${short ? '<button class="flat" id="advise">Passende Sets</button>' : ''}${saved ? '<button class="flat" id="del">Löschen</button>' : '<button class="flat" id="keep">Merken</button><button class="flat" id="more">Neu entwerfen</button>'}${m.idea ? '<button class="flat" id="mend">Mit Gemini verbessern</button>' : ''}</div></div>`, saved ? savedList : m.idea || m.mix ? gemini : design);
  if (!saved) picks(i); if (!saved && second) $('#polish').textContent = 'Gemini arbeitet noch an einer besseren Fassung.';
  stage($('.stage'), m.pieces, { spin: true, lift: 0.05, plate: true });
  $('#build').onclick = () => { sound.click(); build(m, () => model(i, saved)); };
  if (short) $('#advise').onclick = () => { sound.click(); advice(m, () => model(i, saved)); };
  $('#bom').onclick = () => {
    sound.click(); const o = $('.bom'); if (o) return o.remove();
    const d = document.createElement('div'); d.className = 'bom';
    const need = new Map(lack.map((l) => [l.p + l.c, l.n]));
    d.innerHTML = `<h3>${short ? 'Teile, fehlende markiert' : 'Das brauchst du'}</h3><ul>${lots(m.pieces).map((l) => { const f = need.get(l.p + stockColor(l)); return `<li><img src="${pic(l.p, l.c)}" data-p="${l.p}" data-c="${l.c}" alt=""><span>${PART[l.p].name}, ${label(l)}${f ? `<small>${f} ${f === 1 ? 'fehlt' : 'fehlen'}</small>` : ''}</span><b>${l.list.length}×</b></li>`; }).join('')}</ul>`;
    $('.view').append(d);
  };
  if (saved) { let sure = false; $('#del').onclick = (e) => { if (!sure) { sure = true; e.target.textContent = 'Wirklich löschen?'; return; } store.saved = store.saved.filter((s) => s !== saved); keep(); savedList(); }; } else {
    const k = $('#keep'), done = () => { k.textContent = 'Gemerkt'; k.disabled = true; };
    if (store.saved.some((s) => s.seed === m.seed && s.pieces === m.pieces)) done();
    k.onclick = () => { const { idea, mix, tag, text, match, ...bare } = m, name = m.title, nr = store.saved.filter((s) => s.kind === m.kind && (!idea || s.title.startsWith(name + ' '))).length + 1; store.saved.unshift({ ...bare, id: Date.now(), title: `${name} ${nr}`, shot: still(m.pieces, 320, 240) }); if (save()) { sound.snap(); done(); toast(`Gemerkt als ${name} ${nr}.`); } else { store.saved.shift(); toast('Der Speicher ist voll. Lösch erst ein altes Modell.'); } };
    $('#more').onclick = () => { sound.click(); second?.abort(); second = null; invent(m.idea ?? m.mix ?? null); };
    if (m.idea) $('#mend').onclick = () => {
      const live = ai.possible() && ai.key();
      sound.click(); dialog(`<h3>Was soll anders werden?</h3><textarea id="note" aria-label="Was soll anders werden?" placeholder="zum Beispiel: kürzere Ohren, längerer Schwanz"></textarea>${live ? '<p>Gemini bekommt dazu ein Bild von diesem Entwurf.</p><div class="row"><button class="flat" id="now">Verbessern</button><button class="flat close">Schließen</button></div>' : '<p>Mach am besten vorher ein Bildschirmfoto vom Modell und häng es bei Gemini im selben Chat mit an. Dann sieht Gemini, was herausgekommen ist.</p>'}<div class="row"${live ? ' hidden' : ''}><button class="flat" id="fix">Text kopieren</button><a class="flat" href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer">Gemini öffnen</a><button class="flat" id="paste">Neue Antwort einfügen</button><button class="flat close">Schließen</button></div>`);
      if (live) $('#now', sheet).onclick = () => { const n = $('#note', sheet).value; sheet.close(); sound.click(); direct(again(about || m.title, store.stock, (m.text ?? answer).slice(0, 8000), m.idea.name, n), still(m.pieces, 640, 640)); };
      $('#fix', sheet).onclick = async () => { const n = $('#note', sheet), t = better(m.idea.name, n.value); try { await navigator.clipboard.writeText(t); $('#fix', sheet).textContent = 'Kopiert'; } catch { n.value = t; n.select(); $('#fix', sheet).textContent = 'Markierten Text kopieren'; } };
      $('#paste', sheet).onclick = () => { answer = ''; gemini(); const a = $('#answer'); a.scrollIntoView({ block: 'center' }); a.focus(); };
    };
  }
}

/* ---------- Passende Sets ---------- */
/** Welche Sets bringen die fehlenden Teile mit? */
async function advice(m, back) {
  const lack = missing(m.pieces, store.stock), n = lack.reduce((a, l) => a + l.n, 0), again = () => advice(m, back); if (!n) return back();
  page(`<div class="page"><div class="bar">${BACK}<h2>Passende Sets</h2></div><div class="body"><div class="setinfo" id="advice" role="status"><p>Ich suche Sets mit deinen fehlenden Teilen …</p></div></div></div>`, back);
  const box = $('#advice'); await new Promise((r) => setTimeout(r, 30)); let a;
  try { a = await advise(lack, store.sets.map((s) => s.nr)); } catch { if (box.isConnected) box.innerHTML = '<p>Die Setlisten lassen sich gerade nicht öffnen. Versuch es noch einmal.</p>'; return; }
  if (!box.isConnected) return;
  const rest = (k) => (k ? `dann ${k === 1 ? 'fehlt' : 'fehlen'} noch ${k}` : 'dann fehlt nichts mehr'), list = (sets, each) => `<ul class="lots own">${sets.map((s) => `<li><button type="button" data-nr="${esc(s.nr)}"><span>${esc(s.name)}<small>${esc(s.nr)}, ${esc(s.theme)}, ${s.year}, ${many(s.count, 'Teil', 'Teile')}</small><strong>${each(s)}</strong></span></button></li>`).join('')}</ul>`;
  const T = a.team, duo = T && T.sets.length > 1;
  box.outerHTML = `<div class="setinfo" id="advice"><h3>${esc(m.title)}</h3><p>Dir ${n === 1 ? 'fehlt' : 'fehlen'} ${many(n, 'Teil', 'Teile')}. ${T ? 'Tipp auf ein Set, um alle Teile darin zu sehen.' : 'In dieser Farbe stecken sie in keinem Set, das ich kenne. Einzeln bekommst du sie vielleicht trotzdem.'}</p>${T ? '<p>Preise kenne ich nicht, und ältere Sets gibt es oft nur noch gebraucht. Oft ist es billiger, die Teile einzeln zu kaufen.</p>' : ''}</div>
  ${duo ? `<h3>${T.left ? `Zusammen fehlen nur noch ${T.left}` : 'Zusammen fehlt nichts mehr'}</h3>${list(T.sets, (s) => `bringt allein ${n - s.left} von ${n}`)}` : ''}
  ${a.ones.length ? `<h3>${duo ? 'Oder nur ein Set' : 'Ein Set reicht schon weit'}</h3>${list(a.ones, (s) => `bringt ${n - s.left} von ${n}, ${rest(s.left)}`)}` : ''}
  ${T?.lack.length ? `<h3>Das fehlt danach noch <span>${T.left}</span></h3><ul class="lots">${T.lack.map((l) => `<li><img src="${pic(l.p, l.c)}" data-p="${l.p}" data-c="${l.c}" alt=""><span>${PART[l.p].name}<small>${colorName(l.c)}${a.never.some((x) => x.p === l.p && x.c === l.c) ? ', steckt so in keinem Set' : ''}</small></span><b>${l.n}</b></li>`).join('')}</ul>` : ''}`;
  for (const b of all('.body [data-nr]')) b.onclick = async () => { sound.click(); let s; try { s = await findSet(b.dataset.nr); } catch { /* unten */ } if (!b.isConnected) return; if (s) setPage(s, false, again); else toast('Die Setlisten lassen sich gerade nicht öffnen. Versuch es noch einmal.'); };
}

/* ---------- Anleitung ---------- */
/** Große Modelle bekommen etwas mehr Teile je Schritt. */
const perStep = (m) => (m.pieces.length > 300 ? 9 : m.pieces.length > 120 ? 7 : 6);
function build(m, back) {
  let st = makeSteps(m.pieces, perStep(m)), at = 0;
  page(`<div class="stage"></div><div class="hud"><div style="display:flex;gap:14px;align-items:flex-start;pointer-events:none">${BACK}<div class="need" aria-label="Teile für diesen Schritt"></div></div>
  <div class="foot"><div class="no" role="status"></div><span class="sp"></span><button class="flat" id="lost" hidden>Hab ich nicht</button><button class="brick turn" id="prev">Zurück</button><button class="brick red turn" id="next">Weiter</button></div></div>`, back);
  // Das Modell bekommt den Platz zwischen Teilekasten und Knöpfen. Gemessen wird am vollsten
  // Schritt, damit es beim Weiterblättern nicht hin und her springt.
  const card = (l, i, _, bare) => `<button data-i="${i}" aria-pressed="false"><img ${bare === true ? '' : `src="${pic(l.p, l.c)}" data-p="${l.p}" data-c="${l.c}"`} alt=""><b>${l.list.length}×</b><span>${PART[l.p].name}<br>${label(l)}</span></button>`;
  const room = () => {
    const box = $('.need'), now = box.innerHTML;
    let r = { bottom: 0, right: 0 };
    for (const s of st) { box.innerHTML = lots(m.pieces, s).map((l, i) => card(l, i, 0, true)).join(''); const b = box.getBoundingClientRect(); r = { bottom: Math.max(r.bottom, b.bottom), right: Math.max(r.right, b.right) }; }
    const wide = matchMedia('(min-aspect-ratio:5/4)').matches; box.innerHTML = now;
    for (const b of all('.need button')) b.onclick = () => choose(b);
    const s = $('.stage'); s.style.top = wide ? 0 : `${r.bottom + 6}px`; s.style.left = wide ? `${r.right + 6}px` : 0; s.style.bottom = `${innerHeight - $('.foot').getBoundingClientRect().top}px`;
  };
  let sel = null, ls = [];
  const choose = (b) => { sound.click(); for (const o of all('.need button')) o.setAttribute('aria-pressed', o === b); sel = ls[+b.dataset.i]; $('#lost').hidden = false; v.mark(sel.list); };
  room();
  const v = stage($('.stage'), m.pieces, { grid: true });
  new ResizeObserver(() => $('.need') && room()).observe($('.hud'));
  const draw = (drop = true) => {
    sel = null; $('#lost').hidden = true; v.step(st, at, drop);
    ls = lots(m.pieces, st[at]);
    $('.need').innerHTML = ls.map(card).join('');
    $('.no').innerHTML = `${at + 1}<small>von ${st.length} Schritten</small>`;
    for (const b of all('.need button')) b.onclick = () => choose(b);
    $('#prev').disabled = !at; $('#next').textContent = at === st.length - 1 ? 'Fertig!' : 'Weiter';
  };
  $('#prev').onclick = () => { sound.click(); at--; draw(false); };
  $('#next').onclick = () => { if (at < st.length - 1) { sound.snap(); at++; return draw(); } sound.hooray(); back(); toast('Geschafft! Dein Modell ist fertig.'); };
  $('#lost').onclick = () => {
    const i = sel.list.at(-1), a = m.pieces[i], c = stockColor(a), name = `${PART[a.p].name}, ${label(a)}`;
    // Vorhanden ist, was schon verbaut wurde, plus der Rest dieses Schritts.
    const same = (b) => b.p === a.p && stockColor(b) === c, have = st.slice(0, at + 1).flat().filter((j) => same(m.pieces[j])).length - 1;
    const now = store.stock[a.p]?.[c] ?? 0, left = Math.min(now, have);
    const trial = structuredClone(store.stock); change(trial, a.p, c, left - now);
    const r = replace(m.pieces, i, trial);
    store.stock = trial; keep();
    if (!r) { dialog(`<h3>Kein Ersatz gefunden</h3><p>${name}: Mit deinen übrigen Steinen kann ich diese Stelle nicht füllen. Der Bestand ist berichtigt. Du kannst ein ähnliches Teil nehmen oder ein neues Modell entwerfen lassen.</p><div class="row"><button class="flat close">Weiterbauen</button></div>`); return; }
    const before = new Set(st.slice(0, at).flat().map((j) => m.pieces[j]));
    m.pieces = r.pieces; v.set(m.pieces);
    // Gebautes bleibt Schritt für Schritt, der Rest wird neu aufgeteilt.
    const idx = new Map(m.pieces.map((b, j) => [b, j])), old = st.slice(0, at).map((s) => s);
    const oldPieces = [...before]; let n = 0;
    const kept = old.map((s) => s.map(() => idx.get(oldPieces[n++])).filter((j) => j !== undefined)).filter((s) => s.length); at = kept.length;
    const rest = m.pieces.filter((b) => !before.has(b));
    st = [...kept, ...makeSteps(rest, perStep(m)).map((s) => s.map((j) => idx.get(rest[j])))];
    if (m.id) keep();
    if (at >= st.length) at = st.length - 1;
    room(); draw(); sound.snap(); toast(!r.added.length ? (PART[a.p].rad ? 'Dafür habe ich keinen Ersatz. Bau ohne dieses Rad weiter.' : 'Lass das Teil einfach weg, es ist nur Zierde.') : `Ersetzt durch: ${lots(r.added).map((l) => `${l.list.length}× ${PART[l.p].name}, ${label(l)}`).join(' und ')}.`);
  };
  draw();
}

/* ---------- Gemerkt, Infos ---------- */
function savedList() {
  page(`<div class="page"><div class="bar">${BACK}<h2>Gemerkte Modelle</h2></div><div class="body">${store.saved.length ? `<div class="saved">${store.saved.map((s, i) => { const f = missing(s.pieces, store.stock).reduce((a, l) => a + l.n, 0); return `<button data-i="${i}">${s.shot ? `<img src="${esc(s.shot)}" alt="">` : ''}<b>${esc(s.title)}</b>${s.pieces.length} Teile, ${f ? `${f} ${f === 1 ? 'fehlt' : 'fehlen'}` : 'alles da'}</button>`; }).join('')}</div>` : '<div class="empty"><h3>Hier ist noch nichts.</h3><p>Lass dir ein Modell entwerfen und tippe auf „Merken“.</p><button class="brick red" id="first">Modell entwerfen</button></div>'}</div></div>`);
  for (const b of all('.saved button')) b.onclick = () => { sound.click(); model(0, store.saved[+b.dataset.i]); };
  const f = $('#first'); if (f) f.onclick = () => { sound.click(); design(); };
}
function info() {
  page(`<div class="page"><div class="bar">${BACK}<h2>Einstellungen und Infos</h2></div><div class="body"><div class="info"><div class="row"><button class="flat" id="snd"></button><button class="flat" id="list">Teileliste sichern oder einlesen</button><button class="flat" id="wipe">Alle Steine löschen</button>${ai.possible() ? '<button class="flat" id="link">Gemini verbinden</button>' : ''}</div>
  <h3>Gut zu wissen</h3><p>Die App prüft bei jedem Entwurf, dass nichts schwebt, nichts ineinander steckt und alles zusammenhängt. Wie fest es in echt hält, zeigt erst der Aufbau.</p>
  <p>„Farbe egal“ heißt: Nimm irgendeine Farbe, die du davon hast. Auf dem Bildschirm siehst du dann nur einen Vorschlag.</p>
  <p>Deine Steine und Modelle bleiben auf diesem Gerät. Ins Internet geht die App, um neue Versionen zu holen, für die Fotos der Sonderteile und, wenn du Gemini verbindest, für deine Entwürfe dort. Die installiert sie selbst, sobald du sie verlässt.</p>
  <p>An Gemini gehen nur dein Wunsch, die Farben, von denen du viel hast, und zum Nachbessern ein Bild des Modells.</p>
  <p>Die Teilelisten der Sets kommen von Rebrickable.com und stecken in der App. Die Fotos der Sonderteile lädt sie beim Ansehen von dort, das braucht Internet. Sets von MEGA habe ich aus dem Bauheft übernommen. Seltene Farben ordne ich der ähnlichsten zu. Zwei kleine Felgen und ein Radhalter zählen zusammen als ein Radteil.</p>
  <p>Steinwerk ist ein privates Fan-Projekt, alles hier ist selbst gezeichnet. LEGO ist eine Marke der LEGO Gruppe, die dieses Projekt weder unterstützt noch autorisiert hat.</p><p>Version ${__BUILD__ || 'Vorschau'}</p></div></div></div>`);
  const s = () => ($('#snd').textContent = store.sound ? 'Ton ausschalten' : 'Ton einschalten'); s();
  $('#snd').onclick = () => { store.sound = !store.sound; keep(); s(); sound.wake(); sound.click(); };
  $('#list').onclick = () => { sound.click(); lists(); };
  const link = $('#link'); if (link) link.onclick = () => { sound.click(); connect(); };
  let sure = false; $('#wipe').onclick = (e) => { if (!sure) { sure = true; e.target.textContent = 'Wirklich alle Steine löschen?'; return; } store.stock = {}; store.open = []; store.sets = []; keep(); toast('Alle Steine gelöscht. Gemerkte Modelle sind noch da.'); home(); };
}
/** In der Android-App: neue Version liegt bereit. */
function news() {
  const el = $('#news'), u = window.Steinwerk?.update?.();
  if (!el) return;
  el.innerHTML = u ? `<button class="tile">${u === 'bereit' ? 'Neue Version ist da. Jetzt installieren' : 'Neue Version ist da. Automatische Updates erlauben'}</button>` : '';
  if (u) $('button', el).onclick = () => { sound.click(); window.Steinwerk.install(); };
}
window.steinwerkNews = news;
/** Sets, die vor einem Update eingetragen wurden, um die neu gelernten Teile ergänzen. */
async function freshen() {
  let n = 0;
  for (const s of [...store.sets]) try {
    const f = await fresher(s); if (!f || !store.sets.includes(s) || s.v === f.v) continue;
    apply(store.stock, { lots: f.more }, 1); s.lots = f.lots; delete s.rest; s.v = f.v; n += known({ lots: f.more });
  } catch { /* beim nächsten Start wieder */ }
  if (!n) { if (store.sets.length) save(); return; }
  keep(); toast(`Ich kenne jetzt mehr Teile. Aus deinen Sets sind ${many(n, 'Teil', 'Teile')} dazugekommen.`);
  const b = $('.home #parts small'); if (b) b.textContent = many(totalAll(store.stock), 'Teil', 'Teile');
}
home(); freshen();
