# Three concepts on one platform

This extends the closed App Challenge implementation. No hosted database has
been changed, no function deployed and no paid integration added. The current
schema file is a fresh-install review candidate including the new tables and
columns. The earlier candidate was never deployed by this work. If it has since
been installed elsewhere, inspect that environment and prepare a reviewed upgrade
instead of rerunning CREATE statements against it.

## Public experience

The existing localized challenge pages explain three independent opportunities:

* **App Challenge**: one documented random App Start draw, first 500 valid
  approved participants or 28 February 2027 23:59:59 Europe/Oslo.
* **Heart Project**: Vortex Labs may voluntarily develop an additional app
  without development charges for human benefit. No additional prize is guaranteed.
  Scope, timing and external costs require agreement before work starts.
* **Innovation** (terms v3, 2026-11-29): every entrant grants Vortex Labs a
  non-exclusive, royalty-free licence to develop and commercialise the submitted
  idea (separate, versioned, required checkbox `licenseAccepted`; `licenseMode`
  can be set to `optional` if legal review requires it). The entrant keeps the
  right to use the idea. If Vortex Labs offers a product based on the idea, each
  original creator gets free access to all regular premium features while the
  product is offered. Ownership stake, commission or royalty to the creator only
  under a separate agreement. The optional Innovation checkbox is now consent to
  be contacted, not a condition for commercial use. Products and creator links
  are registered in `products` / `commercial_links` (admin: save_product,
  link_product, products). The main winner's prize app is never registered there.

The required brand phrases are present on all three languages. The current
campaign uses the exact 500-ideas phrase; future drafts adapt its target number.
The website remains closed, noindex and outside the sitemap before launch.

## Questionnaire and optional purposes

Form version 2 requires idea, problem, general audience, frequency, daily-life
improvement and limitations of existing solutions. Field lengths and frequency
values are checked on the server. All six answers are encrypted together as a
versioned JSON envelope. Unknown answer fields are discarded. Old encrypted
single-text entries remain readable; campaigns with form version 1 retain their
old submission format and receive no retroactive optional permissions.

The form explicitly asks for general needs, not diagnoses, health histories,
identity numbers, financial hardship or other people's identities. Free text can
still contain unsolicited information: approve a removal/rights-response routine
before launch. No automatic sensitive-data profiling or external AI scoring is used.

Heart and Innovation each have an unchecked optional choice. Neither requires
marketing consent. The server persists only those two boolean choices and their
version, not arbitrary additional input. Consent/choice and submission timestamps
are audited. The personal email link can withdraw additional consideration and
contact without changing the entry, counter or frozen draw. Scores and assessment
notes for those purposes are cleared; existing separate agreements require
individual handling under their own terms rather than being silently cancelled.

## Administrative assessment

Two additional private RLS-protected tables store idea groups and assessments.
Groups are manual, named without personal data, and scoped to a campaign. Several
distinct eligible participants may share an idea group; grouping never merges or
deduplicates natural persons or reduces their draw entries.

Assessments have independent nullable 0–5 human-benefit, commercial-potential and
technical-feasibility values; blank means not assessed. Human-benefit assessment
requires Heart permission, commercial assessment requires Innovation permission.
Both concepts have none/consider/contacted/agreed stages. Contact/agreement stages
require approved eligibility; agreement stages require a separate contract reference.
Innovation agreement also requires a recorded premium-access commitment. This is
an audit of an administrator's statement, not automated legal validation of the
contract. No email to a creator, app development, commercial licensing or premium
account provisioning is triggered by these controls.

Assessment notes use AES-GCM with campaign and entry-specific AAD. Scores, group
IDs and stage changes are audited without copying private notes into the audit.
Optimistic revisions reject stale concurrent updates. Cross-campaign group
assignment is rejected by a composite foreign key. Withdrawn/rejected entries
cannot receive new assessments. Withdrawal deletes entry assessments; the
post-draw purge removes assessments and groups along with original private data.
Agreement records that must survive that purge need a separately approved lawful
retention/contract process outside the competition record before launch.

The draw preparation, participant selection and winner algorithm are unchanged.
They read approved verified entry IDs only. They do not read scores, groups,
optional permissions, concept stages or marketing consent. Assessments can be
updated after freezing without changing the snapshot or winner. Tests verify this
against PostgreSQL and independently verify the draw proof.

## Creating future campaigns from admin

An AAL2 allowlisted administrator can:

1. Choose the template campaign and create a draft with a unique ID, name,
   target and explicit ISO deadline including UTC offset.
2. The server clones only a **closed** draft, clears the country allowlist,
   creates draft versions and localized `/challenges/<id>/` paths. It cannot
   enable entry or provision hosting, a database project, email plan or billing.
3. Switch campaigns using the selector. Entries, groups and assessments are
   scoped to the selected campaign; changing campaigns clears previous details.
4. Review/edit the permitted plain-text JSON copy in NO/EN/DE for the new
   metadata and prize. Stale copy revisions are rejected. Running campaigns or
   campaigns with any entries cannot have their copy edited through this API.
   The audit stores the configuration/copy hashes and revision.
5. Export the selected configuration. Place the exported JSON in
   `config/challenges/<id>.json` for the next separately approved static build.
   Both a plain config and the exported `{config, revision}` wrapper are accepted.
   `node build.mjs` discovers these files, emits 12 localized pages per new
   campaign and adds no second admin page. Missing reviewed translations stop
   changed campaign terms from being built.

Creation, copy review and export are implemented in the admin UI and backend;
they are not a publication pipeline. Deployment remains a separate authorized
action. Final countries, legal terms, prize costs and service activation require
approval. Public pages and the database must use the same finalized configuration.
The base admin interface is Norwegian; public pages, questionnaires, confirmations,
rules, privacy and confirmation emails support Norwegian, English and German.

## Remaining launch decisions

In addition to `launch-review.md`, finalize the voluntary Heart scope and budget,
external costs, selection/discretion wording, Innovation contract/IP/licensing and
any compensation, exact premium scope/access/provisioning, availability and
discontinuation, separate-purpose legal bases, retention and withdrawal handling.
An optional-contact checkbox grants no commercial-use rights. A contract reference
and premium checkbox are not a signed agreement or a functioning premium account.

There are no new recurring subscriptions or paid AI calls in this implementation.
Live Supabase Auth/TOTP, actual Turnstile, trusted IP headers, real mail delivery,
database advisors, operational cleanup and product-specific premium fulfilment
still need an approved environment and operational/legal review before launch.
