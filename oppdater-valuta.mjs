// Henter veiledende valutakurser (NOK per EUR, USD og GBP) fra Norges Bank og lagrer dem i config/valuta.json.
// Gratis, offentlig og uten API-nøkkel: https://www.norges-bank.no/tema/statistikk/valutakurser/
// Kjør manuelt før bygging når kursene skal oppdateres: `node oppdater-valuta.mjs`. Bygget selv henter ingenting.
import { writeFileSync } from 'node:fs';

const URL_API = 'https://data.norges-bank.no/api/data/EXR/B.EUR+USD+GBP.NOK.SP?format=sdmx-json&lastNObservations=1&locale=en';
const svar = await fetch(URL_API, { signal: AbortSignal.timeout(20000) });
if (!svar.ok) throw new Error('Norges Bank svarte ' + svar.status);
const j = await svar.json();
const serier = j.data.dataSets[0].series;
const valutaer = j.data.structure.dimensions.series.find((d) => d.id === 'BASE_CUR').values;
const perioder = j.data.structure.dimensions.observation[0].values;
const kurser = {};
let dato = '';
for (const [nokkel, s] of Object.entries(serier)) {
  const kode = valutaer[Number(nokkel.split(':')[1])].id;
  const [indeks, [verdi]] = Object.entries(s.observations)[0];
  kurser[kode] = Number(verdi);
  const d = perioder[Number(indeks)].id;
  if (d > dato) dato = d;
}
for (const k of ['EUR', 'USD', 'GBP']) if (!(kurser[k] > 0)) throw new Error('Mangler kurs for ' + k);
const data = { _merknad: 'Veiledende kurser: NOK per 1 enhet. Oppdateres med `node oppdater-valuta.mjs`. NOK er alltid den bindende prisen.', kilde: 'Norges Bank', kildeUrl: 'https://www.norges-bank.no/en/topics/Statistics/exchange_rates/', dato, kurser };
writeFileSync(new URL('./config/valuta.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
console.log(`Valutakurser fra Norges Bank ${dato}:`, kurser);
