// Myk orddeling (&shy;) i lange tyske sammensatte ord i overskrifter, så de brytes pent på mobil.
// Brukes bare på tyske sider. Nettlesere uten tysk orddelingsordbok ignorerer ellers `hyphens: auto`.
const LEDD = ['Suchmaschinen', 'Unternehmens', 'Besichtigungs', 'Entwicklungs', 'Verwaltungs', 'Reinigungs', 'Anwendungs', 'Datenschutz', 'Transport', 'Vertriebs', 'Wohnmobil', 'Auftrags', 'Buchungs', 'Wartungs', 'Bestell', 'Fitness', 'Heraus', 'Einzel', 'Tisch'];

export function orddelOrd(ord) {
  if (ord.length < 14) return ord;
  const ledd = LEDD.find((l) => ord.startsWith(l) && ord.length - l.length >= 5);
  return ledd ? ledd + '&shy;' + ord.slice(ledd.length) : ord;
}

// Setter inn &shy; i tekst (ikke i tagger eller attributter) i <h1>–<h3>.
export function orddelOverskrifter(html) {
  return html.replace(/(<h([1-3])\b[^>]*>)([\s\S]*?)(<\/h\2>)/g, (_, start, __, innhold, slutt) =>
    start + innhold.replace(/(<[^>]*>)|([^<]+)/g, (m, tagg, tekst) => tagg || tekst.replace(/[A-Za-zÄÖÜäöüß]{14,}/g, orddelOrd)) + slutt);
}
