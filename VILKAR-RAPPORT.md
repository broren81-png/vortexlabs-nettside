# Vortex App Challenge – utvidede konkurransevilkår (utkast v3, 29.11.2026)

**Gren:** `claude/challenge-vilkar`, i arbeidskopien `C:\Prosjekter\vortexlabs-nettside-vilkar`. Grenen bygger på Codex' siste commit, `a682fb6` på `codex/vortex-app-challenge`.
**Status:** Ikke committet, ikke publisert, ikke aktivert. `launchApproved` er fortsatt `false`, og alle versjoner er `draft-…`. Siden avviser lansering så lenge en versjon er et utkast. Det gjelder nå også lisens- og konseptversjonen.

## Hva er gjort

| Krav | Gjennomført |
|---|---|
| **A. Aldersgrense** | Bekreftelsen «Jeg bekrefter at jeg har fylt 18 år» er obligatorisk både i skjema og server. Ordene «foreslått aldersgrense» er fjernet. Tidspunkt (`terms_accepted_at`) og versjoner lagres per bidrag og i revisjonssporet. |
| **B. Premiens omfang** | Regler, FAQ og premietekst på nb, en og de: App Start, 29 990 kr eks. mva., skriftlig funksjonsbeskrivelse før start, iOS og Android, inntil fem enkle skjermbilder, visuell profil, avtalt grunnfunksjonalitet, testing, publiseringshjelp, kildekode og 12 måneders begrenset support. Det står at ingen ekstra kostnader påløper uten godkjenning, at vinneren betaler egne utviklerkontoer, og at publisering avhenger av Apple og Google. |
| **C. Eierskap og inntekter** | Vinneren eier appen og beholder inntektene. Vortex Labs tar ingen eierandel, provisjon, royalty, andel av abonnement eller pliktig vedlikeholdsavtale. Vortex eier standardmodulene, og vinneren får varig bruksrett. Vinneren kan fritt videreutvikle appen. Inntekt garanteres ikke. |
| **D. Teknisk support** | Hele listen over hva som er inkludert og ikke inkludert. Support skjer på e-post, med svar normalt innen to virkedager og uten garanti for ferdig retting. Kritiske feil prioriteres. Det er mulig å inngå frivillig vedlikeholdsavtale. Ingenting begrenser ufravikelige rettigheter. |
| **E. Vortex Innovation** | Ikke-eksklusiv, vederlagsfri bruksrett. Deltakeren beholder egen bruksrett. Idéskaperen får gratis tilgang til ordinære premiumfunksjoner så lenge produktet tilbys, uten abonnement, og dette gjelder hver idéskaper når flere sender like ideer. Vortex eier produktet og inntektene. Eierandel eller royalty krever separat avtale. Hovedvinnerens premieapp er holdt utenfor. Det frivillige Innovation-valget er nå «kontakt meg», ikke en betingelse. |
| **F. Registrering** | Separate avkrysninger for alder, vilkår, bruksrett (`licenseAccepted` med `licenseVersion`) og markedsføring. Ingen er forhåndsavkrysset (testet). Bruksretten kan settes til `licenseMode: "optional"` hvis juridisk vurdering krever det. |
| **G. Administrasjon** | Nye tabeller `products` og `commercial_links`, og nye adminhandlinger `products`, `save_product` og `link_product`. Panelet viser aksepterte vilkår (versjoner, tidspunkt, lisens), produktregister, kobling mellom idéskaper og produkt (flere idéskapere per produkt), rett til premium og status (venter, tildelt, trukket tilbake, avsluttet). Når et produkt avsluttes, avsluttes også aktiv premium. Alt logges i revisjonssporet. |
| **H. Kvalitetssikring** | Én kilde for tekstene (`src/challenge/vilkar.mjs`). Gamle, motstridende formuleringer er fjernet (se nedenfor). YouTube-materialet er oppdatert. |

Filer: `src/challenge/vilkar.mjs` (ny), `tekst.mjs`, `concepts.mjs`, `sider.mjs`, `assets/challenge.js`, `assets/challenge-admin.js`, `backend/challenge/handler.mjs`, `schema.sql`, `CONCEPTS.md`, `README.md`, `config/challenge.json` og testene. `docs/` er bygget på nytt (102 filer, fordi byggeversjonen endres).

## Tester
- `npm test`: 63 bestått, 0 feilet (2 hoppet over, fordi de krever database og nettleser). To nye tester: lisensen er separat, versjonert, obligatorisk og ikke forhåndsavkrysset, og produkthandlingene er bare for admin, avgrenset, og kan ikke gi premium uten rett.
- Databasetesten mot ekte PostgreSQL (PGlite, installert lokalt med `--no-save`): 12 av 12. Den nye deltesten dekker lagret lisens med versjon og tid, avvisning uten lisens, kommersiell vurdering under lisens, flere idéskapere på samme produkt, revisjonskonflikt, at premium ikke kan tildeles uten rett, at lisens eller separat avtale kreves, at sletterutinen beholder e-post og idé bare for aktive premiumretter, og at et avsluttet produkt avslutter premium.
- `node sjekk.mjs`: ingen feil.
- **Ikke testet:** adminpanelet i nettleser (Playwright-testen er ikke kjørt), og utrulling mot Supabase.

## Juridiske uklarheter (må avklares av jurist før åpning)
1. **Obligatorisk bruksrett som vilkår for å delta.** Kan det regnes som vederlag, slik at konkurransen ikke lenger er «gratis»? Det berører pengespill- og lotteriregler og forbrukerrett (urimelige standardvilkår) i hvert land. Det kan løses ved å sette `licenseMode` til `optional`.
2. **Vinnerens idé er også omfattet av bruksretten.** Vilkårene holder vinnerens *premieapp* utenfor, men ikke vinnerens *idé*. I teorien kan Vortex Labs da lage et konkurrerende produkt på samme idé. Bør bruksretten falle bort for vinnerens idé når vinneren er trukket?
3. **Varighet og opphør av bruksretten.** Oppdraget sier ikke om den er tidsubegrenset eller kan trekkes tilbake. Personvernteksten sier nå at en bruksrett som allerede er brukt i et produkt, ikke påvirkes av senere tilbaketrekking. Dette må bekreftes.
4. **Lagring for idéskapere med premiumrett.** E-post og idé beholdes etter 90 dager så lenge retten varer. Behandlingsgrunnlag og informasjon må godkjennes.
5. **Skatt og avgift på premien** (verdi 29 990 kr) for vinner i Norge og andre land. Teksten sier at dette avklares før åpning.
6. **Tillatte land, jurisdiksjon og klagebehandling** er ikke bestemt.
7. **18-årsgrensen** bygger bare på egenerklæring. Er det tilstrekkelig, eller trengs det kontroll før premien utbetales?
8. **«Alle ordinære premiumfunksjoner»** bør defineres per produkt. Feltet `premium_scope` finnes i adminpanelet.

## Motstrid som er rettet
- Codex-utkastet sa at kommersiell bruk av ideer krever egen avtale. Det sto i regler, Innovation-tekst, personvern, README og CONCEPTS. Nå følger bruken av bruksretten, og egen avtale gjelder bare eierandel og royalty.
- Codex-utkastet sa at eierskap til levert kode «må avklares». Nå står det tydelig.
- «Foreslått aldersgrense 18» er nå en fast grense.
- Kommersiell vurdering krevde det frivillige Innovation-valget. Nå er den tillatt under lisensen. Kontakt krever fortsatt eget valg.
- **YouTube:** Hovedvideoen v01 (premieomfang og Innovation), Short s13 (Innovation, ny tittel), emnebanken, kanalfaktaene, spillelisten «Vortex Innovation» og samsvarstabellen er oppdatert. v01 og s13 er rendret på nytt. Ingen av dem er lastet opp.

## Gjenstående avvik
- **«Inntil fem enkle skjermbilder», «overlevering av kildekode» og «12 måneders support»** står i konkurransepremien, men ikke i App Start-beskrivelsen på prissiden (`config/priser.json`). Premien er altså mer enn den vanlige pakken. Enten oppdateres prissiden, eller så må markedsføringen være tydelig på at dette gjelder konkurransepremien.
- `schema.sql` er et installasjonsskript for ny database. Er databasen allerede satt opp i Supabase, trengs en egen migrering med `ALTER TABLE`. Ingen database er satt opp ifølge config (`endpoint` er tomt).

## Ikke gjort (krever din godkjenning)
- Commit, push, publisering eller aktivering av konkurransen.
- Juridisk gjennomgang.
- Sammenslåing med `codex/vortex-app-challenge` eller `main`.
