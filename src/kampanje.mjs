// Tidsavgrensede kampanjepriser for apper til salgs (config/salg.json: produkt.kampanje).
// Kampanjeprisen vises bare fra og med start til og med slutt. assets/app.js skjuler den
// automatisk etter sluttdato, så siden faller tilbake til ordinær prisantydning uten nytt bygg.
// Beløp og periode kommer alltid fra config/salg.json. Bare tekstene (KT) varierer med språket.
import { esc, kr } from './layout.mjs';
import { dato, nok } from './i18n/sprak.mjs';

export const datoTekst = (iso) => dato(iso, 'nb');
const ISO = /^\d{4}-\d{2}-\d{2}$/;

// Kampanjetekster per språk. navn: null betyr navnet fra konfigurasjonen (norsk).
export const KAMPANJETEKST = {
  nb: { navn: null, frist: (slutt) => `Tidsbegrenset tilbud – gjelder til og med ${dato(slutt, 'nb', false)}`, utloper: 'Utløper om', knapp: 'Benytt åpningstilbudet', eksMva: 'eks. mva.', belop: kr, valuta: false },
  en: { navn: 'Launch offer', frist: (slutt) => `Limited-time offer – valid until ${dato(slutt, 'en', false)} (Norwegian time)`, utloper: 'Ends in', knapp: 'Request this offer', eksMva: 'excl. VAT', belop: (n) => nok(n, 'en'), valuta: true },
  de: { navn: 'Eröffnungsangebot', frist: (slutt) => `Zeitlich begrenztes Angebot – gültig bis einschließlich ${dato(slutt, 'de', false)} (norwegische Zeit)`, utloper: 'Endet in', knapp: 'Angebot anfragen', eksMva: 'zzgl. MwSt.', belop: (n) => nok(n, 'de'), valuta: true },
};
const kampanjenavn = (k, KT) => KT.navn || k.navn;
// data-nok gir grunnlag for veiledende omregning i andre valutaer (bare på oversatte sider).
const nokAttr = (KT, n) => (KT.valuta ? ` data-nok="${n}"` : '');

// Dagens dato i Norge (byggetidspunkt).
export const idagNorge = (naa = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' }).format(naa);

export function kontrollerKampanje(produkt) {
  const k = produkt.kampanje;
  if (!k) return;
  if (!ISO.test(k.start) || !ISO.test(k.slutt) || k.start > k.slutt) throw new Error(`${produkt.id}: ugyldig kampanjeperiode`);
  if (!Number.isInteger(k.belop) || k.belop <= 0) throw new Error(`${produkt.id}: ugyldig kampanjepris`);
  if (!k.navn) throw new Error(`${produkt.id}: kampanjen mangler navn`);
}

// Kampanjen gjelder på byggedatoen (og er ikke utløpt).
export const aktivKampanje = (produkt, idag = idagNorge()) => {
  const k = produkt.kampanje;
  return k && k.start <= idag && idag <= k.slutt ? k : null;
};

// Prisrader i faktaboksen. Med aktiv kampanje: kampanjepris og periode, og ordinær prisantydning
// skjult til kampanjen er over.
export function prisRader(produkt, etikett = 'Prisantydning', KT = KAMPANJETEKST.nb) {
  const ordinaer = `<span${nokAttr(KT, produkt.pris.belop)}>${KT.belop(produkt.pris.belop)}</span> ${KT.eksMva}`;
  const enkel = KT.valuta ? ordinaer : `${kr(produkt.pris.belop)} eks. mva.`;
  const k = aktivKampanje(produkt);
  if (!k) return { html: `<div><dt>${etikett}</dt><dd class="northcast-pris">${enkel}</dd></div>`, gjeldende: enkel };
  const kamp = KT.valuta ? `<span${nokAttr(KT, k.belop)}>${KT.belop(k.belop)}</span> ${KT.eksMva}` : `${kr(k.belop)} eks. mva.`;
  return {
    html: `<div class="kampanje-fakta" data-kampanje-slutt="${k.slutt}"><dt><span class="kampanje-merke">${esc(kampanjenavn(k, KT))}</span></dt><dd class="northcast-pris">${kamp}</dd><dd class="kampanje-periode">${KT.frist(k.slutt)}</dd></div>
      <div data-kampanje-etter="${k.slutt}" hidden><dt>${etikett}</dt><dd class="northcast-pris">${enkel}</dd></div>`,
    gjeldende: kamp,
  };
}

export const fristTekst = (k, KT = KAMPANJETEKST.nb) => KT.frist(k.slutt);

// Tidspunktet kampanjen utløper: midnatt norsk tid etter sluttdatoen, med riktig tidssoneforskyvning.
export function utlopTidspunkt(slutt) {
  const d = new Date(slutt + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + 1);
  const dag = d.toISOString().slice(0, 10);
  const del = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Oslo', timeZoneName: 'longOffset' }).formatToParts(new Date(dag + 'T00:00:00Z')).find((p) => p.type === 'timeZoneName');
  const forskyvning = (del ? del.value.replace('GMT', '') : '') || '+00:00';
  return `${dag}T00:00:00${forskyvning}`;
}

// Kampanjestripe øverst på siden. tilbud: [{ produkt, sti, kontakt }]. Tom streng uten aktiv kampanje.
export function kampanjeBanner(tilbud, KT = KAMPANJETEKST.nb) {
  const aktive = tilbud.filter((t) => t.produkt && aktivKampanje(t.produkt));
  if (!aktive.length) return '';
  const k = aktivKampanje(aktive[0].produkt);
  const slutt = aktive.map((t) => t.produkt.kampanje.slutt).sort().at(-1);
  return `<section class="kampanjebanner" data-kampanje-slutt="${slutt}" aria-label="${esc(kampanjenavn(k, KT))}">
  <div class="ramme">
    <div class="kampanje-info">
      <span class="kampanje-merke">${esc(kampanjenavn(k, KT))}</span>
      <p class="kampanje-frist">${KT.frist(k.slutt)}</p>
      <p class="kampanje-nedtelling" data-nedtelling="${utlopTidspunkt(slutt)}" hidden>${KT.utloper} <span></span></p>
    </div>
    <ul class="kampanje-tilbud">
      ${aktive.map((t) => `<li data-kampanje-slutt="${t.produkt.kampanje.slutt}">
        <span class="kampanje-produkt">${t.sti ? `<a href="${t.sti}">${esc(t.produkt.navn)}</a>` : esc(t.produkt.navn)}</span>
        <span class="kampanje-pris">${KT.valuta ? `<span${nokAttr(KT, t.produkt.kampanje.belop)}>${KT.belop(t.produkt.kampanje.belop)}</span>` : kr(t.produkt.kampanje.belop)} <small>${KT.eksMva}</small></span>
        <a class="knapp prim" href="${t.kontakt}" data-maal="kampanje" data-produkt="${t.produkt.id}">${KT.knapp}</a>
      </li>`).join('\n      ')}
    </ul>
  </div>
</section>`;
}
