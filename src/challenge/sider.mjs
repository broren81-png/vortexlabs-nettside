import {esc, virvel} from '../layout.mjs';
import {TEXT} from './tekst.mjs';

export function validateChallenge(c) {
 if(!/^[a-z0-9-]{1,80}$/.test(c.id) || !Number.isInteger(c.target) || c.target<1 || c.target>10000 || !Number.isInteger(c.minimumAge) || c.minimumAge<18 || !Number.isFinite(Date.parse(c.closesAt))) throw new Error('Challenge: review campaign limits and deadline');
 new Intl.DateTimeFormat('en',{timeZone:c.timeZone}).format(new Date(c.closesAt));
 if(typeof c.launchApproved!=='boolean' || !Array.isArray(c.allowedCountries) || c.allowedCountries.some(x=>!/^[A-Z]{2}$/.test(x))) throw new Error('Challenge: invalid eligibility');
 if(c.endpoint && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/functions\/v1\/[a-z0-9-]+$/.test(c.endpoint)) throw new Error('Challenge: invalid endpoint');
 if(c.launchApproved && (!c.allowedCountries.length || !c.endpoint || !c.turnstileSiteKey || c.rulesVersion.startsWith('draft') || c.privacyVersion.startsWith('draft') || c.marketingVersion.startsWith('draft'))) throw new Error('Challenge: incomplete launch approval');
 if(!c.paths || ['nb','en','de'].some(l=>!c.paths[l])) throw new Error('Challenge: missing locale');
 // Changed campaign terms must not silently reuse the first campaign's claims.
 const changed=c.target!==500 || c.minimumAge!==18 || Date.parse(c.closesAt)!==Date.parse('2027-02-28T22:59:59Z') || c.prize?.package!=='app-start' || c.prize?.referenceNOK!==29990 || c.prize?.approximateUSD!==3000;
 if(changed && ['nb','en','de'].some(l=>['title','lead','cutoff','scope','costs','adult','ruleParagraphs','privacyParagraphs'].some(key=>!c.copy?.[l]?.[key]))) throw new Error('Challenge: changed terms require reviewed copy in every locale');
 return c;
}
const links=(c,l,T)=>`<p class="challenge-links"><a href="${c.paths[l]}/rules/">${T.rules}</a><a href="${c.paths[l]}/privacy/">${T.privacy}</a></p>`;
export function lagChallengeSider(config,priser) {
 const c=validateChallenge(config);
 const pakke=priser.pakker.find(p=>p.id===c.prize.package);
 if(!pakke || pakke.pris!==c.prize.referenceNOK) throw new Error('Challenge: prize scope/price needs review');
 const pages=[];
 for(const [l,path] of Object.entries(c.paths)) {
  // Other campaigns can replace copy per locale without changing the engine.
  const T={...TEXT[l],...c.copy?.[l]};
  const cfg=esc(JSON.stringify({...c,locale:l,text:Object.fromEntries(['unavailable','closed','ok','checkEmail','invalid','error','captcha','expired','rate','noToken','copied'].map(k=>[k,T[k]]))}));
  const extra=`<link rel="stylesheet" href="/assets/challenge.css"><script src="/assets/challenge.js" defer></script>${c.launchApproved?'':'<meta name="robots" content="noindex, nofollow">'}`;
  const make=(suffix,title,desc,content,secure=false)=>({id:'/app-challenge'+suffix,sti:path+suffix,sprak:l,tittel:`${title} | Vortex Labs`,beskrivelse:desc,
   innhold:content,ekstraHode:extra,challengeSecure:secure,ikkeISitemap:!c.launchApproved || secure,
   skjemaOpphav:c.endpoint ? new URL(c.endpoint).origin : '',jsonld:[]});
  const banner=c.launchApproved?'':`<p class="challenge-draft" role="status">${T.draft}</p>`;
  const form=`<section class="seksjon" id="entry"><div class="ramme smal"><h2>${T.form}</h2><p>${T.private}</p>${links(c,l,T)}
  <div data-challenge data-config="${cfg}"><p data-closed>${T.blocked}</p>
  <button type="button" class="knapp prim" data-start disabled>${T.start}</button>
  <form data-entry hidden><fieldset disabled><legend>${T.form}</legend>
   <label>${T.email}<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
   <label>${T.idea}<textarea name="idea" minlength="20" maxlength="4000" rows="6" required></textarea></label>
   <label>${T.country}<select name="country" required><option value="">${T.choose}</option>${c.allowedCountries.map(x=>`<option value="${x}">${esc(new Intl.DisplayNames([l],{type:'region'}).of(x))}</option>`).join('')}</select></label>
   <label class="challenge-check"><input type="checkbox" name="adult" required>${T.adult}</label>
   <label class="challenge-check"><input type="checkbox" name="onePerson" required>${T.one}</label>
   <label class="challenge-check"><input type="checkbox" name="rulesAccepted" required>${T.accept}</label>
   <label class="challenge-check"><input type="checkbox" name="marketing">${T.marketing}</label>
   <div class="challenge-trap" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
   <div data-turnstile></div><button type="submit" class="knapp prim">${T.send}</button>
  </fieldset></form><p role="status" aria-live="polite" data-message></p></div></div></section>`;
  pages.push(make('',T.title,T.desc,`${banner}<section class="hero">${virvel}<div class="ramme hero-grid"><div><span class="merkelapp">${c.name}</span><h1>${T.title}</h1><p class="ingress">${T.intro} ${T.lead}</p><a class="knapp" href="#entry">${T.cta}</a><p>${T.free}</p></div>
   <div class="challenge-count"><span>${T.counter}</span><strong><span data-count>—</span> / ${c.target}</strong><progress hidden data-progress max="${c.target}" aria-label="${T.counter}"></progress><p data-counter-message>${T.unavailable}</p><p>${T.cutoff}</p></div></div></section>
   <section class="seksjon"><div class="ramme"><h2>${T.how}</h2><ol class="challenge-steps">${T.steps.map(s=>`<li>${s}</li>`).join('')}</ol><h2>${T.prize}</h2><p>${T.scope}</p><p>${T.costs}</p></div></section>${form}
   <section class="seksjon"><div class="ramme smal"><h2>${T.share}</h2><button class="knapp omriss" type="button" data-share data-link="https://vortexlabs.no${path}/?utm_source=share&amp;utm_medium=referral&amp;utm_campaign=${c.id}">${T.copy}</button><p data-share-status role="status"></p>${links(c,l,T)}</div></section>`));
  for(const type of ['rules','privacy']) {
   pages.push(make('/'+type,T[type],`${T[type]}: ${c.name}. ${T.rulesHeading}.`,`${banner}<section class="seksjon"><div class="ramme smal"><h1>${T[type]}</h1><p><strong>${T.rulesHeading}</strong></p>
    ${(type==='rules'?T.ruleParagraphs:T.privacyParagraphs).map(p=>`<p>${esc(p)}</p>`).join('')}
    ${type==='rules'?`<h2>YouTube</h2><p><a href="https://www.youtube.com/howyoutubeworks/policies/community-guidelines/">YouTube Community Guidelines</a> · <a href="https://www.youtube.com/t/terms">YouTube Terms</a></p>`:`<h2>${T.private.split('.')[0]}</h2>`}
    ${links(c,l,T)}<p><a href="${path}/">${T.back}</a></p></div></section>`));
  }
  pages.push(make('/confirm',T.confirm,`${T.confirm}: ${c.name}.`,`${banner}<section class="seksjon"><div class="ramme smal"><h1>${T.confirm}</h1><p>${T.confirmIntro}</p>
   <div data-challenge data-config="${cfg}" data-manage><button class="knapp" data-token-action="verify" disabled>${T.verify}</button>
   <h2>${T.unsubscribe}</h2><button class="knapp omriss" data-token-action="unsubscribe" disabled>${T.unsubscribe}</button>
   <h2>${T.withdraw}</h2><label class="challenge-check"><input type="checkbox" data-withdraw-check>${T.sure}</label><button class="knapp omriss" data-token-action="withdraw" disabled>${T.withdraw}</button><p data-message role="status" aria-live="polite"></p></div>
   ${links(c,l,T)}<p><a href="${path}/">${T.back}</a></p></div></section>`,true));
 }
 pages.push({id:'/app-challenge/admin',sti:'/app-challenge/admin',sprak:'nb',tittel:'Challenge-administrasjon | Vortex Labs',beskrivelse:'Privat administrasjon av App Challenge: moderering, revisjon og dokumentert trekning.',ikkeISitemap:true,challengeSecure:true,
  ekstraHode:'<meta name="robots" content="noindex, nofollow"><link rel="stylesheet" href="/assets/challenge.css"><script src="/assets/challenge-admin.js" type="module"></script>',skjemaOpphav:c.endpoint?new URL(c.endpoint).origin:'',
  innhold:`<section class="seksjon"><div class="ramme"><h1>Challenge-administrasjon</h1><p>Tilgang krever en aktiv Supabase-økt med tofaktor og godkjent administratorrolle. Data lagres ikke i nettleseren. Hent bare innhold du trenger, og logg ut når du er ferdig.</p>
   <div data-admin data-config="${esc(JSON.stringify({campaign:c.id,endpoint:c.endpoint,categories:c.categories,authPublishableKey:c.authPublishableKey}))}">
    <form data-admin-login><label>E-post<input type="email" name="email" autocomplete="username" required></label><label>Passord<input type="password" name="password" autocomplete="current-password" required></label><button class="knapp">Logg inn</button></form>
    <form data-admin-mfa hidden><label>Tofaktorkode<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button class="knapp">Bekreft tofaktor</button></form>
    <div data-admin-panel hidden><button data-admin-action="logout">Logg ut og tøm skjermen</button><button data-admin-action="list">Oppdater listen</button><label>Side (50 bidrag)<input type="number" min="0" value="0" data-page></label><p data-admin-count></p><div data-entries></div>
     <h2>Moderering</h2><form data-moderation><label>Bidrags-ID<input name="id" required readonly></label><pre data-detail></pre><label>Kategori<select name="category">${c.categories.map(s=>`<option>${s}</option>`).join('')}</select></label><label>Beslutning<select name="decision"><option value="approved">Godkjenn</option><option value="rejected">Avvis</option></select></label><label>Begrunnelse (ingen persondata)<textarea name="reason" minlength="5" maxlength="300" required></textarea></label><label class="challenge-check"><input type="checkbox" name="eligibilityChecked">Jeg har kontrollert land, alder, unik person og øvrige vilkår.</label><button class="knapp">Lagre vurdering</button></form>
     <h2>Trekning og dokumentasjon</h2><p>Før låsing: behandle bekreftede bidrag, kontroller kvalifikasjon og duplikater. Låsing fryser listen permanent. Eksporter og la en uavhengig person bevitne forpliktelsen før avsløring. Ingen omtrekning er implementert.</p>
     <label class="challenge-check"><input type="checkbox" data-review>Alle kontroller er fullført. Jeg vil låse deltakerlisten.</label><button data-admin-action="prepare_draw">Lås liste og seed-forpliktelse</button>
     <label class="challenge-check"><input type="checkbox" data-reveal>Forpliktelsen er eksportert og bevitnet. Jeg vil gjennomføre trekningen.</label><button data-admin-action="reveal_draw">Gjennomfør én trekning</button><button data-admin-action="draw_record">Vis/eksporter trekningsbevis</button><button data-admin-action="audit">Eksporter revisjonsspor</button>
     <h2>Drift</h2><button data-admin-action="retry_mail">Forsøk uleverte bekreftelser igjen</button><button data-admin-action="maintenance">Rydd utløpte ubekreftede bidrag</button><button data-admin-action="purge">Slett innhold etter lagringsfristen</button><pre data-admin-output></pre>
    </div><p data-admin-message role="status"></p>
   </div><p><a href="/app-challenge/">Til konkurransen</a></p></div></section>`});
 return pages;
}
