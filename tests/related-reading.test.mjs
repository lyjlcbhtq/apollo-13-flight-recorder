import assert from 'node:assert/strict';
import test, {after} from 'node:test';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {openFixture} from './open-fixture.mjs';
import {openMission} from '../engine/mission.js';
import {findRelatedReading} from '../engine/related-reading.js';
import {relatedReadingHtml} from '../src/source-passages.js';
import {describeReceipt,fingerprint} from '../src/receipt.js';
import {replayReceipt} from '../src/replay.js';

const fixture=new URL('./fixtures/fictional-conservation.json',import.meta.url);
const cases=JSON.parse(await readFile(new URL('./fixtures/related-reading-cases.json',import.meta.url))).cases;
const data=JSON.parse(await readFile(fixture));
const library=await openFixture(fixture);
after(()=>library.close());

test('a novice can read the cited stored passage after one question in an unfamiliar archive',()=>{
  for (const row of cases.filter(row=>row.expected)) {
    const answer=library.search(row.question);
    assert.equal(answer.status,'no_evidence');
    const shown=library.relatedPassages(row.question);
    assert.ok(shown.length<=2);
    const match=shown.find(record=>record.id===row.expected);
    const original=data.events.find(record=>record.id===row.expected);
    const source=data.sources.find(record=>record.id===original.sourceId);
    assert.equal(match.text,original.summary);
    assert.equal(match.sourceUrl,source.url+(original.sourceFragment||''));
    assert.equal(match.loc,original.loc);
    const html=relatedReadingHtml(answer,library);
    assert.ok(html.includes(match.loc));assert.ok(html.includes(match.sourceUrl));
    assert.match(html,/For context only/);
    assert.deepEqual(answer.evidence,[]);assert.deepEqual(answer.claims,[]);
  }
});

test('off-topic questions and questions sharing only an incidental word show no contextual references',()=>{
  for (const row of cases.filter(row=>!row.expected)) {
    assert.deepEqual(library.relatedPassages(row.question),[]);
    assert.equal(relatedReadingHtml(library.search(row.question),library),'');
  }
  assert.deepEqual(library.relatedPassages('What do the records say?'),[]);
  assert.deepEqual(library.relatedPassages('x'.repeat(1600)),[]);
});

test('documented answers bypass the optional lookup and a failed read leaves the refusal available',()=>{
  let calls=0;
  const broken={relatedPassages(){calls++;throw Error('Read failed');}};
  assert.equal(relatedReadingHtml({status:'supported'},broken),'');assert.equal(calls,0);
  assert.equal(relatedReadingHtml({status:'no_evidence',question:'sample'},broken),'');assert.equal(calls,1);
});

test('an excluded citation cannot be surfaced through a separate reading suggestion',()=>{
  const q=cases[0].question;
  assert.ok(library.relatedPassages(q).some(p=>p.id==='hinge'));
  assert.ok(library.relatedPassages(q,['hinge.documented_by.bench']).every(p=>p.id!=='hinge'));
});

test('the shortlist is capped, literal wording gates aliases, source links are safe and markup is escaped',()=>{
  const question='Blue sample';
  const hits=Array.from({length:8},(_,i)=>({id:'item'+i,score:8-i}));
  const rows=hits.map((h,i)=>({...h,label:i===6?'Alias only':'Blue sample',text:i===6?'Unrelated content.':'<test> used a blue sample.',sourceTitle:'Journal',sourceUrl:i===0?'javascript:alert(1)':'https://example.org/source',loc:i===1?'':'Page 8'}));
  function read(statement){return {rows:statement.includes('FULLTEXT')?hits:rows};}
  const offered=findRelatedReading(read,question);
  assert.deepEqual(offered.map(r=>r.id),['item2','item3']);
  const html=relatedReadingHtml({status:'no_evidence',question},{relatedPassages:()=>offered});
  assert.match(html,/&lt;test&gt;/);assert.doesNotMatch(html,/<test>|javascript:/);
});

test('imported native file preserves its rejection, receipt, replay and bytes across a contextual lookup',async t=>{
  if(!process.env.RELATE_BIN){t.skip('Set RELATE_BIN for native fixture creation.');return;}
  const dir=await mkdtemp(join(tmpdir(),'reader-fixture-'));
  let mission,second;
  try {
    const path=join(dir,'custom.rl');
    execFileSync(process.execPath,[fileURLToPath(new URL('../engine/build.mjs',import.meta.url)),'--input',fileURLToPath(fixture),'--output',path,'--relate',process.env.RELATE_BIN]);
    const bytes=await readFile(path),question=cases[0].question;
    mission=await openMission(new File([bytes],'classroom-case.rl'));
    const result=mission.search(question);
    const args={sha256:await fingerprint(bytes),graph:mission.graph(),result,question};
    const before=describeReceipt(args);
    assert.match(relatedReadingHtml(result,mission),/bench.pdf#page=3/);
    assert.deepEqual(before,describeReceipt(args));assert.deepEqual(before.records,[]);assert.deepEqual(before.paths,[]);
    const replay=await replayReceipt(new File([JSON.stringify(before)],'brief.json'),mission);
    assert.equal(replay.result.status,'no_evidence');assert.deepEqual(replay.result.evidence,[]);
    assert.deepEqual(Buffer.from(mission.exportBytes()),bytes);
    second=await openMission(await readFile(new URL('../public/data/webb-mirrors.rl',import.meta.url)));
    assert.deepEqual(second.relatedPassages(question),[]);
  } finally {mission?.close();second?.close();await rm(dir,{recursive:true,force:true});}
});
