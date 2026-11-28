import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {lagChallengeSider,validateChallenge} from '../src/challenge/sider.mjs';
const c=JSON.parse(readFileSync('config/challenge.json','utf8'));
const prices=JSON.parse(readFileSync('config/priser.json','utf8'));
test('launch remains closed until countries, endpoints and finalized terms exist',()=>{
 assert.equal(c.launchApproved,false);assert.deepEqual(c.allowedCountries,[]);assert.equal(c.target,500);
 assert.equal(c.endpoint,'');assert.equal(Date.parse(c.closesAt),Date.parse('2027-02-28T22:59:59Z'));
 assert.throws(()=>validateChallenge({...c,launchApproved:true}),/incomplete launch/);
 assert.throws(()=>validateChallenge({...c,target:1000}),/reviewed copy/);
});
test('all localized pages have reciprocal alternatives, canonical, noindex preview, privacy and no fabricated counter',()=>{
 const pages=lagChallengeSider(c,prices);assert.equal(pages.length,13);
 for(const [locale,path] of Object.entries(c.paths)) {
  const s=readFileSync(`docs${path}/index.html`,'utf8');
  assert.ok(s.includes(`<html lang="${locale}"`));assert.ok(s.includes(`rel="canonical" href="https://vortexlabs.no${path}/"`));
  for(const [l,p] of Object.entries(c.paths)) assert.ok(s.includes(`hreflang="${l}" href="https://vortexlabs.no${p}/"`));
  assert.ok(s.includes('noindex, nofollow'));assert.match(s,/data-count>—</);assert.ok(!s.includes('<span data-count>0'));
  assert.ok(s.includes('name="marketing"'));assert.ok(!s.includes('name="marketing" checked'));assert.ok(s.includes('<fieldset disabled>'));
  assert.ok(!s.includes('service_role'));assert.ok(!readFileSync('docs/sitemap.xml','utf8').includes(path+'/'));
  const confirm=readFileSync(`docs${path}/confirm/index.html`,'utf8');assert.ok(!confirm.includes('src="/assets/samtykke.js'));assert.ok(confirm.includes('data-token-action="verify" disabled'));
 }
 assert.ok(!readFileSync('docs/app-challenge/admin/index.html','utf8').includes('src="/assets/samtykke.js'));
});
test('public page scope follows the existing App Start package and catches price drift',()=>{
 assert.throws(()=>lagChallengeSider(c,{pakker:[{id:'app-start',pris:31000}]}),/needs review/);
 const js=readFileSync('assets/challenge.js','utf8');assert.ok(js.includes('history.replaceState'));assert.ok(!js.includes('localStorage'));assert.ok(!js.includes('sessionStorage'));
});
