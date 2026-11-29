(() => {
 'use strict';
 const root=document.querySelector('[data-challenge]'); if(!root) return;
 const c=JSON.parse(root.dataset.config), T=c.text, message=root.querySelector('[data-message]');
 const say=text=>{message.textContent=text;};
 const fail=code=>({invalid:T.invalid,captcha:T.captcha,captcha_replay:T.captcha,closed:T.closed,rate_limited:T.rate,forbidden:T.error}[code] || T.error);
 const call=async (action,data={})=> {
  if(!c.endpoint) throw new Error('unavailable');
  const r=await fetch(c.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,campaign:c.id,...data}),signal:AbortSignal.timeout(15000)});
  const body=await r.json(); if(!r.ok) throw new Error(body.error); return body;
 };
 if(root.hasAttribute('data-manage')) {
  const token=new URLSearchParams(location.hash.slice(1)).get('token');
  // A bearer link stays only in this closure, never storage, analytics or referrers.
  history.replaceState(null,'',location.pathname);
  const valid=/^[a-f0-9]{64}$/.test(token || '');
  if(!valid || !c.endpoint) say(T.noToken);
  const update=()=>root.querySelectorAll('[data-token-action]').forEach(b=>{b.disabled=!valid || !c.endpoint || (b.dataset.tokenAction==='withdraw' && !root.querySelector('[data-withdraw-check]').checked);});
  root.querySelector('[data-withdraw-check]').addEventListener('change',update); update();
  root.querySelectorAll('[data-token-action]').forEach(b=>b.addEventListener('click',async()=>{
   root.querySelectorAll('button').forEach(x=>x.disabled=true);
   try { const r=await call(b.dataset.tokenAction,{token}); say(r.ok?T.ok:T.expired); } catch(e) {say(fail(e.message));} finally {update();}
  }));
  return;
 }
 const form=root.querySelector('form'), start=root.querySelector('[data-start]'), closed=root.querySelector('[data-closed]');
 let open=false, widget=null, turnstileToken='', busy=false,loading=false;
 async function status() {
  try {
   const s=await call('status');
   if(!Number.isInteger(s.count) || s.count<0 || s.count>s.target || s.target!==c.target || typeof s.open!=='boolean') throw new Error('unavailable');
   document.querySelector('[data-count]').textContent=s.count.toLocaleString(c.locale);
   const progress=document.querySelector('[data-progress]'); progress.value=s.count;progress.hidden=false;
   document.querySelector('[data-counter-message]').textContent='';
   open=s.open && c.launchApproved;
   start.disabled=!open || loading || widget!==null; closed.hidden=open;
   form.querySelector('fieldset').disabled=!open || widget===null;
   if(!open) {closed.textContent=T.closed;form.querySelector('fieldset').disabled=true;}
  } catch {
   document.querySelector('[data-count]').textContent='—';document.querySelector('[data-progress]').removeAttribute('value');document.querySelector('[data-progress]').hidden=true;
   document.querySelector('[data-counter-message]').textContent=T.unavailable; open=false;start.disabled=true;form.querySelector('fieldset').disabled=true;
  }
 }
 if(c.endpoint) {status();setInterval(status,30000);}
 start.addEventListener('click',()=>{
  if(!open || !c.turnstileSiteKey || widget!==null) return;
  start.disabled=true;loading=true;
  const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
  script.onload=()=>{
   loading=false;if(!open) return;
   form.hidden=false;form.querySelector('fieldset').disabled=false;start.hidden=true;
   widget=window.turnstile.render(root.querySelector('[data-turnstile]'),{sitekey:c.turnstileSiteKey,action:'vortex_challenge',language:c.locale==='nb'?'no':c.locale,
    callback:token=>{turnstileToken=token;},'expired-callback':()=>{turnstileToken='';},'error-callback':()=>{turnstileToken='';say(T.captcha);}});
   form.querySelector('input').focus();
  };
  script.onerror=()=>{loading=false;say(T.captcha);start.disabled=!open;};document.head.append(script);
 });
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy || !open) return;
  if(!form.reportValidity() || !turnstileToken) {say(T.captcha);return;}
  const f=new FormData(form);busy=true;form.querySelector('button[type=submit]').disabled=true;
  try {
   await call('submit',{email:f.get('email'),idea:f.get('idea'),country:f.get('country'),locale:c.locale,adult:f.has('adult'),onePerson:f.has('onePerson'),rulesAccepted:f.has('rulesAccepted'),marketing:f.has('marketing'),answers:Object.fromEntries(['idea','problem','audience','frequency','improvement','alternatives'].map(k=>[k,f.get(k)])),concepts:{heart:f.has('heart'),innovation:f.has('innovation')},conceptsVersion:c.conceptsVersion,website:f.get('website'),turnstile:turnstileToken,rulesVersion:c.rulesVersion,privacyVersion:c.privacyVersion,marketingVersion:c.marketingVersion,...(c.licenseVersion?{licenseAccepted:f.has('licenseAccepted'),licenseVersion:c.licenseVersion}:{})});
   form.reset();form.hidden=true;say(T.checkEmail);
   // Only a fixed event name and locale; no email, idea or entry identifier.
   window.vlStatistikk?.('challenge_submission_requested',{sidesprak:c.locale});
  } catch(e) {say(fail(e.message));}
  finally {busy=false;turnstileToken='';if(widget!==null) window.turnstile.reset(widget);form.querySelector('button[type=submit]').disabled=false;}
 });
 document.querySelector('[data-share]')?.addEventListener('click',async event=>{
  const link=event.currentTarget.dataset.link;
  try {await navigator.clipboard.writeText(link);document.querySelector('[data-share-status]').textContent=T.copied;window.vlStatistikk?.('challenge_share',{sidesprak:c.locale});}
  catch {document.querySelector('[data-share-status]').textContent=link;}
 });
})();
