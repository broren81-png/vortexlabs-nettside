import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {questionnaire,decodeIdea,draftCampaign,reviewedCopy} from '../backend/challenge/model.mjs';
import {lagChallengeSider,validateChallenge} from '../src/challenge/sider.mjs';
import {answers} from './challenge-fixtures.mjs';
import {TEXT} from '../src/challenge/tekst.mjs';
const config=JSON.parse(readFileSync('config/challenge.json','utf8')),prices=JSON.parse(readFileSync('config/priser.json','utf8'));
test('all six questions required, length/frequency validated, unknown fields discarded; legacy entries readable',()=>{
 assert.deepEqual(questionnaire({...answers,unexpected:'must not be stored'}),answers);
 for(const key of Object.keys(answers)) assert.throws(()=>questionnaire({...answers,[key]:''}),/invalid/);
 assert.throws(()=>questionnaire({...answers,frequency:'every minute'}),/invalid/);
 assert.throws(()=>questionnaire({...answers,problem:'x'.repeat(1201)}),/invalid/);
 assert.equal(decodeIdea('old private idea').idea,'old private idea');assert.deepEqual(decodeIdea(JSON.stringify({version:2,answers})).answers,answers);
});
test('draft configuration is reusable, isolated, closed and requires reviewed plain-text translations',()=>{
 const c=draftCampaign(config,{id:'new-round',name:'New round',target:1000,closesAt:'2027-12-31T23:59:59+01:00'});
 assert.equal(c.launchApproved,false);assert.deepEqual(c.allowedCountries,[]);assert.notEqual(c.paths.nb,config.paths.nb);assert.equal(c.target,1000);
 assert.throws(()=>validateChallenge(c),/reviewed copy/);
 assert.throws(()=>draftCampaign(config,{id:'bad',name:'<script>',target:1,closesAt:'2027-12-31T23:59:59Z'}),/invalid/);
 const copy=Object.fromEntries(Object.entries(TEXT).map(([l,t])=>[l,Object.fromEntries(['title','lead','cutoff','scope','costs','adult','ruleParagraphs','privacyParagraphs'].map(k=>[k,t[k]]))]));
 reviewedCopy(copy);assert.throws(()=>reviewedCopy({...copy,en:{...copy.en,title:'<img onerror=evil>'}}),/invalid/);
 const pages=lagChallengeSider({...c,copy},prices,false);assert.equal(pages.length,12);assert.equal(new Set(pages.map(p=>p.sti)).size,12);assert.ok(pages.every(p=>p.sti.includes('new-round')));
});
test('three public concepts, brand messages and optional choices appear in all locales without preselection',()=>{
 for(const [l,path] of Object.entries(config.paths)) {
  const html=readFileSync('docs'+path+'/index.html','utf8');
  for(const text of ['Vortex App Challenge','Vortex Heart Project','Vortex Innovation','Your idea. Our code. Your app.','500 ideas. One lucky winner. Unlimited possibilities.'])assert.ok(html.includes(text));
  for(const key of Object.keys(answers))assert.ok(html.includes(`name="${key}"`),`${l} ${key}`);
  for(const key of ['heart','innovation','marketing']){assert.ok(html.includes(`name="${key}"`));assert.ok(!html.includes(`name="${key}" checked`));}
  assert.ok(readFileSync('docs'+path+'/confirm/index.html','utf8').includes('data-token-action="withdraw_extras"'));
 }
});
