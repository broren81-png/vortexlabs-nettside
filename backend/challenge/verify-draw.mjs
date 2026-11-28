// node backend/challenge/verify-draw.mjs exported-draw-record.json
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const digest=s=>createHash('sha256').update(s).digest('hex');
export function verifyDraw(d) {
 if(d.algorithm!=='sha256-min-v1' || !/^[0-9a-f]{64}$/.test(d.seed || '') || !Array.isArray(d.ids) || !d.ids.length || new Set(d.ids).size!==d.ids.length) throw new Error('Invalid draw record');
 const ids=[...d.ids].sort();
 if(digest(d.seed)!==d.commitment || digest(ids.join(','))!==d.snapshotHash) throw new Error('Commitment or snapshot mismatch');
 const winner=ids.sort((a,b)=>digest(`${d.seed}:${a}`).localeCompare(digest(`${d.seed}:${b}`)) || a.localeCompare(b))[0];
 if(winner!==d.winner) throw new Error('Winner mismatch');
 return {valid:true,entries:ids.length,winner};
}
if(process.argv[1]?.endsWith('verify-draw.mjs') && process.argv[2]) console.log(JSON.stringify(verifyDraw(JSON.parse(readFileSync(process.argv[2],'utf8'))),null,2));
