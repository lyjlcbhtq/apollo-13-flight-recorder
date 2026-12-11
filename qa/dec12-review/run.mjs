import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,dirname,resolve} from 'node:path';
import init from '@relate/relate-wasm';
const own=dirname(fileURLToPath(import.meta.url)), root=resolve(own,'../..');
const variant=process.argv[2] || 'observed', scope=process.argv[3] ? resolve(process.argv[3]) : root;
if(!/^[a-z0-9-]+$/.test(variant)) throw Error('Invalid observation label');
const {openMission}=await import(pathToFileURL(join(scope,'engine/mission.js')));
const sha=v=>createHash('sha256').update(v).digest('hex');
const qBytes=await readFile(join(own,'questions.json')), suite=JSON.parse(qBytes);
if(sha(qBytes)!=='44dd26f1cc237c18458b941d384c7ecc22eee3af39ce8e72009df62e25480948') throw Error('Frozen question manifest changed');
const hashInputs=async(names)=>Object.fromEntries(await Promise.all(names.map(async n=>[n,sha(await readFile(join(scope,'engine',n)))])));
const names=(await readdir(join(scope,'engine'))).filter(name=>name.endsWith('.js')).sort();
const before=await hashInputs(names);
const wasmBytes=await readFile(new URL(import.meta.resolve('@relate/relate-wasm/relate_bg.wasm')));
await init({module_or_path:wasmBytes});
const cases={},archiveHashes={},dataEvidence={};
for(const [key,f] of Object.entries({apollo:'apollo13.rl',webb:'webb-mirrors.rl'})){
 const b=await readFile(join(root,'public/data',f));archiveHashes[key]=sha(b);
 cases[key]=await openMission(b);
 const g=cases[key].graph();
 for(const id of ['ground-design','service-separation','secondary','wing']){
  const n=g.nodes.find(i=>i.id===id);if(n)dataEvidence[key+'.'+id]={...n,source:g.sources.find(i=>i.id===n.sourceId)};
 }
}
const rows=[];
for(const [set,tests] of Object.entries({prior:suite.prior,new:suite.new})){
 for(const [id,archive,q,target] of tests){
  const r=cases[archive].search(q), groups=target?suite.groups[target]:[], issue=[];
  if(!target){if(r.status!=='no_evidence'||r.evidence.length||r.claims.length)issue.push('related evidence accepted for absent detail');}
  else {
   if(r.status!=='supported')issue.push('no supported answer for documented detail');
   for(const [eid,patterns,url] of groups){
    const ev=r.evidence.find(e=>e.id===eid);
    if(!ev||!ev.sourceUrl?.includes(url)||!ev.loc)issue.push('missing expected citation '+eid);
    for(const pat of patterns){
     const re=new RegExp(pat,'iu');
     if(!re.test(r.answer))issue.push('visible answer omits '+pat);
     if(ev&&!re.test((ev.title||ev.label||'')+' '+(ev.text||'')+' '+(ev.loc||'')))issue.push('citation omits '+pat);
    }
   }
  }
  rows.push({id,set,archive,q,target,status:r.status,pass:!issue.length,issue,answer:r.answer,evidence:r.evidence.map(({id,title,label,text,sourceUrl,loc})=>({id,title,label,text,sourceUrl,loc})),trace:r.trace?.map(({stage,rows})=>({stage,rows}))});
 }
}
for(const m of Object.values(cases))m.close();
const after=await hashInputs(names);if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Engine files changed mid-run; choose a new variant and retry');
const out={observedUtc:new Date().toISOString(),variant,gitHead:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),engineGitCommit:process.argv[4] || null,node:process.version,wasmSha256:sha(wasmBytes),engineHashes:before,archives:archiveHashes,suiteSha256:sha(qBytes),dataEvidence,rows};
await mkdir(own,{recursive:true});await writeFile(join(own,variant+'.json'),JSON.stringify(out,null,2)+'\n');
for (const row of rows) console.log(row.id,row.pass?'OK':'FAIL',row.status,row.evidence.map(e=>e.id).join('+'),row.issue.join(' / '));
