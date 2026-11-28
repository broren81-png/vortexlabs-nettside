import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const mode=process.argv[2];
if(!['db','browser'].includes(mode)) throw new Error('Choose db or browser');
const variable=mode==='db'?'PG_MODULE':'PLAYWRIGHT_MODULE';
const packageName=mode==='db'?'pg':'@playwright/test';
const env={...process.env,[variable]:fileURLToPath(import.meta.resolve(packageName))};
const result=spawnSync(process.execPath,['--test',`tests/challenge-${mode}.test.mjs`],{env,stdio:'inherit'});
process.exitCode=result.status??1;
