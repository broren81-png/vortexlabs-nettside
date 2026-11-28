// Generates reviewable SQL only. It does not connect to a database.
import {readFileSync} from 'node:fs';
import {validateChallenge} from '../../src/challenge/sider.mjs';
const c=validateChallenge(JSON.parse(readFileSync('config/challenge.json','utf8')));
const quote=s=>"'"+s.replaceAll("'","''")+"'";
console.log(`-- Review config and approvals before applying to an isolated database.\ninsert into vortex_challenge_private.campaigns(id,config,opened)\nvalues(${quote(c.id)},${quote(JSON.stringify(c))}::jsonb,false);\n-- Opening requires separate explicit approval, finalized rules and operational checks.`);
