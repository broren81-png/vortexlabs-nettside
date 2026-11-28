// Headless browser checks against a local-only static server. All backend,
// Turnstile and Auth responses below are explicit synthetic test fixtures.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {lagChallengeSider} from '../src/challenge/sider.mjs';
import {draftCampaign} from '../backend/challenge/model.mjs';
import {side,medSkraastrek} from '../src/layout.mjs';
const playwrightModule=process.env.PLAYWRIGHT_MODULE;
test('browser: mobile locales, closed preview, consent, synthetic entry and secure admin', {skip:!playwrightModule},async t=>{
 const {chromium}=await import(pathToFileURL(playwrightModule).href);
 const root=resolve('docs');
 const server=createServer(async(req,res)=>{
  try {
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   const file=resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
   if(!file.startsWith(root+sep)) throw new Error('invalid path');
   const data=await readFile(file);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'})[extname(file)]||'application/octet-stream');res.end(data);
  } catch {res.statusCode=404;res.end('Not found');}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({headless:true,...(process.env.TEST_BROWSER?{executablePath:process.env.TEST_BROWSER}:{})});
 const context=await browser.newContext({viewport:{width:360,height:800},colorScheme:'light'}),page=await context.newPage();
 const requests=[],errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>requests.push(r.url()));
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());if(url.origin===base) return route.continue();return route.abort();
 });
 try {
  await t.test('NO/EN/DE mobile preview shows no count, disables entry and has no horizontal overflow',async()=>{
   for(const [locale,path] of Object.entries({nb:'/app-challenge',en:'/en/app-challenge',de:'/de/app-challenge'})) {
    await page.goto(base+path+'/');await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('html').getAttribute('lang'),locale);assert.equal(await page.locator('[data-count]').textContent(),'—');assert.equal(await page.locator('[data-start]').isDisabled(),true);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    const banner=page.locator('.samtykke');assert.equal(await banner.isVisible(),true);
    await page.locator('[data-valg="nei"]').click();
    if(process.env.CHALLENGE_SCREENSHOTS) await page.screenshot({path:resolve(process.env.CHALLENGE_SCREENSHOTS,`challenge-${locale}-mobile.png`),fullPage:true});
    await page.evaluate(()=>localStorage.clear());
   }
   assert.equal(requests.some(u=>u.includes('googletagmanager') || u.includes('google-analytics')),false);
  });
  const config=JSON.parse(readFileSync('config/challenge.json','utf8'));
  const active={...config,launchApproved:true,allowedCountries:['NO'],rulesVersion:'test-rules',privacyVersion:'test-privacy',marketingVersion:'test-marketing',endpoint:'https://test.supabase.co/functions/v1/challenge',turnstileSiteKey:'test-key',authPublishableKey:'public-test-key'};
  const pages=lagChallengeSider(active,JSON.parse(readFileSync('config/priser.json','utf8')));
  const hash=createHash('sha256').update("document.documentElement.classList.remove('ingen-js')").digest('base64');
  let failedStatus=false,open=true,holdList=false,releaseList,markListReached;const posted=[],drafts=new Map([[config.id,active]]),groups=[];
  await context.unroute('**/*');
  await context.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.hostname==='test.supabase.co') {
    const b=JSON.parse(req.postData() || '{}');posted.push({path:url.pathname,body:b});
    if(url.pathname.endsWith('/token')) return route.fulfill({json:{access_token:'aal1-test',user:{factors:[{id:'factor',status:'verified',factor_type:'totp'}]}}});
    if(url.pathname.endsWith('/challenge') && url.pathname.includes('/factors/')) return route.fulfill({json:{id:'challenge'}});
    if(url.pathname.endsWith('/verify')) return route.fulfill({json:{access_token:'aal2-test'}});
    if(url.pathname.endsWith('/logout')) return route.fulfill({json:{}});
    if(b.action==='status') return route.fulfill({status:failedStatus?503:200,json:failedStatus?{error:'unavailable'}:{count:7,target:500,open,closesAt:config.closesAt,serverTime:new Date().toISOString()}});
    if(b.action==='campaigns') return route.fulfill({json:{campaigns:[...drafts.values()].map(c=>({id:c.id,name:c.name,opened:false}))}});
    if(b.action==='campaign_config') return route.fulfill({json:{config:drafts.get(b.campaign)}});
    if(b.action==='groups') return route.fulfill({json:{groups:b.campaign===config.id?groups:[]}});
    if(b.action==='create_group') {const id='11111111-1111-1111-1111-111111111111';groups.push({id,label:b.label,members:1});return route.fulfill({json:{id}});}
    if(b.action==='assess') return route.fulfill({json:{ok:true,revision:b.revision+1}});
    if(b.action==='create_campaign') {const draft=draftCampaign(active,b.draft);drafts.set(draft.id,draft);return route.fulfill({json:{id:draft.id,opened:false}});}
    if(b.action==='save_campaign_copy') {const draft=drafts.get(b.campaign);draft.copy=b.copy;draft.copyReviewed=true;return route.fulfill({json:{ok:true,revision:b.revision+1}});}
    if(b.action==='list' && b.campaign!==config.id) return route.fulfill({json:{count:0,entries:[]}});
    if(b.action==='list') {if(holdList) await new Promise(r=>{releaseList=r;markListReached();});return route.fulfill({json:{count:1,entries:[{id:'00000000-0000-0000-0000-000000000001',country:'NO',locale:'en',status:'pending',verified_at:new Date().toISOString()}]}});}
    if(b.action==='detail') return route.fulfill({json:{id:b.id,email:'synthetic@example.com',idea:'<img src=x onerror="window.__injected=true">',concepts:{heart:true,innovation:true}}});
    return route.fulfill({json:{ok:true}});
   }
   if(url.hostname==='challenges.cloudflare.com') return route.fulfill({contentType:'text/javascript',body:"window.turnstile={render:(el,o)=>{o.callback('synthetic-captcha');return 'test-widget';},reset:()=>{}};"});
   if(url.origin===base) {
    const s=pages.find(p=>p.sti+'/'===url.pathname);
    if(s) {let html=medSkraastrek(side({...s,alternativer:[]})).replace('JS_HASH',hash);if(s.challengeSecure) html=html.replace(/<script src="\/assets\/samtykke\.js[^>]*><\/script>/,'');return route.fulfill({contentType:'text/html',body:html});}
    return route.continue();
   }
   return route.abort();
  });
  await t.test('synthetic status, optional marketing, entry confirmation and consent-safe analytics',async()=>{
   await page.goto(base+'/en/app-challenge/');await page.waitForFunction(()=>document.querySelector('[data-count]').textContent==='7');
   await page.locator('[data-valg="nei"]').click();await page.locator('[data-start]').click();await page.locator('[data-entry]').waitFor({state:'visible'});
   await page.locator('input[name=email]').fill('synthetic@example.com');await page.locator('textarea[name=idea]').fill('A synthetic idea used only in an isolated browser test.');await page.locator('select[name=country]').selectOption('NO');for(const key of ['problem','audience','improvement','alternatives']) await page.locator(`textarea[name=${key}]`).fill('General information used only for this synthetic test.');await page.locator('select[name=frequency]').selectOption('weekly');
   for(const name of ['adult','onePerson','rulesAccepted']) await page.locator(`input[name=${name}]`).check();
   assert.equal(await page.locator('input[name=marketing]').isChecked(),false);await page.locator('button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('[data-message]').textContent.includes('confirmation link'));
   const submitted=posted.find(x=>x.body.action==='submit').body;assert.equal(submitted.marketing,false);assert.equal(submitted.turnstile,'synthetic-captcha');assert.equal(await page.locator('[data-count]').textContent(),'7');
   assert.equal(requests.some(u=>u.includes('googletagmanager') || u.includes('google-analytics')),false);
  });
  await t.test('counter failure never falls back to zero or stale data; server closure disables form',async()=>{
   failedStatus=true;await page.reload();await page.waitForFunction(()=>document.querySelector('[data-start]').disabled);assert.equal(await page.locator('[data-count]').textContent(),'—');
   failedStatus=false;open=false;await page.reload();await page.waitForFunction(()=>document.querySelector('[data-count]').textContent==='7');assert.equal(await page.locator('[data-start]').isDisabled(),true);open=true;
  });
  await t.test('confirmation token clears from URL; email scanner GET cannot confirm; no Analytics with stored consent',async()=>{
   await page.evaluate(()=>localStorage.setItem('vl-samtykke',JSON.stringify({v:1,statistikk:true})));
   const before=posted.length;await page.goto(base+'/en/app-challenge/confirm/#token='+'a'.repeat(64));await page.waitForLoadState('networkidle');
   assert.equal(new URL(page.url()).hash,'');assert.equal(posted.length,before);assert.equal(await page.locator('script[src*="samtykke"]').count(),0);
   await page.locator('[data-token-action=verify]').click();await page.waitForFunction(()=>document.querySelector('[data-message]').textContent.includes('processed'));
   assert.equal(posted.at(-1).body.action,'verify');assert.equal(await page.locator('[data-token-action=withdraw]').isDisabled(),true);
  });
  await t.test('admin password + TOTP gate; private content rendered as text; logout clears content',async()=>{
   await page.goto(base+'/app-challenge/admin/');await page.locator('[data-admin-login] input[name=email]').fill('admin@example.com');await page.locator('input[name=password]').fill('synthetic-password');await page.locator('[data-admin-login] button').click();
   await page.locator('[data-admin-mfa]').waitFor({state:'visible'});assert.equal(await page.locator('[data-admin-panel]').isHidden(),true);
   await page.locator('input[name=code]').fill('123456');await page.locator('[data-admin-mfa] button').click();await page.locator('[data-admin-panel]').waitFor({state:'visible'});
   await page.locator('[data-entries] button').click();await page.waitForFunction(()=>document.querySelector('[data-detail]').textContent.includes('<img'));
   assert.equal(await page.evaluate(()=>window.__injected===true),false);assert.equal(await page.locator('[data-detail] img').count(),0);
   // An in-flight response must never restore private content after logout.
   holdList=true;const reached=new Promise(r=>{markListReached=r;});await page.locator('[data-admin-action=list]').click();await reached;
   await page.locator('[data-admin-action=logout]').click();releaseList();
   await page.waitForFunction(()=>document.querySelector('[data-admin-message]').textContent.includes('Økten er avsluttet'));
   assert.equal(await page.locator('[data-detail]').textContent(),'');assert.equal(await page.locator('[data-admin-panel]').isHidden(),true);assert.equal(await page.locator('[data-entries] article').count(),0);holdList=false;
   assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('aal2-test')),false);
  });
  await t.test('admin groups ideas, records independent assessments and creates/reviews/exports a closed new campaign',async()=>{
   await page.goto(base+'/app-challenge/admin/');await page.locator('[data-admin-login] input[name=email]').fill('admin@example.com');await page.locator('input[name=password]').fill('synthetic-password');await page.locator('[data-admin-login] button').click();await page.locator('[data-admin-mfa]').waitFor({state:'visible'});await page.locator('input[name=code]').fill('123456');await page.locator('[data-admin-mfa] button').click();await page.locator('[data-admin-panel]').waitFor({state:'visible'});
   await page.locator('[data-entries] button').click();await page.waitForFunction(()=>document.querySelector('[data-assessment] input[name=id]').value!=='');
   await page.locator('[data-create-group] input').fill('General community ideas');await page.locator('[data-create-group] button').click();await page.waitForFunction(()=>document.querySelector('[data-assessment] select[name=groupId]').options.length===2);
   await page.locator('[data-assessment] select[name=humanBenefit]').selectOption('5');await page.locator('[data-assessment] select[name=commercialPotential]').selectOption('2');await page.locator('[data-assessment] select[name=feasibility]').selectOption('3');await page.locator('[data-assessment] select[name=heartStage]').selectOption('consider');await page.locator('[data-assessment] textarea[name=notes]').fill('General technical note without personal data');await page.locator('[data-assessment] button').click();await page.waitForFunction(()=>document.querySelector('[data-assessment] input[name=revision]').value==='1');
   const assessment=posted.find(x=>x.body.action==='assess').body;assert.equal(assessment.humanBenefit,5);assert.equal(assessment.groupId,'11111111-1111-1111-1111-111111111111');assert.equal(assessment.decision,undefined);assert.equal(await page.locator('[data-admin-count]').textContent(),'1 godkjente bidrag');
   const form=page.locator('[data-create-campaign]');await form.locator('[name=id]').fill('new-ui-round');await form.locator('[name=name]').fill('New UI round');await form.locator('[name=target]').fill('1000');await form.locator('[name=closesAt]').fill('2027-12-31T23:59:59+01:00');await form.locator('button').click();await page.waitForFunction(()=>document.querySelector('[data-campaign-select]').value==='new-ui-round' && document.querySelector('[data-admin-count]').textContent==='0 godkjente bidrag');
   assert.equal(await page.locator('[data-detail]').textContent(),'');assert.equal(await page.locator('[data-assessment] input[name=id]').inputValue(),'');
   await page.locator('summary').click();const copy=JSON.parse(await page.locator('[data-campaign-copy] textarea').inputValue());for(const l of ['nb','en','de']) {copy[l].title='New draft '+l;copy[l].cutoff='1000 participants or 2027-12-31T22:59:59Z; draft for review';}
   await page.locator('[data-campaign-copy] textarea').fill(JSON.stringify(copy));await page.locator('[data-campaign-copy] input[name=reviewed]').check();await page.locator('[data-campaign-copy] button').click();await page.waitForFunction(()=>document.querySelector('[data-admin-message]').textContent==='Ferdig.');
   const [download]=await Promise.all([page.waitForEvent('download'),page.locator('[data-admin-action=campaign_config]').click()]);assert.equal(download.suggestedFilename(),'new-ui-round-campaign_config.json');const exported=JSON.parse(await readFile(await download.path(),'utf8'));assert.equal(exported.config.id,'new-ui-round');assert.equal(exported.config.target,1000);assert.equal(exported.config.launchApproved,false);assert.equal(exported.config.copyReviewed,true);
   await page.locator('[data-admin-action=logout]').click();
  });
  assert.deepEqual(errors,[]);
 } finally {await context.close();await browser.close();await new Promise(r=>server.close(r));}
});
