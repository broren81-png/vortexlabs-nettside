// Kvalitetssjekk av den bygde nettsiden i docs/. Kjør etter `node build.mjs`: `node sjekk.mjs`
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const UT = 'docs', DOMENE = 'https://vortexlabs.no';
const feil = [], advarsler = [];
const filer = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? filer(p) : [p]; });
const html = filer(UT).filter((f) => f.endsWith('.html'));
const finnes = (sti) => {
  const ren = decodeURI(sti.split(/[?#]/)[0]);
  const p = join(UT, ren);
  return existsSync(p) && statSync(p).isFile() || existsSync(join(p, 'index.html'));
};

const titler = new Map(), beskrivelser = new Map(), kanoniske = new Set();
for (const f of html) {
  const s = readFileSync(f, 'utf8');
  const navn = '/' + relative(UT, f).replace(/\\/g, '/');
  const forventet = DOMENE + navn.replace(/index\.html$/, '');
  const er404 = navn === '/404.html';

  const h1 = (s.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) feil.push(`${navn}: ${h1} h1 (skal være 1)`);
  const tittel = (s.match(/<title>([^<]*)<\/title>/) || [])[1];
  if (!tittel) feil.push(`${navn}: mangler <title>`);
  else { if (titler.has(tittel)) feil.push(`${navn}: samme tittel som ${titler.get(tittel)}`); titler.set(tittel, navn); if (tittel.length > 75) advarsler.push(`${navn}: tittelen er ${tittel.length} tegn`); }
  const besk = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  if (!besk) feil.push(`${navn}: mangler metabeskrivelse`);
  else { if (beskrivelser.has(besk)) feil.push(`${navn}: samme beskrivelse som ${beskrivelser.get(besk)}`); beskrivelser.set(besk, navn); if (besk.length > 170) advarsler.push(`${navn}: beskrivelsen er ${besk.length} tegn`); }

  const kan = (s.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  if (er404) { if (!/name="robots" content="noindex"/.test(s)) feil.push('404: mangler noindex'); }
  else if (kan !== forventet) feil.push(`${navn}: canonical ${kan} ≠ ${forventet}`);
  else if (!/name="robots" content="noindex/.test(s)) kanoniske.add(kan);

  const og = (s.match(/<meta property="og:image" content="https:\/\/vortexlabs\.no([^"]*)"/) || [])[1];
  if (!og || !finnes(og)) feil.push(`${navn}: og:image mangler eller finnes ikke (${og})`);

  for (const m of s.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(m[0])) feil.push(`${navn}: bilde uten alt: ${m[0].slice(0, 80)}`);
  for (const m of s.matchAll(/(?:href|src|data-stort)="(\/[^"]*)"/g)) {
    const l = m[1];
    if (!finnes(l)) feil.push(`${navn}: brutt lenke ${l}`);
    else if (/^\/[a-z0-9-/]+[a-z0-9-](?:[?#]|$)/.test(l) && !l.split(/[?#]/)[0].endsWith('/')) advarsler.push(`${navn}: lenke uten skråstrek ${l}`);
  }
  for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { feil.push(`${navn}: ugyldig JSON-LD`); } }
  if (/fagd[øo]r/i.test(s)) feil.push(`${navn}: nevner Fagdøra`);
}

// Foreldreløse sider: hver kanonisk side må ha minst én lenke fra en annen side
const innkommende = new Map();
for (const f of html) {
  const fra = '/' + relative(UT, f).replace(/\\/g, '/').replace(/index\.html$/, '');
  for (const m of readFileSync(f, 'utf8').matchAll(/href="(\/[^"#?]*)/g)) { const til = m[1]; if (til !== fra) innkommende.set(til, (innkommende.get(til) || 0) + 1); }
}
for (const k of kanoniske) { const sti = k.replace(DOMENE, ''); if (sti !== '/' && !innkommende.get(sti)) feil.push(`foreldreløs side: ${sti}`); }
// Overskriftsstruktur: innholdssider skal ha minst én h2
for (const f of html) { const s = readFileSync(f, 'utf8'); if (!/<h2[\s>]/.test(s) && !f.endsWith('404.html')) advarsler.push(`${f}: ingen h2`); }


// ---------- Språkversjoner: lang, hreflang, interne lenker og blandet språk ----------
const SPRAKPREFIKS = { en: '/en/', de: '/de/' };
const sprakFor = (navn) => (navn.startsWith('/en/') ? 'en' : navn.startsWith('/de/') ? 'de' : 'nb');
// Egennavn og juridiske navn som ikke skal oversettes (fjernes før kontroll av blandet språk).
const EGENNAVN = /Martinsen Drift og Utvikling|Vortex Labs Norway|Bilittvegen 44, 2848 Skreia|Matvaretabellen|Sjåførsiden|Dagsbudsjett|KaloriVenn|HentBilen|hentbilen\.no\/bestill|Premium Familie|sjaforsiden\.no|Datatilsynet|Norsk|kalorivenn\.expo\.app\/[a-z]+\.html/g;
// Typiske norske ord som ikke finnes i engelsk eller tysk tekst.
const NORSKE_ORD = /\b(og|ikke|eller|også|hvordan|hva|tjenester|nettside|nettsider|bedriften|bedrifter|priser|tilbud|kontakt oss|eks\. mva|les mer|vi lager|fra-pris)\b/i;
const sider = new Map();
for (const f of html) {
  const navn = '/' + relative(UT, f).replace(/\\/g, '/');
  sider.set(navn.replace(/index\.html$/, ''), readFileSync(f, 'utf8'));
}
for (const [navn, s] of sider) {
  if (navn === '/404.html') continue;
  const sprak = sprakFor(navn);
  const lang = (s.match(/<html lang="([^"]+)"/) || [])[1];
  if (lang !== sprak) feil.push(`${navn}: lang="${lang}", ventet ${sprak}`);
  // hreflang: gjensidige referanser og x-default til norsk
  const alt = [...s.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((m) => [m[1], m[2]]);
  if (alt.length) {
    const egen = DOMENE + navn;
    if (!alt.some(([h, u]) => h === sprak && u === egen)) feil.push(`${navn}: hreflang mangler selvreferanse`);
    const xd = alt.find(([h]) => h === 'x-default');
    if (!xd || sprakFor(xd[1].replace(DOMENE, '')) !== 'nb') feil.push(`${navn}: x-default mangler eller peker ikke til norsk`);
    for (const [h, u] of alt) {
      if (h === 'x-default') continue;
      const mal = sider.get(u.replace(DOMENE, ''));
      if (!mal) { feil.push(`${navn}: hreflang ${h} peker til side som ikke finnes: ${u}`); continue; }
      if (sprakFor(u.replace(DOMENE, '')) !== h) feil.push(`${navn}: hreflang ${h} peker til feil språk: ${u}`);
      if (!mal.includes(`<link rel="alternate" hreflang="${sprak}" href="${egen}">`)) feil.push(`${navn}: ${u} lenker ikke tilbake med hreflang ${sprak}`);
    }
  }
  if (sprak === 'nb') continue;
  // Interne lenker på oversatte sider skal gå til samme språk (unntatt språkvelgeren og filer)
  const utenVelger = s.replace(/<div class="sprakvelger[\s\S]*?<\/div>/g, '');
  for (const m of utenVelger.matchAll(/href="(\/[^"]*)"/g)) {
    const l = m[1];
    if (/^\/(bilder|assets)\//.test(l) || l.startsWith(SPRAKPREFIKS[sprak]) || l === '/sitemap.xml') continue;
    feil.push(`${navn}: lenke til annet språk ${l}`);
  }
  // Blandet språk: synlig tekst i main skal ikke inneholde norske ord
  const main = (s.split('<main')[1] || '').split('</main>')[0]
    .replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(EGENNAVN, ' ');
  const treff = main.match(NORSKE_ORD);
  if (treff) feil.push(`${navn}: mulig norsk tekst på ${sprak}-side: «${main.slice(Math.max(0, treff.index - 40), treff.index + 40).replace(/\s+/g, ' ').trim()}»`);
}
// Nettstedskartet skal ha språkalternativer for oversatte sider
if (!/xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/.test(readFileSync(join(UT, 'sitemap.xml'), 'utf8'))) feil.push('sitemap: mangler xhtml-navnerom for språkalternativer');

const sitemap = readFileSync(join(UT, 'sitemap.xml'), 'utf8');
const iSitemap = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
for (const u of iSitemap) if (!kanoniske.has(u)) feil.push(`sitemap: ${u} er ikke en kanonisk side`);
for (const u of kanoniske) if (!iSitemap.includes(u)) feil.push(`sitemap mangler ${u}`);
if (!/Sitemap: https:\/\/vortexlabs\.no\/sitemap\.xml/.test(readFileSync(join(UT, 'robots.txt'), 'utf8'))) feil.push('robots.txt peker ikke til sitemap');
if (/Disallow: \/\s/.test(readFileSync(join(UT, 'robots.txt'), 'utf8'))) feil.push('robots.txt stenger hele nettstedet');

const store = filer(join(UT, 'bilder')).filter((f) => statSync(f).size > 150_000);
for (const f of store) advarsler.push(`stort bilde: ${f} (${Math.round(statSync(f).size / 1024)} kB)`);

console.log(`Sjekket ${html.length} sider og ${iSitemap.length} URL-er i sitemap.`);
advarsler.forEach((a) => console.log('ADVARSEL', a));
feil.forEach((f) => console.log('FEIL', f));
if (feil.length) { console.log(`${feil.length} feil.`); process.exit(1); } else console.log('Ingen feil.');
