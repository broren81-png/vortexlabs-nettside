import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export function verifyAudit(record) {
 let previous='0'.repeat(64),seq=0,campaign;
 if(!Array.isArray(record.events) || !record.events.length) throw new Error('Empty audit');
 for(const e of record.events) {
  if(e.seq<=seq || e.previous_hash!==previous || createHash('sha256').update(previous+e.payload).digest('hex')!==e.hash) throw new Error('Broken audit chain');
  const p=JSON.parse(e.payload);campaign??=p.campaign;
  if(p.campaign!==campaign || p.campaign!==e.campaign || p.action!==e.action || p.actor!==e.actor || p.subject!==e.subject || Date.parse(p.at)!==Date.parse(e.at) || JSON.stringify(p.detail)!==JSON.stringify(e.detail)) throw new Error('Altered audit fields');
  previous=e.hash;seq=e.seq;
 }
 return {valid:true,events:record.events.length,campaign,head:previous};
}
if(process.argv[1]?.endsWith('verify-audit.mjs') && process.argv[2]) console.log(JSON.stringify(verifyAudit(JSON.parse(readFileSync(process.argv[2],'utf8'))),null,2));
