# The Vortex App Challenge – local implementation, not launched

The original worktree at `C:/Prosjekter/vortexlabs-nettside` is untouched. This
branch contains a separate baseline commit of the pre-existing, uncommitted
internationalization work, followed by the challenge implementation. Compare
the challenge commit against that snapshot when reviewing. Do not overwrite or
merge the original worktree while its owner is still editing it.

## Configuration and pages

`config/challenge.json` is the campaign source. Current settings: 500 approved
participants, closing instant `2027-02-28T22:59:59Z`, displayed as
28 February 2027 23:59:59 Europe/Oslo. No allowed countries have been enabled.
Age 18 is a proposal, not a legal conclusion. `launchApproved=false`, empty
endpoint and public keys, noindex and sitemap exclusion keep the preview closed.
The frontend and database must receive the same approved configuration.

Routes are `/app-challenge/`, `/en/app-challenge/`, `/de/app-challenge/`, each
with `/rules/`, `/privacy/`, `/confirm/`. Administration is at
`/app-challenge/admin/`. All use the existing layout and theme. Existing sales
pages, prices, calculator, form backend, analytics settings, CNAME and hosting
have not been edited by the challenge implementation.

`node backend/challenge/config-sql.mjs` prints a configuration INSERT for review;
it never connects to a database. The printed campaign is closed. New campaigns
use new IDs and rows; old entries, rate limits and draw records are isolated by
campaign. `copy.<locale>` may override the default challenge translations.
The default prize copy is specific to App Start. Different prizes, dates or
thresholds require corresponding reviewed `copy` overrides in every locale;
the build rejects changed terms with missing copy. `prize.referenceNOK` must
match the selected package in the existing price config, so price drift stops
the build. These changes need no new submission/draw engine. The deadline and target
in the database always come from the campaign row.

## Security model

* `schema.sql` is a **review candidate**, not an applied migration. Apply only
  to an approved isolated test database first. The production project is shared
  with HentBilen; do not apply it there without separate explicit approval.
* Nine private tables have RLS enabled with no public policies. Browser roles
  have neither private-schema access nor permission to execute the public RPC.
  Only the backend service role can call it, using SECURITY INVOKER. The narrow
  `auth.sessions(id,user_id)` read grant supports live session revocation checks.
* The public handler validates lengths, explicit agreements, country, current
  terms versions, honeypot, fixed origin and server-side Turnstile success,
  hostname, action and token age. Token replay is additionally rejected by a
  database unique key because Turnstile replay detection may converge slowly.
* Persistent IP/action and email quotas span server instances. `x-real-ip` is
  used only under a trusted Supabase edge gateway. Missing IP fails closed.
  **Before launch, verify that the deployed gateway overwrites this header and
  cannot be bypassed by a client-supplied value.** Do not deploy this handler
  behind an arbitrary proxy without adapting and testing that trust boundary.
  Raw IP is passed to Turnstile and never stored by the application. HMAC bucket
  IDs rotate by time window. Provider metadata/logs need a separate retention review.
* Email identity uses lowercase/trim and Gmail dot/plus alias canonicalization.
  It cannot prove a unique natural person or detect aliases at every provider.
  Each approval requires an administrator's eligibility/unique-person check.
  No national ID, full birthdate, phone or postal address is collected.
* Email, private idea and temporarily the outgoing confirmation token use
  AES-256-GCM with a dedicated server key and campaign/field AAD. Email identity
  uses a separate HMAC key. Store and back up both keys securely; loss of the
  encryption key loses access to private content. Plan rotation before launch.
* Confirmation tokens contain 256 random bits. Only their SHA-256 hash is used
  for lookup. The email link places the bearer token in the URL fragment, and
  the page immediately removes it. GET requests do not confirm anything.
  Confirmation expires at the earlier of 48 hours and the closing instant.
* A durable encrypted outbox survives mail-provider failure. First submission
  and duplicates return the same generic response. Duplicate entries never
  overwrite an existing idea or resend mail. Admin can retry unsent messages
  in batches of 20 using provider idempotency keys. Provider acceptance is not
  proof of inbox delivery; verify delivery, bounces and spam handling in staging.
* Admin sign-in uses Supabase password auth and a previously enrolled verified
  TOTP factor. There is no public signup. No tokens or private content are saved
  in browser storage. AAL2, verified Auth identity, live session and an enabled
  private allowlist entry are required on every server request. End-user input
  cannot override actor/session/seed. Idle sessions clear after ten minutes.
  Logout revokes the local Auth session and clears displayed content.
* Viewing idea/email content and moderation changes are audited. Private text
  is inserted using `textContent`, never HTML. Do not put personal information
  in moderation reasons. Audit records form a hash chain and cannot be updated
  or deleted by the service role. Database-owner access remains privileged;
  exported witnessed commitments protect against undisclosed privileged edits.

## Counting and closing

All submit, verify, moderate, status and draw operations acquire the campaign
row lock. Counts are derived from verified rows with `status=approved`, never
from browser state or synthetic traffic. Approved emails are unique per
campaign; a person with multiple addresses still needs manual duplicate review.

The first 500 approved participants obtain places. Pending/verified entries do
not reserve a place. Submissions and confirmations must be received before the
cutoff. At the calendar deadline, previously timely confirmed entries can still
be reviewed until capacity. On reaching capacity, closing is latched permanently,
even if a later disqualification reduces the displayed count. These details are
explicit in the draft rules and require approval, particularly the overflow queue.

Before a deadline draw with fewer than 500 approved entries, resolve every
verified pending entry. Preparing a draw rejects remaining unconfirmed/overflow
entries with a bulk audit event. The draw uses all approved eligible rows; an
administrator cannot submit a winner or limit the snapshot to a category.

## Draw operation

1. Complete moderation, uniqueness/eligibility review and dispute handling.
2. Once closed, choose **Lås liste og seed-forpliktelse**. One transaction freezes
   sorted random entry UUIDs, their SHA-256 hash and a server-generated random
   256-bit seed commitment. No second preparation is allowed.
3. Export this commitment before revealing. An independent witness should retain
   the timestamped export or signed digest. IDs are pseudonymous; do not publish
   the private list without an approved privacy assessment.
4. Choose **Gjennomfør én trekning**. `sha256-min-v1` hashes
   `seed + ':' + entry UUID` for every participant and picks the lexically
   smallest hash. Independently uniform random seed, a frozen list and an
   unchangeable seed avoid admin picking/retrying the result. UUID tie-breaking
   is deterministic; a SHA-256 collision is negligibly unlikely.
5. Export the revealed proof and audit. Run:
   `node backend/challenge/verify-draw.mjs draw.json` and
   `node backend/challenge/verify-audit.mjs audit.json`.
   Store the original commitment alongside them. These checks prove internal
   consistency, not that eligibility review was correct or when an external
   witness first saw the commitment. No redraw or alternate-winner workflow is
   silently available. Legally approved non-response/disqualification procedures
   must be specified before launch.

## Retention and consent

Marketing is a separate, unchecked checkbox; versions, choice and timestamps
are preserved in the record/audit. Marketing withdrawal works via the personal
link without affecting the draw. No newsletter integration is enabled. Commercial
idea use follows the versioned idea licence (`licenseVersion`, `licenseAccepted`,
`terms_accepted_at`); premium access for original creators is tracked in
`commercial_links`. Creators with a pending or granted premium entitlement keep
email and idea after the retention purge. Publishing a winner's identity or
filming development requires a separate agreement.

Before freezing the list, an entrant may withdraw and erase email/idea/token
ciphertext. After freezing, rights requests go to the controller for individual
handling without silently changing the draw record. `maintenance` removes expired
unverified records and expired quota/replay keys. `purge` erases email, idea and
token ciphertext and randomizes email/token lookup hashes after the configured
post-draw retention period (currently 90 days). It revokes marketing consent.
Audit and draw UUIDs remain for evidence. Their final retention, winner/tax
documentation and any legal holds require approval before opening.

Daily cleanup is **not scheduled or running**. A manual admin operation exists;
choose an approved existing scheduler or operating procedure before launch.
No paid scheduler or other service has been created. Confirmation and admin pages
omit Analytics entirely. Other pages reuse the existing consent-gated analytics;
only fixed event names and locale are sent after consent, never email, ideas,
participant IDs or tokens.

## Local verification

Node 24, PostgreSQL 17 and Chrome were used. No hosted project was modified.
Test dependencies are pinned in `package-lock.json`; `npm ci` installs only the
declared development dependencies. Ordinary `npm test` skips database/browser
integration unless their module paths are set, so do not treat a skip as a pass.

```
npm ci
npm run build
npm test
npm run check
docker run --detach --rm --name vortex-challenge-local-test -e POSTGRES_PASSWORD=challenge_test_only -p 127.0.0.1:55439:5432 postgres:17
npm run test:db
npx playwright install chromium
npm run test:browser
docker stop vortex-challenge-local-test
```

Database tests create/drop a randomly named database only inside the disposable
local test container, then test 12 concurrent connections. They never use linked
Supabase credentials. Browser tests start a loopback-only static server and use
explicit synthetic backend/Auth/Turnstile fixtures. `TEST_BROWSER` may point to an
existing Chrome/Edge binary to avoid a browser download. Hosted Supabase Auth,
RLS configuration and platform delivery must additionally be tested end-to-end.

## Approval and staged activation – not performed

1. Finalize all launch decisions in `launch-review.md`. Keep entry closed.
2. Obtain separate permission for any test project provisioning, production DB
   changes, deployment, billable provider use and public launch. No authorization
   for those actions is implied by this local implementation.
3. Check current Supabase CLI docs/help. Generate a proper reviewed migration via
   the CLI; do not just copy this candidate into the shared production database.
   Run database security/performance advisors in the approved test environment.
4. Configure isolated Auth accounts, TOTP factors, administrator allowlist,
   secrets from `env.example`, an approved sender, trusted IP handling and a
   dedicated Turnstile widget. Do not repurpose the active contact form's keys.
5. Deploy a separate function with `verify_jwt=false` only in that approved
   environment. Submissions require Turnstile and public actions use quotas; admin actions verify
   their own bearer token. Do not change existing functions or global Auth settings.
6. Test live mail delivery, replay and spoofed IP headers, proxy behavior, user
   sign-out and role revocation, all browser flows, retention, realistic load and
   concurrent database closing. Check CSP in the final deployed environment.
7. Reconcile with any later internationalization changes; review the narrow build
   integration instead of replacing files wholesale. Preview remains outside the
   sitemap. Only after separate launch approval finalize versioned translations,
   configure the public endpoint/keys, add the approved site navigation link,
   synchronize the campaign row and explicitly open it. Existing hosting/DNS
   and sales campaigns remain untouched by this branch.
