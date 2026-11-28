import {createAdminAuth} from './challenge-auth.mjs';
(() => {
 'use strict';
 const root=document.querySelector('[data-admin]');if(!root) return;
 const c=JSON.parse(root.dataset.config), panel=root.querySelector('[data-admin-panel]'),login=root.querySelector('[data-admin-login]'),message=root.querySelector('[data-admin-message]');
 let token='',timer,busy=false,sessionVersion=0;
 const auth=createAdminAuth(c.endpoint,c.authPublishableKey),mfa=root.querySelector('[data-admin-mfa]');
 const output=root.querySelector('[data-admin-output]');
 const clear=()=>{sessionVersion++;auth.signOut().catch(()=>{});token='';clearTimeout(timer);panel.hidden=true;login.hidden=false;mfa.hidden=true;mfa.reset();root.querySelector('[data-entries]').replaceChildren();root.querySelector('[data-detail]').textContent='';output.textContent='';root.querySelector('[data-moderation]').reset();login.reset();};
 const request=async(action,data={})=>{
  clearTimeout(timer);timer=setTimeout(clear,10*60*1000);
  if(!c.endpoint || !token) throw new Error('Tjenesten er ikke konfigurert, eller økten mangler.');
  const version=sessionVersion;
  const r=await fetch(c.endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({action,campaign:c.campaign,...data}),signal:AbortSignal.timeout(20000)});
  const b=await r.json();if(version!==sessionVersion) throw new Error('Økten er avsluttet.');if(!r.ok){if(r.status===403) clear();throw new Error(b.error || 'Feil');} return b;
 };
 const run=async fn=>{if(busy)return;busy=true;message.textContent='Behandler …';try{await fn();message.textContent='Ferdig.';}catch(e){message.textContent=String(e.message);}finally{busy=false;}};
 const list=async()=>{
  const page=Number(root.querySelector('[data-page]').value);
  const r=await request('list',{offset:Math.max(0,Math.floor(page))*50});
  panel.hidden=false;login.hidden=true;root.querySelector('[data-admin-count]').textContent=`${r.count} godkjente bidrag`;
  const entries=root.querySelector('[data-entries]');entries.replaceChildren();
  for(const item of r.entries) {
   const article=document.createElement('article'),text=document.createElement('p'),b=document.createElement('button');
   text.textContent=`${item.id} · ${item.status} · ${item.country} · ${item.locale} · ${item.verified_at?'E-post bekreftet':'Ubekreftet'} · ${item.category || 'Uten kategori'}`;
   b.textContent='Åpne privat bidrag';b.addEventListener('click',()=>run(async()=>{
    const d=await request('detail',{id:item.id});root.querySelector('[data-detail]').textContent=`${d.email}\n\n${d.idea}`;
    const form=root.querySelector('[data-moderation]');form.reset();form.elements.id.value=d.id;if(item.category) form.elements.category.value=item.category;
   }));article.append(text,b);entries.append(article);
  }
 };
 login.addEventListener('submit',e=>{e.preventDefault();const email=login.elements.email.value,password=login.elements.password.value;login.reset();run(async()=>{await auth.signIn(email,password);login.hidden=true;mfa.hidden=false;mfa.elements.code.focus();clearTimeout(timer);timer=setTimeout(clear,120000);});});
 mfa.addEventListener('submit',e=>{e.preventDefault();const code=mfa.elements.code.value;mfa.reset();run(async()=>{token=await auth.verify(code);await list();mfa.hidden=true;});});
 root.querySelector('[data-moderation]').addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;const data=Object.fromEntries(new FormData(form));data.eligibilityChecked=form.elements.eligibilityChecked.checked;run(async()=>{await request('moderate',data);form.reset();root.querySelector('[data-detail]').textContent='';await list();});});
 function download(data,name) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`${c.campaign}-${name}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 root.querySelectorAll('[data-admin-action]').forEach(b=>b.addEventListener('click',()=>{
  const action=b.dataset.adminAction;if(action==='logout'){clear();return;}
  run(async()=>{
   if(action==='list'){await list();return;}
   if(action==='prepare_draw' && !root.querySelector('[data-review]').checked) throw new Error('Bekreft fullført gjennomgang først.');
   if(action==='reveal_draw' && !root.querySelector('[data-reveal]').checked) throw new Error('Bekreft eksportert og bevitnet forpliktelse først.');
   const data=await request(action,action==='prepare_draw'?{reviewComplete:true}:{});output.textContent=JSON.stringify(data,null,2);
   if(['prepare_draw','reveal_draw','draw_record','audit'].includes(action)) download(data,action);
  });
 }));
 window.addEventListener('pagehide',clear);
})();
