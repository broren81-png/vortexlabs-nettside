# Launch decisions – unresolved, public entry disabled

Reviewed 28 November 2026. This is a working legal/operational checklist, not a
claim of legal clearance. Norwegian, English and German rules/privacy drafts
are rendered from `src/challenge/tekst.mjs`.

| Decision | Current draft | Required before opening |
|---|---|---|
| Eligible residence countries | Empty allowlist; NO/EN/DE are languages only | Named countries, local promotion/consumer/privacy rules and sanctions check; exclude countries not reviewed |
| Age | 18 proposed; age declaration only | Confirm age/exclusions for each eligible country and proportionate verification; no targeting children |
| Entry basis | Free, one person and email, no purchase, subscription, likes, following, sharing or marketing requirement | Approve objective eligibility, duplicate review, evidence and appeal procedure |
| Capacity and pending queue | First 500 verified + approved people; pending entries reserve no slot | Approve queue/cutoff wording and consistent moderation; no subjective idea scoring |
| Prize | App Start, reference NOK 29,990 excl. VAT; approximate USD 3,000; development work, no cash | Concrete number of features/screens, revisions, code rights, delivery date and acceptance criteria; ensure prize description matches the deliverable |
| Costs | Larger integrations/add-ons excluded; tax/VAT and external services unresolved | State who pays development VAT, app store fees, hosting/domain, maintenance and third-party costs, with amounts or a defined estimate; no forced upsell or ongoing subscription |
| Tax/prize duties | No promise of tax exemption | Accountant/legal review per eligible country; determine valuation, payer, reporting and any withholding; assess whether organizer covers any amount |
| Draw and winner | One equal-chance documented draw after close | Fix draw date, winner-contact procedure, response window, proof custody, witness and legally reviewed non-response/disqualification handling |
| Idea/IP | Private; author keeps rights | Separate voluntary permission for publication, video coverage, licensing or commercial use; no condition transferring all entry rights |
| Heart Project | Optional, discretionary, human benefit; no guaranteed extra prize | Scope, selection discretion, delivery, budget, external costs and separate agreement before work starts |
| Innovation | Optional consideration/contact; separate commercial agreement; free creator premium while that app is offered | IP/licensing, compensation, product definition, premium scope/provisioning, availability, discontinuation and contract retention |
| Optional-purpose data | Separate unchecked Heart/Innovation choices, versioned and withdrawable; encrypted questionnaire and notes | Legal bases, unsolicited sensitive-text removal, contact/withdrawal and contract/retention procedures |
| Future campaigns | AAL2 admin can create closed drafts, review copy and export | Final metadata/countries/terms review; authorized static build/deployment and explicit opening; no automatic publication |
| YouTube | No sponsor/endorsement; liability-release clause limited by law; Community Guidelines linked, violations disqualified | Review actual video description/promotion and final official rules; no metric manipulation or ad-unit contest |
| Privacy | Data-minimizing fields, encryption, proposed 48h/90d periods | Controller/contact, legal bases, balancing test, processor agreements, regions, transfers, provider logs, deletion/backups, audit retention and rights workflow |
| Operations | Not connected | Approved staging project, keys, mail domain already verified or separately approved, admin accounts/TOTP, IP trust test, RLS/advisors, daily cleanup and monitoring |
| Hosting/launch | No changes or publication | Resolve suitability of existing hosting separately; no hosting/DNS move is included; explicit publication approval required |

## Primary sources checked

* [Lotteri- og stiftelsestilsynet: Er konkurransen eit lotteri?](https://lottstift.no/for-spillere/er-konkurransen-eit-lotteri/)
  says free entry is outside the Norwegian lottery definition; this does not
  resolve other marketing laws or requirements in other countries.
* [Forbrukertilsynet: competition guidance](https://www.forbrukertilsynet.no/wp-content/uploads/2020/12/Veileder-for-bruk-av-konkurranser.pdf)
  addresses clear terms, age/geographic restrictions, prizes and marketing.
* [Skatteetaten: Spillegevinster](https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/spillegevinst)
  explains that some winnings can be taxable. Do not assume a creator giveaway
  qualifies for a tax exemption for mass-media competitions.
* [YouTube contest policies](https://support.google.com/youtube/answer/1620498?hl=en)
  require free participation, official rules, privacy disclosures, Community
  Guidelines compliance/disqualification, no implied YouTube sponsorship and
  a liability release. No transfer of all entry rights or metric manipulation.
* [Datatilsynet: data minimization](https://www.datatilsynet.no/rettigheter-og-plikter/personvernprinsippene/grunnleggende-personvernprinsipper/dataminimering/)
  and [email marketing](https://www.datatilsynet.no/personvern-pa-ulike-omrader/kundehandtering-handel-og-medlemskap/nyhetsbrev-epostlister-og-sms/)
  support limiting collected data and keeping email marketing consent separate.

Implementation references:
[Datatilsynet purpose limitation](https://www.datatilsynet.no/rettigheter-og-plikter/personvernprinsippene/grunnleggende-personvernprinsipper/formalsbegrensning/),
[Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security),
[Edge Auth](https://supabase.com/docs/guides/functions/auth),
[Auth REST API](https://github.com/supabase/auth/blob/master/openapi.yaml),
[Turnstile server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
