import { esc, hake } from './layout.mjs';
import { prisRader, kampanjeBanner, KAMPANJETEKST } from './kampanje.mjs';

// Norsk produkttekst. Ruter, henvendelsestyper og beløp beholdes ved oversettelse.
// Oversettelser har samme form og ligger i src/i18n/<språk>/. Beløp og status kommer fra config/salg.json.
export const tekst = {
  tittel: 'Northcast – fiskeapp og campingapp til salgs',
  beskrivelse: 'Northcast er en premium friluftsapp for fiske, camping og bobil i Europa. iOS og Android under utvikling. Se salgsvilkår og be om privat demonstrasjon.',
  ingress: 'Finn fiskeplasser, sjekk hvor du kan parkere, og se hvor gangadkomsten starter. Northcast samler kart, lokal informasjon og treff for fiskere, campere og bobilreisende.',
  intro: 'Northcast utvikles for et internasjonalt marked med hovedfokus på Europa. Vi prioriterer Norge først og bygger videre land for land.',
  funksjoner: [
    ['Interaktive kart og GPS', 'Utforsk steder i mobilkartet, velg søkesentrum selv eller bruk GPS med tillatelse. Veibeskrivelse åpnes i en ekstern kartapp.'],
    ['Fiskeplasser og fiskearter', 'Stedsopplysninger kan inneholde fiskearter. Brukeren kan søke etter sted eller art.'],
    ['Camping og bobilparkering', 'Filtrer på oppgitt bobilparkering, overnattingsmulighet og fasiliteter. Status kan være ukjent.'],
    ['Parkering og gangadkomst', 'Fiskeplassen, parkeringspunktet og starten på gangadkomsten kan vises som separate punkter.'],
    ['Brukerprofiler', 'Brukerkonto med innlogging og eget visningsnavn i treffchatten.'],
    ['Brukergenerert innhold', 'Brukere kan opprette og redigere egne steder, lagre dem privat eller sende offentlige bidrag til vurdering.'],
    ['Moderering', 'Egne verktøy for gjennomgang av offentlige stedsbidrag og treff, samt håndtering av rapporter.'],
    ['Favoritter', 'Lagre steder og finn dem igjen i en egen favorittoversikt.'],
    ['Nærhetssøk', 'Søk rundt et valgt punkt eller din posisjon med radius på 5, 10, 25 eller 50 km.'],
    ['Fisketreff og arrangementer', 'Opprett, rediger eller avlys egne treff. Andre kan se aktuelle treff og melde seg på eller av.'],
    ['Fiskeregler og lokal informasjon', 'Viser kildelenker og status for lokale opplysninger og mulige fiskekort. Brukeren kan gå videre til kilden for å sjekke gjeldende regler.'],
  ],
  planlagt: [
    'Bredere europeisk dekning med avklarte datalisenser og landspesifikke regelkilder.',
    'Nærhetsvarsler om relevante steder underveis. Foreløpig finnes aktivt nærhetssøk i appen.',
    'Integrasjon med Apple CarPlay og Android Auto.',
  ],
  overtakelse: [
    'Komplett kildekode og teknisk dokumentasjon.',
    'Merkevare og grafisk materiell som omfattes av avtalen.',
    'Overførbare immaterielle rettigheter.',
    'Nødvendig teknisk infrastruktur der den kan overføres.',
    'Teknisk overlevering med avtalt omfang.',
  ],
  support: {
    tittel: '12 måneders teknisk support inkludert',
    avsnitt: [
      'Ved kjøp av Northcast inkluderer Vortex Labs ett års teknisk support fra avtalt overtakelsesdato. Dette gir kjøperen trygghet gjennom overtakelse, lansering og det første driftsåret.',
      'Supporten omfatter teknisk veiledning, avtalt feilretting, sikkerhetsoppdateringer og mindre kompatibilitetsoppdateringer innenfor avtalte rammer.',
      'Nye funksjoner, større endringer, nettsideutvikling og eksterne driftskostnader tilbys eller dekkes separat.',
      'Supportens detaljerte omfang fastsettes i kjøpsavtalen.',
      'Etter det første året kan kjøperen velge å inngå en frivillig vedlikeholds- og supportavtale med Vortex Labs.',
      'Ingen bindingstid eller obligatoriske løpende avtaler etter supportperioden.',
    ],
  },
  digitalPlattform: {
    tittel: 'Mulighet for en komplett digital plattform',
    ingress: 'Northcast er utviklet med ambisjoner om videre vekst og internasjonal ekspansjon.',
    innledning: 'Etter kjøperens ønsker kan konseptet utvides med:',
    utvidelser: [
      'Egen profesjonell nettside med Northcasts visuelle identitet.',
      'Interaktiv, nettbasert kartløsning.',
      'Integrasjon mellom nettsiden og mobilappen.',
      'Flerspråklig innhold for internasjonale markeder.',
      'Søkemotoroptimalisering (SEO).',
      'Integrerte administrasjonsverktøy.',
      'Løsninger for kommersielle samarbeidspartnere.',
    ],
    tilbud: 'Vortex Labs kan levere en komplett digital plattform tilpasset kjøperens kommersielle ambisjoner.',
    eierskap: 'Fullt eierskap. Full frihet. Mulighet for videre vekst.',
    avgrensning: 'Nettside og ytterligere funksjonalitet tilbys etter separat avtale og er ikke inkludert i prisen som er oppgitt for Northcast.',
    sporsmal: 'Ønsker du å diskutere mulighetene?',
    kontakt: 'Kontakt oss for en uforpliktende samtale og privat demonstrasjon.',
  },
  etiketter: { pris: 'Prisantydning:', plattform: 'Plattform', utvikling: 'Utviklingsstatus', salg: 'Salgsstatus', marked: 'Marked', salgsmodell: 'Salgsmodell' },
  prismerknad: 'Selgers ønskede pris. Ingen uavhengig verdivurdering.',
  merLenke: 'Se funksjoner, overtakelse og mulige utvidelser →',
  bildeAlt: 'Northcast-profilbilde med fjell, fiske og bobil',
  tilbake: '← Apper til salgs',
  implementert: 'Implementert i utviklingsversjonen',
  implementertMerknad: 'Funksjonene finnes i utviklingskoden. Lansering og full verifisering på telefon gjenstår.',
  planlagtTittel: 'Planlagte funksjoner og utvidelser',
  demoTittel: 'Privat demonstrasjon',
  demoTekst: 'Vi viser utviklingsversjonen og går gjennom funksjoner, teknisk oppsett og hva som gjenstår før lansering.',
  overtakelseTittel: 'Dette kan inngå i en full overtakelse',
  driftTittel: 'Drift og teknisk overlevering',
  driftAvsnitt: ['Kjøper kan eie og drive produktet selv. Videreutvikling tilbys som en valgfri tjeneste.', 'Før en avtale går vi gjennom rettigheter, tredjepartslisenser og tekniske avhengigheter, blant annet kart- og datakilder, skytjenester og utviklerkontoer. Oppgjør og overdragelse skjer etter skriftlig avtale.'],
  interessert: 'Interessert i Northcast?',
  produkt: null, // oversatte produktfelt (kategorinavn, plattform, ...). null = config/salg.json
  handlinger: [
    ['northcast-demo', 'Be om privat demonstrasjon'],
    ['northcast-kjop', 'Meld kjøpsinteresse'],
    ['northcast-info', 'Be om mer informasjon'],
  ],
};

export const northcastHenvendelser = tekst.handlinger.map(([id, navn]) => [id, 'Northcast – ' + navn]);

// Språkkontekst: tekster og adresser. Norsk er standard. Oversatte sider sender inn sin egen.
export const NB = { T: tekst, KT: KAMPANJETEKST.nb, kontakt: '/kontakt/', kjopApp: '/kjop-app/', prosjekt: '/prosjekter/northcast/' };
const northcastKontakt = (id, kilde, L = NB) => `${L.kontakt}?tjeneste=${id}&amp;produkt=northcast&amp;kilde=${encodeURIComponent(kilde)}`;
const kontakthandlinger = (kilde, L = NB) => `<div class="knapper northcast-handlinger">${L.T.handlinger.map(([id, navn], i) =>
  `<a class="knapp ${i === 0 ? 'prim' : 'sek'}" href="${northcastKontakt(id, kilde, L)}">${esc(navn)}</a>`).join('')}</div>`;

export function northcastPresentasjon(produkt, detalj = false, L = NB) {
  const T = L.T, e = T.etiketter, pf = { ...produkt, ...(T.produkt || {}) };
  const kilde = detalj ? L.prosjekt : L.kjopApp;
  const overskrift = detalj ? 'h1' : 'h3';
  return `<article class="northcast-premium">
  <div class="northcast-kopi">
    <p class="northcast-kategori">${esc(pf.kategorinavn)}</p>
    <${overskrift}>Northcast</${overskrift}>
    <p class="northcast-lead">${esc(T.ingress)}</p>
    <dl class="northcast-fakta">
      ${prisRader(produkt, e.pris, L.KT).html}
      <div><dt>${e.plattform}</dt><dd>${esc(pf.plattform)}</dd></div>
      <div><dt>${e.utvikling}</dt><dd>${esc(pf.utviklingsstatus)}</dd></div>
      <div><dt>${e.salg}</dt><dd>${esc(pf.salgsstatusTekst)}</dd></div>
      <div><dt>${e.marked}</dt><dd>${esc(pf.marked)}</dd></div>
      <div><dt>${e.salgsmodell}</dt><dd>${esc(pf.salgsmodell)}</dd></div>
    </dl>
    <p><strong>${esc(T.support.tittel)}</strong></p>
    <p class="northcast-prismerknad">${T.prismerknad}</p>
    ${kontakthandlinger(kilde, L)}${detalj ? '' : `<p class="northcast-detalj"><a href="${L.prosjekt}">${T.merLenke}</a></p>`}
  </div>
  <figure class="northcast-profil"><img src="${esc(produkt.ikon)}" width="480" height="480" alt="${T.bildeAlt}" ${detalj ? 'fetchpriority="high"' : 'loading="lazy"'}></figure>
</article>`;
}

export function northcastProsjektside(produkt, L = NB, sti = produkt.prosjektsti) {
  const T = L.T, tekst = T;
  return {
    sti,
    tittel: T.tittel + ' | Vortex Labs Norway',
    beskrivelse: T.beskrivelse,
    bilde: produkt.ikon,
    innhold: `${kampanjeBanner([{ produkt, sti: '', kontakt: northcastKontakt('northcast-kjop', L.prosjekt, L) }], L.KT)}
<section class="tett"><div class="ramme">
  <p><a href="${L.kjopApp}">${T.tilbake}</a></p>
  ${northcastPresentasjon(produkt, true, L)}
</div></section>
<section class="flate"><div class="ramme">
  <div class="seksjonstopp"><h2>${T.implementert}</h2><p class="lead">${esc(tekst.intro)} ${T.implementertMerknad}</p></div>
  <div class="rutenett r3">${tekst.funksjoner.map(([navn, detalj]) => `<article class="kort"><h3>${esc(navn)}</h3><p>${esc(detalj)}</p></article>`).join('')}</div>
</div></section>
<section class="tett"><div class="ramme rutenett r2">
  <div><h2>${T.planlagtTittel}</h2>${hake(tekst.planlagt.map(esc))}</div>
  <div><h2>${T.demoTittel}</h2><p>${T.demoTekst}</p></div>
</div></section>
<section class="flate"><div class="ramme rutenett r2">
  <div><h2>${T.overtakelseTittel}</h2>${hake(tekst.overtakelse.map(esc))}</div>
  <div><h2>${T.driftTittel}</h2>${T.driftAvsnitt.map((a) => `<p>${a}</p>`).join('')}</div>
</div></section>
<section class="tett" aria-labelledby="northcast-support"><div class="ramme">
  <article class="kort">
    <h2 id="northcast-support">${esc(tekst.support.tittel)}</h2>
    ${tekst.support.avsnitt.map((avsnitt) => `<p>${esc(avsnitt)}</p>`).join('\n    ')}
  </article>
</div></section>
<section class="tett"><div class="ramme">
  <article class="kort">
    <h2>${esc(tekst.digitalPlattform.tittel)}</h2>
    <p>${esc(tekst.digitalPlattform.ingress)}</p>
    <p>${esc(tekst.digitalPlattform.innledning)}</p>
    ${hake(tekst.digitalPlattform.utvidelser.map(esc))}
    <p>${esc(tekst.digitalPlattform.tilbud)}</p>
    <p><strong>${esc(tekst.digitalPlattform.eierskap)}</strong></p>
    <p>${esc(tekst.digitalPlattform.avgrensning)}</p>
    <p><strong>${esc(tekst.digitalPlattform.sporsmal)} <a href="${northcastKontakt('northcast-demo', L.prosjekt, L)}">${esc(tekst.digitalPlattform.kontakt)}</a></strong></p>
  </article>
</div></section>
<section class="tett"><div class="ramme">
  <h2>${T.interessert}</h2>
  ${kontakthandlinger(L.prosjekt, L)}
</div></section>`,
  };
}
