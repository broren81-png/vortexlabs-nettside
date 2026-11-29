// Tester språkversjonene (NO/EN/DE): ruter, oversettelsesdekning, kampanje, priser, kontaktskjema,
// hreflang/canonical, sitemap og språkforslaget i assets/app.js. Kjør `node build.mjs` først.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { RUTER, EGNE } from '../src/i18n/ruter.mjs';
import en from '../src/i18n/en/tekst.mjs';
import de from '../src/i18n/de/tekst.mjs';

const SPRAK = ['en', 'de'];
const T = { en, de };
const priser = JSON.parse(readFileSync('config/priser.json', 'utf8'));
const salg = JSON.parse(readFileSync('config/salg.json', 'utf8'));
const fil = (sti) => join('docs', sti.replace(/^\//, ''), 'index.html');
const les = (sti) => readFileSync(fil(sti), 'utf8');
const sider = (rot) => readdirSync(rot).flatMap((f) => {
  const p = join(rot, f);
  return statSync(p).isDirectory() ? sider(p) : f === 'index.html' ? [p] : [];
});
const tilSti = (p) => '/' + p.replace(/\\/g, '/').replace(/^docs\//, '').replace(/\/?index\.html$/, '');
const alleSider = () => ['', ...Object.keys(RUTER).filter((id) => id !== '/')];

test('hver rute har en bygd side, og hver oversatt side har en rute', () => {
  for (const [id, r] of Object.entries(RUTER)) {
    assert.ok(existsSync(fil(id)), `norsk side mangler: ${id}`);
    for (const s of SPRAK) assert.ok(existsSync(fil(r[s])), `${s}-side mangler: ${r[s]}`);
  }
  for (const s of SPRAK) {
    const kjente = new Set([...Object.values(RUTER), ...Object.values(EGNE)].map((r) => r[s]).filter(Boolean));
    // App Challenge-sidene lages av src/challenge/sider.mjs, ikke av ruter.mjs.
    for (const p of sider(join('docs', s))) if (!tilSti(p).startsWith(`/${s}/app-challenge`)) assert.ok(kjente.has(tilSti(p)), `side uten rute: ${tilSti(p)}`);
  }
});

test('engelsk og tysk tekstfil har samme struktur', () => {
  const sjekk = (a, b, sti) => {
    assert.equal(typeof a, typeof b, `ulik type: ${sti}`);
    if (Array.isArray(a)) { assert.equal(a.length, b.length, `ulik lengde: ${sti}`); a.forEach((x, i) => sjekk(x, b[i], `${sti}[${i}]`)); return; }
    if (a && typeof a === 'object') {
      assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), `ulike nøkler: ${sti}`);
      for (const k of Object.keys(a)) sjekk(a[k], b[k], `${sti}.${k}`);
    }
  };
  sjekk(en, de, 'T');
});

test('alle pakker, tillegg, salgskategorier, kjøpsmodeller og prosjekter er oversatt', () => {
  for (const s of SPRAK) {
    for (const p of priser.pakker) assert.ok(T[s].pakker[p.id]?.navn, `${s}: pakke ${p.id}`);
    for (const t of priser.tillegg) assert.ok(T[s].tillegg[t.id], `${s}: tillegg ${t.id}`);
    for (const k of Object.keys(salg.kategorier)) assert.ok(T[s].salg.kategorier[k]?.navn, `${s}: kategori ${k}`);
    for (const k of Object.keys(salg.kjopsmodeller)) assert.ok(T[s].salg.kjopsmodeller[k]?.navn, `${s}: kjøpsmodell ${k}`);
    for (const id of ['hentbilen', 'kalorivenn', 'dagsbudsjett', 'northcast', 'sjaforsiden']) assert.ok(T[s].prosjekter[id], `${s}: prosjekt ${id}`);
  }
});

test('tjenester, bransjer og artikler finnes på alle språk med samme sider', () => {
  const ctx = { g: { nettside: 1, webapp: 1, mobilapp: 1 }, pk: new Proxy({}, { get: () => ({ navn: 'X', pris: 1 }) }), v: { nettside: { pris: 1 }, app: [{ pris: 1 }, { pris: 1 }, { pris: 1 }] }, n: () => '1', t: () => '1', tp: () => 1, a: (h, x) => x, priser };
  for (const [nokkel, antall] of [['tjenester', 9], ['bransjer', 11], ['artikler', 12]]) {
    const ider = SPRAK.map((s) => T[s][nokkel](ctx).map((d) => d.id).sort());
    assert.equal(ider[0].length, antall, nokkel);
    assert.deepEqual(ider[0], ider[1], `${nokkel}: ulike sider i en og de`);
  }
});

test('åpningskampanjen er lik på alle språk', () => {
  const sjekk = (sti) => {
    const h = les(sti);
    return { nedtelling: [...h.matchAll(/data-nedtelling="([^"]+)"/g)].map((m) => m[1]).sort(), slutt: [...h.matchAll(/data-kampanje-slutt="([^"]+)"/g)].map((m) => m[1]).sort(), maal: (h.match(/data-maal="kampanje"/g) || []).length };
  };
  for (const id of ['/kjop-app', '/prosjekter/kalorivenn', '/prosjekter/northcast']) {
    const nb = sjekk(id);
    assert.ok(nb.nedtelling.length > 0, `nedtelling mangler: ${id}`);
    for (const p of salg.produkter.filter((x) => x.kampanje)) assert.ok(nb.slutt.includes(p.kampanje.slutt) || id !== '/kjop-app', `sluttdato for ${p.id}`);
    for (const s of SPRAK) {
      const x = sjekk(RUTER[id][s]);
      assert.deepEqual(x.nedtelling, nb.nedtelling, `${s} ${id}: nedtelling`);
      assert.deepEqual(x.slutt, nb.slutt, `${s} ${id}: sluttdato`);
      assert.equal(x.maal, nb.maal, `${s} ${id}: kampanjemåling`);
    }
  }
  // Kampanjebeløpet fra config står på alle språk (som data-nok, grunnlaget for valutavisning)
  for (const p of salg.produkter.filter((x) => x.kampanje)) {
    for (const s of SPRAK) assert.match(les(RUTER['/kjop-app'][s]), new RegExp(`data-nok="${p.kampanje.belop}"`), `${s}: ${p.id} kampanjebeløp`);
  }
});

test('priskalkulatoren bruker samme beløp som config på alle språk', () => {
  const data = (sti) => JSON.parse(les(sti).match(/<script type="application\/json" id="prisdata">([\s\S]*?)<\/script>/)[1]);
  const tall = (p) => ({ mva: p.mva, grunntyper: p.grunntyper.map((g) => [g.id, g.pris]), pakker: p.pakker.map((x) => [x.id, x.pris]), tillegg: p.tillegg.map((x) => [x.id, x.pris]), vedlikehold: JSON.stringify(p.vedlikehold) });
  for (const s of SPRAK) assert.deepEqual(tall(data(RUTER['/priser'][s])), tall(priser), s);
});

test('kontaktskjemaet har samme valg, landfelt og skjult språkfelt', () => {
  const valg = (h) => [...h.match(/<select id="tjeneste"[\s\S]*?<\/select>/)[0].matchAll(/value="([^"]*)"/g)].map((m) => m[1]);
  const nb = valg(les('/kontakt'));
  for (const s of SPRAK) {
    const h = les(RUTER['/kontakt'][s]);
    assert.deepEqual(valg(h), nb, `${s}: tjenestevalg`);
    assert.match(h, /name="land"/, `${s}: landfelt`);
    assert.match(h, new RegExp(`<input type="hidden" name="sprak" value="${s}">`), `${s}: språkfelt`);
    assert.match(h, new RegExp(`<html lang="${s}"`), `${s}: lang`);
  }
});

test('hreflang, x-default og canonical er gjensidige', () => {
  const URL = 'https://vortexlabs.no';
  for (const id of alleSider()) {
    const nbId = id || '/';
    const stier = { nb: nbId, en: RUTER[nbId].en, de: RUTER[nbId].de };
    for (const [s, sti] of Object.entries(stier)) {
      const h = les(sti);
      const kanon = h.match(/<link rel="canonical" href="([^"]+)"/)[1];
      assert.equal(kanon.replace(/\/$/, ''), (URL + sti).replace(/\/$/, ''), `canonical ${sti}`);
      for (const [s2, sti2] of Object.entries(stier)) {
        const hl = s2 === 'nb' ? 'nb' : s2;
        const m = h.match(new RegExp(`<link rel="alternate" hreflang="${hl}" href="([^"]+)"`));
        assert.ok(m, `${sti}: hreflang ${hl} mangler`);
        assert.equal(m[1].replace(/\/$/, ''), (URL + sti2).replace(/\/$/, ''), `${sti}: hreflang ${hl}`);
      }
      const xd = h.match(/<link rel="alternate" hreflang="x-default" href="([^"]+)"/);
      assert.ok(xd, `${sti}: x-default mangler`);
      assert.equal(xd[1].replace(/\/$/, ''), (URL + nbId).replace(/\/$/, ''), `${sti}: x-default peker til norsk`);
    }
  }
});

test('sitemap har alle språkversjoner med xhtml-lenker', () => {
  const sm = readFileSync('docs/sitemap.xml', 'utf8');
  assert.match(sm, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
  for (const r of Object.values(RUTER)) {
    for (const s of SPRAK) {
      assert.ok(sm.includes(`<loc>https://vortexlabs.no${r[s]}/</loc>`) || sm.includes(`<loc>https://vortexlabs.no${r[s]}</loc>`), `sitemap mangler ${r[s]}`);
      assert.ok(sm.includes(`hreflang="${s}" href="https://vortexlabs.no${r[s]}`), `sitemap mangler xhtml for ${r[s]}`);
    }
  }
});

test('artikler har Article-data med riktig språk', () => {
  for (const s of SPRAK) {
    for (const id of Object.keys(RUTER).filter((x) => x.startsWith('/artikler/'))) {
      const h = les(RUTER[id][s]);
      const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
      const art = ld.find((o) => o['@type'] === 'Article');
      assert.ok(art, `${s} ${id}: Article mangler`);
      assert.equal(art.inLanguage, s);
      assert.equal(art.mainEntityOfPage, `https://vortexlabs.no${RUTER[id][s]}/`);
    }
  }
});

// Kjører språkforslaget fra assets/app.js i en enkel falsk DOM.
function sprakforslag({ lang, nettleser, lagret = {}, alternativer = ['nb', 'en', 'de'] }) {
  const kilde = readFileSync('assets/app.js', 'utf8');
  const txt = kilde.match(/var TXT = (\{[\s\S]*?\n  \});/)[1];
  const blokk = kilde.slice(kilde.indexOf('/* Språkvelger'), kilde.indexOf('/* Veiledende priser'));
  const satt = [];
  const lager = { ...lagret };
  const lagElement = (tag) => {
    const el = { tag, attr: {}, barn: [], className: '', innerHTML: '', textContent: '', lyttere: {},
      setAttribute(k, v) { this.attr[k] = v; }, getAttribute(k) { return this.attr[k]; },
      addEventListener(t, f) { this.lyttere[t] = f; }, remove() { this.fjernet = true; } };
    return el;
  };
  const delElementer = { span: lagElement('span'), a: lagElement('a'), button: lagElement('button') };
  const sprakLenker = alternativer.map((s) => { const a = lagElement('a'); a.attr['data-sprak'] = s; a.attr.href = `/${s}/side/`; return a; });
  const topp = { parentNode: { insertBefore: (el) => satt.push(el) }, nextSibling: null };
  const document = {
    documentElement: { lang },
    createElement: (t) => { const el = lagElement(t); el.querySelector = (s) => delElementer[s]; return el; },
    querySelector: (s) => {
      let m = s.match(/^\.sprakvelger a\[data-sprak="(\w+)"\]$/); if (m) return sprakLenker.find((a) => a.attr['data-sprak'] === m[1]) || null;
      m = s.match(/^link\[rel="alternate"\]\[hreflang="(\w+)"\]$/); if (m) return alternativer.includes(m[1]) ? {} : null;
      if (s === '.topp') return topp;
      return null;
    },
    querySelectorAll: (s) => (s === '.sprakvelger a[data-sprak]' ? sprakLenker : []),
  };
  let videresendt = false;
  const location = { search: '', set href(v) { videresendt = true; }, assign() { videresendt = true; }, replace() { videresendt = true; } };
  const kode = `var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var LANG = document.documentElement.lang; var TXT = ${txt};
    var lagre = function (k, v) { localStorage.setItem(k, v); }; var hent = function (k) { return localStorage.getItem(k); };
    ${blokk}`;
  runInNewContext(kode, { document, location, navigator: { languages: [nettleser], language: nettleser },
    localStorage: { getItem: (k) => lager[k] ?? null, setItem: (k, v) => { lager[k] = String(v); } } });
  return { boks: satt[0], deler: delElementer, lager, videresendt, sprakLenker };
}

test('språkforslag vises på riktig språk og videresender aldri', () => {
  const r = sprakforslag({ lang: 'nb', nettleser: 'de-DE' });
  assert.ok(r.boks, 'forslag vises');
  assert.equal(r.boks.attr.lang, 'de');
  assert.match(r.deler.span.textContent, /Deutsch/);
  assert.equal(r.deler.a.href, '/de/side/');
  assert.equal(r.videresendt, false);
  // Klikk på lukk huskes lokalt
  r.deler.button.lyttere.click();
  assert.equal(r.lager['vl-sprakforslag'], '1');
});

test('språkforslag vises ikke når språket er valgt, likt sidens språk eller siden mangler', () => {
  assert.equal(sprakforslag({ lang: 'nb', nettleser: 'en-GB', lagret: { 'vl-sprak': 'nb' } }).boks, undefined);
  assert.equal(sprakforslag({ lang: 'nb', nettleser: 'en-GB', lagret: { 'vl-sprakforslag': '1' } }).boks, undefined);
  assert.equal(sprakforslag({ lang: 'en', nettleser: 'en-US' }).boks, undefined);
  assert.equal(sprakforslag({ lang: 'en', nettleser: 'nn-NO' }).boks?.attr.lang, 'nb');
  assert.equal(sprakforslag({ lang: 'nb', nettleser: 'fr-FR' }).boks, undefined);
  assert.equal(sprakforslag({ lang: 'nb', nettleser: 'de-DE', alternativer: ['nb', 'en'] }).boks, undefined);
});

test('valg i språkvelgeren huskes lokalt', () => {
  const r = sprakforslag({ lang: 'nb', nettleser: 'nb-NO' });
  r.sprakLenker.find((a) => a.attr['data-sprak'] === 'en').lyttere.click();
  assert.equal(r.lager['vl-sprak'], 'en');
});

test('kontaktskjemaet viser feil på sidens språk og sender språk med generate_lead', () => {
  const kilde = readFileSync('assets/app.js', 'utf8');
  const TXT = runInNewContext(`(${kilde.match(/var TXT = (\{[\s\S]*?\n  \});/)[1]})`, { Math, Intl });
  assert.match(TXT.en.feil.epost, /valid email/);
  assert.match(TXT.de.feil.epost, /gültige E-Mail/);
  assert.deepEqual(Object.keys(TXT.en.feil).sort(), Object.keys(TXT.nb.feil).sort());
  assert.deepEqual(Object.keys(TXT.de.feil).sort(), Object.keys(TXT.nb.feil).sort());
  assert.deepEqual(Object.keys(TXT.en).sort(), Object.keys(TXT.de).sort(), 'samme tekstnøkler i en og de');
  const lead = kilde.split('\n').find((l) => l.includes("vlStatistikk('generate_lead'"));
  assert.ok(lead && /LANG === 'nb' \?/.test(lead) && /sprak: LANG \}\);\s*$/.test(lead), 'generate_lead sender språk på EN/DE og er uendret på norsk');
  assert.match(kilde, /maal\('bruk_priskalkulator', \{ sprak: LANG \}\)/);
});

test('lange tyske ord i overskrifter får myk orddeling, uten å røre tagger', async () => {
  const { orddelOverskrifter } = await import('../src/i18n/orddeling.mjs');
  assert.equal(orddelOverskrifter('<h1 class="Suchmaschinenoptimierung">Suchmaschinenoptimierung <em>für Unternehmenswebseiten</em></h1><p>Suchmaschinenoptimierung</p>'),
    '<h1 class="Suchmaschinenoptimierung">Suchmaschinen&shy;optimierung <em>für Unternehmens&shy;webseiten</em></h1><p>Suchmaschinenoptimierung</p>');
  assert.equal(orddelOverskrifter('<h2>Kurze Wörter</h2>'), '<h2>Kurze Wörter</h2>');
  assert.match(les('/de/leistungen/suchmaschinenoptimierung'), /<h1>Suchmaschinen&shy;optimierung/);
  assert.doesNotMatch(les('/'), /&shy;optimierung/);
});

test('tysk Impressum har pliktopplysningene og lenkes fra tysk bunntekst', () => {
  const h = les('/de/impressum');
  for (const x of ['Martinsen Drift og Utvikling', 'Glenn Raymond Martinsen', 'Bilittvegen 44', '2848 Skreia', 'Norwegen', '935 046 734', 'NO 935 046 734 MVA', 'mailto:', '§ 5 Digitale-Dienste-Gesetz', 'Einzelunternehmen', 'nicht bereit und nicht verpflichtet']) assert.ok(h.includes(x), x);
  assert.match(h, /<html lang="de"/);
  assert.doesNotMatch(h, /<link rel="alternate" hreflang=/, 'ingen hreflang til sider som ikke finnes');
  assert.match(h, /<a href="\/en\/" hreflang="en"/, 'språkvelgeren peker til engelsk forside');
  assert.match(les('/de'), /<a href="\/de\/impressum\/">Impressum<\/a>/);
  assert.doesNotMatch(les('/en'), /impressum/);
  assert.doesNotMatch(les('/'), /impressum/);
  assert.ok(readFileSync('docs/sitemap.xml', 'utf8').includes('https://vortexlabs.no/de/impressum/'));
});

test('kvalitetssjekken (sjekk.mjs) går uten feil', () => {
  const r = spawnSync(process.execPath, ['sjekk.mjs'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Ingen feil/);
});
