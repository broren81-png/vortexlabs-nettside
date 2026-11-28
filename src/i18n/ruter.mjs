// Adresser for oversatte sider. Nøkkelen er den norske adressen (sidens id), verdien er adressen per språk.
// Bare sider som faktisk er oversatt står her. Bygget stopper hvis en adresse mangler side eller omvendt.
const R = (en, de) => ({ en: '/en' + en, de: '/de' + de });

export const RUTER = {
  '/': { en: '/en', de: '/de' },
  '/kjop-app': R('/apps-for-sale', '/apps-kaufen'),
  '/prosjekter/northcast': R('/projects/northcast', '/projekte/northcast'),
  '/prosjekter/kalorivenn': R('/projects/kalorivenn', '/projekte/kalorivenn'),
  '/apputvikling': R('/app-development', '/app-entwicklung'),
  '/nettsider': R('/website-development', '/webentwicklung'),
  '/bedriftssystemer': R('/business-software', '/unternehmenssoftware'),
  '/priser': R('/pricing', '/preise'),
  '/vedlikehold': R('/maintenance', '/wartung'),
  '/kontakt': R('/contact', '/kontakt'),
  '/personvern': R('/privacy', '/datenschutz'),
  '/om-oss': R('/about', '/ueber-uns'),
  '/prosjekter': R('/projects', '/projekte'),
  '/prosjekter/hentbilen': R('/projects/hentbilen', '/projekte/hentbilen'),
  '/prosjekter/dagsbudsjett': R('/projects/dagsbudsjett', '/projekte/dagsbudsjett'),
  '/prosjekter/sjaforsiden': R('/projects/sjaforsiden', '/projekte/sjaforsiden'),
};

// Adresse for en side på et språk. Norsk: den norske adressen. Ellers undefined hvis siden ikke er oversatt.
export const rute = (id, sprak) => (sprak === 'nb' ? id : RUTER[id]?.[sprak]);
// Lenke til en side på et språk, med skråstrek til slutt. Kaster feil hvis siden ikke finnes på språket,
// slik at oversatte sider aldri lenker til en norsk side ved et uhell.
export function lenke(id, sprak, tillegg = '') {
  const [sti, rest] = [id.split(/[?#]/)[0], id.slice(id.split(/[?#]/)[0].length)];
  const r = rute(sti, sprak);
  if (!r) throw new Error(`Mangler ${sprak}-adresse for ${sti}`);
  return (r === '/' ? '/' : r.replace(/\/?$/, '/')) + rest + tillegg;
}
