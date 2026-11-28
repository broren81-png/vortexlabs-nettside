// Maler for oversatte sider. Samme markup og komponenter som de norske sidene i src/sider.mjs,
// men all tekst kommer fra språkets tekstfil (T), alle beløp fra config/ og alle lenker fra ruter.mjs.
// Et nytt språk trenger bare en ny tekstfil og adresser i ruter.mjs.
import { virvel, esc, hake, ikon, telefon, nettleser, avslutt, FIRMA, EPOST } from '../layout.mjs';
import { PROSJEKTER } from '../prosjekter.mjs';
import { northcastPresentasjon, northcastProsjektside } from '../northcast-salg.mjs';
import { kalorivennPresentasjon, kalorivennVilkar } from '../kalorivenn-salg.mjs';
import { kampanjeBanner, KAMPANJETEKST } from '../kampanje.mjs';
import { nok, dato } from './sprak.mjs';
import { lenke, rute } from './ruter.mjs';
import { landingsside } from '../landing.mjs';
import { impressum } from './de/impressum.mjs';

export function lagOversatteSider(sprak, T, { priser, salg, nettsted, valuta }) {
  const L = (id, tillegg = '') => lenke(id, sprak, tillegg);
  const F = T.felles;
  const KT = KAMPANJETEKST[sprak];
  // Pris med grunnlag for veiledende omregning (EUR/USD/GBP) i nettleseren.
  const n = (b) => `<span data-nok="${b}">${nok(b, sprak)}</span>`;
  const kontakt = (q = '') => L('/kontakt') + (q ? '?' + q : '');
  const g = Object.fromEntries(priser.grunntyper.map((t) => [t.id, t.pris]));
  const pk = Object.fromEntries(priser.pakker.map((p) => [p.id, { ...p, ...T.pakker[p.id] }]));
  const v = priser.vedlikehold;
  const northcast = salg.produkter.find((p) => p.id === 'northcast' && p.godkjentForSalg === true);
  const kalorivenn = salg.produkter.find((p) => p.id === 'kalorivenn' && p.godkjentForSalg === true);
  const sider = [];
  const legg = (id, s) => sider.push({ id, sprak, sti: rute(id, sprak), ...s });
  const valutaHode = `<script type="application/json" id="valutadata">${JSON.stringify(valuta)}</script>`;
  const avsl = (a = F.avslutt, href = kontakt()) => avslutt(a.tittel, a.knapp, a.tekst, href);
  const lesOgsa = (liste) => `<section class="tett"><div class="ramme"><div class="seksjonstopp fram"><span class="overtittel">${F.lesOgsa}</span><h2>${F.merOmDette}</h2></div><ul class="lenkeliste fram">${liste.filter(([id]) => rute(id.split('#')[0], sprak)).map(([id, navn]) => `<li><a href="${L(id.split('#')[0], id.includes('#') ? '#' + id.split('#')[1] : '')}">${navn}</a></li>`).join('')}</ul></div></section>`;
  const valutavelger = `<div class="valutavelger krever-js" data-valutavelger><span>${F.valuta.etikett}</span>${['NOK', 'EUR', 'USD', 'GBP'].map((c) => `<button type="button" data-valuta="${c}" aria-pressed="${c === 'NOK'}">${c}</button>`).join('')}<p class="liten-tekst">${F.valuta.merknad(dato(valuta.dato, sprak))}</p></div>`;

  // Åpningstilbudet, med samme konfigurasjon som de norske sidene
  const kampanje = (kilde, vis = ['kalorivenn', 'northcast']) => kampanjeBanner([
    vis.includes('kalorivenn') && { produkt: kalorivenn, sti: kilde === L('/prosjekter/kalorivenn') ? '' : L('/prosjekter/kalorivenn'), kontakt: kontakt(`tjeneste=kjop-app&amp;produkt=kalorivenn&amp;kilde=${encodeURIComponent(kilde)}`) },
    vis.includes('northcast') && { produkt: northcast, sti: L('/prosjekter/northcast'), kontakt: kontakt(`tjeneste=northcast-kjop&amp;produkt=northcast&amp;kilde=${encodeURIComponent(kilde)}`) },
  ].filter(Boolean), KT);
  const NC = { T: T.northcast, KT, kontakt: kontakt(), kjopApp: L('/kjop-app'), prosjekt: L('/prosjekter/northcast') };
  const KV = { T: T.kalorivenn, KT, kontakt: kontakt(), kjopApp: L('/kjop-app'), prosjekt: L('/prosjekter/kalorivenn') };

  const tjenesteFor = (type) => (type === 'nettside' ? 'tilbud-nettside' : type === 'webapp' ? 'tilbud-webapp' : 'tilbud-app');
  const fraPriser = `<p class="prisetikett">${F.fraPriserEtikett}</p><ul class="prisbrikker" aria-label="${F.fraPriserEtikett}">
    <li>${F.fraPriser.nettside} <strong>${n(g.nettside)}</strong></li>
    <li>${F.fraPriser.webapp} <strong>${n(g.webapp)}</strong></li>
    <li>${F.fraPriser.mobilapp} <strong>${n(g.mobilapp)}</strong></li>
  </ul><p class="liten-tekst">${F.fastprisMerknad}</p>`;
  const pakkekort = (ider) => `<div class="pakker">${ider.map((id) => {
    const p = pk[id];
    return `<article class="pakke${p.fremhevet ? ' fremhevet' : ''} fram">
      ${p.fremhevet ? `<span class="etikett">${F.mestValgt}</span>` : ''}
      <h3>${p.navn}</h3>
      <div class="fra">${F.fra} ${n(p.pris)} <small>${F.eksMva}</small></div>
      ${hake(p.punkter)}
      <a class="knapp ${p.fremhevet ? 'prim' : 'omriss'}" href="${kontakt(`tjeneste=${tjenesteFor(p.type)}&amp;pakke=${p.id}`)}">${F.beOmTilbudPa(p.navn)}</a>
    </article>`;
  }).join('')}</div>`;
  const forbehold = `<p class="forbehold">${F.forbehold}</p><p class="forbehold">${F.mvaInfo}</p>`;
  const prosess = `<ol class="steg">${T.prosess.map(([h, p]) => `\n    <li><h3>${h}</h3><p>${p}</p></li>`).join('')}\n  </ol>`;
  const hvorforMer = `<div class="rutenett r3">${T.hvorfor.map(([ik, h, p]) => `\n    <div class="kort fram"><div class="ikon">${ikon[ik]}</div><h3>${h}</h3><p>${p}</p></div>`).join('')}\n  </div>`;

  // Prosjekter med oversatte felt
  const P = (id) => ({ ...PROSJEKTER.find((p) => p.id === id), ...T.prosjekter[id] });
  const prosjektkort = (p) => {
    const forste = p.bilder.find((b) => b.bred) || p.bilder[0];
    const bilde = forste
      ? `<div class="bilde" style="--farge-lys: var(--${p.farge}-lys)"><img src="${forste.src}" alt="" loading="lazy"></div>`
      : `<div class="bilde ikonbilde" style="--farge-lys: var(--${p.farge}-lys)">${p.ikon ? `<img src="${p.ikon}" alt="" loading="lazy">` : ''}</div>`;
    return `<a class="prosjekt fram" href="${L('/prosjekter/' + p.id)}" data-kategorier="${p.kategorier.join(' ')}">
      ${bilde}
      <div class="tekst">
        <div class="brikker"><span class="brikke status">${p.status}</span><span class="brikke">${p.type}</span>${p.kategorier.map((k) => `<span class="brikke">${T.kategorinavn[k]}</span>`).join('')}</div>
        <h3>${p.navn}</h3>
        <p>${p.kort}</p>
      </div>
    </a>`;
  };

  /* ---------- Forside ---------- */
  const S = T.sider;
  {
    const f = S.forside;
    legg('/', {
      tittel: f.tittel, beskrivelse: f.beskrivelse(nok(g.nettside, sprak), nok(g.webapp, sprak), nok(g.mobilapp, sprak)), bilde: '/bilder/og.jpg', ekstraHode: valutaHode,
      innhold: `${kampanje(L('/'))}
<section class="hero forside">${virvel}
  <div class="ramme hero-grid">
    <div>
      <span class="merkelapp">${f.merkelapp}</span>
      <h1>${f.h1}</h1>
      <p class="ingress">${f.ingress}</p>
      <div class="knapper">
        <a class="knapp prim" href="${kontakt('tjeneste=designforslag')}">${F.designforslag}</a>
        <a class="knapp sek" href="${L('/prosjekter')}">${f.seProsjekter}</a>
      </div>
      <p class="snarvei">${f.snarvei} <a href="${L('/apputvikling')}">${f.snarveiApp}</a> · <a href="${L('/bedriftssystemer')}">${f.snarveiSystem}</a> · <a href="${kontakt('tjeneste=annet')}">${f.snarveiProsjekt}</a></p>
      ${fraPriser}
    </div>
    <div class="hero-visuell" aria-hidden="true">
      <div class="nettleser"><div class="linje"><i></i><i></i><i></i><span>hentbilen.no</span></div><img src="/bilder/hb-forside.webp" alt="" width="1200" height="750"></div>
      <div class="telefon"><img src="/bilder/kv-idag.webp" alt="" width="560" height="1218"></div>
    </div>
  </div>
</section>
<div class="stripe"><div class="ramme"><ul>${f.stripe.map(([a, b]) => `\n  <li><strong>${a}</strong>${b}</li>`).join('')}
</ul></div></div>

<section>
  <div class="ramme">
    <div class="seksjonstopp fram"><span class="overtittel">${f.tjenester.over}</span><h2>${f.tjenester.h2}</h2><p class="lead">${f.tjenester.lead}</p></div>
    <div class="rutenett r3">
      <a class="kort lenke fram" href="${L('/nettsider')}"><div class="ikon">${ikon.nett}</div><h3>${f.tjenester.kort[0][0]}</h3><p>${f.tjenester.kort[0][1]}</p><span class="fra">${F.fra} ${n(g.nettside)} <small>${F.eksMva}</small></span><span class="mer">${f.tjenester.kort[0][2]}</span></a>
      <a class="kort lenke fram" href="${L('/apputvikling')}"><div class="ikon">${ikon.app}</div><h3>${f.tjenester.kort[1][0]}</h3><p>${f.tjenester.kort[1][1]}</p><span class="fra">${F.fra} ${n(g.mobilapp)} <small>${F.eksMva}</small></span><span class="mer">${f.tjenester.kort[1][2]}</span></a>
      <a class="kort lenke fram" href="${L('/bedriftssystemer')}"><div class="ikon">${ikon.system}</div><h3>${f.tjenester.kort[2][0]}</h3><p>${f.tjenester.kort[2][1]}</p><span class="fra">${F.fra} ${n(g.webapp)} <small>${F.eksMva}</small></span><span class="mer">${f.tjenester.kort[2][2]}</span></a>
    </div>
  </div>
</section>

<section class="flate">
  <div class="ramme">
    <div class="seksjonstopp fram"><span class="overtittel">${f.prosjekter.over}</span><h2>${f.prosjekter.h2}</h2><p class="lead">${f.prosjekter.lead}</p></div>
    <article class="fremhevet-prosjekt fram">
      <div class="fp-tekst">
        <div class="brikker">${f.prosjekter.hbBrikker.map((b, i) => `<span class="brikke${i === 0 ? ' status' : ''}">${b}</span>`).join('')}</div>
        <h3><img src="/bilder/hentbilen.png" alt="" width="40" height="40">HentBilen</h3>
        <p>${f.prosjekter.hbTekst}</p>
        <div class="knapper"><a class="knapp mork" href="${L('/prosjekter/hentbilen')}">${f.prosjekter.hbKnapp}</a><a class="knapp omriss" href="https://hentbilen.no" rel="noopener">${f.prosjekter.hbBesok}</a></div>
      </div>
      <a class="fp-bilde" href="${L('/prosjekter/hentbilen')}" tabindex="-1" aria-hidden="true"><img src="/bilder/hb-kalkulator.webp" alt="" width="1200" height="750" loading="lazy"></a>
    </article>
    <div class="prosjekter" style="margin-top:20px">${['kalorivenn', 'dagsbudsjett'].map((id) => prosjektkort(P(id))).join('')}
      <a class="prosjekt fram" href="${L('/kjop-app')}"><div class="bilde ikonbilde" style="--farge-lys: var(--mynte-lys)"><img src="/bilder/favicon.svg" alt="" loading="lazy"></div><div class="tekst"><div class="brikker"><span class="brikke status">${f.prosjekter.katalogBrikke}</span></div><h3>${f.prosjekter.katalogTittel}</h3><p>${f.prosjekter.katalogTekst}</p></div></a>
    </div>
    <p style="margin-top:24px"><a class="knapp omriss" href="${L('/prosjekter')}">${f.prosjekter.alle}</a></p>
  </div>
</section>

<section>
  <div class="ramme">
    <div class="seksjonstopp fram"><span class="overtittel">${f.hvorfor.over}</span><h2>${f.hvorfor.h2}</h2><p class="lead">${f.hvorfor.lead}</p></div>
    ${hvorforMer}
  </div>
</section>

<section class="mork">
  <div class="ramme">
    <div class="seksjonstopp fram"><span class="overtittel">${f.prosess.over}</span><h2>${f.prosess.h2}</h2></div>
    ${prosess}
  </div>
</section>

<section>
  <div class="ramme">
    <div class="rutenett r2">
      <div class="fram"><span class="overtittel">${f.kjop.over}</span><h2>${f.kjop.h2}</h2><p class="lead">${f.kjop.lead}</p><p style="margin-top:20px" class="knapper"><a class="knapp mork" href="${L('/kjop-app')}">${f.kjop.knapp}</a><a class="knapp omriss" href="${kontakt('tjeneste=interesseliste')}">${f.kjop.interesse}</a></p></div>
      <div class="kort fram"><h3>${f.design.h3}</h3><p>${f.design.tekst}</p><p style="margin-top:18px"><a class="knapp prim" href="${kontakt('tjeneste=designforslag')}">${F.designforslag}</a></p></div>
    </div>
  </div>
</section>
${avsl(f.avslutt)}`,
    });
  }

  /* ---------- Nettsider ---------- */
  {
    const s = S.nettsider;
    legg('/nettsider', {
      tittel: s.tittel, beskrivelse: s.beskrivelse(nok(g.nettside, sprak)), ekstraHode: valutaHode, brodsmuler: [[s.smule, L('/nettsider')]],
      innhold: `
<section class="hero liten">${virvel}<div class="ramme hero-grid">
  <div><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1>
  <p class="ingress">${s.ingress(n(g.nettside))}</p>
  <div class="knapper"><a class="knapp prim" href="${kontakt('tjeneste=designforslag')}">${F.designforslag}</a><a class="knapp sek" href="${L('/priser')}">${s.allePriser}</a></div></div>
  <div class="hero-visuell">${nettleser('/bilder/hb-forside.webp', s.bildeAlt, 'hentbilen.no', 1200, 750, T.ui.forstorr)}</div>
</div></section>
<section><div class="ramme">
  <div class="seksjonstopp fram"><span class="overtittel">${s.pakker.over}</span><h2>${s.pakker.h2}</h2><p class="lead">${s.pakker.lead}</p></div>
  ${pakkekort(['nettside-start', 'nettside-business'])}
  ${forbehold}
</div></section>
<section class="flate"><div class="ramme rutenett r2">
  <div class="fram"><span class="overtittel">${s.fordeler.over}</span><h2>${s.fordeler.h2}</h2>
  ${hake(s.fordeler.punkter(n(v.nettside.pris)))}</div>
  <div class="fram"><span class="overtittel">${s.eksempel.over}</span><h2>${s.eksempel.h2}</h2><p class="lead">${s.eksempel.lead}</p><p style="margin-top:18px"><a class="knapp omriss" href="${L('/prosjekter/hentbilen')}">${s.eksempel.knapp}</a></p></div>
</div></section>
${lesOgsa(s.relatert)}
${avsl(s.avslutt, kontakt('tjeneste=designforslag'))}`,
    });
  }

  /* ---------- Apputvikling ---------- */
  {
    const s = S.apputvikling;
    legg('/apputvikling', {
      tittel: s.tittel, beskrivelse: s.beskrivelse(nok(g.mobilapp, sprak)), ekstraHode: valutaHode, brodsmuler: [[s.smule, L('/apputvikling')]],
      jsonld: [{ '@context': 'https://schema.org', '@type': 'Service', name: s.tjenesteType, provider: { '@id': 'https://vortexlabs.no/#organisasjon' }, areaServed: s.omrade, inLanguage: sprak, offers: { '@type': 'Offer', priceCurrency: 'NOK', price: g.mobilapp, description: F.fraPrisLd } }],
      innhold: `
<section class="hero liten">${virvel}<div class="ramme hero-grid">
  <div><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1>
  <p class="ingress">${s.ingress(n(g.mobilapp))}</p>
  <div class="knapper"><a class="knapp prim" href="${kontakt('tjeneste=tilbud-app')}">${s.tilbud}</a><a class="knapp sek" href="${L('/priser', '#kalkulator')}">${s.beregn}</a></div></div>
  <div class="telefoner" aria-hidden="true"><div class="telefon a"><img src="/bilder/db-idag.webp" alt="" width="560" height="1218"></div><div class="telefon b"><img src="/bilder/kv-kjoleskap.webp" alt="" width="560" height="1218"></div></div>
</div></section>
<section><div class="ramme">
  <div class="seksjonstopp fram"><span class="overtittel">${s.pakker.over}</span><h2>${s.pakker.h2}</h2><p class="lead">${s.pakker.lead(L('/priser', '#kalkulator'))}</p></div>
  ${pakkekort(['app-start', 'app-business', 'app-premium'])}
  ${forbehold}
</div></section>
<section class="flate"><div class="ramme rutenett r2">
  <div class="fram"><span class="overtittel">${s.erfaring.over}</span><h2>${s.erfaring.h2}</h2><p class="lead">${s.erfaring.lead}</p><p style="margin-top:18px"><a class="knapp omriss" href="${L('/prosjekter/kalorivenn')}">${s.erfaring.knapp}</a></p></div>
  <div class="fram"><span class="overtittel">${s.publisering.over}</span><h2>${s.publisering.h2}</h2>
  ${hake(s.publisering.punkter)}</div>
</div></section>
${lesOgsa(s.relatert)}
${avsl()}`,
    });
  }

  /* ---------- Bedriftssystemer ---------- */
  {
    const s = S.bedriftssystemer;
    legg('/bedriftssystemer', {
      tittel: s.tittel, beskrivelse: s.beskrivelse(nok(g.webapp, sprak)), ekstraHode: valutaHode, brodsmuler: [[s.smule, L('/bedriftssystemer')]],
      jsonld: [{ '@context': 'https://schema.org', '@type': 'Service', name: s.tjenesteType, provider: { '@id': 'https://vortexlabs.no/#organisasjon' }, areaServed: s.omrade, inLanguage: sprak, offers: { '@type': 'Offer', priceCurrency: 'NOK', price: g.webapp, description: F.fraPrisLd } }],
      innhold: `
<section class="hero liten">${virvel}<div class="ramme hero-grid">
  <div><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1>
  <p class="ingress">${s.ingress(n(g.webapp))}</p>
  <div class="knapper"><a class="knapp prim" href="${kontakt('tjeneste=bedriftssystem')}">${s.behov}</a><a class="knapp sek" href="${L('/prosjekter', '?filter=bedriftssystem')}">${s.eksempelKnapp}</a></div></div>
  <div class="hero-visuell">${nettleser('/bilder/hb-kalkulator.webp', s.bildeAlt, 'hentbilen.no/bestill', 1200, 750, T.ui.forstorr)}</div>
</div></section>
<section><div class="ramme">
  <div class="seksjonstopp fram"><span class="overtittel">${s.eksempler.over}</span><h2>${s.eksempler.h2}</h2><p class="lead">${s.eksempler.lead}</p></div>
  <div class="rutenett r3">
    ${s.eksempler.kort.map(([t, b]) => `<div class="kort fram"><h3>${t}</h3><p>${b}</p></div>`).join('')}
  </div>
</div></section>
<section class="flate"><div class="ramme rutenett r2">
  <div class="fram"><span class="overtittel">${s.webapp.over}</span><h2>${s.webapp.h2(n(g.webapp))}</h2>${hake(pk.webapp.punkter)}<p style="margin-top:20px"><a class="knapp prim" href="${kontakt('tjeneste=tilbud-webapp&amp;pakke=webapp')}">${s.webapp.knapp}</a></p></div>
  <div class="fram"><span class="overtittel">${s.egne.over}</span><h2>${s.egne.h2}</h2><p class="lead">${s.egne.lead}</p><p style="margin-top:18px" class="knapper"><a class="knapp omriss" href="${L('/prosjekter/hentbilen')}">HentBilen</a><a class="knapp omriss" href="${L('/prosjekter/sjaforsiden')}">Sjåførsiden</a></p></div>
</div></section>
${lesOgsa(s.relatert)}
${avsl()}`,
    });
  }

  /* ---------- Priser og priskalkulator ---------- */
  {
    const s = S.priser;
    const faq = s.faq({ n: (b) => nok(b, sprak), pk, v });
    const lokalPriser = { ...priser, pakker: priser.pakker.map((p) => ({ ...p, navn: pk[p.id].navn })), tillegg: priser.tillegg.map((t) => ({ ...t, navn: T.tillegg[t.id] })) };
    legg('/priser', {
      tittel: s.tittel, beskrivelse: s.beskrivelse, brodsmuler: [[s.smule, L('/priser')]],
      jsonld: [{ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: sprak, mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
      ekstraHode: `<script type="application/json" id="prisdata">${JSON.stringify(lokalPriser)}</script>\n${valutaHode}`,
      innhold: `
<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1>
<p class="ingress">${s.ingress}</p>
<div class="knapper"><a class="knapp prim" href="#kalkulator">${s.beregn}</a><a class="knapp sek" href="${kontakt()}">${s.tilbud}</a></div>
${valutavelger}</div></section>
<section><div class="ramme">
  <div class="seksjonstopp fram"><span class="overtittel">${s.nettOver}</span><h2>${s.nettH2}</h2></div>
  ${pakkekort(['nettside-start', 'nettside-business', 'webapp'])}
  <div class="seksjonstopp fram" style="margin-top:64px"><span class="overtittel">${s.appOver}</span><h2>${s.appH2}</h2></div>
  ${pakkekort(['app-start', 'app-business', 'app-premium'])}
  <div class="kort fram" style="margin-top:20px"><h3>${s.system.h3}</h3><p>${s.system.tekst}</p><p style="margin-top:14px"><a class="knapp mork" href="${kontakt('tjeneste=bedriftssystem')}">${s.system.knapp}</a></p></div>
  ${forbehold}
</div></section>
<section class="flate" id="kalkulator"><div class="ramme">
  <div class="seksjonstopp fram"><span class="overtittel">${s.kalk.over}</span><h2>${s.kalk.h2}</h2><p class="lead">${s.kalk.lead}</p></div>
  <form class="kalkulator" id="kalk" novalidate data-kontakt="${kontakt()}">
    <div class="kalk-del">
      <h3>${s.kalk.steg1}</h3>
      <div class="valg" role="radiogroup" aria-label="${s.kalk.utgangspunkt}">
        ${priser.pakker.map((p, i) => `<label><input type="radio" name="pakke" value="${p.id}"${i === 0 ? ' checked' : ''}><span><strong>${pk[p.id].navn}</strong><small>${F.fra} ${n(p.pris)}</small></span></label>`).join('')}
      </div>
      <h3>${s.kalk.steg2}</h3>
      <div class="valg">
        ${priser.tillegg.map((t) => `<label><input type="checkbox" name="tillegg" value="${t.id}"><span><strong>${T.tillegg[t.id]}</strong><small data-tilleggstekst="${t.id}">+ ${nok(t.pris, sprak)}</small></span></label>`).join('')}
      </div>
      <noscript><p>${s.kalk.noscript(kontakt())}</p></noscript>
    </div>
    <aside class="resultat" aria-live="polite">
      <span class="overtittel">${s.kalk.estimat}</span>
      <div class="sum" id="kalk-sum">–</div>
      <div id="kalk-inkl" style="color:rgba(255,255,255,.6);font-size:.9rem"></div>
      <div id="kalk-valuta" class="kalk-valuta" style="color:rgba(255,255,255,.6);font-size:.85rem"></div>
      <ul id="kalk-linjer"></ul>
      <div id="kalk-varsel"></div>
      <p class="merknad">${s.kalk.merknad}</p>
      <a class="knapp prim" id="kalk-tilbud" href="${kontakt()}" style="width:100%">${s.kalk.knapp}</a>
    </aside>
  </form>
</div></section>
<section><div class="ramme smal faq">
  <div class="seksjonstopp fram"><span class="overtittel">${s.faqOver}</span><h2>${s.faqH2}</h2></div>
  ${faq.map(([q, a]) => `<details class="fram"><summary>${q}</summary><p>${a}</p></details>`).join('')}
</div></section>
${avsl(s.avslutt)}`,
    });
  }

  /* ---------- Vedlikehold ---------- */
  {
    const s = S.vedlikehold;
    legg('/vedlikehold', {
      tittel: s.tittel(nok(v.nettside.pris, sprak)), beskrivelse: s.beskrivelse(nok(v.nettside.pris, sprak), nok(v.app[0].pris, sprak)), ekstraHode: valutaHode, brodsmuler: [[s.smule, L('/vedlikehold')]],
      innhold: `
<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1>
<p class="ingress">${s.ingress}</p></div></section>
<section><div class="ramme"><h2 class="skjult-tittel">${s.skjult}</h2>
  <div class="pakker">
    <article class="pakke fram"><h3>${s.pakker[0].navn}</h3><div class="fra">${F.fra} ${n(v.nettside.pris)} <small>${s.perMnd}</small></div>${hake(s.pakker[0].punkter)}<a class="knapp omriss" href="${kontakt('tjeneste=videreutvikling')}">${s.knapp}</a></article>
    ${v.app.map((a, i) => `<article class="pakke${i === 1 ? ' fremhevet' : ''} fram">${i === 1 ? `<span class="etikett">${F.mestValgt}</span>` : ''}<h3>${s.pakker[i + 1].navn}</h3><div class="fra">${F.fra} ${n(a.pris)} <small>${s.perMnd}</small></div>${hake(s.pakker[i + 1].punkter)}<a class="knapp ${i === 1 ? 'prim' : 'omriss'}" href="${kontakt('tjeneste=videreutvikling')}">${s.knapp}</a></article>`).join('')}
  </div>
  <p class="forbehold">${F.mvaInfo}</p>
</div></section>
<section class="flate"><div class="ramme smal">
  <div class="fram"><span class="overtittel">${s.avgrensning.over}</span><h2>${s.avgrensning.h2}</h2>
  ${hake(s.avgrensning.punkter)}</div>
</div></section>
${avsl(s.avslutt)}`,
    });
  }

  /* ---------- Prosjekter ---------- */
  {
    const s = S.prosjekter;
    legg('/prosjekter', {
      tittel: s.tittel, beskrivelse: s.beskrivelse, brodsmuler: [[s.smule, L('/prosjekter')]],
      innhold: `
<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1>
<p class="ingress">${s.ingress}</p></div></section>
<section><div class="ramme"><h2 class="skjult-tittel">${s.alle}</h2>
  <div class="filter" role="group" aria-label="${s.filterEtikett}">
    ${s.filter.map(([k, t], i) => `<button type="button" data-filter="${k}" aria-pressed="${i === 0}">${t}</button>`).join('\n    ')}
  </div>
  <div class="prosjekter" id="prosjektliste">${PROSJEKTER.map((p) => prosjektkort(P(p.id))).join('')}</div>
</div></section>
${avsl()}`,
    });

    for (const base of PROSJEKTER) {
      const id = '/prosjekter/' + base.id;
      if (!rute(id, sprak)) continue;
      if (base.id === 'northcast' && northcast) {
        const ns = northcastProsjektside(northcast, NC, rute(id, sprak));
        legg(id, { ...ns, sti: rute(id, sprak), brodsmuler: [[s.smule, L('/prosjekter')], ['Northcast', L(id)]] });
        continue;
      }
      const p = P(base.id);
      const brede = p.bilder.filter((b) => b.bred);
      const mobil = p.bilder.filter((b) => !b.bred);
      const kalorivennSalg = base.id === 'kalorivenn' && kalorivenn;
      const galleri = p.manglerBilder
        ? `<div class="mangler fram"><strong>${s.side.mangler}</strong> ${s.side.manglerTekst(p.navn)}</div>`
        : `${brede.length ? `<div class="galleri bred">${brede.map((b, i) => `<figure class="fram">${nettleser(b.src, b.alt, b.adresse, 1200, 750, T.ui.forstorr)}<figcaption>${b.tekst}</figcaption></figure>${mobil[i] ? `<figure class="fram">${telefon(mobil[i].src, mobil[i].alt, '', T.ui.forstorr)}<figcaption>${mobil[i].tekst}</figcaption></figure>` : ''}`).join('')}</div>`
          : `<div class="galleri">${mobil.map((b) => `<figure class="fram">${telefon(b.src, b.alt, '', T.ui.forstorr)}<figcaption>${b.tekst}</figcaption></figure>`).join('')}</div>`}`;
      const cta = p.cta ? { ...p.cta, lenke: kontakt(p.cta.q) } : null;
      legg(id, {
        tittel: (kalorivennSalg ? T.kalorivenn.sideTittel : p.tittel) + ' | Vortex Labs Norway',
        beskrivelse: kalorivennSalg ? T.kalorivenn.sideBeskrivelse : p.beskrivelse,
        bilde: p.ogBilde, ekstraHode: kalorivennSalg ? valutaHode : '', brodsmuler: [[s.smule, L('/prosjekter')], [p.navn, L(id)]],
        innhold: `${kalorivennSalg ? kampanje(L(id), ['kalorivenn']) : ''}
${kalorivennSalg ? `<section class="tett"><div class="ramme">
  <p><a href="${L('/kjop-app', '#kalorivenn')}">${T.kalorivenn.tilbake}</a></p>
  ${kalorivennPresentasjon(kalorivenn, p, true, KV)}
  <p>${p.lenker.filter(([href]) => !href.startsWith('https://apps.apple.com/')).map(([href, navn]) => `<a href="${esc(href)}">${esc(navn)}</a>`).join(' · ')}</p>
</div></section>` : `<section class="hero liten">${virvel}<div class="ramme">
  <p style="margin:0 0 14px"><a href="${L('/prosjekter')}" style="color:rgba(255,255,255,.7)">${s.side.tilbake}</a></p>
  <div class="case-hode">${p.ikon ? `<img src="${p.ikon}" alt="${s.side.ikonAlt(p.navn)}" width="72" height="72">` : ''}<div><span class="merkelapp">${p.type} · ${p.status}</span></div></div>
  <h1>${p.h1 || p.navn}</h1><p class="ingress">${p.ingress}</p>
  ${p.lenker.length || cta ? `<div class="knapper">${p.lenker.map(([h, t], i) => `<a class="knapp ${i === 0 ? 'prim' : 'sek'}" href="${h}" rel="noopener">${t}</a>`).join('')}${cta ? `<a class="knapp sek" href="${cta.lenke}">${s.side.lignende}</a>` : ''}</div>` : ''}
</div></section>`}
<section><div class="ramme">${galleri}</div></section>${kalorivennSalg ? '\n' + kalorivennVilkar(T.kalorivenn) : ''}
<section class="flate"><div class="ramme rutenett r2">
  <div class="fram"><span class="overtittel">${s.side.funksjoner}</span><h2>${s.side.hvaGjor(p.navn)}</h2>${hake(p.funksjoner)}<p class="forbehold">${p.personvern}</p></div>
  <div class="fram"><span class="overtittel">${s.side.teknisk}</span><h2>${s.side.utfordringer}</h2>${p.utfordringer.map(([t, b]) => `<div class="utfordring" style="margin-bottom:18px"><h3 style="margin:0 0 4px">${t}</h3><p style="margin:0;color:var(--dempet)">${b}</p></div>`).join('')}</div>
</div></section>
${p.flyt ? `<section><div class="ramme"><div class="seksjonstopp fram"><span class="overtittel">${s.side.flyt}</span><h2>${p.flyt.tittel}</h2><p class="lead">${p.flyt.ingress}</p></div><ol class="steg">${p.flyt.steg.map(([t, b]) => `<li class="fram"><h3>${t}</h3><p>${b}</p></li>`).join('')}</ol></div></section>` : ''}
<section class="tett"><div class="ramme"><div class="fram"><span class="overtittel">${s.side.forDeg}</span><h2>${s.side.kanLage}</h2></div><div class="rutenett r4" style="margin-top:20px">${p.leverer.map((l) => `<div class="kort fram"><p style="color:var(--tekst);font-weight:600">${l}</p></div>`).join('')}</div></div></section>
${cta ? avslutt(cta.tittel, cta.knapp, cta.tekst, cta.lenke) : avsl()}`,
      });
    }
  }

  /* ---------- Apper til salgs ---------- */
  {
    const s = S.kjopApp;
    legg('/kjop-app', {
      tittel: s.tittel, beskrivelse: s.beskrivelse, ekstraHode: valutaHode, brodsmuler: [[s.smule, L('/kjop-app')]],
      innhold: `${kampanje(L('/kjop-app'))}
<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1>
<p class="ingress">${s.ingress}</p>
<div class="knapper"><a class="knapp prim" href="#katalog">${s.seKatalog}</a><a class="knapp sek" href="${kontakt('tjeneste=interesseliste')}">${s.interesse}</a></div></div></section>
<section><div class="ramme">
  <div class="seksjonstopp fram"><span class="overtittel">${s.eier.over}</span><h2>${s.eier.h2}</h2><p class="lead">${s.eier.lead}</p></div>
  <div class="rutenett r3">
    ${Object.keys(salg.kategorier).map((k, i) => `<div class="kort fram"><div class="ikon">${([ikon.app, ikon.nett, ikon.pris][i] || ikon.app)}</div><h3>${T.salg.kategorier[k].navn}</h3><p>${T.salg.kategorier[k].tekst}</p></div>`).join('')}
  </div>
</div></section>
<section class="flate" id="katalog"><div class="ramme">
  <div class="seksjonstopp fram"><span class="overtittel">${s.katalog.over}</span><h2>${s.katalog.h2}</h2><p class="lead">${s.katalog.lead}</p></div>
  ${valutavelger}
  ${northcast ? northcastPresentasjon(northcast, false, NC) : ''}${kalorivenn ? '\n  ' + kalorivennPresentasjon(kalorivenn, PROSJEKTER.find((p) => p.id === kalorivenn.id), false, KV) : ''}
</div></section>
<section id="modeller"><div class="ramme">
  <div class="seksjonstopp fram"><span class="overtittel">${s.modeller.over}</span><h2>${s.modeller.h2}</h2><p class="lead">${s.modeller.lead}</p></div>
  <div class="rutenett r3">${Object.keys(salg.kjopsmodeller).map((m) => `<div class="kort fram"><h3>${T.salg.kjopsmodeller[m].navn}</h3><p>${T.salg.kjopsmodeller[m].tekst}</p></div>`).join('')}</div>
</div></section>
<section class="flate"><div class="ramme rutenett r2">
  <div class="fram"><span class="overtittel">${s.overtar.over}</span><h2>${s.overtar.h2}</h2>
  ${hake(s.overtar.punkter)}
  <p class="forbehold">${s.overtar.merknad}</p></div>
  <div class="fram"><span class="overtittel">${s.inntekter.over}</span><h2>${s.inntekter.h2}</h2><p class="lead">${s.inntekter.lead}</p></div>
</div></section>
<section class="tett"><div class="ramme rutenett r2">
  <div class="fram"><span class="overtittel">${s.vilkar.over}</span><h2>${s.vilkar.h2}</h2>${hake(s.vilkar.punkter)}</div>
  <div class="fram"><span class="overtittel">${s.interesseliste.over}</span><h2>${s.interesseliste.h2}</h2><p class="lead">${s.interesseliste.lead}</p><p style="margin-top:18px"><a class="knapp prim" href="${kontakt('tjeneste=interesseliste')}">${s.interesse}</a></p></div>
</div></section>
${avsl(s.avslutt, kontakt('tjeneste=kjop-app'))}`,
    });
  }

  /* ---------- Tjenester (landingssider) og oversikt ---------- */
  {
    const tp = (id) => priser.tillegg.find((x) => x.id === id).pris;
    const ctx = { g, pk, v, n: (b, ren) => (ren ? nok(b, sprak) : n(b)), t: (id) => nok(tp(id), sprak), tp, priser };
    const LL = {
      ui: T.landing, belop: n, sprak,
      kontakt: (tj, sti) => kontakt(`tjeneste=${tj}&amp;kilde=${encodeURIComponent(sti.replace(/\/?$/, '/'))}`),
      href: (id) => { try { return lenke(id, sprak); } catch { return null; } },
      tillegg: (x) => T.tillegg[x.id],
      prosjekt: (id) => P(id),
    };
    const tjenester = T.tjenester(ctx);
    const smuleTj = [T.tjenesteOversikt.smule, L('/tjenester')];
    for (const d of tjenester) {
      const sti = rute(d.id, sprak);
      const brodsmuler = d.foreldre ? [smuleTj, [d.foreldre[1], L(d.foreldre[0])], [d.navn, L(d.id)]] : [smuleTj, [d.navn, L(d.id)]];
      const side = landingsside({ ...d, sti, brodsmuler }, { pk, priser }, LL);
      legg(d.id, { ...side, ekstraHode: valutaHode });
    }
    // Bransjesider og oversikt
    const bransjer = T.bransjer(ctx);
    const smuleBr = [T.bransjeOversikt.smule, L('/bransjer')];
    for (const d of bransjer) {
      const side = landingsside({ ...d, sti: rute(d.id, sprak), brodsmuler: [smuleBr, [d.navn, L(d.id)]] }, { pk, priser }, LL);
      legg(d.id, { ...side, ekstraHode: valutaHode });
    }
    {
      const b = T.bransjeOversikt;
      legg('/bransjer', {
        tittel: b.tittel, beskrivelse: b.beskrivelse, brodsmuler: [smuleBr],
        innhold: `
<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${b.merkelapp}</span><h1>${b.h1}</h1><p class="ingress">${b.ingress}</p></div></section>
<section><div class="ramme"><h2 class="skjult-tittel">${b.skjult}</h2><div class="rutenett r3">
  ${bransjer.map((d) => `<a class="kort lenke fram" href="${L(d.id)}"><h3>${d.navn}</h3><p>${esc(d.beskrivelse)}</p><span class="mer">${b.merLes}</span></a>`).join('')}
  <a class="kort lenke fram" href="${L('/')}"><h3>${b.smaabedrifter[0]}</h3><p>${b.smaabedrifter[1]}</p><span class="mer">${b.smaabedrifter[2]}</span></a>
</div></div></section>
${avsl(b.avslutt)}`,
      });
    }
    // Artikler og oversikt
    {
      const AU = T.artikkelUi;
      const PUBLISERT = '2026-11-28';
      const lenkeMedAnker = (h) => L(h.split('#')[0], h.includes('#') ? '#' + h.split('#')[1] : '');
      const a = (h, tekst) => `<a href="${lenkeMedAnker(h)}">${tekst}</a>`;
      const art = T.artikler({ ...ctx, a });
      const smuleArt = [T.artikkelOversikt.smule, L('/artikler')];
      for (const x of art) {
        const id = '/artikler/' + x.id;
        const sti = rute(id, sprak);
        legg(id, {
          tittel: x.tittel + ' | Vortex Labs', beskrivelse: x.beskrivelse, ekstraHode: valutaHode,
          brodsmuler: [smuleArt, [x.h1.replace(/&shy;/g, ''), L(id)]],
          jsonld: [{ '@context': 'https://schema.org', '@type': 'Article', headline: x.h1.replace(/&shy;/g, ''), description: x.beskrivelse, datePublished: PUBLISERT, dateModified: PUBLISERT, inLanguage: sprak, author: { '@id': 'https://vortexlabs.no/#organisasjon' }, publisher: { '@id': 'https://vortexlabs.no/#organisasjon' }, mainEntityOfPage: 'https://vortexlabs.no' + sti + '/' }],
          innhold: `
<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${x.kategori}</span><h1>${x.h1}</h1><p class="ingress">${x.ingress}</p><p class="meta">${AU.publisert(dato(PUBLISERT, sprak))}</p></div></section>
<section><div class="ramme artikkel">
  <div class="oppsummert"><strong>${AU.oppsummert}</strong>${hake(x.oppsummert)}</div>
  ${x.seksjoner.map(([h, html]) => `<h2>${h}</h2>${html}`).join('\n  ')}
  ${x.kilder ? `<h2>${AU.kilder}</h2><ul class="kilder">${x.kilder.map(([u, nv]) => `<li><a href="${u}" rel="noopener">${nv}</a></li>`).join('')}</ul>` : ''}
  <h2>${AU.lesOgsa}</h2><ul class="lenkeliste">${x.relatert.filter(([h]) => rute(h.split('#')[0], sprak)).map(([h, nv]) => `<li><a href="${lenkeMedAnker(h)}">${nv}</a></li>`).join('')}</ul>
</div></section>
${avslutt(x.cta.tekst, x.cta.knapp, AU.gratis, kontakt(`tjeneste=${x.cta.tjeneste}&amp;kilde=${encodeURIComponent(sti + '/')}`))}`,
        });
      }
      const o = T.artikkelOversikt;
      const kategorier = [...new Set(art.map((x) => x.kategori))];
      legg('/artikler', {
        tittel: o.tittel, beskrivelse: o.beskrivelse, brodsmuler: [smuleArt],
        innhold: `
<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${o.merkelapp}</span><h1>${o.h1}</h1><p class="ingress">${o.ingress}</p></div></section>
${kategorier.map((k) => `<section class="tett"><div class="ramme"><h2>${k}</h2><div class="rutenett r3">${art.filter((x) => x.kategori === k).map((x) => `<a class="kort lenke fram" href="${L('/artikler/' + x.id)}"><h3>${x.h1}</h3><p>${esc(x.beskrivelse)}</p><span class="mer">${AU.lesArtikkel}</span></a>`).join('')}</div></div></section>`).join('')}
${avsl()}`,
      });
    }
    const o = T.tjenesteOversikt;
    const tj = (id) => tjenester.find((d) => d.id === id);
    const kortTj = (id) => [L(id), tj(id).navn, tj(id).beskrivelse];
    const grupper = [
      [o.grupper.nettsider, ikon.nett, [[L('/nettsider'), o.hoved.nettsider[0], o.hoved.nettsider[1](nok(g.nettside, sprak))], ...['/tjenester/modernisering-av-nettside', '/tjenester/nettside-med-booking', '/tjenester/nettside-med-priskalkulator', '/tjenester/sokemotoroptimalisering'].map(kortTj)]],
      [o.grupper.apper, ikon.app, [[L('/apputvikling'), o.hoved.apputvikling[0], o.hoved.apputvikling[1](nok(g.mobilapp, sprak))], ...['/apputvikling/iphone', '/apputvikling/android'].map(kortTj), [L('/kjop-app'), o.hoved.kjopApp[0], o.hoved.kjopApp[1]]]],
      [o.grupper.system, ikon.system, [[L('/bedriftssystemer'), o.hoved.bedriftssystemer[0], o.hoved.bedriftssystemer[1](nok(g.webapp, sprak))], ...['/tjenester/kundeportal', '/tjenester/administrasjonssystem', '/tjenester/ai-losninger'].map(kortTj)]],
      [o.grupper.drift, ikon.verktoy, [[L('/vedlikehold'), o.hoved.vedlikehold[0], o.hoved.vedlikehold[1](nok(v.nettside.pris, sprak))]]],
    ];
    legg('/tjenester', {
      tittel: o.tittel, beskrivelse: o.beskrivelse, brodsmuler: [smuleTj],
      innhold: `
<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${o.merkelapp}</span><h1>${o.h1}</h1><p class="ingress">${o.ingress}</p><div class="knapper"><a class="knapp prim" href="${kontakt('tjeneste=designforslag')}">${F.designforslag}</a><a class="knapp sek" href="${L('/priser')}">${o.seePriser}</a></div></div></section>
${grupper.map(([navn, ik, liste]) => `<section class="tett"><div class="ramme"><h2 style="display:flex;align-items:center;gap:12px"><span class="ikon" style="margin:0">${ik}</span>${navn}</h2><div class="rutenett r3">${liste.map(([h, tit, b]) => `<a class="kort lenke fram" href="${h}"><h3>${tit}</h3><p>${esc(b)}</p><span class="mer">${o.merLes}</span></a>`).join('')}</div></div></section>`).join('')}
${avsl()}`,
    });
  }

  /* ---------- Om oss ---------- */
  {
    const s = S.omOss;
    legg('/om-oss', {
      tittel: s.tittel, beskrivelse: s.beskrivelse, brodsmuler: [[s.smule, L('/om-oss')]],
      innhold: `
<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1>
<p class="ingress">${s.ingress}</p></div></section>
<section><div class="ramme rutenett r2">
  <div class="fram"><span class="overtittel">${s.hvem.over}</span><h2>${s.hvem.h2}</h2>${s.hvem.avsnitt.map((a, i) => `<p class="lead"${i ? ' style="margin-top:14px"' : ''}>${a}</p>`).join('')}</div>
  <div class="kort fram"><h3>${s.firma.h3}</h3><dl style="display:grid;gap:10px;margin:14px 0 0">
    <div><dt style="color:var(--dempet);font-size:.85rem">${s.firma.merke}</dt><dd style="margin:0">${FIRMA.merke}</dd></div>
    <div><dt style="color:var(--dempet);font-size:.85rem">${s.firma.foretak}</dt><dd style="margin:0">${FIRMA.navn} (${s.firma.form})</dd></div>
    <div><dt style="color:var(--dempet);font-size:.85rem">${s.firma.orgnr}</dt><dd style="margin:0">${FIRMA.orgnr}, ${s.firma.mvaReg}</dd></div>
    <div><dt style="color:var(--dempet);font-size:.85rem">${s.firma.adresse}</dt><dd style="margin:0">${FIRMA.adresse}, ${s.firma.land}</dd></div>
    <div><dt style="color:var(--dempet);font-size:.85rem">${s.firma.epost}</dt><dd style="margin:0"><a href="mailto:${EPOST}">${EPOST}</a></dd></div>
  </dl></div>
</div></section>
<section class="flate"><div class="ramme">
  <div class="seksjonstopp fram"><span class="overtittel">${s.jobber.over}</span><h2>${s.jobber.h2}</h2></div>
  ${hvorforMer}
</div></section>
${avsl()}`,
    });
  }

  /* ---------- Kontakt ---------- */
  {
    const s = S.kontakt;
    const skjemaKlart = Boolean(nettsted.skjemaEndepunkt && nettsted.turnstileNokkel);
    legg('/kontakt', {
      tittel: s.tittel, beskrivelse: s.beskrivelse, brodsmuler: [[s.smule, L('/kontakt')]],
      skjemaOpphav: skjemaKlart ? new URL(nettsted.skjemaEndepunkt).origin : '',
      ekstraHode: skjemaKlart ? `<meta name="skjema-endepunkt" content="${esc(nettsted.skjemaEndepunkt)}">` : '',
      innhold: `
<section class="hero liten">${virvel}<div class="ramme"><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1>
<p class="ingress">${s.ingress(`<a href="mailto:${EPOST}" style="color:var(--mynte)">${EPOST}</a>`)}</p></div></section>
<section><div class="ramme smal">
  <form class="skjema" id="tilbudsskjema" method="post" novalidate>
    <div class="estimatboks" id="estimat" hidden></div>
    <div class="felt"><label for="navn">${s.felt.navn}</label><input id="navn" name="navn" autocomplete="name" required maxlength="100"><span class="feil" id="navn-feil"></span></div>
    <div class="felt"><label for="bedrift">${s.felt.bedrift}</label><input id="bedrift" name="bedrift" autocomplete="organization" required maxlength="150"><span class="feil" id="bedrift-feil"></span></div>
    <div class="felt"><label for="epost">${s.felt.epost}</label><input id="epost" name="epost" type="email" autocomplete="email" required maxlength="200"><span class="feil" id="epost-feil"></span></div>
    <div class="felt"><label for="telefon">${s.felt.telefon} <small>${s.valgfritt}</small></label><input id="telefon" name="telefon" type="tel" autocomplete="tel" maxlength="30" placeholder="${s.felt.telefonEksempel}"><span class="feil" id="telefon-feil"></span></div>
    <div class="felt"><label for="land">${s.felt.land} <small>${s.valgfritt}</small></label><input id="land" name="land" autocomplete="country-name" maxlength="80"><span class="feil" id="land-feil"></span></div>
    <div class="felt"><label for="nettside">${s.felt.nettside} <small>${s.valgfritt}</small></label><input id="nettside" name="nettside" type="url" placeholder="https://" maxlength="300"><span class="feil" id="nettside-feil"></span></div>
    <div class="felt hel"><label for="tjeneste">${s.felt.tjeneste}</label><select id="tjeneste" name="tjeneste" required><option value="">${s.velg}</option>${s.tjenester.filter(([v]) => northcast || !v.startsWith('northcast-')).map(([val, t]) => `<option value="${val}">${t}</option>`).join('')}</select><span class="feil" id="tjeneste-feil"></span></div>
    <div class="felt hel" id="kjopsmodell-felt" hidden><label for="kjopsmodell">${s.felt.kjopsmodell}</label><select id="kjopsmodell" name="kjopsmodell"><option value="">${s.velg}</option>${Object.keys(salg.kjopsmodeller).map((k) => `<option value="${k}">${T.salg.kjopsmodeller[k].navn}</option>`).join('')}<option value="apen">${s.apen}</option></select></div>
    <div class="felt hel"><label for="beskrivelse">${s.felt.beskrivelse}</label><textarea id="beskrivelse" name="beskrivelse" required maxlength="5000" placeholder="${s.felt.beskrivelseHint}"></textarea><span class="feil" id="beskrivelse-feil"></span></div>
    <div class="felt hel"><label for="funksjoner">${s.felt.funksjoner} <small>${s.valgfritt}</small></label><textarea id="funksjoner" name="funksjoner" maxlength="2000" style="min-height:90px"></textarea></div>
    <div class="felt"><label for="budsjett">${s.felt.budsjett} <small>${s.valgfritt}</small></label><select id="budsjett" name="budsjett"><option value="">${s.budsjett[0]}</option>${s.budsjett.slice(1).map((b) => `<option>${b}</option>`).join('')}</select></div>
    <div class="felt"><label for="leveringstid">${s.felt.leveringstid} <small>${s.valgfritt}</small></label><select id="leveringstid" name="leveringstid"><option value="">${s.leveringstid[0]}</option>${s.leveringstid.slice(1).map((b) => `<option>${b}</option>`).join('')}</select></div>
    <div class="honning" aria-hidden="true"><label for="firmanettsted">${s.honning}</label><input id="firmanettsted" name="firmanettsted" tabindex="-1" autocomplete="off"></div>
    <input type="hidden" name="estimat" id="estimat-felt"><input type="hidden" name="kilde" id="kilde-felt"><input type="hidden" name="sprak" value="${sprak}">
    <p class="felt hel" style="color:var(--dempet);font-size:.9rem;margin:0">${s.personvern(L('/personvern'))}</p>
    ${skjemaKlart ? `<div class="felt hel" id="skjema-sikkerhet" data-sitekey="${esc(nettsted.turnstileNokkel)}"></div><noscript><p class="felt hel">${s.noscript}</p></noscript>` : `<p class="felt hel">${s.utilgjengelig}</p>`}
    <div class="felt hel"><button class="knapp prim" type="submit" id="send-knapp" disabled>${s.send}</button></div>
    <div class="skjemastatus" id="skjemastatus" role="status" tabindex="-1"></div>
  </form>
</div></section>`,
    });
  }

  /* ---------- Personvern ---------- */
  {
    const s = S.personvern;
    const skjemaKlart = Boolean(nettsted.skjemaEndepunkt && nettsted.turnstileNokkel);
    legg('/personvern', {
      tittel: s.tittel, beskrivelse: s.beskrivelse, brodsmuler: [[s.smule, L('/personvern')]],
      innhold: `
<section class="hero liten"><div class="ramme"><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1><p class="ingress">${s.ingress(nettsted.personvernDatoIso ? dato(nettsted.personvernDatoIso, sprak) : nettsted.personvernDato)}</p></div></section>
<section><div class="ramme smal prosa">
  ${s.innhold({ FIRMA, EPOST, skjemaKlart })}
  <div class="samtykke-personvern krever-js"><p data-samtykke-status role="status" style="flex-basis:100%;margin:0"></p><button type="button" class="knapp omriss" data-samtykke="avsla">${s.avsla}</button><button type="button" class="knapp omriss" data-samtykke="godta">${s.godta}</button></div>
  <noscript><p>${s.noscript}</p></noscript>
  ${s.etter({ skjemaKlart })}
</div></section>`,
    });
  }

  /* ---------- Språkegne sider: Impressum (bare tysk) ---------- */
  if (sprak === 'de') {
    const s = impressum({ FIRMA, EPOST, kontakt: kontakt(), personvern: L('/personvern') });
    legg('/impressum', {
      tittel: s.tittel, beskrivelse: s.beskrivelse, brodsmuler: [[s.smule, L('/impressum')]],
      innhold: `
<section class="hero liten"><div class="ramme"><span class="merkelapp">${s.merkelapp}</span><h1>${s.h1}</h1><p class="ingress">${s.ingress}</p></div></section>
<section><div class="ramme smal prosa">
  ${s.innhold}
</div></section>`,
    });
  }

  return sider;
}
