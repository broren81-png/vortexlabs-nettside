import {cipher,sha,hmac,identityEmail,normalizeEmail,randomHex} from './crypto.mjs';

const PUBLIC = new Set(['status','submit','verify','withdraw','unsubscribe']);
const ADMIN = new Set(['list','detail','moderate','prepare_draw','reveal_draw','draw_record','audit','purge','maintenance','retry_mail']);
const MAIL = {
 nb: ['Bekreft din deltakelse','Bekreft e-postadressen din. Bidraget teller først etter godkjenning.','Bekreft e-post','Administrer deltakelsen og trekk tilbake markedsføringssamtykke'],
 en: ['Confirm your entry','Confirm your email. Your entry counts only after approval.','Confirm email','Manage your entry and withdraw marketing consent'],
 de: ['Teilnahme bestätigen','Bestätigen Sie Ihre E-Mail. Ihr Beitrag zählt erst nach der Freigabe.','E-Mail bestätigen','Teilnahme verwalten und Marketingeinwilligung widerrufen']
};
const escapeHtml = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createHandler(env, fetcher=fetch, options={}) {
 const now=options.now || (()=>Date.now());
 const base=env.SUPABASE_URL, service=env.SUPABASE_SERVICE_ROLE_KEY;
 const rpc=async (action,p)=> {
  const r=await fetcher(`${base}/rest/v1/rpc/vortex_challenge`,{method:'POST',headers:{apikey:service,Authorization:`Bearer ${service}`,'Content-Type':'application/json'},body:JSON.stringify({p_action:action,p}),signal:AbortSignal.timeout(10000)});
  if(!r.ok) { const err=await r.json().catch(()=>({})); const code=String(err.message || 'unavailable'); throw new Error(/^(closed|captcha_replay|forbidden|invalid|not_ready|already_prepared|unresolved_entries|frozen|already_drawn|not_prepared|retention_not_due|closed_or_ineligible|frozen_contact_controller)$/.test(code)?code:'unavailable'); }
  return r.json();
 };
 const admin=async req=> {
  const bearer=req.headers.get('authorization') || '';
  if(!/^Bearer [\w.-]+$/.test(bearer)) throw new Error('forbidden');
  const r=await fetcher(`${base}/auth/v1/user`,{headers:{apikey:env.CHALLENGE_AUTH_PUBLIC_KEY || env.SUPABASE_ANON_KEY,Authorization:bearer}});
  if(!r.ok) throw new Error('forbidden');
  const user=await r.json();
  // Decode claims only AFTER Auth has verified this exact bearer token.
  let claims; try { claims=JSON.parse(atob(bearer.split('.')[1].replaceAll('-','+').replaceAll('_','/'))); } catch { throw new Error('forbidden'); }
  if(claims.sub!==user.id || claims.aal!=='aal2' || !claims.session_id || claims.exp*1000<=now()) throw new Error('forbidden');
  return {actor:user.id,session:claims.session_id,aal:claims.aal};
 };
 async function sendMail(row,crypt,campaign,path) {
  const email=await crypt.open(row.emailCipher,`${campaign}:email`);
  const token=await crypt.open(row.tokenCipher,`${campaign}:token`);
  const [subject,intro,confirm,manage]=MAIL[row.locale];
  const link=`${env.CHALLENGE_ORIGIN}${path}/confirm/#token=${encodeURIComponent(token)}`;
  const r=await fetcher('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.CHALLENGE_RESEND_KEY}`,'Content-Type':'application/json','Idempotency-Key':`challenge-${row.id}`},body:JSON.stringify({from:env.CHALLENGE_FROM,to:[email],subject,html:`<p>${intro}</p><p><a href="${escapeHtml(link)}">${confirm}</a></p><p>${manage}: <a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p><p>${escapeHtml(env.CHALLENGE_CONTROLLER_EMAIL)}</p>`})});
  if(!r.ok || !(await r.json()).id) throw new Error('mail_unavailable');
  await rpc('mail_sent',{campaign,id:row.id});
 }
 return async req=> {
  const origin=req.headers.get('origin');
  const cors={'Access-Control-Allow-Origin':env.CHALLENGE_ORIGIN,'Vary':'Origin','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
  const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
  if(!env.CHALLENGE_ORIGIN || origin!==env.CHALLENGE_ORIGIN) return reply({error:'forbidden'},403);
  if(req.method==='OPTIONS') return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST') return reply({error:'method'},405);
  if(!req.headers.get('content-type')?.startsWith('application/json')) return reply({error:'invalid'},400);
  try {
   if(!base || !service || !env.CHALLENGE_HMAC_KEY || !env.CHALLENGE_ENCRYPTION_KEY) throw new Error('unavailable');
   // Stream bounded body; Content-Length is not trusted.
   let size=0; const chunks=[]; const reader=req.body?.getReader();
   if(!reader) throw new Error('invalid');
   for (;;) { const {done,value}=await reader.read(); if(done) break; size+=value.length; if(size>16384) { await reader.cancel(); return reply({error:'too_large'},413); } chunks.push(value); }
   const bytes=new Uint8Array(size); let offset=0; for(const c of chunks) { bytes.set(c,offset); offset+=c.length; }
   let body; try { body=JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new Error('invalid'); }
   if(!body || typeof body!=='object' || Array.isArray(body)) throw new Error('invalid');
   const action=body.action;
   if(!PUBLIC.has(action) && !ADMIN.has(action)) throw new Error('invalid');
   const campaign=String(body.campaign || ''); if(!/^[a-z0-9-]{1,80}$/.test(campaign)) throw new Error('invalid');
   let auth={}; if(ADMIN.has(action)) auth=await admin(req);
   // Only this platform-provided header may identify a client. Never trust a
   // user-supplied X-Forwarded-For value. Deploy only behind the documented
   // Supabase edge gateway and verify header behavior in staging.
   const ip=req.headers.get('x-real-ip');
   if(!ip && !options.test) throw new Error('unavailable');
   const window=Math.floor(now()/3600000), rateWindow=Math.floor(now()/(action==='status'?60000:3600000)), ipKey=await hmac(env.CHALLENGE_HMAC_KEY,`ip:${ip || 'test'}:${rateWindow}`);
   const limit=action==='status'?100:ADMIN.has(action)?100:action==='submit'?8:30;
   const configState=await rpc('status',{campaign}); const config=configState.config;
   const rate=await rpc('rate',{bucket:`${campaign}:${action}:${ipKey}`,limit});
   if(!rate.allowed) return reply({error:'rate_limited'},429);
   if(action==='status') {
    // No private configuration, email, country or idea is exposed.
    const {config:_,...status}=configState; return reply(status);
   }
   const crypt=await cipher(env.CHALLENGE_ENCRYPTION_KEY);
   if(action==='submit') {
    if(!configState.open) throw new Error('closed');
    const email=normalizeEmail(body.email), idea=String(body.idea || '').trim();
    if(idea.length<20 || idea.length>4000 || !['nb','en','de'].includes(body.locale) || !config.allowedCountries.includes(body.country)
      || body.adult!==true || body.onePerson!==true || body.rulesAccepted!==true || typeof body.marketing!=='boolean'
      || body.rulesVersion!==config.rulesVersion || body.privacyVersion!==config.privacyVersion || body.marketingVersion!==config.marketingVersion
      || body.website || typeof body.turnstile!=='string' || body.turnstile.length>2048 || !body.turnstile) throw new Error('invalid');
    const emailKey=await hmac(env.CHALLENGE_HMAC_KEY,`${campaign}:email:${identityEmail(email)}`);
    if(!(await rpc('rate',{bucket:`email:${emailKey}:${window}`,limit:3})).allowed) return reply({error:'rate_limited'},429);
    if(!env.CHALLENGE_TURNSTILE_SECRET || !env.CHALLENGE_RESEND_KEY || !env.CHALLENGE_FROM) throw new Error('unavailable');
    const check=await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.CHALLENGE_TURNSTILE_SECRET,response:body.turnstile,remoteip:ip || undefined})});
    if(!check.ok) throw new Error('captcha');
    const verified=await check.json();
    if(verified.success!==true || verified.hostname!==new URL(env.CHALLENGE_ORIGIN).hostname || verified.action!=='vortex_challenge'
       || !Number.isFinite(Date.parse(verified.challenge_ts)) || now()-Date.parse(verified.challenge_ts)>300000 || Date.parse(verified.challenge_ts)>now()+30000) throw new Error('captcha');
    const token=randomHex(), tokenHash=await sha(token);
    const encrypted={emailCipher:await crypt.seal(email,`${campaign}:email`),ideaCipher:await crypt.seal(idea,`${campaign}:idea`),tokenCipher:await crypt.seal(token,`${campaign}:token`)};
    const result=await rpc('submit',{campaign,emailKey,...encrypted,country:body.country,locale:body.locale,adult:true,onePerson:true,marketing:body.marketing,rulesVersion:body.rulesVersion,privacyVersion:body.privacyVersion,marketingVersion:body.marketingVersion,tokenHash,turnstileHash:await sha(body.turnstile)});
    if(result.created) {
     // The encrypted outbox survives provider failure; admin can retry. No data
     // from this request is logged, and duplicate responses are identical.
     try { await sendMail({id:result.id,...encrypted,locale:body.locale},crypt,campaign,config.paths[body.locale]); } catch { /* durable outbox, no sensitive logs */ }
    }
    return reply({ok:true,message:'check_email'});
   }
   if(['verify','withdraw','unsubscribe'].includes(action)) {
    if(!/^[a-f0-9]{64}$/.test(body.token || '')) throw new Error('invalid');
    return reply(await rpc(action,{campaign,tokenHash:await sha(body.token)}));
   }
   const safe={campaign,...auth};
   if(action==='detail' || action==='moderate') {
    if(!/^[a-f0-9-]{36}$/.test(body.id || '')) throw new Error('invalid'); safe.id=body.id;
   }
   if(action==='list') safe.offset=Number.isInteger(body.offset)?Math.max(0,Math.min(10000,body.offset)):0;
   if(action==='moderate') {
    if(!['approved','rejected'].includes(body.decision) || !config.categories.includes(body.category) || typeof body.reason!=='string' || body.reason.trim().length<5 || body.reason.length>300 || typeof body.eligibilityChecked!=='boolean') throw new Error('invalid');
    Object.assign(safe,{decision:body.decision,category:body.category,reason:body.reason.trim(),eligibilityChecked:body.eligibilityChecked});
   }
   if(action==='prepare_draw') { if(body.reviewComplete!==true) throw new Error('invalid'); safe.reviewComplete=true; safe.seed=randomHex(); }
   if(action==='retry_mail') {
    const rows=await rpc('pending_mail',safe); let sent=0;
    for(const row of rows.entries) { await sendMail(row,crypt,campaign,config.paths[row.locale]); sent++; }
    return reply({sent});
   }
   const result=await rpc(action,safe);
   if(action==='detail') {
    return reply({id:result.id,email:result.emailCipher?await crypt.open(result.emailCipher,`${campaign}:email`):'',idea:result.ideaCipher?await crypt.open(result.ideaCipher,`${campaign}:idea`):''});
   }
   return reply(result);
  } catch(err) {
   const code=String(err.message);
   const known=['invalid','closed','captcha','captcha_replay','forbidden','not_ready','already_prepared','unresolved_entries','frozen','already_drawn','not_prepared','retention_not_due','closed_or_ineligible','frozen_contact_controller'];
   return reply({error:known.includes(code)?code:'unavailable'},code==='forbidden'?403:known.includes(code)?400:503);
  }
 };
}
