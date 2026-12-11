import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import init from '@relate/relate-wasm';

// This script records one unedited response per frozen question. Score its
// output against PROTOCOL.md only after the coordinating judge names a build.
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const scope = resolve(process.argv[2] || root);
const label = process.argv[3];
if (!label || !/^[a-zA-Z0-9.-]+$/.test(label)) throw Error('Provide a candidate identifier.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = p => readFileSync(p);
const control = {
  'questions.json':'e62815459359327aff753a9795b3e20afe420d3ae5c9ae6d7603943cfd721bf4',
  'PROTOCOL.md':'eeab528cc1c79a95883c6559173755fdb643d2ba4afe2d2213f1474f9204ab77'
};
const mode=process.argv[4] || 'original';
if(!['original','new-eight'].includes(mode)) throw Error('Unknown suite.');
if(mode==='new-eight') control['second-blind-questions.json']='2977cf02d39761319402200950b0824d0de169d3aad765ed5f70eb01206fe865';
for (const [p,h] of Object.entries(control)) if(sha(read(join(here,p)))!==h) throw Error('Changed control: '+p);
const archiveNames = {apollo:'apollo13.rl',webb:'webb-mirrors.rl'};
const archiveHashes={apollo:'7cceaeac99a2182505392f02a5b5aaf8b688414d1d544e8faca1f38189a96258',webb:'f21b61aafa0c06b72940d4150d1cf709099c3bf7e86aee9d2d5c7b7615b0ea7f'};
const fingerprint = () => Object.fromEntries(['engine','src'].flatMap(d=>readdirSync(join(scope,d),{withFileTypes:true}).filter(e=>e.isFile()&&/\.(js|mjs|css)$/.test(e.name)).map(e=>d+'/'+e.name)).concat(['README.md','package-lock.json','index.html','public/data/apollo13.rl','public/data/webb-mirrors.rl']).sort().map(p=>[p,sha(read(join(scope,p)))]));
const files=fingerprint();
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:scope,encoding:'utf8'}).trim();
const questions=JSON.parse(read(join(here,mode==='new-eight'?'second-blind-questions.json':'questions.json')));
const wasm=read(new URL(import.meta.resolve('@relate/relate-wasm/relate_bg.wasm')));
await init({module_or_path:wasm});
const {openMission}=await import(pathToFileURL(join(scope,'engine/mission.js')));
const logs=[],stats={};
for (const [name,f] of Object.entries(archiveNames)){
  const b=read(join(scope,'public/data',f));
  if(sha(b)!==archiveHashes[name])throw Error('Changed archive '+f);
  const mission=await openMission(b);
  try {
    stats[name]=mission.graph().stats;
    for (const q of questions.cases.filter(q=>q.archive===name)){
      const r=mission.search(q.question);
      logs.push({id:q.id,archive:name,question:q.question,status:r.status,answer:r.answer,claims:r.claims,evidence:r.evidence,trace:r.trace});
    }
  } finally {mission.close();}
}
if (JSON.stringify(files)!==JSON.stringify(fingerprint()))throw Error('Changed candidate during the run.');
const out=join(here,'observed-'+label+(mode==='new-eight'?'-new-eight':'')+'.json');
writeFileSync(out,JSON.stringify({label,gitHead:revision,observedUtc:new Date().toISOString(),node:process.version,archives:archiveHashes,suite:control,wasmSha256:sha(wasm),files,stats,logs},null,2)+'\n',{flag:'wx'});
console.log('Captured',logs.length,'unmodified responses to',basename(out));
