// Felles mal for tjeneste-, bransje- og lokale landingssider.
// Norsk er standard (L = NB). Oversatte sider sender inn egne tekster (L.ui), beløpsformat og lenker.
import { virvel, kr, hake, avslutt } from './layout.mjs';
import { PROSJEKTER } from './prosjekter.mjs';

const kontaktNb = (tjeneste, sti) => `/kontakt?tjeneste=${tjeneste}&amp;kilde=${encodeURIComponent(sti.replace(/\/?$/, '/'))}`;

export const NB = {
  ui: {
    fraPriserEtikett: 'Fra-priser, eks. mva.', fra: 'fra', fastpris: 'Endelig fastpris avtales før vi starter.', nettsidevurdering: 'Gratis nettsidevurdering',
    utfordringer: 'Utfordringer', hvorfor: 'Hvorfor', funksjoner: 'Funksjoner', eksempler: 'Eksempler', priser: 'Priser', eksMva: 'eks. mva.',
    vanligeTillegg: (liste, kalk) => `Vanlige tillegg: ${liste}. Alle priser eks. mva. Bruk <a href="${kalk}">priskalkulatoren</a> for et veiledende estimat, eller be om et konkret tilbud med fastpris.`,
    tilleggFra: (navn, pris) => `${navn.toLowerCase()} fra ${pris}`,
    allePriser: (priser, kalk) => `Alle priser eks. mva. Se <a href="${priser}">alle priser</a> eller bruk <a href="${kalk}">priskalkulatoren</a>.`,
    nesteSteg: 'Neste steg', egneProsjekter: 'Fra våre egne prosjekter', seProsjekt: (navn) => `Se ${navn}-prosjektet`,
    sporsmal: 'Spørsmål og svar', faqTittel: 'Ofte stilte spørsmål', lesOgsa: 'Les også', relaterte: 'Relaterte sider',
    avsluttTittel: 'Klar for å komme i gang?', avsluttTekst: 'Gratis og uforpliktende. Du får fastpris før vi starter.',
    omrade: 'Norge', fraPrisLd: 'Fra-pris eks. mva.',
  },
  belop: kr,
  kontakt: kontaktNb,
  // Lenke til en side (norsk adresse som id). null = siden finnes ikke på språket og utelates.
  href: (id) => id,
  tillegg: (x) => x.navn,
  prosjekt: (id) => PROSJEKTER.find((x) => x.id === id),
  sprak: null,
};

export function landingsside(d, { pk, priser }, L = NB) {
  const u = L.ui;
  const t = (tittel, innhold, kl = '') => `<section class="${kl}"><div class="ramme">${tittel ? `<div class="seksjonstopp fram">${tittel}</div>` : ''}${innhold}</div></section>`;
  const hode = (over, h2, lead = '') => `<span class="overtittel">${over}</span><h2>${h2}</h2>${lead ? `<p class="lead">${lead}</p>` : ''}`;
  const kontakt = (tj) => L.kontakt(tj, d.sti);
  const deler = [];
  const sekundar = d.sekundar && L.href(d.sekundar[0]) ? [L.href(d.sekundar[0]), d.sekundar[1]] : null;

  deler.push(`<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${d.merkelapp}</span><h1>${d.h1}</h1><p class="ingress">${d.ingress}</p>
    ${d.fraPris ? `<p class="prisetikett">${u.fraPriserEtikett}</p><ul class="prisbrikker">${d.fraPris.map(([n, b]) => `<li>${n} ${u.fra} <strong>${L.belop(b)}</strong></li>`).join('')}</ul><p class="liten-tekst" style="margin-bottom:22px">${u.fastpris}</p>` : ''}
    <div class="knapper"><a class="knapp prim" href="${kontakt(d.cta.tjeneste)}">${d.cta.knapp}</a>${sekundar ? `<a class="knapp sek" href="${sekundar[0]}">${sekundar[1]}</a>` : `<a class="knapp sek" href="${kontakt('nettsidevurdering')}">${u.nettsidevurdering}</a>`}</div></div></section>`);

  if (d.utfordringer) deler.push(t(hode(d.utfordringer.over || u.utfordringer, d.utfordringer.tittel, d.utfordringer.lead), `<div class="rutenett r3">${d.utfordringer.punkter.map(([a, b]) => `<div class="kort fram"><h3>${a}</h3><p>${b}</p></div>`).join('')}</div>`));
  if (d.hvorfor) deler.push(t('', `<div class="rutenett r2"><div class="fram">${hode(d.hvorfor.over || u.hvorfor, d.hvorfor.tittel)}${d.hvorfor.avsnitt.map((a) => `<p class="lead" style="margin-bottom:14px">${a}</p>`).join('')}</div>${d.funksjoner ? `<div class="fram">${hode(u.funksjoner, d.funksjoner.tittel)}${hake(d.funksjoner.punkter)}</div>` : ''}</div>`, 'flate'));
  else if (d.funksjoner) deler.push(t(hode(u.funksjoner, d.funksjoner.tittel, d.funksjoner.lead), hake(d.funksjoner.punkter), 'flate'));
  for (const e of d.ekstra || []) deler.push(t(hode(e.over, e.tittel, e.lead), e.html, e.kl || ''));
  if (d.eksempler) deler.push(t(hode(u.eksempler, d.eksempler.tittel, d.eksempler.lead), `<div class="rutenett ${d.eksempler.punkter.length === 2 ? 'r2' : 'r3'}">${d.eksempler.punkter.map(([a, b]) => `<div class="kort fram"><h3>${a}</h3><p>${b}</p></div>`).join('')}</div>`));
  if (d.priser) {
    const pakker = d.priser.pakker.map((id) => pk[id]);
    const tillegg = (d.priser.tillegg || []).map((id) => priser.tillegg.find((x) => x.id === id));
    const kalk = L.href('/priser') + '#kalkulator';
    deler.push(t(hode(u.priser, d.priser.tittel, d.priser.tekst), `<div class="rutenett ${pakker.length > 2 ? 'r3' : 'r2'}">${pakker.map((p) => `<div class="kort fram"><h3>${p.navn}</h3><p class="fra" style="margin:6px 0 12px">${u.fra} ${L.belop(p.pris)} <small>${u.eksMva}</small></p>${hake(p.punkter.slice(0, 4))}</div>`).join('')}</div>
      ${tillegg.length ? `<p class="forbehold">${u.vanligeTillegg(tillegg.map((x) => u.tilleggFra(L.tillegg(x), L.belop(x.pris))).join(', '), kalk)}</p>` : `<p class="forbehold">${u.allePriser(L.href('/priser'), kalk)}</p>`}`, 'flate'));
  }
  if (d.videre) deler.push(t('', `<div class="rutenett r2"><div class="fram">${hode(u.nesteSteg, d.videre.tittel, d.videre.lead)}</div><div class="fram">${hake(d.videre.punkter)}</div></div>`));
  if (d.referanse) {
    const p = L.prosjekt(d.referanse.id);
    const ps = L.href('/prosjekter/' + p.id);
    deler.push(t('', `<article class="fremhevet-prosjekt fram"><div class="fp-tekst"><span class="overtittel">${d.referanse.over || u.egneProsjekter}</span><h3>${p.ikon ? `<img src="${p.ikon}" alt="" width="40" height="40">` : ''}${p.navn}</h3><p>${d.referanse.tekst}</p><div class="knapper"><a class="knapp mork" href="${ps}">${u.seProsjekt(p.navn)}</a></div></div>${p.bilder[0] ? `<a class="fp-bilde" href="${ps}" tabindex="-1" aria-hidden="true"><img src="${(p.bilder.find((b) => b.bred) || p.bilder[0]).src}" alt="" loading="lazy"></a>` : ''}</article>`, 'flate'));
  }
  if (d.faq) deler.push(t(hode(u.sporsmal, d.faqTittel || u.faqTittel), `<div class="faq smal">${d.faq.map(([q, a]) => `<details class="fram"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`));
  const relatert = (d.relatert || []).map(([h, n]) => { const [sti, anker] = h.split('#'); const r = L.href(sti); return r ? [r + (anker ? '#' + anker : ''), n] : null; }).filter(Boolean);
  if (relatert.length) deler.push(t(hode(u.lesOgsa, u.relaterte), `<ul class="lenkeliste fram">${relatert.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul>`, 'tett'));
  deler.push(avslutt(d.avslutt?.[0] || u.avsluttTittel, d.cta.knapp, d.avslutt?.[1] || u.avsluttTekst, kontakt(d.cta.tjeneste)));

  const jsonld = [];
  if (d.faq) jsonld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', ...(L.sprak ? { inLanguage: L.sprak } : {}), mainEntity: d.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) });
  if (d.tjenesteType) jsonld.push({ '@context': 'https://schema.org', '@type': 'Service', name: d.tjenesteType, provider: { '@id': 'https://vortexlabs.no/#organisasjon' }, areaServed: { '@type': 'Country', name: u.omrade }, ...(d.fraPris ? { offers: { '@type': 'Offer', priceCurrency: 'NOK', price: d.fraPris[0][1], description: u.fraPrisLd } } : {}) });

  return { sti: d.sti, tittel: d.tittel, beskrivelse: d.beskrivelse, brodsmuler: d.brodsmuler, jsonld, innhold: deler.join('\n'), ...(d.id ? { id: d.id } : {}) };
}
