import * as D from './speicher.js';
import { PRODUKTE, GRUPPEN, STAND } from './produkte.js';
const FASSUNG = '1.3.0';
// Alles, was nicht von der echten Adresse kommt, wird in der Datei als Testzählung gekennzeichnet. Das Einlesen am PC lehnt solche Dateien ab.
const TEST = location.hostname !== 'sonnencenter-rheidt.github.io';

/* ---------- Werkzeug ---------- */
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const app = $('#app');
class Roh { constructor(s) { this.s = s; } }
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const teil = v => v == null || v === false ? '' : v instanceof Roh ? v.s : Array.isArray(v) ? v.map(teil).join('') : esc(v);
const h = (t, ...w) => new Roh(t.reduce((a, s, i) => a + teil(w[i - 1]) + s));     // maskiert alle Werte automatisch
const zwei = n => String(n).padStart(2, '0');
const datum = iso => { const d = new Date(iso); return `${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.${d.getFullYear()}`; };
const uhr = iso => { const d = new Date(iso); return `${zwei(d.getHours())}:${zwei(d.getMinutes())}`; };
const zeitpunkt = iso => `${datum(iso)}, ${uhr(iso)} Uhr`;
const jetzt = () => new Date().toISOString();
const normal = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const ANDROID = /Android/.test(navigator.userAgent), istApp = () => matchMedia('(display-mode: standalone)').matches;
const MAX = 9999;

let aktionen = {}, toastUhr;
function zeige(inhalt, akt = {}, klasse = '') { aktionen = akt; app.className = klasse; app.innerHTML = teil(inhalt); }
function toast(t, schlecht) {
  const e = $('#toast'); e.textContent = t; e.className = 'an' + (schlecht ? ' schlecht' : '');
  clearTimeout(toastUhr); toastUhr = setTimeout(() => e.className = '', schlecht ? 6000 : 2600);
}
const dialogeZu = () => $$('dialog').forEach(d => { d.close(); d.remove(); });
// akt-Funktionen dürfen false zurückgeben, dann bleibt das Fenster offen
function dialog(inhalt, akt = {}, klasse = '') {
  dialogeZu();
  const d = document.createElement('dialog'); d.className = klasse; d.innerHTML = teil(inhalt); d.akt = akt;
  d.addEventListener('cancel', e => e.preventDefault());
  document.body.append(d); d.showModal(); d.scrollTop = 0; return d;
}
const frage = (titel, text, ja, nein = 'Abbrechen', gefahr) => new Promise(ok => dialog(
  h`<h2>${titel}</h2><p>${text}</p><div class="knoepfe"><button data-a="nein">${nein}</button><button class="${gefahr ? 'gefahr' : 'gold'}" data-a="ja">${ja}</button></div>`,
  { ja: () => ok(true), nein: () => ok(false) }));
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  const d = el.closest('dialog'), fn = (d ? d.akt : aktionen)[el.dataset.a];
  if (!fn && !(d && el.dataset.a === 'zu')) return;
  const sperren = !el.dataset.schnell; if (sperren) el.disabled = true;               // Doppeltipp-Schutz, außer beim schnellen Zählen
  try { const r = fn ? await fn(el, e) : undefined; if (d && r !== false && d.isConnected) { d.close(); d.remove(); } }
  catch (x) { console.error(x); toast('Das hat nicht geklappt: ' + (x.message || x.name), true); }
  finally { if (sperren) el.disabled = false; }
});
document.addEventListener('submit', e => e.preventDefault());
document.addEventListener('input', e => { const fn = e.target.dataset?.i && aktionen[e.target.dataset.i]; if (fn) fn(e.target); });
// Zurück-Taste von Android: ein Schritt zurück in der App statt App zu
history.replaceState({ basis: 1 }, ''); history.pushState({ app: 1 }, '');
addEventListener('popstate', () => {
  history.pushState({ app: 1 }, '');
  const d = $('dialog'); if (d) return $('[data-a=zu],[data-a=nein]', d)?.click();
  $('#app [data-a=zurueck]')?.click();
});

/* ---------- Zustand ---------- */
let eigene = [], inventuren = [], lauf = null, entwurf = null, neueFassung = null, installieren = null;
let ansicht = { gruppe: 'alle', offen: false, suche: '' };
const aktive = () => [...PRODUKTE, ...eigene.filter(a => !a.weg || lauf?.zaehlungen[a.id])];
const reihenfolge = Object.keys(GRUPPEN);
const nachGruppe = liste => reihenfolge.map(g => [g, liste.filter(a => a.gr === g)]).filter(([, l]) => l.length);
const zahl = (inv, id) => inv.zaehlungen[id];                                         // undefined = nicht gezählt, 0 = gezählt und leer
const stand = () => { const l = aktive(); return { alle: l.length, da: l.filter(a => zahl(lauf, a.id)).length }; };
const unterSoll = (a, z) => z && a.soll != null && z.menge < a.soll;

async function speichereLauf(neu, { entwurfNeu = null } = {}) {                       // erst sicher speichern, dann anzeigen
  await D.schreibe(s => { s.inventuren.put(neu); entwurfNeu ? s.meta.put(entwurfNeu, 'entwurf') : s.meta.delete('entwurf'); });
  entwurf = entwurfNeu; lauf = neu.ende ? null : neu;
  inventuren = [neu, ...inventuren.filter(i => i.id !== neu.id)].sort((a, b) => b.start.localeCompare(a.start));
}
const merkeEntwurf = e => { entwurf = e; return D.schreibe(s => e ? s.meta.put(e, 'entwurf') : s.meta.delete('entwurf')); };

/* ---------- Start ---------- */
const kopf = (rechts = '') => h`<div class="kopf"><img src="logo.svg" alt="Sonnencenter Rheidt"><nav>${rechts}</nav></div>`;
const testband = () => TEST ? h`<div class="testband">Testfassung – Zählungen von hier kommen nicht ins Dashboard</div>` : '';
function start() {
  const fertig = inventuren.filter(i => i.ende), s = lauf && stand();
  zeige(h`${testband()}<section class="start"><img class="logo" src="logo.svg" alt="Sonnencenter Rheidt"><h1>Inventur</h1>
    ${lauf ? h`<p class="lead">Angefangen am ${zeitpunkt(lauf.start)}<br><b>${s.da} von ${s.alle} gezählt</b></p><button class="gold riesig" data-a="zaehlen">Weiterzählen</button>`
      : h`<p class="lead">${aktive().length} Artikel sind schon drin. Antippen, zählen, fertig.</p><button class="gold riesig" data-a="neu">Neue Inventur</button>`}
    <div class="startknoepfe"><button data-a="artikel">Eigene Artikel${eigene.filter(a => !a.weg).length ? ` (${eigene.filter(a => !a.weg).length})` : ''}</button>${installieren && !istApp() ? h`<button data-a="installieren">Als App installieren</button>` : ''}</div>
    ${neueFassung ? h`<div class="hinweis zeile"><span><b>Neue Fassung der App ist da.</b> Alle Zählungen bleiben erhalten.</span><button data-a="fassung">Übernehmen</button></div>` : ''}
    ${fertig.length ? h`<div class="frueher"><h2>Frühere Inventuren</h2><div class="reihen">${fertig.map(i => h`<button class="reihe" data-a="ansehen" data-w="${i.id}"><b>${zeitpunkt(i.ende)}</b><span>${i.artikel.filter(a => zahl(i, a.id)).length} von ${i.artikel.length} gezählt${i.kuerzel ? ` · ${i.kuerzel}` : ''}</span><i class="marke ${i.ausgegeben ? 'gruen' : 'gelb'}">${i.ausgegeben ? 'Datei erstellt' : 'Datei fehlt noch'}</i></button>`)}</div></div>` : ''}
    <p class="klein">Fassung ${FASSUNG} · Soll-Werte vom ${datum(STAND)}</p></section>`,
  { neu: async () => { await speichereLauf({ id: crypto.randomUUID(), start: jetzt(), ende: null, kuerzel: '', zaehlungen: {} }); ansicht = { gruppe: 'alle', offen: false, suche: '' }; zaehlen(true); },
    zaehlen: () => zaehlen(true), artikel: () => artikelListe(start), ansehen: el => ansehen(el.dataset.w),
    installieren: async () => { installieren.prompt(); await installieren.userChoice; installieren = null; start(); },
    fassung: () => neueFassung.postMessage('uebernehmen') }, 'mitte');
  scrollTo(0, 0);
}

/* ---------- Zählen ---------- */
const bildVon = a => a.bild ? h`<img src="${a.bild}" alt="" draggable="false">` : h`<span class="buchstabe">${a.n.slice(0, 1).toUpperCase()}</span>`;
function karte(a) {
  const z = zahl(lauf, a.id);
  return h`<button class="artikel ${z ? 'da' : 'offen'}" data-a="art" data-w="${a.id}"><span class="bild">${bildVon(a)}</span><span class="name">${a.n}</span>
    ${z ? h`<span class="menge"><b>${z.menge}</b> ${unterSoll(a, z) ? h`<i class="marke gelb">unter Soll ${a.soll}</i>` : h`<i class="ok">gezählt</i>`}</span>` : h`<span class="menge leer2">Noch nicht gezählt</span>`}</button>`;
}
function gefiltert() {
  const q = normal(ansicht.suche);
  return aktive().filter(a => (ansicht.gruppe === 'alle' || a.gr === ansicht.gruppe) && (!ansicht.offen || !zahl(lauf, a.id)) && (!q || normal(a.n).includes(q)));
}
function maleKarten() {
  const l = gefiltert(), s = stand();
  $('#karten').innerHTML = teil(l.length ? nachGruppe(l).map(([g, x]) => h`<h2>${GRUPPEN[g]}</h2><div class="gitter">${x.map(karte)}</div>`)
    : h`<p class="leer">${ansicht.suche ? 'Nichts gefunden.' : ansicht.offen ? 'Hier ist alles gezählt.' : 'Hier ist noch kein Artikel.'}</p>`);
  $('#fort').textContent = `${s.da} von ${s.alle} gezählt`; $('#fortbalken').style.width = s.da / s.alle * 100 + '%';
}
function maleChips() {
  const da = nachGruppe(aktive());
  $('#chips').innerHTML = teil([h`<button data-a="gruppe" data-w="alle" class="${ansicht.gruppe === 'alle' ? 'an' : ''}">Alle</button>`,
    h`<button data-a="offen" class="${ansicht.offen ? 'an' : ''}" aria-pressed="${ansicht.offen}">Nur offene</button>`,
    ...da.map(([g, l]) => h`<button data-a="gruppe" data-w="${g}" class="${ansicht.gruppe === g ? 'an' : ''}">${GRUPPEN[g]} ${l.filter(a => zahl(lauf, a.id)).length}/${l.length}</button>`)]);
}
function zaehlen(nachOben) {
  const y = nachOben ? 0 : scrollY;
  zeige(h`${testband()}<div class="leiste"><div class="leiste1"><button data-a="zurueck">Pause</button><div class="stand"><b id="fort"></b><div class="spur"><i id="fortbalken"></i></div></div><button class="gold" data-a="abschluss">Übersicht</button></div>
    <div class="leiste2"><input type="search" data-i="suche" placeholder="Artikel suchen" aria-label="Artikel suchen" value="${ansicht.suche}" autocomplete="off"><button data-a="neuerArtikel">+ Artikel</button></div><div class="chips" id="chips"></div></div><section id="karten"></section>`,
  { zurueck: () => { start(); toast('Pause. Alles ist gespeichert.'); }, abschluss: uebersicht, neuerArtikel: () => artikelForm(null, () => zaehlen()),
    suche: el => { ansicht.suche = el.value; maleKarten(); }, gruppe: el => { ansicht.gruppe = el.dataset.w; maleChips(); maleKarten(); }, offen: () => { ansicht.offen = !ansicht.offen; maleChips(); maleKarten(); },
    art: el => zaehlFenster(el.dataset.w) }, 'zaehlen');
  maleChips(); maleKarten(); scrollTo(0, y);
}
function zaehlFenster(id, vorgabe) {
  const a = aktive().find(x => x.id === id); if (!a) return;
  const alt = zahl(lauf, id); let menge = vorgabe !== undefined ? vorgabe : alt ? alt.menge : null, tippt = false;
  const naechster = () => { const l = gefiltert().length > 1 ? gefiltert() : aktive(), i = l.findIndex(x => x.id === id); return [...l.slice(i + 1), ...l.slice(0, Math.max(i, 0))].find(x => x.id !== id && !zahl(lauf, x.id)); };
  const d = dialog(h`<div class="zf"><div class="zfinfo"><span class="bild">${bildVon(a)}</span><h2>${a.n}</h2><p class="klein">${a.soll != null ? `Soll: ${a.soll}` : 'Kein Soll hinterlegt'}${alt ? ` · gezählt um ${uhr(alt.at)} Uhr` : ''}</p>${alt ? h`<button class="link" data-a="leeren">Doch nicht gezählt</button>` : ''}</div>
    <div class="zfzahl"><div class="gross3"><button data-a="minus" data-schnell="1" aria-label="Eins weniger">−</button><output id="wert" aria-live="polite"></output><button data-a="plus" data-schnell="1" aria-label="Eins mehr">+</button></div>
    <div class="tasten">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => h`<button data-a="ziffer" data-schnell="1" data-w="${n}">${n}</button>`)}<button data-a="weg" data-schnell="1" class="text">Löschen</button><button data-a="ziffer" data-schnell="1" data-w="0">0</button><button data-a="keins" data-schnell="1" class="text">Keins da</button></div></div>
    <div class="knoepfe"><button data-a="zu">Schließen</button><button data-a="ok" class="speichern">Speichern</button><button class="gold gross speichern" data-a="weiter">Speichern &amp; nächster</button></div></div>`, {
    plus: () => setze((menge ?? 0) + 1), minus: () => setze(Math.max(0, (menge ?? 1) - 1)), keins: () => setze(0), weg: () => setze(null),
    ziffer: el => { const n = +el.dataset.w; const neu = tippt && menge != null ? menge * 10 + n : n; if (neu > MAX) { toast('Mehr als 9999 geht nicht.', true); return false; } const r = setze(neu); tippt = true; return r; },
    zu: () => merkeEntwurf(null),
    leeren: async () => { const z = { ...lauf.zaehlungen }; delete z[id]; await speichereLauf({ ...lauf, zaehlungen: z }); nach(); },
    ok: async () => { await sichere(); nach(); },
    weiter: async () => { await sichere(); nach(); const n = naechster(); if (n) { zaehlFenster(n.id); return false; } toast('Alles gezählt. Jetzt auf „Übersicht“ tippen.'); } }, 'zaehl');
  function setze(n) {
    menge = n == null ? null : Math.min(MAX, n); tippt = false; male();
    merkeEntwurf({ id, menge }).catch(x => toast('Speichern klappt gerade nicht: ' + x.message, true)); return false;      // auch halb Getipptes übersteht ein Neuladen
  }
  function male() { $('#wert', d).textContent = menge ?? '–'; $('#wert', d).className = menge == null ? 'leer' : ''; $$('.speichern', d).forEach(b => b.disabled = menge == null); $('[data-a=minus]', d).disabled = !menge; }
  // Gleiche Menge behält ihre Uhrzeit, eine neue Menge bekommt die neue: danach richtet sich am PC, welche Verkäufe noch abgehen
  const sichere = () => speichereLauf({ ...lauf, zaehlungen: { ...lauf.zaehlungen, [id]: alt && alt.menge === menge ? alt : { menge, at: jetzt() } } });
  const nach = () => { maleChips(); maleKarten(); };
  male();
}

/* ---------- Übersicht und Abschluss ---------- */
const tabelle = (artikel, inv) => nachGruppe(artikel).map(([g, l]) => h`<h2>${GRUPPEN[g]}</h2><table class="uebersicht"><thead><tr><th>Artikel</th><th>Gezählt</th><th>Soll</th><th></th></tr></thead><tbody>${l.map(a => { const z = zahl(inv, a.id);
  return h`<tr class="${z ? '' : 'nicht'}"><td>${a.n}</td><td>${z ? h`<b>${z.menge}</b>` : '–'}</td><td>${a.soll ?? '–'}</td><td>${!z ? h`<i class="marke grau">nicht gezählt</i>` : unterSoll(a, z) ? h`<i class="marke gelb">unter Soll</i>` : ''}</td></tr>`; })}</tbody></table>`);
const kacheln = (artikel, inv) => { const da = artikel.filter(a => zahl(inv, a.id)), n = da.filter(a => unterSoll(a, zahl(inv, a.id))).length;
  return h`<div class="kacheln drei3"><div><b>${da.length} von ${artikel.length}</b><span>gezählt</span></div><div><b>${da.reduce((s, a) => s + zahl(inv, a.id).menge, 0)}</b><span>Stück insgesamt</span></div><div><b>${n}</b><span>unter Soll</span></div></div>`; };
function uebersicht() {
  const l = aktive(), offen = l.filter(a => !zahl(lauf, a.id));
  zeige(h`${kopf(h`<button data-a="zurueck">Weiterzählen</button>`)}<section class="blatt weit"><h1>Übersicht</h1>${kacheln(l, lauf)}
    ${offen.length ? h`<div class="hinweis"><b>${offen.length} ${offen.length === 1 ? 'Artikel ist' : 'Artikel sind'} noch nicht gezählt.</b> Das ist etwas anderes als 0: Nicht Gezähltes bleibt im Dashboard, wie es ist. <button class="link" data-a="offene">Offene zeigen</button></div>` : ''}
    ${tabelle(l, lauf)}
    <label class="feld kurz abstand"><span>Dein Kürzel (freiwillig)</span><input id="kuerzel" maxlength="4" autocomplete="off" value="${lauf.kuerzel}"></label>
    <div class="fuss"><button class="gefahr" data-a="verwerfen">Zählung verwerfen</button><button class="gold gross" data-a="fertig">Inventur abschließen</button></div></section>`, {
    zurueck: () => zaehlen(true), offene: () => { ansicht = { gruppe: 'alle', offen: true, suche: '' }; zaehlen(true); },
    verwerfen: async () => { if (!await frage('Zählung verwerfen?', 'Alle Mengen dieser Inventur werden gelöscht. Das lässt sich nicht zurückholen.', 'Ja, löschen', 'Behalten', true)) return;
      const id = lauf.id; await D.schreibe(s => { s.inventuren.delete(id); s.meta.delete('entwurf'); }); inventuren = inventuren.filter(i => i.id !== id); lauf = entwurf = null; start(); },
    fertig: async () => {
      const kuerzel = $('#kuerzel').value.trim().toUpperCase();
      if (offen.length === l.length) return toast('Noch nichts gezählt.', true);
      if (offen.length && !await frage('Trotzdem abschließen?', `${offen.length} von ${l.length} Artikeln sind nicht gezählt. Sie werden als „nicht gezählt“ vermerkt, nicht als 0.`, 'Ja, abschließen', 'Weiterzählen')) return zaehlen(true);
      const fertig = { ...lauf, kuerzel, ende: jetzt(), ausgegeben: null, artikel: l.map(({ id, n, gr, soll, eigen }) => ({ id, n, gr, soll: soll ?? null, eigen: !!eigen })) };
      await speichereLauf(fertig); ansehen(fertig.id); ausgeben(fertig);
    } });
  scrollTo(0, 0);
}
function ansehen(id) {
  const i = inventuren.find(x => x.id === id);
  zeige(h`${testband()}${kopf(h`<button data-a="zurueck">Zur Startseite</button>`)}<section class="blatt weit"><h1>Inventur vom ${datum(i.ende)}</h1><p>Abgeschlossen um ${uhr(i.ende)} Uhr${i.kuerzel ? ` von ${i.kuerzel}` : ''}. Begonnen am ${zeitpunkt(i.start)}.</p>
    <div class="paar"><button class="gold" data-a="datei">Datei für den PC</button><button data-a="oeffnen">Nochmal öffnen und korrigieren</button></div>
    ${kacheln(i.artikel, i)}${tabelle(i.artikel, i)}<div class="fuss"><button class="gefahr" data-a="loeschen">Diese Inventur löschen</button></div></section>`, {
    zurueck: start, datei: () => ausgeben(i),
    oeffnen: async () => { if (lauf) return toast('Es läuft schon eine Inventur. Erst die abschließen.', true);
      if (!await frage('Wieder öffnen?', 'Du kannst Mengen ändern und danach neu abschließen. Dann bitte auch die neue Datei hochladen.', 'Öffnen')) return;
      const { artikel, ausgegeben, ...rest } = i; await speichereLauf({ ...rest, ende: null }); ansicht = { gruppe: 'alle', offen: false, suche: '' }; zaehlen(true); },
    loeschen: async () => { if (!await frage('Inventur löschen?', 'Sie verschwindet nur von diesem Tablet. Was schon im Dashboard steht, bleibt.', 'Ja, löschen', 'Behalten', true)) return;
      await D.schreibe(s => s.inventuren.delete(id)); inventuren = inventuren.filter(x => x.id !== id); start(); } });
  scrollTo(0, 0);
}
function datei(i) {
  const positionen = i.artikel.map(a => ({ id: a.id, n: a.n, gr: GRUPPEN[a.gr], eigen: a.eigen, soll: a.soll, menge: zahl(i, a.id)?.menge ?? null, at: zahl(i, a.id)?.at ?? null }));
  const da = positionen.filter(p => p.menge != null), d = new Date(i.ende);
  const inhalt = { typ: 'sonnencenter-inventur', v: 1, fassung: FASSUNG, test: TEST, id: i.id, start: i.start, ende: i.ende, kuerzel: i.kuerzel, positionen, pruef: { artikel: positionen.length, gezaehlt: da.length, stueck: da.reduce((s, p) => s + p.menge, 0) } };
  return new File([JSON.stringify(inhalt, null, 1)], `Inventur_${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}_${zwei(d.getHours())}${zwei(d.getMinutes())}${zwei(d.getSeconds())}${TEST ? '_TEST' : ''}.txt`, { type: 'text/plain' });
}
// Kein „Teilen“: das meldete am Studio-Tablet Erfolg, die Datei kam aber nie an (29.12.2026). Downloads sind nachprüfbar.
function ausgeben(i) {
  const f = datei(i);
  dialog(h`<h2>Zählung an den PC geben</h2><ol class="schritte2"><li><b>Hier</b> auf „${ANDROID ? 'In Downloads ablegen' : 'Datei speichern'}“ tippen.</li><li><b>Drive-App</b> öffnen, unten rechts <b>+</b>, dann <b>Hochladen</b>.</li><li>In <b>Downloads</b> die Datei <b class="umbruch">${f.name}</b> wählen. Sie muss in „Meine Ablage“ landen.</li><li>Claude am PC schreiben: <b>„Inventur einlesen“</b>.</li></ol>
    <div class="knoepfe"><button data-a="zu">Später</button><button class="gold gross" data-a="raus">${ANDROID ? 'In Downloads ablegen' : 'Datei speichern'}</button></div>`, {
    raus: async () => { const u = URL.createObjectURL(f), l = document.createElement('a'); l.href = u; l.download = f.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 60e3);
      const neu = { ...i, ausgegeben: jetzt() }; await D.schreibe(s => s.inventuren.put(neu)); inventuren = inventuren.map(x => x.id === neu.id ? neu : x); toast('Datei erstellt. Jetzt in der Drive-App hochladen.'); ansehen(neu.id); } }, 'breit');
}

/* ---------- Eigene Artikel ---------- */
function artikelListe(zurueck) {
  const l = eigene.filter(a => !a.weg);
  zeige(h`${kopf(h`<button data-a="zurueck">Zurück</button>`)}<section class="blatt"><div class="zeile"><h1>Eigene Artikel</h1><button class="gold" data-a="neu">+ Neuer Artikel</button></div>
    <p>Zum Beispiel Verbrauchsmaterial oder Material für Nägel und Fußpflege. Diese Artikel stehen später im Inventur-Bericht. Den Bestand im Dashboard ändern nur die ${PRODUKTE.length} festen Produkte.</p>
    ${l.length ? nachGruppe(l).map(([g, x]) => h`<h2>${GRUPPEN[g]}</h2><div class="reihen">${x.map(a => h`<button class="reihe zwei2" data-a="aendern" data-w="${a.id}"><b>${a.n}</b><span>${a.soll != null ? `Soll ${a.soll}` : 'ohne Soll'}</span></button>`)}</div>`) : h`<p class="leer">Noch keine eigenen Artikel.</p>`}</section>`,
  { zurueck, neu: () => artikelForm(null, () => artikelListe(zurueck)), aendern: el => artikelForm(eigene.find(a => a.id === el.dataset.w), () => artikelListe(zurueck)) });
  scrollTo(0, 0);
}
function artikelForm(a, danach) {
  let gr = a?.gr || (['alle', 'tuben', 'tuetchen', 'drinks', 'ampullen'].includes(ansicht.gruppe) ? 'verbrauch' : ansicht.gruppe);
  const d = dialog(h`<h2>${a ? 'Artikel ändern' : 'Neuer Artikel'}</h2><label class="feld"><span>Name</span><input id="an" maxlength="60" autocomplete="off" value="${a?.n || ''}"></label>
    <div class="feld"><span>Gruppe</span><div class="chips">${reihenfolge.map(g => h`<button data-a="gr" data-schnell="1" data-w="${g}" class="${g === gr ? 'an' : ''}">${GRUPPEN[g]}</button>`)}</div></div>
    <label class="feld kurz"><span>Soll (freiwillig): so viele sollen immer da sein</span><input id="as" inputmode="numeric" maxlength="4" autocomplete="off" value="${a?.soll ?? ''}"></label><p class="fehler" id="af"></p>
    <div class="knoepfe">${a ? h`<button class="gefahr" data-a="weg">Entfernen</button>` : ''}<button data-a="zu">Abbrechen</button><button class="gold" data-a="ok">Speichern</button></div>`, {
    gr: el => { gr = el.dataset.w; $$('[data-a=gr]', d).forEach(b => b.classList.toggle('an', b.dataset.w === gr)); return false; },
    weg: async () => { if (!await frage('Artikel entfernen?', `„${a.n}“ taucht in neuen Inventuren nicht mehr auf. Frühere Inventuren bleiben, wie sie sind.`, 'Entfernen', 'Behalten', true)) return; await ablegen({ ...a, weg: true }); danach(); },
    ok: async () => {
      const n = $('#an', d).value.trim().replace(/\s+/g, ' '), s = $('#as', d).value.trim(), fehler = t => { $('#af', d).textContent = t; return false; };
      if (!n) return fehler('Bitte einen Namen eintragen.');
      if ([...PRODUKTE, ...eigene.filter(x => !x.weg)].some(x => x.id !== a?.id && normal(x.n) === normal(n))) return fehler('Diesen Artikel gibt es schon.');
      if (s && !/^\d{1,4}$/.test(s)) return fehler('Soll bitte als ganze Zahl.');
      await ablegen({ id: a?.id || 'eigen-' + crypto.randomUUID(), n, gr, soll: s ? +s : null, eigen: true }); d.close(); d.remove(); danach(); toast('Artikel gespeichert.');
    } }, 'breit');
  async function ablegen(x) { await D.schreibe(s => s.artikel.put(x)); eigene = [...eigene.filter(y => y.id !== x.id), x].sort((p, q) => p.n.localeCompare(q.n, 'de')); }
}

/* ---------- Los ---------- */
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installieren = e; if ($('.start')) start(); });
async function los() {
  await D.oeffneDb(); navigator.storage?.persist?.();
  [eigene, inventuren, entwurf] = [await D.alle('artikel'), await D.alle('inventuren'), await D.meta('entwurf')];
  eigene.sort((p, q) => p.n.localeCompare(q.n, 'de')); inventuren.sort((a, b) => b.start.localeCompare(a.start)); lauf = inventuren.find(i => !i.ende) || null;
  $('#vorhang')?.remove();
  if (lauf && entwurf) { zaehlen(true); zaehlFenster(entwurf.id, entwurf.menge); } else start();        // mitten im Zählen unterbrochen: genau dort weiter
  offlineDienst().catch(x => console.warn('Offline-Dienst:', x));
}
async function offlineDienst() {
  if (!('serviceWorker' in navigator)) return;
  const r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }), hatte = !!navigator.serviceWorker.controller;
  const da = w => { neueFassung = w; if ($('.start')) start(); };
  const melde = w => w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) da(w); });
  if (r.waiting && navigator.serviceWorker.controller) da(r.waiting); melde(r.installing); r.addEventListener('updatefound', () => melde(r.installing));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatte) location.reload(); });
}
los().catch(x => { console.error(x); $('#vorhang')?.remove(); zeige(h`<div class="start"><h1>Die App startet nicht</h1><p class="lead">Bitte schließ sie ganz und öffne sie neu. Die App nicht deinstallieren, sonst sind die Zählungen weg.</p><p class="klein">${x.message}</p></div>`, {}, 'mitte'); });
