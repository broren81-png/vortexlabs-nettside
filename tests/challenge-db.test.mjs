// Uses an isolated PostgreSQL WASM engine; never connects to hosted Supabase.
// Set PGLITE_MODULE to the installed @electric-sql/pglite/dist/index.js.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomUUID,createHash} from 'node:crypto';
import {verifyDraw} from '../backend/challenge/verify-draw.mjs';
import {verifyAudit} from '../backend/challenge/verify-audit.mjs';
import {answers} from './challenge-fixtures.mjs';
import {createHandler} from '../backend/challenge/handler.mjs';
import {draftCampaign,reviewedCopy} from '../backend/challenge/model.mjs';
import {TEXT} from '../src/challenge/tekst.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
const modulePath=process.env.PGLITE_MODULE;
const pgModule=process.env.PG_MODULE;
test('isolated PostgreSQL: permissions, concurrent cap, duplicates, deadline, moderation, audit, draw', {skip:!modulePath&&!pgModule},async t=>{
 let db,pool;
 if(pgModule) {
  const {default:pg}=await import(pathToFileURL(pgModule).href);
  const connection={host:'127.0.0.1',port:55439,user:'postgres',password:'challenge_test_only',database:'postgres'};
  const setup=new pg.Client(connection);await setup.connect();
  const database='challenge_test_'+randomUUID().replaceAll('-','');
  await setup.query(`create database ${database}`);
  const client=new pg.Client({...connection,database});await client.connect();
  pool=new pg.Pool({...connection,database,max:12,options:'-c role=service_role'});
  db={exec:sql=>client.query(sql),query:(sql,args)=>client.query(sql,args),close:async()=>{await pool.end();await client.end();await setup.query(`drop database ${database}`);await setup.end();}};
 } else {const {PGlite}=await import(pathToFileURL(modulePath).href);db=new PGlite();}
 await db.exec(`do $$ begin if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if; if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if; if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role bypassrls; end if; end $$; create schema auth; create table auth.sessions(id uuid primary key,user_id uuid);`);
 await db.exec(readFileSync('backend/challenge/schema.sql','utf8'));
 const actor=randomUUID(),session=randomUUID();
 await db.query('insert into auth.sessions values($1,$2)',[session,actor]);
 await db.query('insert into vortex_challenge_private.admins(user_id) values($1)',[actor]);
 const config=JSON.parse(readFileSync('config/challenge.json','utf8'));
 const campaign='test-concurrency',configTest={...config,launchApproved:true,allowedCountries:['NO'],closesAt:'2099-02-28T22:59:59Z'};
 await db.query('insert into vortex_challenge_private.campaigns(id,config,opened) values($1,$2,true)',[campaign,configTest]);
 const rpc=async(action,p={})=>(await db.query('select public.vortex_challenge($1,$2) as r',[action,{campaign,...p}])).rows[0].r;
 const concurrent=pool?async(action,p={})=>(await pool.query('select public.vortex_challenge($1,$2) as r',[action,{campaign,...p}])).rows[0].r:rpc;
 const admin={actor,session,aal:'aal2'};
 await t.test('browser roles have neither table access nor RPC execute',async()=>{
  for(const role of ['anon','authenticated']) {
   await db.exec(`set role ${role}`);
   await assert.rejects(rpc('status'),/permission denied/);
   await assert.rejects(db.query('select * from vortex_challenge_private.entries'),/permission denied/);
   await db.exec('reset role');
  }
  const tables=(await db.query("select relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='vortex_challenge_private' and c.relkind='r'")).rows;
  assert.ok(tables.every(x=>x.relrowsecurity));
 });
 await db.exec('set role service_role');
 const newEntry=async(i,extra={})=>{
  const token=sha(`token-${i}`),p={emailKey:sha(`email-${i}`),emailCipher:'encrypted',ideaCipher:'encrypted',tokenCipher:'encrypted',country:'NO',locale:'nb',adult:true,onePerson:true,licenseAccepted:true,licenseVersion:config.licenseVersion,marketing:false,concepts:{heart:false,innovation:false},conceptsVersion:config.conceptsVersion,rulesVersion:config.rulesVersion,privacyVersion:config.privacyVersion,marketingVersion:config.marketingVersion,tokenHash:token,turnstileHash:sha(`captcha-${i}`),...extra};
  const r=await rpc('submit',p);return {...r,tokenHash:token};
 };
 const moderate=(id,extra={})=>rpc('moderate',{...admin,id,decision:'approved',category:'other',reason:'Eligibility reviewed',eligibilityChecked:true,...extra});
 await t.test('unconfirmed and pending entries never increment the counter; duplicates and replay rejected',async()=>{
  const e=await newEntry(0);assert.equal((await rpc('status')).count,0);
  const duplicate=await newEntry(0,{turnstileHash:sha('fresh-captcha')});assert.equal(duplicate.created,false);
  await assert.rejects(newEntry(1,{turnstileHash:sha('captcha-0')}),/captcha_replay/);
  await assert.rejects(moderate(e.id),/invalid/);
  assert.deepEqual(await rpc('verify',{tokenHash:e.tokenHash}),{ok:true});
  assert.equal((await rpc('status')).count,0);
  await assert.rejects(moderate(e.id,{aal:'aal1'}),/forbidden/);
  await assert.rejects(moderate(e.id,{actor:randomUUID()}),/forbidden/);
  await assert.rejects(moderate(e.id,{session:randomUUID()}),/forbidden/);
  await moderate(e.id);assert.equal((await rpc('status')).count,1);
 });
 let remaining=[],overflow=[],approved=[];
 await t.test('many simultaneous submissions and approvals never exceed 500; cutoff latches',async()=>{
  // PG_MODULE uses a real PostgreSQL pool with 12 independent connections.
  // PGLITE_MODULE runs the same cases with queued single-connection execution.
  for(let i=1;i<505;i++) remaining.push(await newEntry(i));
  await Promise.all(remaining.map(e=>rpc('verify',{tokenHash:e.tokenHash})));
  const outcomes=await Promise.allSettled(remaining.map(e=>concurrent('moderate',{...admin,id:e.id,decision:'approved',category:'other',reason:'Eligibility reviewed',eligibilityChecked:true})));
  overflow=remaining.filter((_,i)=>outcomes[i].status==='rejected');approved=remaining.filter((_,i)=>outcomes[i].status==='fulfilled');
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,499);
  assert.equal((await rpc('status')).count,500);assert.equal((await rpc('status')).open,false);
  assert.equal((await rpc('status')).reason,'capacity');
  await assert.rejects(newEntry(900),/closed/);
  await moderate(approved[0].id,{decision:'rejected',reason:'Duplicate person found'});
  assert.equal((await rpc('status')).count,499);assert.equal((await rpc('status')).open,false);
  await assert.rejects(moderate(overflow[0].id),/closed_or_ineligible/);
 });
 await t.test('single immutable draw with independent proof verification',async()=>{
  // Outstanding verified entries must be explicitly resolved when capacity
  // closed and a later disqualification reduced the count.
  await assert.rejects(rpc('prepare_draw',{...admin,reviewComplete:true,seed:sha('seed')}),/unresolved_entries/);
  for(const e of overflow) await moderate(e.id,{decision:'rejected',reason:'Capacity reached before approval'});
  const frozen=await rpc('prepare_draw',{...admin,reviewComplete:true,seed:sha('seed')});
  assert.equal(frozen.seed,null);assert.equal(frozen.ids.length,499);
  await assert.rejects(db.query('update vortex_challenge_private.draws set seed=$1 where campaign=$2',[sha('changed'),campaign]),/immutable_draw/);
  await assert.rejects(db.query('delete from vortex_challenge_private.draws where campaign=$1',[campaign]),/immutable_draw/);
  await assert.rejects(rpc('prepare_draw',{...admin,reviewComplete:true,seed:sha('retry')}),/already_prepared/);
  await assert.rejects(moderate(remaining[1].id),/frozen/);
  await assert.rejects(rpc('withdraw',{tokenHash:remaining[1].tokenHash}),/frozen_contact_controller/);
  assert.deepEqual(await rpc('unsubscribe',{tokenHash:remaining[1].tokenHash}),{ok:true});
  const drawn=await rpc('reveal_draw',admin);assert.equal(verifyDraw(drawn).valid,true);
  await assert.rejects(rpc('reveal_draw',admin),/already_drawn/);
  assert.throws(()=>verifyDraw({...drawn,winner:randomUUID()}),/Winner mismatch/);
  const audit=await rpc('audit',admin);let previous='0'.repeat(64);
  assert.equal(verifyAudit(audit).valid,true);
  assert.throws(()=>verifyAudit({...audit,events:audit.events.slice(1)}),/Broken audit/);
  for(const event of audit.events) {assert.equal(event.previous_hash,previous);assert.equal(sha(previous+event.payload),event.hash);previous=event.hash;}
  await assert.rejects(db.exec('delete from vortex_challenge_private.audit'),/immutable_record/);
 });
 await t.test('UTC deadline is exactly the Oslo deadline, expired verification and rate limits fail closed',async()=>{
  assert.equal(Date.parse(config.closesAt),Date.parse('2027-02-28T22:59:59Z'));
  const past='test-deadline';await db.exec('reset role');
  await db.query('insert into vortex_challenge_private.campaigns(id,config,opened) values($1,$2,true)',[past,{...configTest,closesAt:new Date(Date.now()-1000).toISOString()}]);
  await db.exec('set role service_role');
  assert.equal((await rpc('status',{campaign:past})).open,false);
  await assert.rejects(newEntry(1000,{campaign:past}),/closed/);
  for(let i=0;i<8;i++) assert.equal((await rpc('rate',{bucket:'test-rate',limit:8})).allowed,true);
  assert.equal((await rpc('rate',{bucket:'test-rate',limit:8})).allowed,false);
  await assert.rejects(rpc('purge',admin),/retention_not_due/);
 });
 await t.test('parallel duplicate submissions and replay are deduplicated inside PostgreSQL',async()=>{
  await db.exec('reset role');
  await db.query('insert into vortex_challenge_private.campaigns(id,config,opened) values($1,$2,true)',['parallel-submit',configTest]);
  await db.exec('set role service_role');
  const p={campaign:'parallel-submit',emailKey:sha('one-person'),emailCipher:'encrypted',ideaCipher:'encrypted',tokenCipher:'encrypted',country:'NO',locale:'nb',adult:true,onePerson:true,licenseAccepted:true,licenseVersion:config.licenseVersion,marketing:false,concepts:{heart:false,innovation:false},conceptsVersion:config.conceptsVersion,rulesVersion:config.rulesVersion,privacyVersion:config.privacyVersion,marketingVersion:config.marketingVersion};
  const results=await Promise.all(Array.from({length:20},(_,i)=>concurrent('submit',{...p,turnstileHash:sha(`parallel-captcha-${i}`),tokenHash:sha(`parallel-token-${i}`)})));
  assert.equal(results.filter(x=>x.created).length,1);assert.equal((await rpc('status',{campaign:'parallel-submit'})).count,0);
  const replays=await Promise.allSettled(Array.from({length:12},(_,i)=>concurrent('submit',{...p,emailKey:sha(`different-${i}`),turnstileHash:sha('one-replayed-token'),tokenHash:sha(`replay-token-${i}`)})));
  assert.equal(replays.filter(x=>x.status==='fulfilled').length,1);
 });
 await t.test('deadline closes verification, but timely verified entries can be reviewed; retention and live role revocation work',async()=>{
  const extraCampaign='deadline-review';
  await db.exec('reset role');await db.query('insert into vortex_challenge_private.campaigns(id,config,opened) values($1,$2,true)',[extraCampaign,configTest]);await db.exec('set role service_role');
  const timely=await newEntry(2000,{campaign:extraCampaign}),expired=await newEntry(2001,{campaign:extraCampaign});
  await rpc('verify',{campaign:extraCampaign,tokenHash:timely.tokenHash});
  await db.exec('reset role');
  const deadline=new Date(Date.now()-1000).toISOString();
  await db.query("update vortex_challenge_private.campaigns set config=jsonb_set(config,'{closesAt}',to_jsonb($1::text)) where id=$2",[deadline,extraCampaign]);
  // Put the verified entry safely before the deadline to model timely receipt.
  await db.query("update vortex_challenge_private.entries set created_at=clock_timestamp()-interval '1 hour', verified_at=case when verified_at is not null then clock_timestamp()-interval '1 hour' end, token_expires=clock_timestamp()-interval '1 second' where campaign=$1",[extraCampaign]);
  await db.exec('set role service_role');
  assert.deepEqual(await rpc('verify',{campaign:extraCampaign,tokenHash:expired.tokenHash}),{ok:false});
  await rpc('moderate',{...admin,campaign:extraCampaign,id:timely.id,decision:'approved',category:'other',reason:'Timely eligibility confirmed',eligibilityChecked:true});
  assert.equal((await rpc('status',{campaign:extraCampaign})).count,1);
  assert.equal((await rpc('maintenance',{...admin,campaign:extraCampaign})).deleted,1);
  await db.exec('reset role');await db.query('update vortex_challenge_private.admins set enabled=false where user_id=$1',[actor]);await db.exec('set role service_role');
  await assert.rejects(rpc('list',admin),/forbidden/);
  await db.exec('reset role');await db.query('update vortex_challenge_private.admins set enabled=true where user_id=$1',[actor]);await db.exec('set role service_role');
  await rpc('prepare_draw',{...admin,campaign:extraCampaign,reviewComplete:true,seed:sha('deadline-seed')});
  await rpc('reveal_draw',{...admin,campaign:extraCampaign});
  // Advance only the reviewed local test campaign's retention setting.
  await db.exec('reset role');await db.query("update vortex_challenge_private.campaigns set config=jsonb_set(config,'{retention,afterDrawDays}','0'::jsonb) where id=$1",[extraCampaign]);await db.exec('set role service_role');
  await rpc('purge',{...admin,campaign:extraCampaign});
  const erased=(await db.query('select email_cipher,idea_cipher,email_key,token_hash from vortex_challenge_private.entries where id=$1',[timely.id])).rows[0];
  assert.equal(erased.email_cipher,'');assert.equal(erased.idea_cipher,'');assert.notEqual(erased.token_hash,timely.tokenHash);assert.notEqual(erased.email_key,sha('email-2000'));
 });
 await t.test('HTTP handler + real PostgreSQL: encrypted outbox retry, verification, moderation, counter and consent withdrawal',async()=>{
  const httpCampaign='test-http';
  await db.exec('reset role');await db.query('insert into vortex_challenge_private.campaigns(id,config,opened) values($1,$2,true)',[httpCampaign,configTest]);await db.exec('set role service_role');
  let mailFailure=true,sentBody;
  const env={SUPABASE_URL:'https://isolated.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'local-test',CHALLENGE_AUTH_PUBLIC_KEY:'local-public',CHALLENGE_HMAC_KEY:'local-hmac-do-not-use',CHALLENGE_ENCRYPTION_KEY:Buffer.alloc(32,9).toString('base64'),CHALLENGE_ORIGIN:'https://vortexlabs.no',CHALLENGE_TURNSTILE_SECRET:'test',CHALLENGE_RESEND_KEY:'test',CHALLENGE_FROM:'synthetic@example.com',CHALLENGE_CONTROLLER_EMAIL:'controller@example.com'};
  const response=(data,status=200)=>new Response(JSON.stringify(data),{status});
  const handler=createHandler(env,async(url,init={})=>{
   const b=JSON.parse(init.body || '{}');
   if(url.endsWith('/rpc/vortex_challenge')) {
    try{return response(await rpc(b.p_action,b.p));}catch(e){return response({message:e.message},400);}
   }
   if(url.includes('siteverify')) return response({success:true,hostname:'vortexlabs.no',action:'vortex_challenge',challenge_ts:new Date().toISOString()});
   if(url.includes('api.resend.com')) {sentBody=b;return response(mailFailure?{error:'failure'}:{id:'delivered-test'},mailFailure?503:200);}
   if(url.endsWith('/auth/v1/user')) return response({id:actor});
   throw new Error('Unexpected external call');
  });
  const bearer='Bearer header.'+Buffer.from(JSON.stringify({sub:actor,session_id:session,aal:'aal2',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.signature';
  const call=async(action,p={},isAdmin=false)=>{
   const r=await handler(new Request(env.CHALLENGE_ORIGIN,{method:'POST',headers:{Origin:env.CHALLENGE_ORIGIN,'Content-Type':'application/json','x-real-ip':'192.0.2.10',...(isAdmin?{Authorization:bearer}:{})},body:JSON.stringify({action,campaign:httpCampaign,...p})}));
   const b=await r.json();assert.equal(r.status,200,JSON.stringify(b));return b;
  };
  assert.deepEqual(await call('submit',{email:'synthetic@example.com',idea:answers.idea,answers,concepts:{heart:false,innovation:false},conceptsVersion:config.conceptsVersion,locale:'en',country:'NO',adult:true,onePerson:true,licenseAccepted:true,licenseVersion:config.licenseVersion,rulesAccepted:true,marketing:true,rulesVersion:config.rulesVersion,privacyVersion:config.privacyVersion,marketingVersion:config.marketingVersion,turnstile:'test-real-db-token'}),{ok:true,message:'check_email'});
  const e=(await db.query('select * from vortex_challenge_private.entries where campaign=$1',[httpCampaign])).rows[0];
  assert.equal(e.mail_sent_at,null);assert.equal(e.email_cipher.includes('synthetic'),false);
  mailFailure=false;assert.equal((await call('retry_mail',{},true)).sent,1);
  const token=sentBody.html.match(/#token=([a-f0-9]{64})/)[1];
  assert.equal((await call('status')).count,0);assert.equal((await call('verify',{token})).ok,true);
  assert.equal((await call('status')).count,0);
  const detail=await call('detail',{id:e.id},true);assert.equal(detail.email,'synthetic@example.com');assert.equal(detail.idea,answers.idea);assert.deepEqual(detail.answers,answers);
  await call('assess',{id:e.id,revision:0,groupId:null,humanBenefit:null,commercialPotential:null,feasibility:3,heartStage:'none',innovationStage:'none',notes:'General technical note',agreementRef:'',premiumPromise:false},true);
  assert.equal((await call('detail',{id:e.id},true)).assessment.notes,'General technical note');
  assert.equal((await call('status')).count,0);

  await call('moderate',{id:e.id,decision:'approved',category:'education',reason:'Eligibility reviewed',eligibilityChecked:true},true);
  assert.equal((await call('status')).count,1);
  await call('unsubscribe',{token});assert.equal((await call('status')).count,1);
  assert.equal((await db.query('select marketing from vortex_challenge_private.entries where id=$1',[e.id])).rows[0].marketing,false);
  await call('withdraw',{token});assert.equal((await call('status')).count,0);
  const removed=(await db.query('select email_cipher,idea_cipher from vortex_challenge_private.entries where id=$1',[e.id])).rows[0];assert.deepEqual(removed,{email_cipher:'',idea_cipher:''});
 });
 await t.test('assessment and groups never change the counter or frozen draw; optional consent and premium agreement are enforced',async()=>{
  const cc='concepts-test';
  await db.exec('reset role');await db.query('insert into vortex_challenge_private.campaigns(id,config,opened) values($1,$2,true)',[cc,configTest]);await db.exec('set role service_role');
  const first=await newEntry(3000,{campaign:cc,concepts:{heart:true,innovation:true}}),second=await newEntry(3001,{campaign:cc});
  for(const e of [first,second]) {await rpc('verify',{campaign:cc,tokenHash:e.tokenHash});await rpc('moderate',{...admin,campaign:cc,id:e.id,decision:'approved',category:'other',reason:'Eligibility checked separately',eligibilityChecked:true});}
  const group=await rpc('create_group',{...admin,campaign:cc,label:'General community ideas'});
  const review={...admin,campaign:cc,id:first.id,revision:0,groupId:group.id,humanBenefit:5,commercialPotential:0,feasibility:3,notesCipher:'encrypted-notes',heartStage:'consider',innovationStage:'none',agreementRef:'',premiumPromise:false};
  await rpc('assess',review);assert.equal((await rpc('status',{campaign:cc})).count,2);
  await assert.rejects(rpc('assess',review),/conflict/);
  await assert.rejects(rpc('assess',{...review,id:second.id}),/consent_required/);
  await rpc('assess',{...review,id:second.id,humanBenefit:null,commercialPotential:null,heartStage:'none'});
  assert.equal((await rpc('list',{...admin,campaign:cc,groupId:group.id})).entries.length,2);
  await assert.rejects(rpc('assess',{...review,revision:1,innovationStage:'agreed'}),/agreement_required/);
  await rpc('assess',{...review,revision:1,innovationStage:'agreed',agreementRef:'separate-contract-001',premiumPromise:true});
  // Close this test campaign without modifying the draw implementation.
  await db.exec('reset role');await db.query("update vortex_challenge_private.campaigns set closed_at=clock_timestamp(),closed_reason='deadline' where id=$1",[cc]);await db.exec('set role service_role');
  const frozen=await rpc('prepare_draw',{...admin,campaign:cc,reviewComplete:true,seed:sha('independent-seed')});assert.equal(frozen.ids.length,2);
  await rpc('assess',{...review,revision:2,humanBenefit:0,commercialPotential:5,innovationStage:'agreed',agreementRef:'separate-contract-001',premiumPromise:true});
  const unchanged=await rpc('draw_record',{...admin,campaign:cc});assert.deepEqual(unchanged.ids,frozen.ids);assert.equal(unchanged.snapshotHash,frozen.snapshotHash);assert.equal((await rpc('status',{campaign:cc})).count,2);
  const result=await rpc('reveal_draw',{...admin,campaign:cc});assert.equal(verifyDraw(result).entries,2);
  await rpc('withdraw_extras',{campaign:cc,tokenHash:first.tokenHash});assert.equal((await rpc('status',{campaign:cc})).count,2);
  const stored=(await db.query('select human_benefit,commercial_potential,notes_cipher from vortex_challenge_private.assessments where campaign=$1 and entry_id=$2',[cc,first.id])).rows[0];assert.deepEqual(stored,{human_benefit:null,commercial_potential:null,notes_cipher:''});
  await assert.rejects(rpc('assess',{...review,revision:4}),/consent_required/);
  const otherGroup=await rpc('create_group',{...admin,campaign,label:'Another campaign group'});
  await assert.rejects(rpc('assess',{...review,id:second.id,revision:1,groupId:otherGroup.id,humanBenefit:null,commercialPotential:null,heartStage:'none'}),/foreign key/);
 });
 await t.test('idea licence is stored with version and time; products link several creators; premium entitlement survives purge',async()=>{
  const lc='licence-test';
  await db.exec('reset role');await db.query('insert into vortex_challenge_private.campaigns(id,config,opened) values($1,$2,true)',[lc,configTest]);await db.exec('set role service_role');
  await assert.rejects(newEntry(4000,{campaign:lc,licenseAccepted:false}),/invalid/);
  await assert.rejects(newEntry(4001,{campaign:lc,licenseVersion:'old'}),/invalid/);
  const a=await newEntry(4002,{campaign:lc}),b=await newEntry(4003,{campaign:lc}),other=await newEntry(4004,{campaign:lc});
  for(const e of [a,b,other]) {await rpc('verify',{campaign:lc,tokenHash:e.tokenHash});await rpc('moderate',{...admin,campaign:lc,id:e.id,decision:'approved',category:'other',reason:'Eligibility checked separately',eligibilityChecked:true});}
  const stored=(await db.query('select license_accepted,license_version,terms_accepted_at from vortex_challenge_private.entries where id=$1',[a.id])).rows[0];
  assert.equal(stored.license_accepted,true);assert.equal(stored.license_version,config.licenseVersion);assert.ok(stored.terms_accepted_at);
  const detail=await rpc('detail',{...admin,campaign:lc,id:a.id});assert.equal(detail.terms.licenseAccepted,true);assert.equal(detail.terms.licenseVersion,config.licenseVersion);
  // Commercial assessment allowed under the licence even without the optional Innovation contact choice.
  await rpc('assess',{...admin,campaign:lc,id:a.id,revision:0,groupId:null,humanBenefit:null,commercialPotential:4,feasibility:3,notesCipher:'',heartStage:'none',innovationStage:'none',agreementRef:'',premiumPromise:false});
  await assert.rejects(rpc('assess',{...admin,campaign:lc,id:b.id,revision:0,groupId:null,humanBenefit:null,commercialPotential:null,feasibility:null,notesCipher:'',heartStage:'none',innovationStage:'contacted',agreementRef:'',premiumPromise:false}),/consent_required/);
  await assert.rejects(rpc('save_product',{...admin,aal:'aal1',campaign:lc,name:'Shared product',status:'planned',premiumScope:''}),/forbidden/);
  const prod=await rpc('save_product',{...admin,campaign:lc,name:'Shared product',status:'in_development',premiumScope:'All regular premium features',productId:null,revision:0});
  await assert.rejects(rpc('save_product',{...admin,campaign:lc,name:'Shared product',status:'planned',premiumScope:'',productId:null,revision:0}),/already_exists/);
  const link={...admin,campaign:lc,productId:prod.id,revision:0,premiumEntitled:true,premiumStatus:'pending',premiumRef:''};
  await rpc('link_product',{...link,id:a.id});await rpc('link_product',{...link,id:b.id});
  await assert.rejects(rpc('link_product',{...link,id:a.id}),/conflict/);
  await assert.rejects(rpc('link_product',{...link,id:a.id,revision:1,premiumEntitled:false,premiumStatus:'granted'}),/invalid/);
  await rpc('link_product',{...link,id:a.id,revision:1,premiumStatus:'granted',premiumRef:'access-ref-1'});
  const list=(await rpc('products',{...admin,campaign:lc})).products;assert.equal(list.length,1);assert.equal(list[0].creators,2);assert.equal(list[0].premiumGranted,1);
  assert.equal((await rpc('status',{campaign:lc})).count,3);
  // Without licence (legacy row) selection needs a registered separate agreement.
  await db.exec('reset role');await db.query('update vortex_challenge_private.entries set license_accepted=false where id=$1',[other.id]);await db.exec('set role service_role');
  await assert.rejects(rpc('link_product',{...link,id:other.id}),/consent_required/);
  // Retention purge keeps contact and idea only for active premium entitlements.
  await db.exec('reset role');await db.query("update vortex_challenge_private.campaigns set closed_at=clock_timestamp(),closed_reason='deadline' where id=$1",[lc]);await db.exec('set role service_role');
  await rpc('prepare_draw',{...admin,campaign:lc,reviewComplete:true,seed:sha('licence-seed')});await rpc('reveal_draw',{...admin,campaign:lc});
  // Retention set to 0 days for this test campaign only, so the purge is due immediately.
  await db.exec('reset role');await db.query("update vortex_challenge_private.campaigns set config=jsonb_set(config,'{retention,afterDrawDays}','0'::jsonb) where id=$1",[lc]);await db.exec('set role service_role');
  await rpc('purge',{...admin,campaign:lc});
  const rows=Object.fromEntries((await db.query('select id,email_cipher,idea_cipher,token_cipher from vortex_challenge_private.entries where campaign=$1',[lc])).rows.map(r=>[r.id,r]));
  assert.equal(rows[a.id].email_cipher,'encrypted');assert.equal(rows[a.id].idea_cipher,'encrypted');assert.equal(rows[a.id].token_cipher,'');
  assert.equal(rows[b.id].email_cipher,'encrypted');assert.equal(rows[other.id].email_cipher,'');assert.equal(rows[other.id].idea_cipher,'');
  // Discontinuing the product ends every active entitlement.
  const current=(await rpc('products',{...admin,campaign:lc})).products[0];
  await rpc('save_product',{...admin,campaign:lc,name:'Shared product',status:'discontinued',premiumScope:'',productId:prod.id,revision:current.revision});
  const ended=(await db.query('select premium_status from vortex_challenge_private.commercial_links where campaign=$1',[lc])).rows.map(r=>r.premium_status);
  assert.deepEqual(ended,['ended','ended']);
 });
 await t.test('admin creates an isolated closed campaign, reviews copy and exports; cannot reopen or modify a running campaign',async()=>{
  const draft=draftCampaign(configTest,{id:'next-challenge',name:'Next Challenge',target:1000,closesAt:'2027-12-31T23:59:59+01:00'});
  assert.equal((await rpc('create_campaign',{...admin,config:draft})).opened,false);
  assert.equal((await rpc('status',{campaign:draft.id})).open,false);
  await assert.rejects(rpc('submit',{campaign:draft.id}),/invalid|closed/);
  const copy=reviewedCopy(Object.fromEntries(Object.entries(TEXT).map(([l,t])=>[l,Object.fromEntries(['title','lead','cutoff','scope','costs','adult','ruleParagraphs','privacyParagraphs'].map(k=>[k,t[k]]))])));
  await rpc('save_campaign_copy',{...admin,campaign:draft.id,copy,revision:0});
  const exported=await rpc('campaign_config',{...admin,campaign:draft.id});assert.equal(exported.revision,1);await assert.rejects(rpc('save_campaign_copy',{...admin,campaign:draft.id,copy,revision:0}),/conflict/);assert.equal(exported.config.copyReviewed,true);assert.equal(exported.config.launchApproved,false);assert.equal(exported.config.target,1000);assert.deepEqual(exported.config.allowedCountries,[]);
  assert.ok((await rpc('campaigns',admin)).campaigns.some(c=>c.id===draft.id));
  await assert.rejects(rpc('save_campaign_copy',{...admin,copy}),/draft_only/);
  await assert.rejects(rpc('create_campaign',{...admin,config:draft}),/already_exists/);
  await assert.rejects(rpc('create_campaign',{...admin,aal:'aal1',config:{...draft,id:'forbidden-clone'}}),/forbidden/);
  const noLaunch={...draft,id:'cannot-open',launchApproved:true};await assert.rejects(rpc('create_campaign',{...admin,config:noLaunch}),/invalid/);
 });
 await db.close();
});
