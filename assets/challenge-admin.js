import {createAdminAuth} from './challenge-auth.mjs?v=2026112905';
(() => {
 'use strict';
 const root=document.querySelector('[data-admin]');if(!root) return;
 const c=JSON.parse(root.dataset.config), panel=root.querySelector('[data-admin-panel]'),login=root.querySelector('[data-admin-login]'),message=root.querySelector('[data-admin-message]');
 let token='',timer,busy=false,sessionVersion=0,campaign=c.campaign;
 const assessmentForm=root.querySelector('[data-assessment]'),campaignSelect=root.querySelector('[data-campaign-select]');
 const auth=createAdminAuth(c.endpoint,c.authPublishableKey),mfa=root.querySelector('[data-admin-mfa]');
 const output=root.querySelector('[data-admin-output]');
 const clear=()=>{sessionVersion++;campaign=c.campaign;assessmentForm.reset();assessmentForm.elements.groupId.replaceChildren(new Option('Ingen gruppe',''));root.querySelector('[data-group-filter]').replaceChildren(new Option('Alle bidrag',''));root.querySelector('[data-create-group]').reset();root.querySelector('[data-campaign-copy]').reset();root.querySelector('[data-create-campaign]').reset();root.querySelector('[data-campaign-info]').textContent='';root.querySelector('[data-extra-choices]').textContent='';auth.signOut().catch(()=>{});token='';clearTimeout(timer);panel.hidden=true;login.hidden=false;mfa.hidden=true;mfa.reset();root.querySelector('[data-admin-enroll]').hidden=true;root.querySelector('[data-admin-qr]').removeAttribute('src');root.querySelector('[data-admin-secret]').textContent='';root.querySelector('[data-entries]').replaceChildren();root.querySelector('[data-detail]').textContent='';output.textContent='';root.querySelector('[data-moderation]').reset();root.querySelector('[data-products]').replaceChildren();root.querySelector('[data-save-product]').reset();root.querySelector('[data-link-product]').reset();root.querySelector('[data-link-product]').hidden=true;login.reset();};
 const request=async(action,data={})=>{
  clearTimeout(timer);timer=setTimeout(clear,10*60*1000);
  if(!c.endpoint || !token) throw new Error('Tjenesten er ikke konfigurert, eller økten mangler.');
  const version=sessionVersion,chosenCampaign=campaign;
  const r=await fetch(c.endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({action,campaign,...data}),signal:AbortSignal.timeout(20000)});
  const b=await r.json();if(version!==sessionVersion || chosenCampaign!==campaign) throw new Error('Økten er avsluttet.');if(!r.ok){if(r.status===403) clear();throw new Error(({conflict:'En annen administrator har endret dette. Last inn på nytt før du lagrer.',consent_required:'Deltakeren har ikke valgt dette tilleggskonseptet, eller har ikke akseptert bruksretten til ideen.',agreement_required:'Registrer særskilt avtale. For Innovation må løftet om gratis premiumtilgang være bekreftet.',draft_only:'Kun stengte utkast uten deltakere kan endres.',already_exists:'Denne kampanje-ID-en finnes allerede.'})[b.error] || b.error || 'Forespørselen mislyktes.');} return b;
 };
 const run=async fn=>{if(busy)return;busy=true;message.textContent='Behandler …';try{await fn();message.textContent='Ferdig.';}catch(e){message.textContent=String(e.message);}finally{busy=false;}};
 const list=async()=>{
  const page=Number(root.querySelector('[data-page]').value);
  const r=await request('list',{offset:Math.max(0,Math.floor(page))*50,groupId:root.querySelector('[data-group-filter]').value || null});
  panel.hidden=false;login.hidden=true;root.querySelector('[data-admin-count]').textContent=`${r.count} godkjente bidrag`;
  const entries=root.querySelector('[data-entries]');entries.replaceChildren();
  for(const item of r.entries) {
   const article=document.createElement('article'),text=document.createElement('p'),b=document.createElement('button');
   text.textContent=`${item.id} · ${item.status} · ${item.country} · ${item.locale} · ${item.verified_at?'E-post bekreftet':'Ubekreftet'} · ${item.category || 'Uten kategori'}`;
   b.textContent='Åpne privat bidrag';b.addEventListener('click',()=>run(async()=>{
    const d=await request('detail',{id:item.id});const tm=d.terms || {};
    root.querySelector('[data-detail]').textContent=`${d.email}\n\nVilkår: regler ${tm.rulesVersion} · personvern ${tm.privacyVersion} · lisens ${tm.licenseAccepted?'akseptert':'ikke akseptert'} (${tm.licenseVersion || '–'}) · markedsføring ${tm.marketing?'ja':'nei'} · akseptert ${tm.acceptedAt || '–'}\nProdukter: ${(d.products || []).map(p=>`${p.product} (${p.productStatus}) – premium ${p.premiumEntitled?p.premiumStatus:'ikke rett'}`).join('; ') || 'ingen'}\n\n${d.answers?Object.entries(d.answers).map(([k,v])=>`${k}: ${v}`).join("\n\n"):d.idea}`;
    const lf=root.querySelector('[data-link-product]');lf.reset();lf.elements.id.value=d.id;lf.dataset.links=JSON.stringify(d.products || []);lf.elements.revision.value=0;lf.hidden=!(tm.licenseAccepted || (d.assessment && d.assessment.innovation_stage==='agreed'));
    const form=root.querySelector('[data-moderation]');form.reset();form.elements.id.value=d.id;if(item.category) form.elements.category.value=item.category;
    assessmentForm.reset();const a=d.assessment || {},fields=assessmentForm.elements;fields.id.value=d.id;fields.revision.value=a.revision || 0;
    for(const [key,col] of Object.entries({groupId:'group_id',humanBenefit:'human_benefit',commercialPotential:'commercial_potential',feasibility:'feasibility',heartStage:'heart_stage',innovationStage:'innovation_stage',agreementRef:'agreement_ref',notes:'notes'})) if(a[col]!=null) fields[key].value=a[col];
    fields.premiumPromise.checked=a.premium_promise===true;const choices=d.concepts || {};
    root.querySelector('[data-extra-choices]').textContent=`Frivillige valg: Heart Project ${choices.heart?'ja':'nei'}, Innovation ${choices.innovation?'ja':'nei'}.`;
    fields.humanBenefit.disabled=fields.heartStage.disabled=!choices.heart;fields.innovationStage.disabled=!choices.innovation;fields.commercialPotential.disabled=!choices.innovation && !tm.licenseAccepted;
   }));article.append(text,b);entries.append(article);
  }
 };
 login.addEventListener('submit',e=>{e.preventDefault();const email=login.elements.email.value,password=login.elements.password.value;login.reset();run(async()=>{const enrollment=await auth.signIn(email,password);const box=root.querySelector('[data-admin-enroll]');box.hidden=!enrollment;if(enrollment){const qr=root.querySelector('[data-admin-qr]');qr.onerror=()=>{message.textContent='QR-koden kunne ikke vises (format: '+String(enrollment.qr).slice(0,30).replace(/[^\w:;,+./<=" -]/g,'')+'). Bruk nøkkelen under.';};qr.src=enrollment.qr;root.querySelector('[data-admin-secret]').textContent=enrollment.secret;}login.hidden=true;mfa.hidden=false;mfa.elements.code.focus();clearTimeout(timer);timer=setTimeout(clear,enrollment?300000:120000);});});
 mfa.addEventListener('submit',e=>{e.preventDefault();const code=mfa.elements.code.value;mfa.reset();run(async()=>{token=await auth.verify(code);root.querySelector('[data-admin-enroll]').hidden=true;root.querySelector('[data-admin-qr]').removeAttribute('src');root.querySelector('[data-admin-secret]').textContent='';await loadCampaigns();await loadGroups();await loadProducts();await loadConfig();await list();mfa.hidden=true;});});
 root.querySelector('[data-moderation]').addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;const data=Object.fromEntries(new FormData(form));data.eligibilityChecked=form.elements.eligibilityChecked.checked;run(async()=>{await request('moderate',data);form.reset();root.querySelector('[data-detail]').textContent='';await list();});});
 function download(data,name) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`${campaign}-${name}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function loadCampaigns() {
  const r=await request('campaigns');if(!r.campaigns) return;campaignSelect.replaceChildren();
  for(const item of r.campaigns) {const option=document.createElement('option');option.value=item.id;option.textContent=item.name+(item.opened?' · Åpen':' · Stengt/utkast');campaignSelect.append(option);}campaignSelect.value=campaign;
 }
 async function loadGroups() {
  const r=await request('groups');for(const select of [root.querySelector('[data-group-filter]'),assessmentForm.elements.groupId]) {const previous=select.value;select.replaceChildren(new Option(select.hasAttribute('data-group-filter')?'Alle bidrag':'Ingen gruppe',''));for(const g of r.groups || [])select.append(new Option(`${g.label} (${g.members})`,g.id));select.value=previous;}
 }
 let products=[];
 async function loadProducts() {
  const r=await request('products');products=r.products || [];
  const out=root.querySelector('[data-products]');out.replaceChildren();
  const select=root.querySelector('[data-link-product]').elements.productId;const prev=select.value;select.replaceChildren(new Option('Velg produkt',''));
  for(const p of products) {
   const row=document.createElement('p');row.textContent=`${p.name} · ${p.status} · idéskapere ${p.creators} · premium tildelt ${p.premiumGranted}${p.premiumScope?' · '+p.premiumScope:''}`;
   const edit=document.createElement('button');edit.type='button';edit.textContent='Rediger';edit.addEventListener('click',()=>{const f=root.querySelector('[data-save-product]').elements;f.productId.value=p.id;f.revision.value=p.revision;f.name.value=p.name;f.status.value=p.status;f.premiumScope.value=p.premiumScope;});
   row.append(' ',edit);out.append(row);select.append(new Option(p.name,p.id));
  }
  select.value=prev;
 }
 async function loadConfig() {
  const r=await request('campaign_config');if(!r.config) return;root.querySelector('[data-campaign-copy] input[name=revision]').value=r.revision || 0;root.querySelector('[data-campaign-copy] textarea').value=JSON.stringify(r.config.copy || c.copyTemplate,null,2);root.querySelector('[data-campaign-copy] input[name=reviewed]').checked=false;root.querySelector('[data-campaign-info]').textContent=`${r.config.name} · mål ${r.config.target} · stenging ${r.config.closesAt} · publisering krever separat godkjenning`;
 }
 campaignSelect.addEventListener('change',()=>{if(busy){campaignSelect.value=campaign;return;}run(async()=>{campaign=campaignSelect.value;assessmentForm.reset();root.querySelector('[data-moderation]').reset();root.querySelector('[data-detail]').textContent='';root.querySelector('[data-entries]').replaceChildren();root.querySelector('[data-extra-choices]').textContent='';output.textContent='';root.querySelector('[data-group-filter]').value='';root.querySelector('[data-page]').value='0';await loadGroups();await loadProducts();await loadConfig();await list();});});
 root.querySelector('[data-group-filter]').addEventListener('change',()=>run(list));
 root.querySelector('[data-create-group]').addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget;run(async()=>{const r=await request('create_group',{label:form.elements.label.value});form.reset();await loadGroups();assessmentForm.elements.groupId.value=r.id;});});
 root.querySelector('[data-create-campaign]').addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;const draft=Object.fromEntries(new FormData(form));draft.target=Number(draft.target);run(async()=>{const r=await request('create_campaign',{draft});campaign=r.id;assessmentForm.reset();root.querySelector('[data-moderation]').reset();root.querySelector('[data-detail]').textContent='';root.querySelector('[data-extra-choices]').textContent='';root.querySelector('[data-entries]').replaceChildren();output.textContent='';form.reset();await loadCampaigns();await loadGroups();await loadProducts();await loadConfig();await list();});});
 root.querySelector('[data-campaign-copy]').addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;run(async()=>{let copy;try{copy=JSON.parse(form.elements.copy.value);}catch{throw new Error('Språkteksten må være gyldig JSON.');}const saved=await request('save_campaign_copy',{copy,revision:Number(form.elements.revision.value)});form.elements.revision.value=saved.revision;});});
 assessmentForm.addEventListener('submit',e=>{e.preventDefault();if(!assessmentForm.reportValidity())return;const f=assessmentForm.elements;
  const data={id:f.id.value,revision:Number(f.revision.value),groupId:f.groupId.value || null,notes:f.notes.value,heartStage:f.heartStage.value,innovationStage:f.innovationStage.value,agreementRef:f.agreementRef.value,premiumPromise:f.premiumPromise.checked};
  for(const key of ['humanBenefit','commercialPotential','feasibility'])data[key]=f[key].disabled || f[key].value===''?null:Number(f[key].value);
  run(async()=>{const r=await request('assess',data);f.revision.value=r.revision;await loadGroups();});
 });
 root.querySelector('[data-save-product]').addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;const f=form.elements;
  const data={name:f.name.value,status:f.status.value,premiumScope:f.premiumScope.value,productId:f.productId.value || null,revision:f.productId.value?Number(f.revision.value):0};
  if(data.status==='discontinued' && !confirm('Avsluttet produkt avslutter all aktiv premiumtilgang for idéskaperne. Fortsette?')) return;
  run(async()=>{await request('save_product',data);form.reset();f.productId.value='';await loadProducts();});});
 const linkForm=root.querySelector('[data-link-product]');
 linkForm.elements.productId.addEventListener('change',()=>{const existing=JSON.parse(linkForm.dataset.links || '[]').find(x=>x.productId===linkForm.elements.productId.value);const f=linkForm.elements;f.revision.value=existing?existing.revision:0;if(existing){f.premiumEntitled.checked=existing.premiumEntitled;f.premiumStatus.value=existing.premiumStatus;f.premiumRef.value=existing.premiumRef;}});
 linkForm.addEventListener('submit',e=>{e.preventDefault();if(!linkForm.reportValidity())return;const f=linkForm.elements;
  const data={id:f.id.value,productId:f.productId.value,revision:Number(f.revision.value),premiumEntitled:f.premiumEntitled.checked,premiumStatus:f.premiumStatus.value,premiumRef:f.premiumRef.value};
  run(async()=>{const r=await request('link_product',data);f.revision.value=r.revision;await loadProducts();await list();});});
 root.querySelectorAll('[data-admin-action]').forEach(b=>b.addEventListener('click',()=>{
  const action=b.dataset.adminAction;if(action==='logout'){clear();return;}
  run(async()=>{
   if(action==='list'){await list();return;}
   if(action==='prepare_draw' && !root.querySelector('[data-review]').checked) throw new Error('Bekreft fullført gjennomgang først.');
   if(action==='reveal_draw' && !root.querySelector('[data-reveal]').checked) throw new Error('Bekreft eksportert og bevitnet forpliktelse først.');
   const data=await request(action,action==='prepare_draw'?{reviewComplete:true}:{});output.textContent=JSON.stringify(data,null,2);
   if(['prepare_draw','reveal_draw','draw_record','audit','campaign_config'].includes(action)) download(data,action);
  });
 }));
 window.addEventListener('pagehide',clear);
})();
