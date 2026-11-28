// Språkregister. Nytt språk: legg til en oppføring her, adresser i ruter.mjs, grensesnittekster i ui.mjs
// og sidetekster i src/i18n/<kode>/. Norsk er standardspråket og beholder adressene uten prefiks.
export const SPRAK = {
  nb: { kode: 'nb', prefiks: '', lang: 'nb', ogLocale: 'nb_NO', navn: 'Norsk', kort: 'NO', intl: 'nb-NO' },
  en: { kode: 'en', prefiks: '/en', lang: 'en', ogLocale: 'en_GB', navn: 'English', kort: 'EN', intl: 'en-GB' },
  de: { kode: 'de', prefiks: '/de', lang: 'de', ogLocale: 'de_DE', navn: 'Deutsch', kort: 'DE', intl: 'de-DE' },
};
export const STANDARDSPRAK = 'nb';
export const SPRAKKODER = Object.keys(SPRAK);

const NBSP = ' ';
// Beløp i norske kroner, formatert for språket. Norsk bruker samme format som før («4 990 kr»).
export function nok(n, sprak = 'nb') {
  if (sprak === 'nb') return n.toLocaleString('nb-NO').replace(/\s/g, ' ') + ' kr';
  if (sprak === 'de') return n.toLocaleString('de-DE') + NBSP + 'NOK';
  return 'NOK' + NBSP + n.toLocaleString(SPRAK[sprak]?.intl || 'en-GB');
}

const MANEDER = {
  nb: ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
};
// «11. desember 2026» / «11 December 2026» / «11. Dezember 2026». medAar = false gir dato uten år.
export function dato(iso, sprak = 'nb', medAar = true) {
  const [a, m, d] = iso.split('-').map(Number);
  const mnd = (MANEDER[sprak] || MANEDER.en)[m - 1];
  const s = sprak === 'en' ? `${d} ${mnd}` : `${d}. ${mnd}`;
  return medAar ? `${s} ${a}` : s;
}
