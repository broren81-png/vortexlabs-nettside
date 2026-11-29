// Grensesnittekster i felles mal (meny, bunntekst, brødsmuler) for oversatte språk.
// Norsk bruker den opprinnelige malen i layout.mjs uendret. Menypunkter er norske side-id-er
// (se ruter.mjs) og vises bare når siden finnes på språket.
export const UI = {
  en: {
    hopp: 'Skip to content', meny: 'Menu', hovedmeny: 'Main menu', brodsmuler: 'Breadcrumb', hjem: 'Home',
    lysboks: 'Enlarged image', lukk: 'Close', forstorr: 'Enlarge: ', sprakvelger: 'Language',
    menypunkter: [['/nettsider', 'Websites'], ['/apputvikling', 'App development'], ['/bedriftssystemer', 'Business software'], ['/priser', 'Pricing'], ['/kjop-app', 'Apps for sale'], ['/prosjekter', 'Projects'], ['/om-oss', 'About']],
    kontakt: 'Contact',
    bunnIngress: 'Independent development studio in Norway. Websites, mobile apps and custom business software for clients in Norway and internationally.',
    kolonner: [
      ['Services', [['/tjenester', 'All services'], ['/nettsider', 'Website development'], ['/apputvikling', 'App development'], ['/bedriftssystemer', 'Business software'], ['/vedlikehold', 'Maintenance and support'], ['/priser', 'Pricing and price calculator']]],
      ['Apps for sale', [['/kjop-app', 'Ready-made apps for sale'], ['/prosjekter/northcast', 'Northcast'], ['/prosjekter/kalorivenn', 'KaloriVenn']]],
      ['Company', [['/prosjekter', 'Our projects'], ['/bransjer', 'Industries'], ['/artikler', 'Articles'], ['/om-oss', 'About us'], ['/kontakt', 'Contact'], ['/personvern', 'Privacy']]],
    ],
    statistikkvalg: 'Cookie settings', kontaktTittel: 'Contact', orgnr: 'Org. no.',
    juridisk: (f) => `© 2026 ${f.merke} is a trade name of ${f.navn} (sole proprietorship), org. no. ${f.orgnr} MVA.`,
    mvaMerknad: 'All business prices exclude VAT.',
  },
  de: {
    hopp: 'Zum Inhalt springen', meny: 'Menü', hovedmeny: 'Hauptmenü', brodsmuler: 'Brotkrumennavigation', hjem: 'Startseite',
    lysboks: 'Vergrößertes Bild', lukk: 'Schließen', forstorr: 'Vergrößern: ', sprakvelger: 'Sprache',
    menypunkter: [['/nettsider', 'Webentwicklung'], ['/apputvikling', 'App-Entwicklung'], ['/bedriftssystemer', 'Unternehmenssoftware'], ['/priser', 'Preise'], ['/kjop-app', 'Apps kaufen'], ['/prosjekter', 'Projekte'], ['/om-oss', 'Über uns']],
    kontakt: 'Kontakt',
    bunnIngress: 'Unabhängiges Entwicklungsstudio in Norwegen. Webseiten, mobile Apps und individuelle Unternehmenssoftware für Kunden in Norwegen und international.',
    kolonner: [
      ['Leistungen', [['/tjenester', 'Alle Leistungen'], ['/nettsider', 'Webentwicklung'], ['/apputvikling', 'App-Entwicklung'], ['/bedriftssystemer', 'Unternehmenssoftware'], ['/vedlikehold', 'Wartung und Support'], ['/priser', 'Preise und Preisrechner']]],
      ['Apps kaufen', [['/kjop-app', 'Fertige Apps kaufen'], ['/prosjekter/northcast', 'Northcast'], ['/prosjekter/kalorivenn', 'KaloriVenn']]],
      ['Unternehmen', [['/prosjekter', 'Unsere Projekte'], ['/bransjer', 'Branchen'], ['/artikler', 'Ratgeber'], ['/om-oss', 'Über uns'], ['/kontakt', 'Kontakt'], ['/impressum', 'Impressum'], ['/personvern', 'Datenschutz']]],
    ],
    statistikkvalg: 'Cookie-Einstellungen', kontaktTittel: 'Kontakt', orgnr: 'Org.-Nr.',
    juridisk: (f) => `© 2026 ${f.merke} ist eine Marke von ${f.navn} (Einzelunternehmen), Org.-Nr. ${f.orgnr} MVA.`,
    mvaMerknad: 'Alle Preise für Unternehmen verstehen sich zzgl. Mehrwertsteuer.',
  },
};
