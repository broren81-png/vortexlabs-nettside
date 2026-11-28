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
  '/tjenester': R('/services', '/leistungen'),
  '/tjenester/modernisering-av-nettside': R('/services/website-redesign', '/leistungen/webseiten-modernisierung'),
  '/tjenester/nettside-med-booking': R('/services/website-with-booking', '/leistungen/webseite-mit-buchungssystem'),
  '/tjenester/nettside-med-priskalkulator': R('/services/website-with-price-calculator', '/leistungen/webseite-mit-preisrechner'),
  '/tjenester/sokemotoroptimalisering': R('/services/seo', '/leistungen/suchmaschinenoptimierung'),
  '/tjenester/kundeportal': R('/services/customer-portal', '/leistungen/kundenportal'),
  '/tjenester/administrasjonssystem': R('/services/admin-system', '/leistungen/verwaltungssystem'),
  '/tjenester/ai-losninger': R('/services/ai-solutions', '/leistungen/ki-loesungen'),
  '/apputvikling/iphone': R('/app-development/iphone', '/app-entwicklung/iphone'),
  '/apputvikling/android': R('/app-development/android', '/app-entwicklung/android'),
  '/bransjer': R('/industries', '/branchen'),
  '/bransjer/transport': R('/industries/transport', '/branchen/transport'),
  '/bransjer/handverkere': R('/industries/tradespeople', '/branchen/handwerker'),
  '/bransjer/bilverksted': R('/industries/car-workshops', '/branchen/autowerkstatt'),
  '/bransjer/bygg-og-anlegg': R('/industries/construction', '/branchen/bau'),
  '/bransjer/renhold': R('/industries/cleaning', '/branchen/reinigung'),
  '/bransjer/enkeltpersonforetak': R('/industries/sole-traders', '/branchen/einzelunternehmen'),
  '/bransjer/frisor': R('/industries/hairdressers', '/branchen/friseur'),
  '/bransjer/restaurant': R('/industries/restaurants', '/branchen/restaurant'),
  '/bransjer/treningssenter': R('/industries/gyms', '/branchen/fitnessstudio'),
  '/bransjer/lag-og-foreninger': R('/industries/clubs-and-associations', '/branchen/vereine'),
  '/bransjer/camping': R('/industries/campsites', '/branchen/camping'),
  '/artikler': R('/articles', '/ratgeber'),
  '/artikler/hva-koster-en-nettside': R('/articles/how-much-does-a-website-cost', '/ratgeber/was-kostet-eine-webseite'),
  '/artikler/hva-koster-det-a-lage-en-app': R('/articles/how-much-does-it-cost-to-build-an-app', '/ratgeber/was-kostet-eine-app'),
  '/artikler/tjene-penger-pa-egen-app': R('/articles/how-to-make-money-from-an-app', '/ratgeber/geld-verdienen-mit-einer-app'),
  '/artikler/kjope-ferdigutviklet-app': R('/articles/buying-a-ready-made-app', '/ratgeber/fertige-app-kaufen'),
  '/artikler/eie-app-uten-a-programmere': R('/articles/owning-an-app-without-coding', '/ratgeber/app-besitzen-ohne-programmieren'),
  '/artikler/wordpress-wix-eller-skreddersydd': R('/articles/wordpress-wix-or-custom', '/ratgeber/wordpress-wix-oder-individuell'),
  '/artikler/nar-bor-bedriften-fornye-nettsiden': R('/articles/when-to-redesign-your-website', '/ratgeber/wann-webseite-erneuern'),
  '/artikler/drift-og-vedlikehold-av-app': R('/articles/app-maintenance-costs', '/ratgeber/app-wartung-kosten'),
  '/artikler/webapp-eller-mobilapp': R('/articles/web-app-or-mobile-app', '/ratgeber/web-app-oder-mobile-app'),
  '/artikler/publisere-app-i-app-store': R('/articles/publish-app-on-app-store', '/ratgeber/app-im-app-store-veroeffentlichen'),
  '/artikler/digitalisere-liten-bedrift': R('/articles/digitalising-a-small-business', '/ratgeber/kleines-unternehmen-digitalisieren'),
  '/artikler/hva-bor-en-bedriftsnettside-inneholde': R('/articles/what-a-business-website-should-include', '/ratgeber/was-gehoert-auf-eine-unternehmenswebseite'),
};

// Adresse for en side på et språk. Norsk: den norske adressen. Ellers undefined hvis siden ikke er oversatt.
// Sider som bare finnes på ett språk og ikke har en norsk motpart (for eksempel det tyske Impressum).
// Nøkkelen er en intern side-id. De får ingen hreflang, og språkvelgeren peker til forsiden på andre språk.
export const EGNE = {
  '/impressum': { de: '/de/impressum' },
};

export const rute = (id, sprak) => (sprak === 'nb' ? (EGNE[id] ? undefined : id) : RUTER[id]?.[sprak] ?? EGNE[id]?.[sprak]);
// Lenke til en side på et språk, med skråstrek til slutt. Kaster feil hvis siden ikke finnes på språket,
// slik at oversatte sider aldri lenker til en norsk side ved et uhell.
export function lenke(id, sprak, tillegg = '') {
  const [sti, rest] = [id.split(/[?#]/)[0], id.slice(id.split(/[?#]/)[0].length)];
  const r = rute(sti, sprak);
  if (!r) throw new Error(`Mangler ${sprak}-adresse for ${sti}`);
  return (r === '/' ? '/' : r.replace(/\/?$/, '/')) + rest + tillegg;
}
