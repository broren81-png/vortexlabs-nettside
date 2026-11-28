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
  let failedStatus=false,open=true,holdList=false,releaseList,markListReached;const posted=[];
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
    if(b.action==='list') {if(holdList) await new Promise(r=>{releaseList=r;markListReached();});return route.fulfill({json:{count:1,entries:[{id:'00000000-0000-0000-0000-000000000001',country:'NO',locale:'en',status:'pending',verified_at:new Date().toISOString()}]}});}
    if(b.action==='detail') return route.fulfill({json:{id:b.id,email:'synthetic@example.com',idea:'<img src=x onerror="window.__injected=true">'}});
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
   await page.locator('input[name=email]').fill('synthetic@example.com');await page.locator('textarea[name=idea]').fill('A synthetic idea used only in an isolated browser test.');await page.locator('select[name=country]').selectOption('NO');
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
   assert.equal(await page.locator('[data-detail]').textContent(),'');assert.equal(await page.locator('[data-admin-panel]').isHidden(),true);assert.equal(await page.locator('[data-entries] article').count(),0);
   assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('aal2-test')),false);
  });
  assert.deepEqual(errors,[]);
 } finally {await context.close();await browser.close();await new Promise(r=>server.close(r));}
});
