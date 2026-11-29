// Bygger nettsiden til docs/ (som GitHub Pages publiserer). Ingen avhengigheter: `node build.mjs`.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync } from 'node:fs';
import { orddelOverskrifter } from './src/i18n/orddeling.mjs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lagSider } from './src/sider.mjs';
import { utvidelse } from './src/innhold/utvidelse.mjs';
import { DOMENE, kanonisk, medSkraastrek } from './src/layout.mjs';
import { kontrollerKampanje } from './src/kampanje.mjs';
import { lagOversatteSider } from './src/i18n/sider.mjs';
import { RUTER, EGNE } from './src/i18n/ruter.mjs';
import { SPRAK, SPRAKKODER, STANDARDSPRAK } from './src/i18n/sprak.mjs';
import tekstEn from './src/i18n/en/tekst.mjs';
import tekstDe from './src/i18n/de/tekst.mjs';
import { lagChallengeSider } from './src/challenge/sider.mjs';

const rot = dirname(fileURLToPath(import.meta.url));
const ut = join(rot, 'docs');
const json = (f) => JSON.parse(readFileSync(join(rot, f), 'utf8'));

const priser = json('config/priser.json');
const salg = json('config/salg.json');
const nettsted = json('config/nettsted.json');
const valuta = json('config/valuta.json');
// Oversatte språk og tekstfilene deres. Nytt språk: registrer det i src/i18n/sprak.mjs og legg det til her.
const TEKSTER = { en: tekstEn, de: tekstDe };

// Enkel kontroll av prisfilen
for (const p of priser.pakker) {
  if (!Number.isInteger(p.pris) || p.pris <= 0) throw new Error('Ugyldig pris for ' + p.id);
  for (const i of p.inkluderer) if (!priser.tillegg.some((t) => t.id === i)) throw new Error(`${p.id} inkluderer ukjent tillegg ${i}`);
}
for (const t of priser.tillegg) for (const k of t.krever || []) if (!priser.tillegg.some((x) => x.id === k)) throw new Error(`${t.id} krever ukjent ${k}`);
for (const p of salg.produkter) {
  for (const m of p.kjopsmodeller) if (!salg.kjopsmodeller[m]) throw new Error(`${p.id}: ukjent kjøpsmodell ${m}`);
  if (!salg.kategorier[p.kategori]) throw new Error(`${p.id}: ukjent kategori ${p.kategori}`);
  if (!['fastpris', 'prisantydning', 'bud', 'forespørsel'].includes(p.pris.type)) throw new Error(`${p.id}: ukjent pristype`);
  if (p.dokumentasjon && p.kategori !== 'inntekter') throw new Error(`${p.id}: dokumenterte tall er bare for kategorien inntekter`);
  kontrollerKampanje(p);
  if (p.godkjentForSalg && p.kategori === 'inntekter' && !(p.dokumentasjon && p.dokumentasjon.kilde)) throw new Error(`${p.id}: apper med inntekter må ha dokumentasjon med kilde`);
}

mkdirSync(ut, { recursive: true });
for (const f of readdirSync(ut)) rmSync(join(ut, f), { recursive: true, force: true });
cpSync(join(rot, 'assets'), join(ut, 'assets'), { recursive: true });
cpSync(join(rot, 'bilder'), join(ut, 'bilder'), { recursive: true });
cpSync(join(rot, 'CNAME'), join(ut, 'CNAME'));
writeFileSync(join(ut, '.nojekyll'), '');

const versjon = createHash('sha256').update(readFileSync(join(rot, 'assets/style.css'))).update(readFileSync(join(rot, 'assets/app.js'))).update(readFileSync(join(rot, 'assets/samtykke.js'))).digest('hex').slice(0, 10);
const inline = "document.documentElement.classList.remove('ingen-js')";
const jsHash = createHash('sha256').update(inline).digest('base64');

import { side } from './src/layout.mjs';
const norske = [...lagSider(priser, salg, nettsted), ...utvidelse(priser)].map((s) => ({ sprak: STANDARDSPRAK, id: s.sti, ...s }));
const oversatte = Object.entries(TEKSTER).flatMap(([sprak, T]) => lagOversatteSider(sprak, T, { priser, salg, nettsted, valuta }));
const sider = [...norske, ...oversatte];

// Rutetabellen og sidene må stemme overens: ingen oversatt side uten adresse, ingen adresse uten side.
for (const [id, adresser] of Object.entries(RUTER)) {
  if (!norske.some((s) => s.id === id)) throw new Error(`ruter.mjs: ${id} finnes ikke som norsk side`);
  for (const sprak of Object.keys(TEKSTER)) {
    if (!adresser[sprak]) throw new Error(`ruter.mjs: ${id} mangler ${sprak}-adresse`);
    if (!oversatte.some((s) => s.sprak === sprak && s.id === id)) throw new Error(`Mangler ${sprak}-side for ${id}`);
  }
}
for (const s of oversatte) if ((RUTER[s.id] || EGNE[s.id])?.[s.sprak] !== s.sti) throw new Error(`${s.sprak}-side ${s.sti} står ikke i ruter.mjs`);
for (const [id, adresser] of Object.entries(EGNE)) for (const [sprak, sti] of Object.entries(adresser)) if (!oversatte.some((s) => s.sprak === sprak && s.id === id && s.sti === sti)) throw new Error(`Mangler ${sprak}-side for ${id}`);
for (const k of Object.keys(TEKSTER)) if (!SPRAK[k]) throw new Error('Ukjent språk ' + k);
sider.push(...lagChallengeSider(json('config/challenge.json'), priser));
// Reviewed admin exports become static pages on the next approved build/deploy.
const campaignDir=join(rot,'config/challenges');
for(const file of readdirSync(campaignDir).filter(f=>f.endsWith('.json')).sort()) {
 const exported=json('config/challenges/'+file), config=exported.config || exported;
 sider.push(...lagChallengeSider(config,priser,false));
}

// Språkversjoner av samme side (hreflang) og hvilke sider som finnes på hvert språk (meny og bunntekst).
const grupper = new Map();
for (const s of sider) if (!s.noindex) grupper.set(s.id, [...(grupper.get(s.id) || []), s]);
for (const s of sider) s.alternativer = (grupper.get(s.id) || []).filter((x) => x !== s).map((x) => ({ sprak: x.sprak, sti: x.sti }));
const finnes = (id, sprak) => sider.some((s) => s.id === id && s.sprak === sprak);
for (const s of sider) s.finnes = finnes;
// Standard brødsmuler for eksisterende undersider
const STANDARD = { '/nettsider': [['Tjenester', '/tjenester'], ['Nettsider', '/nettsider']], '/apputvikling': [['Tjenester', '/tjenester'], ['Apputvikling', '/apputvikling']], '/bedriftssystemer': [['Tjenester', '/tjenester'], ['Bedriftssystemer', '/bedriftssystemer']], '/vedlikehold': [['Tjenester', '/tjenester'], ['Drift og vedlikehold', '/vedlikehold']], '/priser': [['Priser', '/priser']], '/prosjekter': [['Prosjekter', '/prosjekter']], '/kjop-app': [['Kjøp din egen app', '/kjop-app']], '/om-oss': [['Om oss', '/om-oss']], '/kontakt': [['Kontakt', '/kontakt']], '/personvern': [['Personvern', '/personvern']] };
for (const s of sider) {
  if (s.sprak !== STANDARDSPRAK || s.brodsmuler || s.sti === '/' || s.fil) continue;
  if (STANDARD[s.sti]) s.brodsmuler = STANDARD[s.sti];
  else if (s.sti.startsWith('/prosjekter/')) s.brodsmuler = [['Prosjekter', '/prosjekter'], [s.tittel.split(/[–:|]/)[0].trim(), s.sti]];
  else if (s.sti.startsWith('/kjop-app/')) s.brodsmuler = [['Kjøp din egen app', '/kjop-app'], [s.tittel.split(' – ')[0], s.sti]];
}
const dupl = sider.map((s) => s.sti).filter((x, i, a) => a.indexOf(x) !== i);
if (dupl.length) throw new Error('Doble adresser: ' + dupl.join(', '));
const urler = [];
for (const s of sider) {
  let html = medSkraastrek(side(s)).replaceAll('VERSJON', versjon).replace('JS_HASH', jsHash);
  // Sensitive challenge pages never load analytics, even with previous consent.
  if (s.challengeSecure) html = html.replace(/<script src="\/assets\/samtykke\.js[^>]*><\/script>\n?/, '');
  if (s.sprak === 'de') html = orddelOverskrifter(html);
  const fil = s.fil ? join(ut, s.fil) : join(ut, s.sti === '/' ? 'index.html' : s.sti.slice(1) + '/index.html');
  mkdirSync(dirname(fil), { recursive: true });
  writeFileSync(fil, html);
  if (!s.ikkeISitemap) urler.push(s);
}

const idag = new Date().toISOString().slice(0, 10);
// Nettstedskart med språkalternativer (xhtml:link) for sider som finnes på flere språk.
const alternativLenker = (s) => {
  if (!s.alternativer.length) return '';
  const alle = [{ sprak: s.sprak, sti: s.sti }, ...s.alternativer].sort((a, b) => SPRAKKODER.indexOf(a.sprak) - SPRAKKODER.indexOf(b.sprak));
  const standard = alle.find((a) => a.sprak === STANDARDSPRAK);
  return alle.map((a) => `\n    <xhtml:link rel="alternate" hreflang="${SPRAK[a.sprak].lang}" href="${kanonisk(a.sti)}"/>`).join('') + (standard ? `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${kanonisk(standard.sti)}"/>` : '') + '\n  ';
};
writeFileSync(join(ut, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urler.map((s) => `  <url><loc>${kanonisk(s.sti)}</loc><lastmod>${idag}</lastmod>${alternativLenker(s)}</url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(ut, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${DOMENE}/sitemap.xml\n`);

console.log(`Bygget ${sider.length} sider til docs/ (versjon ${versjon}): ${SPRAKKODER.map((k) => `${k} ${sider.filter((s) => s.sprak === k).length}`).join(', ')}.`);
