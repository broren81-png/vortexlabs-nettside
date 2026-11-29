import {esc, virvel} from '../layout.mjs';
import {TEXT} from './tekst.mjs';
import {CONCEPTS} from './concepts.mjs';

export function validateChallenge(c) {
 if(!/^[a-z0-9-]{1,80}$/.test(c.id) || !Number.isInteger(c.target) || c.target<1 || c.target>10000 || !Number.isInteger(c.minimumAge) || c.minimumAge<18 || !Number.isFinite(Date.parse(c.closesAt))) throw new Error('Challenge: review campaign limits and deadline');
 new Intl.DateTimeFormat('en',{timeZone:c.timeZone}).format(new Date(c.closesAt));
 if(typeof c.launchApproved!=='boolean' || !Array.isArray(c.allowedCountries) || c.allowedCountries.some(x=>!/^[A-Z]{2}$/.test(x))) throw new Error('Challenge: invalid eligibility');
 if(c.endpoint && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/functions\/v1\/[a-z0-9-]+$/.test(c.endpoint)) throw new Error('Challenge: invalid endpoint');
 if(c.launchApproved && (!c.allowedCountries.length || !c.endpoint || !c.turnstileSiteKey || c.rulesVersion.startsWith('draft') || c.privacyVersion.startsWith('draft') || c.marketingVersion.startsWith('draft') || (c.licenseVersion && c.licenseVersion.startsWith('draft')) || (c.conceptsVersion && c.conceptsVersion.startsWith('draft')))) throw new Error('Challenge: incomplete launch approval');
 if(c.licenseMode && !['required','optional'].includes(c.licenseMode)) throw new Error('Challenge: invalid licence mode');
 if(!c.paths || ['nb','en','de'].some(l=>!c.paths[l])) throw new Error('Challenge: missing locale');
 for(const l of ['nb','en','de']) {
  const path=c.paths[l];if(!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(path) || (l!=='nb' && !path.startsWith('/'+l+'/')) || (l==='nb' && /^\/(en|de)(\/|$)/.test(path))) throw new Error('Challenge: invalid localized path');
 }
 // Changed campaign terms must not silently reuse the first campaign's claims.
 const changed=c.target!==500 || c.minimumAge!==18 || Date.parse(c.closesAt)!==Date.parse('2027-02-28T22:59:59Z') || c.prize?.package!=='app-start' || c.prize?.referenceNOK!==29990 || c.prize?.approximateUSD!==3000;
 if(changed && ['nb','en','de'].some(l=>['title','lead','cutoff','scope','costs','adult','ruleParagraphs','privacyParagraphs'].some(key=>!c.copy?.[l]?.[key]))) throw new Error('Challenge: changed terms require reviewed copy in every locale');
 return c;
}
const links=(c,l,T)=>`<p class="challenge-links"><a href="${c.paths[l]}/rules/">${T.rules}</a><a href="${c.paths[l]}/privacy/">${T.privacy}</a></p>`;
export function lagChallengeSider(config,priser,includeAdmin=true) {
 const c=validateChallenge(config);
 const pakke=priser.pakker.find(p=>p.id===c.prize.package);
 if(!pakke || pakke.pris!==c.prize.referenceNOK) throw new Error('Challenge: prize scope/price needs review');
 const pages=[];
 for(const [l,path] of Object.entries(c.paths)) {
  // Other campaigns can replace copy per locale without changing the engine.
  const T={...TEXT[l],...c.copy?.[l]}, C=CONCEPTS[l];
  const cfg=esc(JSON.stringify({...c,locale:l,text:Object.fromEntries(['unavailable','closed','ok','checkEmail','invalid','error','captcha','expired','rate','noToken','copied'].map(k=>[k,T[k]]))}));
  const extra=`<link rel="stylesheet" href="/assets/challenge.css"><script src="/assets/challenge.js" defer></script>${c.launchApproved?'':'<meta name="robots" content="noindex, nofollow">'}`;
  const make=(suffix,title,desc,content,secure=false)=>({id:c.id+suffix,sti:path+suffix,sprak:l,tittel:`${title} | Vortex Labs`,beskrivelse:desc,
   // Personal confirmation pages stay out of search results even after launch.
   innhold:content,ekstraHode:secure && c.launchApproved?extra+'<meta name="robots" content="noindex, nofollow">':extra,challengeSecure:secure,ikkeISitemap:!c.launchApproved || secure,
   skjemaOpphav:c.endpoint ? new URL(c.endpoint).origin : '',jsonld:[]});
  const banner=c.launchApproved?'':`<p class="challenge-draft" role="status">${T.draft}</p>`;
  const form=`<section class="seksjon" id="entry"><div class="ramme smal"><h2>${T.form}</h2><p>${T.private}</p>${links(c,l,T)}
  <div data-challenge data-config="${cfg}"><p data-closed>${T.blocked}</p>
  <button type="button" class="knapp prim" data-start disabled>${T.start}</button>
  <form data-entry hidden><fieldset disabled><legend>${T.form}</legend>
   <label>${T.email}<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
   <p id="questionnaire-safety">${C.safety}</p>
   ${['idea','problem','audience','improvement','alternatives'].map(key=>`<label>${C.questions[key]}<textarea name="${key}" minlength="${key==='idea'?20:key==='audience'?5:10}" maxlength="${key==='idea'?1500:key==='audience'?800:1200}" rows="3" aria-describedby="questionnaire-safety" required></textarea></label>`).join('')}
   <label>${C.questions.frequency}<select name="frequency" required><option value="">${C.choose}</option>${Object.entries(C.frequencies).map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>
   <label>${T.country}<select name="country" required><option value="">${T.choose}</option>${c.allowedCountries.map(x=>`<option value="${x}">${esc(new Intl.DisplayNames([l],{type:'region'}).of(x))}</option>`).join('')}</select></label>
   <label class="challenge-check"><input type="checkbox" name="adult" required>${T.adult}</label>
   <label class="challenge-check"><input type="checkbox" name="onePerson" required>${T.one}</label>
   <label class="challenge-check"><input type="checkbox" name="rulesAccepted" required>${T.accept}</label>
   ${c.licenseVersion?`<label class="challenge-check"><input type="checkbox" name="licenseAccepted"${(c.licenseMode || 'required')==='required'?' required':''}>${T.license}</label>`:''}
   <p>${C.independent}</p>
   <label class="challenge-check"><input type="checkbox" name="heart">${C.heartOpt}</label>
   <label class="challenge-check"><input type="checkbox" name="innovation">${C.innovationOpt}</label>
   <label class="challenge-check"><input type="checkbox" name="marketing">${T.marketing}</label>
   <div class="challenge-trap" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
   <div data-turnstile></div><button type="submit" class="knapp prim">${T.send}</button>
  </fieldset></form><p role="status" aria-live="polite" data-message></p></div></div></section>`;
  pages.push(make('',T.title,T.desc,`${banner}<section class="hero">${virvel}<div class="ramme hero-grid"><div><span class="merkelapp">${esc(c.name)}</span><h1>${T.title}</h1><p class="ingress">${C.slogan} ${T.lead}</p><p class="challenge-tagline">${c.brandMessage ? esc(c.brandMessage) : C.campaign}</p><a class="knapp prim" href="#entry">${T.cta}</a><p>${T.free}</p></div>
   <div class="challenge-count"><span>${T.counter}</span><strong><span data-count>—</span> / ${c.target}</strong><progress hidden data-progress max="${c.target}" aria-label="${T.counter}"></progress><p data-counter-message>${T.unavailable}</p><p>${T.cutoff}</p></div></div></section>
   <section class="seksjon"><div class="ramme"><h2>${C.heading}</h2><div class="challenge-concepts">${[['Vortex App Challenge',C.challenge],['Vortex Heart Project',C.heart],['Vortex Innovation',C.innovation]].map(([title,text])=>`<article><h3>${title}</h3><p>${text}</p></article>`).join('')}</div><p>${C.independent}</p></div></section>
   <section class="seksjon"><div class="ramme"><h2>${T.how}</h2><ol class="challenge-steps">${T.steps.map(s=>`<li>${s}</li>`).join('')}</ol><h2>${T.prize}</h2><p>${T.scope}</p><p>${T.costs}</p></div></section>${form}
   <section class="seksjon" id="faq"><div class="ramme smal"><h2>${T.faqTitle}</h2>${T.faq.map(([q,a])=>`<details class="challenge-faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}${links(c,l,T)}</div></section>
   <section class="seksjon"><div class="ramme smal"><h2>${T.share}</h2><button class="knapp omriss" type="button" data-share data-link="https://vortexlabs.no${path}/?utm_source=share&amp;utm_medium=referral&amp;utm_campaign=${c.id}">${T.copy}</button><p data-share-status role="status"></p>${links(c,l,T)}</div></section>`));
  for(const type of ['rules','privacy']) {
   pages.push(make('/'+type,T[type],`${T[type]}: ${c.name}. ${T.rulesHeading}.`,`${banner}<section class="seksjon"><div class="ramme smal"><h1>${T[type]}</h1><p><strong>${T.rulesHeading}</strong></p>
    ${(type==='rules'?[...T.ruleParagraphs,...C.rules]:[...T.privacyParagraphs,...C.privacy]).map(p=>`<p>${esc(p)}</p>`).join('')}
    ${type==='rules'?`<h2>YouTube</h2><p><a href="https://www.youtube.com/howyoutubeworks/policies/community-guidelines/">YouTube Community Guidelines</a> · <a href="https://www.youtube.com/t/terms">YouTube Terms</a></p>`:`<h2>${T.private.split('.')[0]}</h2>`}
    ${links(c,l,T)}<p><a href="${path}/">${T.back}</a></p></div></section>`));
  }
  pages.push(make('/confirm',T.confirm,`${T.confirm}: ${c.name}.`,`${banner}<section class="seksjon"><div class="ramme smal"><h1>${T.confirm}</h1><p>${T.confirmIntro}</p>
   <div data-challenge data-config="${cfg}" data-manage><button class="knapp" data-token-action="verify" disabled>${T.verify}</button>
   <h2>${T.unsubscribe}</h2><button class="knapp omriss" data-token-action="unsubscribe" disabled>${T.unsubscribe}</button>
   <h2>${C.withdraw}</h2><button class="knapp omriss" data-token-action="withdraw_extras" disabled>${C.withdraw}</button><h2>${T.withdraw}</h2><label class="challenge-check"><input type="checkbox" data-withdraw-check>${T.sure}</label><button class="knapp omriss" data-token-action="withdraw" disabled>${T.withdraw}</button><p data-message role="status" aria-live="polite"></p></div>
   ${links(c,l,T)}<p><a href="${path}/">${T.back}</a></p></div></section>`,true));
 }
 if(includeAdmin) pages.push({id:'/app-challenge/admin',sti:'/app-challenge/admin',sprak:'nb',tittel:'Challenge-administrasjon | Vortex Labs',beskrivelse:'Privat administrasjon av App Challenge: moderering, revisjon og dokumentert trekning.',ikkeISitemap:true,challengeSecure:true,
  ekstraHode:'<meta name="robots" content="noindex, nofollow"><link rel="stylesheet" href="/assets/challenge.css"><script src="/assets/challenge-admin.js?v=2026112903" type="module"></script>',skjemaOpphav:c.endpoint?new URL(c.endpoint).origin:'',
  innhold:`<section class="seksjon"><div class="ramme"><h1>Challenge-administrasjon</h1><p>Tilgang krever en aktiv Supabase-økt med tofaktor og godkjent administratorrolle. Data lagres ikke i nettleseren. Hent bare innhold du trenger, og logg ut når du er ferdig.</p>
   <div data-admin data-config="${esc(JSON.stringify({campaign:c.id,endpoint:c.endpoint,categories:c.categories,authPublishableKey:c.authPublishableKey,copyTemplate:Object.fromEntries(Object.entries(TEXT).map(([l,t])=>[l,Object.fromEntries(['title','lead','cutoff','scope','costs','adult','ruleParagraphs','privacyParagraphs'].map(k=>[k,t[k]]))]))}))}">
    <form data-admin-login><label>E-post<input type="email" name="email" autocomplete="username" required></label><label>Passord<input type="password" name="password" autocomplete="current-password" required></label><button class="knapp">Logg inn</button></form>
    <form data-admin-mfa hidden><div data-admin-enroll hidden><p><strong>Første innlogging: sett opp tofaktor.</strong> Skann QR-koden med en autentiseringsapp (for eksempel Microsoft eller Google Authenticator), og skriv inn koden appen viser.</p><img data-admin-qr alt="QR-kode for tofaktor" width="200" height="200"><p>Kan du ikke skanne? Legg inn denne nøkkelen manuelt: <code data-admin-secret></code></p></div><label>Tofaktorkode<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button class="knapp">Bekreft tofaktor</button></form>
    <div data-admin-panel hidden><button data-admin-action="logout">Logg ut og tøm skjermen</button><button data-admin-action="list">Oppdater listen</button><h2>Kampanjer</h2><label>Aktiv kampanje<select data-campaign-select><option value="${c.id}">${esc(c.name)}</option></select></label><p data-campaign-info></p>
     <form data-create-campaign><h3>Opprett et stengt kampanjeutkast</h3><label>Unik ID (små bokstaver, tall, bindestrek)<input name="id" pattern="[a-z0-9-]{3,80}" required></label><label>Navn<input name="name" minlength="3" maxlength="100" required></label><label>Deltakergrense<input type="number" name="target" min="1" max="10000" value="500" required></label><label>Stengning med tidssone (ISO 8601)<input name="closesAt" value="${esc(c.closesAt)}" required></label><button class="knapp">Opprett utkast</button></form>
     <details><summary>Språk og eksport for valgt kampanje</summary><p>Opprettelse åpner aldri innsendingen. Gjennomgå frist, antall, premie og vilkår på alle språk. Lagret tekst er fortsatt et utkast. Last ned konfigurasjonen til config/challenges/ og bygg statiske sider ved en særskilt godkjent publisering. Ingen hosting eller database opprettes her.</p><form data-campaign-copy><input type="hidden" name="revision" value="0"><label>Språktekster (JSON: nb, en, de)<textarea name="copy" rows="12" required></textarea></label><label class="challenge-check"><input name="reviewed" type="checkbox" required>Jeg har gjennomgått at teksten samsvarer med utkastets metadata.</label><button>Lagre utkastets språktekster</button></form><button data-admin-action="campaign_config">Eksporter valgt kampanjekonfigurasjon</button></details>
     <h2>Idégrupper</h2><form data-create-group><label>Gruppenavn uten personopplysninger<input name="label" minlength="3" maxlength="80" required></label><button>Opprett gruppe</button></form><label>Filtrer bidrag etter gruppe<select data-group-filter><option value="">Alle bidrag</option></select></label>
     <label>Side (50 bidrag)<input type="number" min="0" value="0" data-page></label><p data-admin-count></p><div data-entries></div>
     <h2>Moderering</h2><form data-moderation><label>Bidrags-ID<input name="id" required readonly></label><pre data-detail></pre><label>Kategori<select name="category">${c.categories.map(s=>`<option>${s}</option>`).join('')}</select></label><label>Beslutning<select name="decision"><option value="approved">Godkjenn</option><option value="rejected">Avvis</option></select></label><label>Begrunnelse (ingen persondata)<textarea name="reason" minlength="5" maxlength="300" required></textarea></label><label class="challenge-check"><input type="checkbox" name="eligibilityChecked">Jeg har kontrollert land, alder, unik person og øvrige vilkår.</label><button class="knapp">Lagre vurdering</button></form>
     <h2>Vurdering og tilleggsinitiativer</h2><p>Vurder ideen, ikke personens helse eller livssituasjon. 0 = lavt, 5 = høyt, tomt = ikke vurdert. Lignende ideer grupperes uten å slå sammen deltakere. Disse vurderingene påvirker aldri godkjenning eller trekning. Kontakt krever deltakerens eget valg. Kommersiell utvikling krever at deltakeren har akseptert bruksretten (lisens), eller at en separat avtale er registrert.</p>
     <form data-assessment><label>Bidrags-ID<input name="id" readonly required></label><input type="hidden" name="revision" value="0"><p data-extra-choices></p><label>Idégruppe<select name="groupId"><option value="">Ingen gruppe</option></select></label>
      ${[['humanBenefit','Menneskelig nytteverdi'],['commercialPotential','Kommersielt potensial'],['feasibility','Teknisk gjennomførbarhet']].map(([key,title])=>`<label>${title}<select name="${key}"><option value="">Ikke vurdert</option>${[0,1,2,3,4,5].map(n=>`<option value="${n}">${n}</option>`).join('')}</select></label>`).join('')}
      ${[['heartStage','Heart Project'],['innovationStage','Innovation']].map(([key,title])=>`<label>${title}<select name="${key}"><option value="none">Ikke valgt</option><option value="consider">Vurderes</option><option value="contacted">Kontaktet</option><option value="agreed">Separat avtale registrert</option></select></label>`).join('')}
      <label>Krypterte interne notater (ikke sensitive personopplysninger)<textarea name="notes" maxlength="1000"></textarea></label><label>Avtalereferanse uten personopplysninger<input name="agreementRef" maxlength="120"></label><label class="challenge-check"><input type="checkbox" name="premiumPromise">Innovation-avtalen sikrer idéskaperen gratis premiumtilgang så lenge den aktuelle appen tilbys.</label><button>Lagre vurdering</button></form>
     <h2>Vortex Innovation – produkter og premiumtilgang</h2><p>Registrer produkter som utvikles fra innsendte ideer, og knytt hver opprinnelige idéskaper til produktet. Flere like ideer kan knyttes til samme produkt. Hver idéskaper får da sin egen rett til gratis premiumtilgang. Hovedvinnerens premieapp registreres ikke her.</p>
     <div data-products></div>
     <form data-save-product><h3>Nytt eller endret produkt</h3><input type="hidden" name="productId"><input type="hidden" name="revision" value="0"><label>Produktnavn<input name="name" minlength="2" maxlength="100" required></label><label>Status<select name="status"><option value="planned">Planlagt</option><option value="in_development">Under utvikling</option><option value="offered">Tilbys</option><option value="discontinued">Avsluttet</option></select></label><label>Premiumfunksjoner som omfattes (kort, uten persondata)<input name="premiumScope" maxlength="300"></label><button>Lagre produkt</button></form>
     <form data-link-product hidden><h3>Knytt valgt bidrag til produkt</h3><input type="hidden" name="id" required><input type="hidden" name="revision" value="0"><label>Produkt<select name="productId" required><option value="">Velg produkt</option></select></label><label class="challenge-check"><input type="checkbox" name="premiumEntitled" checked>Idéskaperen har rett til gratis premiumtilgang så lenge produktet tilbys.</label><label>Status for premiumtilgang<select name="premiumStatus"><option value="pending">Venter</option><option value="granted">Tildelt</option><option value="revoked">Trukket tilbake</option><option value="ended">Avsluttet</option></select></label><label>Referanse uten personopplysninger<input name="premiumRef" maxlength="120"></label><button>Lagre kobling</button></form>
     <h2>Trekning og dokumentasjon</h2><p>Før låsing: behandle bekreftede bidrag, kontroller kvalifikasjon og duplikater. Låsing fryser listen permanent. Eksporter og la en uavhengig person bevitne forpliktelsen før avsløring. Ingen omtrekning er implementert.</p>
     <label class="challenge-check"><input type="checkbox" data-review>Alle kontroller er fullført. Jeg vil låse deltakerlisten.</label><button data-admin-action="prepare_draw">Lås liste og seed-forpliktelse</button>
     <label class="challenge-check"><input type="checkbox" data-reveal>Forpliktelsen er eksportert og bevitnet. Jeg vil gjennomføre trekningen.</label><button data-admin-action="reveal_draw">Gjennomfør én trekning</button><button data-admin-action="draw_record">Vis/eksporter trekningsbevis</button><button data-admin-action="audit">Eksporter revisjonsspor</button>
     <h2>Drift</h2><button data-admin-action="retry_mail">Forsøk uleverte bekreftelser igjen</button><button data-admin-action="maintenance">Rydd utløpte ubekreftede bidrag</button><button data-admin-action="purge">Slett innhold etter lagringsfristen</button><pre data-admin-output></pre>
    </div><p data-admin-message role="status"></p>
   </div><p><a href="/app-challenge/">Til konkurransen</a></p></div></section>`});
 return pages;
}
