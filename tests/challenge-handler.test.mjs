import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHandler} from '../backend/challenge/handler.mjs';
import {cipher,sha,identityEmail} from '../backend/challenge/crypto.mjs';
import {createAdminAuth} from '../assets/challenge-auth.mjs';
import {answers} from './challenge-fixtures.mjs';
const config=JSON.parse(readFileSync('config/challenge.json','utf8'));
const env={SUPABASE_URL:'https://test.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-service-key',CHALLENGE_AUTH_PUBLIC_KEY:'test-public-key',CHALLENGE_HMAC_KEY:'test-hmac-key-not-for-production',CHALLENGE_ENCRYPTION_KEY:Buffer.alloc(32,7).toString('base64'),CHALLENGE_ORIGIN:'https://vortexlabs.no',CHALLENGE_TURNSTILE_SECRET:'test-turnstile',CHALLENGE_RESEND_KEY:'test-resend',CHALLENGE_FROM:'test@example.com',CHALLENGE_CONTROLLER_EMAIL:'controller@example.com'};
const input={action:'submit',campaign:config.id,email:'Person@example.com',idea:answers.idea,answers,concepts:{heart:false,innovation:false},conceptsVersion:config.conceptsVersion,country:'NO',locale:'en',adult:true,onePerson:true,rulesAccepted:true,marketing:false,website:'',turnstile:'one-time-token',rulesVersion:config.rulesVersion,privacyVersion:config.privacyVersion,marketingVersion:config.marketingVersion,licenseAccepted:true,licenseVersion:config.licenseVersion};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
const fixture=(options={})=>{
 const calls=[];
 const fetcher=async(url,init={})=>{
  const b=JSON.parse(init.body || '{}');calls.push({url,init,body:b});
  if(url.endsWith('/rpc/vortex_challenge')) {
   const {p_action:a}=b;
   if(a==='status') return json({count:0,target:500,open:true,config:{...config,allowedCountries:['NO'],...options.config},...options.status});
   if(a==='rate') return json({allowed:options.rate!==false});
   if(a==='submit') return json({created:options.duplicate!==true,id:'00000000-0000-0000-0000-000000000001'});
   return json({ok:true});
  }
  if(url.includes('siteverify')) return json({success:true,action:'vortex_challenge',hostname:'vortexlabs.no',challenge_ts:new Date().toISOString(),...options.captcha});
  if(url.includes('api.resend.com')) return options.mailFail?json({error:'failure'},503):json({id:'mail-id'});
  if(url.endsWith('/auth/v1/user')) return json({id:'00000000-0000-0000-0000-000000000002'},options.authFail?401:200);
  throw new Error('Unexpected URL');
 };
 const handler=createHandler({...env,...options.env},fetcher);
 const request=(data=input,headers={})=>handler(new Request(env.CHALLENGE_ORIGIN+'/api',{method:'POST',headers:{Origin:env.CHALLENGE_ORIGIN,'Content-Type':'application/json','x-real-ip':'192.0.2.1',...headers},body:JSON.stringify(data)}));
 return {calls,request,handler};
};
test('server validates captcha and encrypts private content; response and email contain no idea',async()=>{
 const f=fixture(),r=await f.request();assert.equal(r.status,200);assert.deepEqual(await r.json(),{ok:true,message:'check_email'});
 const submitted=f.calls.find(x=>x.body.p_action==='submit').body.p;
 const crypt=await cipher(env.CHALLENGE_ENCRYPTION_KEY);
 assert.deepEqual(JSON.parse(await crypt.open(submitted.ideaCipher,`${config.id}:idea`)),{version:2,answers});
 assert.equal(await crypt.open(submitted.emailCipher,`${config.id}:email`),'person@example.com');
 assert.equal(submitted.marketing,false);assert.equal(submitted.emailKey.length,64);
 assert.equal(JSON.stringify(submitted).includes(input.idea),false);assert.equal(JSON.stringify(submitted).includes('person@example.com'),false);
 const mail=f.calls.find(x=>x.url.includes('api.resend.com'));assert.ok(mail);assert.equal(mail.body.html.includes(input.idea),false);
 assert.match(mail.body.html,/#token=[a-f0-9]{64}/);assert.match(mail.init.headers['Idempotency-Key'],/^challenge-/);
 const bucket=f.calls.find(x=>x.body.p_action==='rate').body.p.bucket;assert.equal(bucket.includes('192.0.2.1'),false);
});
test('AES-GCM rejects ciphertext tampering and cross-campaign access',async()=>{
 const crypt=await cipher(env.CHALLENGE_ENCRYPTION_KEY),encrypted=await crypt.seal('private','a');
 await assert.rejects(crypt.open(encrypted,'b'));
 await assert.rejects(crypt.open(encrypted.slice(0,-4)+'AAAA','a'));
 assert.equal(identityEmail('First.Last+alias@googlemail.com'),'firstlast@gmail.com');
});
for(const [name,patch] of Object.entries({wrong_host:{hostname:'evil.example'},wrong_action:{action:'other'},failed:{success:false},expired:{challenge_ts:'2020-01-01T00:00:00Z'},invalid_time:{challenge_ts:'garbage'}})) {
 test(`captcha ${name} cannot persist an entry or send email`,async()=>{
  const f=fixture({captcha:patch}),r=await f.request();assert.equal(r.status,400);assert.equal(f.calls.some(x=>x.body.p_action==='submit' || x.url.includes('api.resend.com')),false);
 });
}
for(const [name,patch] of Object.entries({marketing_required_type:{marketing:undefined},no_adult:{adult:false},no_unique:{onePerson:false},no_rules:{rulesAccepted:false},wrong_rules:{rulesVersion:'old'},bad_country:{country:'US'},bad_locale:{locale:'fr'},short_idea:{answers:{...answers,idea:'tiny'}},bad_email:{email:'not email'},trap:{website:'spam'},missing_captcha:{turnstile:''}})) {
 test(`invalid ${name} rejected before persistence`,async()=>{
  const f=fixture(),r=await f.request({...input,...patch});assert.equal(r.status,400);assert.equal(f.calls.some(x=>x.body.p_action==='submit'),false);
 });
}
test('closed, limited, untrusted origin and oversized requests fail closed',async()=>{
 const closed=fixture({status:{open:false}});assert.equal((await closed.request()).status,400);assert.equal(closed.calls.some(x=>x.url.includes('siteverify')),false);
 assert.equal((await fixture({rate:false}).request()).status,429);
 const f=fixture();assert.equal((await f.request(input,{Origin:'https://evil.example'})).status,403);assert.equal(f.calls.length,0);
 assert.equal((await f.request({...input,idea:'x'.repeat(200000)})).status,413);
 assert.equal((await fixture().request(input,{'x-real-ip':''})).status,503);
});
test('duplicates do not send email or disclose entry existence; failed delivery remains in outbox',async()=>{
 const f=fixture({duplicate:true}),r=await f.request();assert.deepEqual(await r.json(),{ok:true,message:'check_email'});assert.equal(f.calls.some(x=>x.url.includes('api.resend.com')),false);
 const failed=fixture({mailFail:true});assert.equal((await failed.request()).status,200);assert.ok(failed.calls.some(x=>x.body.p_action==='submit'));assert.equal(failed.calls.some(x=>x.body.p_action==='mail_sent'),false);
});
test('public status exposes no configuration, private data or estimated count',async()=>{
 const f=fixture(),r=await f.request({action:'status',campaign:config.id}),b=await r.json();assert.equal(b.count,0);assert.equal(b.config,undefined);assert.equal(r.headers.get('cache-control'),'no-store');
});
test('admin requires Auth-validated AAL2, session, matching subject; client claims never override actor',async()=>{
 const data={action:'list',campaign:config.id,actor:'attacker',aal:'aal2'};
 assert.equal((await fixture().request(data)).status,403);
 const bearer=claims=>'Bearer '+['header',Buffer.from(JSON.stringify({sub:'00000000-0000-0000-0000-000000000002',aal:'aal2',session_id:'00000000-0000-0000-0000-000000000003',exp:Math.floor(Date.now()/1000)+60,...claims})).toString('base64url'),'signature'].join('.');
 for(const claims of [{aal:'aal1'},{sub:'attacker'},{exp:1},{session_id:null}]) assert.equal((await fixture().request(data,{Authorization:bearer(claims)})).status,403);
 assert.equal((await fixture({authFail:true}).request(data,{Authorization:bearer({})})).status,403);
 const f=fixture();assert.equal((await f.request(data,{Authorization:bearer({})})).status,200);
 assert.equal(f.calls.find(x=>x.body.p_action==='list').body.p.actor,'00000000-0000-0000-0000-000000000002');
});
test('confirmation is an explicit POST and token itself never reaches the database',async()=>{
 const f=fixture(),token='b'.repeat(64),r=await f.request({action:'verify',campaign:config.id,token});assert.equal(r.status,200);
 const p=f.calls.find(x=>x.body.p_action==='verify').body.p;assert.equal(p.tokenHash,await sha(token));assert.equal(p.token,undefined);
});
test('admin sign-in uses password then enrolled TOTP, keeps no refresh token and revokes local session on logout',async()=>{
 const calls=[],auth=createAdminAuth('https://test.supabase.co/functions/v1/challenge','publishable',async(url,init)=>{
  calls.push({url,body:JSON.parse(init.body),headers:init.headers});
  if(url.includes('/token?')) return json({access_token:'aal1',refresh_token:'never-store',user:{factors:[{id:'factor-id',factor_type:'totp',status:'verified'}]}});
  if(url.endsWith('/challenge')) return json({id:'challenge-id'});
  if(url.endsWith('/verify')) return json({access_token:'aal2',refresh_token:'never-store'});
  return json({});
 });
 await auth.signIn('admin@example.com','password');assert.equal(await auth.verify('123456'),'aal2');await auth.signOut();
 assert.deepEqual(calls[2].body,{challenge_id:'challenge-id',code:'123456'});assert.ok(calls.at(-1).url.endsWith('/logout?scope=local'));assert.equal(calls.at(-1).headers.Authorization,'Bearer aal2');
});
test('first admin sign-in enrolls a TOTP factor, shows its QR code and only grants AAL2 after a correct code',async()=>{
 const calls=[],auth=createAdminAuth('https://test.supabase.co/functions/v1/challenge','publishable',async(url,init)=>{
  calls.push({url,body:JSON.parse(init.body)});
  if(url.includes('/token?')) return json({access_token:'aal1',user:{factors:[{id:'old',factor_type:'totp',status:'unverified'}]}});
  if(url.endsWith('/factors')) return json({id:'new-factor',totp:{qr_code:'data:image/svg+xml;utf-8,<svg/>',secret:'SECRET'}});
  if(url.endsWith('/new-factor/challenge')) return json({id:'challenge-id'});
  if(url.endsWith('/new-factor/verify')) return json({access_token:'aal2'});
  return json({});
 });
 const enrollment=await auth.signIn('admin@example.com','password');
 assert.deepEqual(enrollment,{qr:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"/>'),secret:'SECRET'});assert.equal(calls[1].body.factor_type,'totp');
 assert.equal(await auth.verify('123456'),'aal2');
 const enrolledAlready=createAdminAuth('https://test.supabase.co/functions/v1/challenge','p',async url=>url.includes('/token?')?json({access_token:'a',user:{factors:[{id:'f',factor_type:'totp',status:'verified'}]}}):json({id:'c'}));
 assert.equal(await enrolledAlready.signIn('a@example.com','pw'),null);
});
test('a late login response cannot restore credentials after logout',async()=>{
 let release;
 const auth=createAdminAuth('https://test.supabase.co/functions/v1/challenge','public',async()=>{
  await new Promise(r=>{release=r;});return json({access_token:'late',user:{factors:[{id:'factor',factor_type:'totp',status:'verified'}]}});
 });
 const pending=auth.signIn('admin@example.com','password');await auth.signOut();release();await assert.rejects(pending,/Økten er avsluttet/);await assert.rejects(auth.verify('123456'),/gyldig tofaktorkode/);
});
test('optional concept choices are explicit, versioned, independent from marketing, and discard unknown personal fields',async()=>{
 const f=fixture();assert.equal((await f.request({...input,concepts:{heart:true,innovation:true,unexpected:'discard-me'},marketing:false})).status,200);
 const p=f.calls.find(x=>x.body.p_action==='submit').body.p;
 assert.deepEqual(p.concepts,{heart:true,innovation:true});assert.equal(p.conceptsVersion,config.conceptsVersion);assert.equal(p.marketing,false);assert.equal(JSON.stringify(p).includes('discard-me'),false);
 for(const patch of [{concepts:undefined},{concepts:{heart:'yes',innovation:false}},{conceptsVersion:'old'},{answers:{...answers,problem:''}},{answers:{...answers,frequency:'minute'}}]) {
  const bad=fixture({config:{licenseMode:'required'}});assert.equal((await bad.request({...input,...patch})).status,400);assert.equal(bad.calls.some(x=>x.body.p_action==='submit'),false);
 }
});
test('legacy campaigns still read/write their original idea format without retroactive optional consent',async()=>{
 const f=fixture({config:{formVersion:1,licenseVersion:undefined}});assert.equal((await f.request({...input,answers:undefined,concepts:{heart:true,innovation:true}})).status,200);
 const p=f.calls.find(x=>x.body.p_action==='submit').body.p;assert.deepEqual(p.concepts,{heart:false,innovation:false});
 assert.equal(await (await cipher(env.CHALLENGE_ENCRYPTION_KEY)).open(p.ideaCipher,`${config.id}:idea`),input.idea);
});
test('assessment inputs are bounded, encrypted and require administrator authentication; caller cannot override actor',async()=>{
 const body={action:'assess',campaign:config.id,id:'00000000-0000-0000-0000-000000000001',revision:0,groupId:null,humanBenefit:5,commercialPotential:2,feasibility:3,heartStage:'consider',innovationStage:'none',notes:'Internal note without personal information',agreementRef:'',premiumPromise:false,actor:'attacker'};
 const bearer='Bearer h.'+Buffer.from(JSON.stringify({sub:'00000000-0000-0000-0000-000000000002',aal:'aal2',session_id:'00000000-0000-0000-0000-000000000003',exp:Math.floor(Date.now()/1000)+60})).toString('base64url')+'.s';
 assert.equal((await fixture().request(body)).status,403);
 const f=fixture();assert.equal((await f.request(body,{Authorization:bearer})).status,200);
 const p=f.calls.find(x=>x.body.p_action==='assess').body.p;assert.notEqual(p.actor,'attacker');assert.equal(p.notes,undefined);assert.equal(await (await cipher(env.CHALLENGE_ENCRYPTION_KEY)).open(p.notesCipher,`${config.id}:${body.id}:assessment`),body.notes);
 for(const patch of [{humanBenefit:6},{revision:-1},{groupId:'bad-id'},{heartStage:'winner'},{notes:'x'.repeat(1001)}]) assert.equal((await fixture().request({...body,...patch},{Authorization:bearer})).status,400);
});
test('idea licence is a separate, versioned and required answer; it is passed to storage but never preselected',async()=>{
 const f=fixture();assert.equal((await f.request()).status,200);
 const p=f.calls.find(x=>x.body.p_action==='submit').body.p;assert.equal(p.licenseAccepted,true);assert.equal(p.licenseVersion,config.licenseVersion);
 for(const patch of [{licenseAccepted:false},{licenseAccepted:undefined},{licenseAccepted:'yes'},{licenseVersion:'old'},{licenseVersion:undefined}]) {
  const bad=fixture({config:{licenseMode:'required'}});assert.equal((await bad.request({...input,...patch})).status,400);assert.equal(bad.calls.some(x=>x.body.p_action==='submit'),false);
 }
 const optional=fixture({config:{licenseMode:'optional'}});assert.equal((await optional.request({...input,licenseAccepted:false})).status,200);
 assert.equal(optional.calls.find(x=>x.body.p_action==='submit').body.p.licenseAccepted,false);
 for(const [l,path] of Object.entries(config.paths)) {
  const html=readFileSync('docs'+path+'/index.html','utf8');
  assert.ok(html.includes(config.licenseMode==='required'?'name="licenseAccepted" required':'name="licenseAccepted">'),l);assert.ok(!html.includes('name="licenseAccepted" checked'),l);
  assert.ok(html.includes('name="adult" required'),l);assert.ok(html.includes('id="faq"'),l);
 }
});
test('product registry and creator links are admin-only, bounded and cannot grant premium without entitlement',async()=>{
 const bearer='Bearer h.'+Buffer.from(JSON.stringify({sub:'00000000-0000-0000-0000-000000000002',aal:'aal2',session_id:'00000000-0000-0000-0000-000000000003',exp:Math.floor(Date.now()/1000)+60})).toString('base64url')+'.s';
 const product={action:'save_product',campaign:config.id,name:'Example product',status:'planned',premiumScope:'All regular premium features'};
 assert.equal((await fixture().request(product)).status,403);
 const f=fixture();assert.equal((await f.request({...product,actor:'attacker'},{Authorization:bearer})).status,200);
 const p=f.calls.find(x=>x.body.p_action==='save_product').body.p;assert.notEqual(p.actor,'attacker');assert.equal(p.productId,null);
 for(const patch of [{name:'x'},{name:'<b>bad</b>'},{status:'sold'},{premiumScope:'x'.repeat(301)},{productId:'bad'},{productId:'00000000-0000-0000-0000-000000000009',revision:0}]) assert.equal((await fixture().request({...product,...patch},{Authorization:bearer})).status,400);
 const link={action:'link_product',campaign:config.id,id:'00000000-0000-0000-0000-000000000001',productId:'00000000-0000-0000-0000-000000000009',revision:0,premiumEntitled:true,premiumStatus:'pending',premiumRef:''};
 assert.equal((await fixture().request(link)).status,403);
 assert.equal((await fixture().request(link,{Authorization:bearer})).status,200);
 for(const patch of [{premiumEntitled:false,premiumStatus:'granted'},{premiumStatus:'active'},{revision:-1},{productId:'nope'},{premiumRef:'x'.repeat(121)}]) assert.equal((await fixture().request({...link,...patch},{Authorization:bearer})).status,400);
});
