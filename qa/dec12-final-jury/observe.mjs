import {readFileSync as read,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import init from '@relate/relate-wasm';
const dir=dirname(fileURLToPath(import.meta.url)),root=resolve(dir,'../..');
const scope=resolve(process.argv[2]||join(root,'.local/dec12-blind-index-CUEuE6hR'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const suites=[
 ['regression12','../dec12-blind-final/questions.json','e62815459359327aff753a9795b3e20afe420d3ae5c9ae6d7603943cfd721bf4'],
 ['regression8','../dec12-blind-final/second-blind-questions.json','2977cf02d39761319402200950b0824d0de169d3aad765ed5f70eb01206fe865'],
 ['fresh6','NEW_QUESTIONS.json','5087b2d726658111258474bd676a35055a0b13894046c6918bbe0ddf46641009'],
];
const files=()=>Object.fromEntries(['engine','src'].flatMap(d=>readdirSync(join(scope,d)).filter(k=>/\.(css|m?js)$/.test(k)).map(k=>d+'/'+k)).concat(['index.html','package-lock.json','public/data/apollo13.rl','public/data/webb-mirrors.rl']).sort().map(k=>[k,hash(read(join(scope,k)))]));
const before=files(),artifacts={'apollo':['apollo13.rl','7cceaeac99a2182505392f02a5b5aaf8b688414d1d544e8faca1f38189a96258'],'webb':['webb-mirrors.rl','f21b61aafa0c06b72940d4150d1cf709099c3bf7e86aee9d2d5c7b7615b0ea7f']};
const wasm=read(new URL(import.meta.resolve('@relate/relate-wasm/relate_bg.wasm')));
await init({module_or_path:wasm});
const {openMission}=await import(pathToFileURL(join(scope,'engine/mission.js')));
const missions={},oracles={},out=[];
for(const [name,[file,expected]] of Object.entries(artifacts)){
  const p=join(scope,'public/data',file),b=read(p);if(hash(b)!==expected)throw Error('Archive changed.');
  missions[name]=await openMission(b);
  const rows=JSON.parse(execFileSync(join(root,'.local','relate.exe'),['--read-only','-d',p,'--json',
    'MATCH (n:MissionNode)-[:DOCUMENTED_BY]->(s:Source) RETURN n.id AS id,n.summary AS text,n.loc AS loc,s.id AS sourceId,s.url AS sourceUrl ORDER BY id'],{encoding:'utf8'})).data;
  oracles[name]=Object.fromEntries(rows.map(r=>[r.id,r]));
}
for (const [set,f,h] of suites) {
  const b=read(join(dir,f));if(hash(b)!==h)throw Error('Instrument changed.');
  for (const q of JSON.parse(b).cases){
    const mission=missions[q.archive], result=mission.search(q.question);
    const row={id:q.id,set,archive:q.archive,question:q.question,status:result.status,answer:result.answer,claims:result.claims,evidence:result.evidence,trace:result.trace};
    if(set==='fresh6'){
      row.lookup=mission.searchPassages(q.keyword);
      row.oracle=[...q.supports.map(([id,sid])=>{const r=oracles[q.archive][id];if(!r||r.sourceId!==sid||!r.loc)throw Error('Missing source');return r;}),...q.nearby.map(id=>oracles[q.archive][id])];
      for(const r of row.lookup.rows){
        const n=oracles[q.archive][r.id];
        if(!n||n.text!==r.text||n.sourceUrl.split('#')[0]!==r.sourceUrl.split('#')[0])throw Error('Stored passage mismatch.');
      }
    }
    out.push(row);
  }
}
Object.values(missions).forEach(m=>m.close());
if(JSON.stringify(files())!==JSON.stringify(before))throw Error('Candidate changed.');
writeFileSync(join(dir,'observed.json'),JSON.stringify({observedAt:new Date().toISOString(),nominatedJs:'1bac19c37b3500f3dfe9a4cff40e736e71acf83e7f4abf6be8901083cd956f42',wasmSha256:hash(wasm),files:before,suites,rows:out},null,2)+'\n',{flag:'wx'});
for(const r of out)console.log(r.id,r.status,r.evidence.map(e=>e.id).join('+'),r.answer,r.lookup?'FOUND '+r.lookup.rows.map(e=>e.id).join('+'):'');
