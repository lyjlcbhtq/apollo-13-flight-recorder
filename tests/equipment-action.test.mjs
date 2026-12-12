import assert from 'node:assert/strict';
import test,{after} from 'node:test';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {openFixture} from './open-fixture.mjs';
import {openMission} from '../engine/mission.js';
import {describeReceipt,fingerprint} from '../src/receipt.js';
import {replayReceipt} from '../src/replay.js';

const directory=await mkdtemp(join(tmpdir(),'windmill-action-'));
const input=join(directory,'windmill.json');
const source={id:'log',title:'Fictional windmill notebook',url:'https://example.org/windmill'};
const system=(id,label,summary)=>({id,label,summary,kind:'system',sourceId:'log',loc:'Fictional inventory'});
const event=(id,summary)=>({id,label:'Workshop note '+id,summary,sourceId:'log',loc:'Log paragraph '+id});
const entries=[
  event('measurement','The lapis meter measured shaft pressure in the east chamber.'),
  event('other-meter','A mechanic measured motor speed beside the lapis meter.'),
  event('other-observation','The lapis meter did not measure shaft torque in the east chamber.'),
  event('unlinked','The lapis meter measured ice density in the cellar.'),
  event('latch-note','The winding latch released a bronze pin to stop the spindle.'),
  event('driver','The hand crank powered the spare quartz lamp.'),
  event('retract','The felt sensor did not detect dust.'),
];
await writeFile(input,JSON.stringify({sources:[source],events:entries,
  entities:[system('meter','Lapis meter','The lapis meter was registered in the cellar.'),
    system('latch','Winding latch','The winding latch was stored in the depot.'),
    system('crank','Hand crank','The hand crank was greased on Monday.'),
    system('case','Stone case','The stone case measured five inches wide.'),
    system('port','Power port','The power port powered down at noon.'),
    system('housing','Rotor','The rotor powered the main pump housing.'),
    system('sensor','Felt sensor','The felt sensor detected dust.'),
    system('tongs','Field tongs','The field tongs could detect stray metal.'),
    system('clock','Yarn clock','The yarn clock measured humidity. The note was withdrawn.'),
    system('arm','Copper arm','The copper arm connected the cable beside the spare radio.'),
    system('leaf','Locking leaf','The locking leaf opened the gate for a worker to stop the spindle.')],
  entityLinks:[['measurement','INVOLVES','meter'],['other-meter','INVOLVES','meter'],['other-observation','INVOLVES','meter'],['latch-note','INVOLVES','latch'],
    ['driver','INVOLVES','crank'],['retract','INVOLVES','sensor']],
  evidenceLinks:[]}));
const db=await openFixture(pathToFileURL(input));
after(async()=>{db.close();await rm(directory,{recursive:true,force:true});});
const no=(question,edges=[])=>{
  const r=db.search(question,{excludeEdgeIds:edges});
  assert.equal(r.status,'no_evidence',question+' '+r.answer);assert.deepEqual(r.claims,[]);assert.deepEqual(r.evidence,[]);
};
const yes=(question,id,expected)=>{
  const r=db.search(question);assert.equal(r.status,'supported',question+' '+r.answer);
  assert.equal(r.evidence[0].id,id);assert.equal(r.claims.length,1);
  assert.match(r.claims[0].text,expected);assert.ok(r.evidence[0].text.includes(r.claims[0].text));
  return r;
};
test('a measurement has a matched subject, predicate and qualified object in one cited statement',()=>{
  const q='What did the lapis meter measure in the east chamber?';
  const r=yes(q,'measurement',/shaft pressure/);
  assert.deepEqual(r.paths,[{nodes:['measurement','meter'],edges:['measurement.involves.meter']}]);
  no('What did the lapis meter measure in the cellar?');
  no('What did the lapis meter detect in the east chamber?');
  no('What did the lapis meter not measure?');no("What didn't the lapis meter measure?");
  no(q,['measurement.involves.meter']);no(q,['measurement.documented_by.log']);no(q,['meter.documented_by.log']);
});
test('object category, grammatical subject, polarity and mechanism are checked',()=>{
  yes('Which quartz lamp did the hand crank power?','driver',/spare quartz lamp/);
  no('Which inlet did the hand crank power?');
  yes('What did the winding latch do to stop the spindle?','latch-note',/released a bronze pin/);
  no('What did the winding latch do to stop the conveyor?');
  no('What did the locking leaf do to stop the spindle?');
  no('What did the stone case measure?');no('What did the power port power?');
  no('Which pump did the rotor power?');no('Which radio did the copper arm connect?');
  no('What did the felt sensor detect?');no('What did the field tongs detect?');no('What did the yarn clock measure?');
});
test('a native archive replays a documented action and an excluded-path refusal',async t=>{
  if(!process.env.RELATE_BIN){t.skip('Native CLI is required for receipt replay.');return;}
  const path=join(directory,'windmill.rl');
  execFileSync(process.execPath,[fileURLToPath(new URL('../engine/build.mjs',import.meta.url)),
    '--input',input,'--output',path,'--relate',process.env.RELATE_BIN],{windowsHide:true});
  const bytes=await readFile(path),m=await openMission(bytes),q='What did the lapis meter measure in the east chamber?';
  try {
    for(const excludedEdgeIds of [[],['measurement.involves.meter']]){
      const r=m.search(q,{excludeEdgeIds:excludedEdgeIds});
      assert.equal(r.status,excludedEdgeIds.length?'no_evidence':'supported');
      const receipt=describeReceipt({sha256:await fingerprint(bytes),graph:m.graph(),result:r,question:q,excludedEdgeIds});
      const replay=await replayReceipt(new Blob([JSON.stringify(receipt)]),m);
      assert.equal(replay.result.status,r.status);
      assert.deepEqual(replay.result.claims,r.claims);assert.deepEqual(replay.result.paths,r.paths);
    }
  }finally {m.close();}
});

