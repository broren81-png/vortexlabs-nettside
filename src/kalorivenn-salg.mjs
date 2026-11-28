import { esc } from './layout.mjs';
import { prisRader, KAMPANJETEKST } from './kampanje.mjs';

// Norsk tekst. Oversettelser har samme form og ligger i src/i18n/<språk>/. Beløp og status kommer fra config/salg.json.
export const tekst = {
  appStore: 'https://apps.apple.com/no/app/kalorivenn/id6830372881?l=nb',
  tittelDetalj: 'KaloriVenn – din inngang til digitalt produkteierskap',
  kategori: 'Publisert kostholdsapp til salgs',
  lead: 'KaloriVenn kobler sammen det du kjøper, det du har i kjøleskapet og det du spiser. Les inn en kvittering for å fylle det digitale kjøleskapet, planlegg ukas middager og logg måltider med kalorier og næringsinnhold.',
  pris: 'Prisantydning',
  fakta: [['iPhone og iPad', 'Publisert i App Store'], ['Android', 'Under testing']],
  salgsmodellEtikett: 'Salgsmodell', salgsmodell: null, // null = config/salg.json
  support: '12 måneders avgrenset teknisk support inkludert',
  kjop: 'Meld kjøpsinteresse', seApp: 'Se appen i App Store',
  merLenke: 'Se skjermbilder, funksjoner og salgsvilkår →',
  logoAlt: 'KaloriVenn-logo',
  vilkar: [
    ['Hva skiller KaloriVenn ut?', [
      'En kvittering kan fylle kjøleskapet i appen. Derfra kan du registrere mat du bruker, få middagsforslag basert på det du har med Premium og legge ingredienser fra ukas middagsplan i handlelista. Med Premium Familie kan husstanden dele både handlelista og middagsplanen.',
      'KaloriVenn er innstegsmodellen for kjøpere som vil overta et publisert produkt med en etablert abonnementsmodell. Appen kan passe for treningssentre, personlige trenere og andre som vil bygge videre på et produkt for matregistrering og planlegging.',
    ]],
    ['Overtakelse og teknisk support', [
      'Omfanget av teknisk support avtales ved kjøp. Supportperioden på 12 måneder starter ved overtakelse. Kjøper kan drive appen selv eller inngå en frivillig avtale med Vortex Labs om videre teknisk drift og utvikling.',
      'Overføring av kildekode, merkevare, App Store-oppføring, RevenueCat, abonnementer og eventuelle brukerdata avklares i avtalen med hensyn til personvern og leverandørenes vilkår.',
      'Vortex Labs fortsetter å drive, markedsføre og videreutvikle appen mens den er til salgs.',
    ]],
  ],
};

// Språkkontekst: tekster og adresser. Norsk er standard.
export const NB = { T: tekst, KT: KAMPANJETEKST.nb, kontakt: '/kontakt/', kjopApp: '/kjop-app/', prosjekt: null };

export function kalorivennPresentasjon(produkt, prosjekt, detalj = false, L = NB) {
  const T = L.T;
  const prosjektsti = L.prosjekt || produkt.prosjektsti + '/';
  const kilde = encodeURIComponent(detalj ? prosjektsti : L.kjopApp);
  const overskrift = detalj ? 'h1' : 'h3';
  const tittel = detalj ? T.tittelDetalj : produkt.navn;

  return `<article class="northcast-premium" id="kalorivenn"${detalj ? '' : ' style="margin-top:20px"'}>
  <div class="northcast-kopi">
    <p class="northcast-kategori">${T.kategori}</p>
    <${overskrift}>${esc(tittel)}</${overskrift}>
    <p class="northcast-lead">${T.lead}</p>
    <dl class="northcast-fakta">
      ${prisRader(produkt, T.pris, L.KT).html}
      ${T.fakta.map(([dt, dd]) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`).join('\n      ')}
      <div><dt>${T.salgsmodellEtikett}</dt><dd>${esc(T.salgsmodell || produkt.salgsmodell)}</dd></div>
    </dl>
    <p><strong>${T.support}</strong></p>
    <div class="knapper northcast-handlinger">
      <a class="knapp prim" href="${L.kontakt}?tjeneste=kjop-app&amp;produkt=kalorivenn&amp;kilde=${kilde}">${T.kjop}</a>
      <a class="knapp sek" href="${T.appStore}">${T.seApp}</a>
    </div>${detalj ? '' : `\n    <p class="northcast-detalj"><a href="${prosjektsti}">${T.merLenke}</a></p>`}
  </div>
  <figure class="northcast-profil"><img src="${esc(prosjekt.ikon)}" width="256" height="256" alt="${T.logoAlt}" ${detalj ? 'fetchpriority="high"' : 'loading="lazy"'}></figure>
</article>`;
}

export const kalorivennVilkar = (T = tekst) => `<section class="flate"><div class="ramme rutenett r2">
${T.vilkar.map(([h, avsnitt]) => `  <article class="kort">
    <h2>${h}</h2>
${avsnitt.map((a) => `    <p>${a}</p>`).join('\n')}
  </article>`).join('\n')}
</div></section>`;
export const kalorivennSalgsvilkar = kalorivennVilkar();
