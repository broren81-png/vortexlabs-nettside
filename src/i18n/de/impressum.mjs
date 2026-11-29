// Impressum for de tyske sidene (§ 5 Digitale-Dienste-Gesetz). Bare opplysninger som allerede står på nettsiden.
// Tvisteløsning: eieren har bestemt at foretaket ikke deltar i forbrukertvisteløsning (§ 36 VSBG).
export const impressum = ({ FIRMA, EPOST, kontakt, personvern }) => ({
  tittel: 'Impressum | Vortex Labs Norway',
  beskrivelse: `Impressum von Vortex Labs Norway: Anbieterkennzeichnung nach § 5 DDG für ${FIRMA.navn}, Einzelunternehmen in Skreia, Norwegen.`,
  smule: 'Impressum', merkelapp: 'Rechtliches', h1: 'Impressum',
  ingress: 'Anbieterkennzeichnung nach § 5 Digitale-Dienste-Gesetz (DDG).',
  innhold: `<h2>Anbieter</h2>
<p>${FIRMA.navn}<br>Einzelunternehmen nach norwegischem Recht (enkeltpersonforetak)<br>Inhaber: Glenn Raymond Martinsen<br>Marke: ${FIRMA.merke}</p>
<h2>Anschrift</h2>
<p>${FIRMA.adresse.replace(', ', '<br>')}<br>Norwegen</p>
<h2>Kontakt</h2>
<p>E-Mail: <a href="mailto:${EPOST}">${EPOST}</a><br>Kontaktformular: <a href="${kontakt}">vortexlabs.no${kontakt.replace(/\/$/, '')}</a></p>
<h2>Register</h2>
<p>Eingetragen im norwegischen Unternehmensregister (Enhetsregisteret) der Brønnøysundregistrene.<br>Organisationsnummer: ${FIRMA.orgnr}</p>
<h2>Umsatzsteuer</h2>
<p>Norwegische Mehrwertsteuernummer: ${FIRMA.mva}<br>Norwegen ist nicht Mitglied der EU. Eine Umsatzsteuer-Identifikationsnummer eines EU-Mitgliedstaats besteht daher nicht.</p>
<h2>Verantwortlich für den Inhalt</h2>
<p>Verantwortlich nach § 18 Abs. 2 Medienstaatsvertrag (MStV): Glenn Raymond Martinsen, Anschrift wie oben.</p>
<h2>Verbraucherstreitbeilegung</h2>
<p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
<h2>Datenschutz</h2>
<p>Wie wir mit personenbezogenen Daten umgehen, lesen Sie in der <a href="${personvern}">Datenschutzerklärung</a>.</p>`,
});
