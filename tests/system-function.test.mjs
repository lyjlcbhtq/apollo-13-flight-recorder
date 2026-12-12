import assert from 'node:assert/strict';
import test, {after} from 'node:test';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {openFixture} from './open-fixture.mjs';
import {openMission} from '../engine/mission.js';
import {describeReceipt,fingerprint} from '../src/receipt.js';
import {replayReceipt} from '../src/replay.js';

const folder = await mkdtemp(join(tmpdir(), 'archive-purpose-'));
const fixturePath = join(folder, 'fictional.json');
const source = {id:'manual', title:'Fictional papermill notebook', url:'https://example.org/manual'};
const system = (id,label,summary) => ({id,label,summary,kind:'system',sourceId:source.id});
const event = (id,summary) => ({id,label:'Notebook entry ' + id,summary,sourceId:source.id,loc:'Page ' + id});
await writeFile(fixturePath, JSON.stringify({
  sources:[source],
  entities:[
    system('sieve','Reed sieves','The reed sieves used water to separate the fibers.'),
    system('wheel','Amber wheel','A copper shaft used steam to move the vane.'),
    system('wheel-b','Violet wheel','The violet wheel was never designed to flatten paper.'),
    system('drum','Cork drums','Workshop equipment.'),
    system('bell','Bronze bell','The bronze bell was designed to signal the night shift.'),
    system('loom','Ink loom','The ink loom may use charcoal to shade paper.'),
    system('pump','Pulp pump','Workshop equipment.'),
    system('valve','Mica valve','Workshop equipment.'),
    system('roller','Felt roller','The felt roller used steam to smooth cloth.'),
    system('gauge','Pressure gauge','The pressure gauge was designed to indicate vessel pressure.'),
    system('heater','Heater','Heater is designed to warm water to 2.5 degrees. A technician reads the gauge.'),
    system('controller','Controller','Controller uses power to make workers inspect valves.'),
    system('circ','Pump','Pump is designed to circulate water. Pump is not designed to compress air.'),
    system('mixer','Mixer','Mixer uses water and salt to produce brine.'),
    system('rotor','Rotor','Rotor is designed to rotate.'),
    system('press','Press','Press is designed to flatten clay. Press is not designed to flatten the clay.'),
    system('kiln','Kiln','Kiln uses gas to warm clay. Kiln does not use steam to warm clay.'),
    system('kettle','Kettle','Kettle uses water to make brine.'),
    system('feeder','Feeder','Feeder uses water or oil and salt to dissolve the powder.'),
    system('dryer','Dryer','Dryer uses steam to soften paper. Dryer does not use either water or steam to soften paper.'),
    system('flywheel','Flywheel','Flywheel is designed to rotate?'),
    system('bath','Bath','Bath is designed to warm water from -0.5 to 12.75 degrees.'),
    system('dial','Dial','Dial is designed to require workers to inspect valves.'),
  ],
  events:[
    event('drums','Steam flow to cork drums 2 and 7 fell to zero. The drums depended on this supply to soften the pulp.'),
    event('unrelated','A varnish supply reached the cork drums. The bell used this supply to mark the shift.'),
    event('pump-a','The pulp pump used steam to lift dye.'),
    event('pump-b','The pulp pump used steam to clean wool.'),
    event('valve-note','The mica valve used steam to stretch wire.'),
    event('retraction','The felt roller did not use steam to smooth cloth.'),
    event('ambiguous','Ink flow to cork drums stopped after the spare drums failed. The drums depended on this supply to stain paper.'),
  ],
  evidenceLinks:[],
  entityLinks:[['drums','AFFECTED','drum'],['unrelated','AFFECTED','drum'],
    ['pump-a','AFFECTED','pump'],['pump-b','AFFECTED','pump'],['retraction','AFFECTED','roller'],
    ['ambiguous','AFFECTED','drum']],
}));
const local = await openFixture(pathToFileURL(fixturePath));
const apollo = await openMission(await readFile(new URL('../public/data/apollo13.rl',import.meta.url)));
after(async () => { local.close(); apollo.close(); await rm(folder,{recursive:true,force:true}); });

const no = (db, q, excludes=[]) => {
  const result=db.search(q,{excludeEdgeIds:excludes});
  assert.equal(result.status,'no_evidence',q+' '+result.answer);
  assert.deepEqual(result.evidence,[]);
  assert.deepEqual(result.claims,[]);
};
const yes = (db,q,id,expected) => {
  const result=db.search(q);
  assert.equal(result.status,'supported',q+' '+result.answer);
  assert.equal(result.evidence[0].id,id,q);
  assert.match(result.answer,expected);
  assert.equal(result.claims.length,1);
  assert.ok(result.evidence[0].text.includes(result.claims[0].text));
  return result;
};

test('a named system can answer from its own positive, attributed function',()=>{
  yes(local,'What were the reed sieves used for?','sieve',/separate the fibers/);
  yes(local,'What did the reed sieves use water to do?','sieve',/separate the fibers/);
  yes(local,'What is the purpose of the bronze bell?','bell',/signal the night shift/);
  no(local,'What did the reed sieves use fibers to do?');
  no(local,'What was the function of the amber wheel?');
  no(local,'What was the function of the violet wheel?');
  no(local,'What did the ink loom use charcoal to do?');
  no(local,'What did the reed sieves use water at 40 degrees to do?');
  no(local,'What were the reed sieves used for at 40 degrees?');
  no(local,'What purpose did the felt roller serve?');
  const restored = local.search('What purpose did the felt roller serve?', {excludeEdgeIds:['retraction.documented_by.manual']});
  assert.equal(restored.status,'supported');
  assert.deepEqual(restored.evidence.map(e=>e.id),['roller']);
  yes(local,'What was the pressure gauge used for?','gauge',/indicate vessel pressure/);
  yes(local,'What does the bronze bell do?','bell',/signal the night shift/);
  yes(local,'What did the reed sieves do with water?','sieve',/separate the fibers/);
  no(local,'What was the function of the bronze bell?', ['bell.documented_by.manual']);
});

test('an equipment purpose preserves decimal values and sentence boundaries',()=>{
  const result=yes(local,'What does Heater do?','heater',/2\.5 degrees\./);
  assert.equal(result.claims[0].text,'Heater is designed to warm water to 2.5 degrees.');
  assert.equal(yes(local,'What does Bath do?','bath',/-0\.5 to 12\.75/).claims[0].text,
    'Bath is designed to warm water from -0.5 to 12.75 degrees.');
  no(local,'What does Heater do?',['heater.documented_by.manual']);
});

test('delegating work does not establish an equipment action',()=>{
  no(local,'What does Controller do with power?');
  no(local,'What does Dial do?');
  yes(local,'What does Kettle do with water?','kettle',/make brine\./);
});

test('a different contraindicated action does not retract a documented function',()=>{
  yes(local,'What does Pump do?','circ',/designed to circulate water\./);
  no(local,'What does Press do?');
  yes(local,'What does Kiln do?','kiln',/uses gas to warm clay\./);
  no(local,'What does Dryer do with steam?');
});

test('a requested conjunction requires every named input, independently of order',()=>{
  yes(local,'What does Mixer use water and salt to do?','mixer',/produce brine\./);
  yes(local,'What does Mixer use salt and water to do?','mixer',/produce brine\./);
  yes(local,'What does Mixer use salt to do?','mixer',/produce brine\./);
  no(local,'What does Mixer use water and sand to do?');
  no(local,'What does Feeder use salt to do?');
});

test('a single completed action verb supplies a documented purpose',()=>{
  yes(local,'What does Rotor do?','rotor',/designed to rotate\./);
  no(local,'What does Flywheel do?');
});

test('an event needs a live equipment link, joined input and output, and a unique source claim',()=>{
  const q='What did the cork drums use steam to do?';
  const result=yes(local,q,'drums',/soften the pulp/);
  assert.deepEqual(result.paths,[{nodes:['drums','drum'],edges:['drums.affected.drum']}]);
  assert.equal(result.ablationEdgeId,'drums.affected.drum');
  assert.ok(result.trace.some(t=>t.cypher.includes('role') && t.params?.systemId==='drum'));
  no(local,q,['drums.affected.drum']);
  no(local,q,['drums.documented_by.manual']);
  no(local,q,['drum.documented_by.manual']);
  no(local,'What did the cork drums use varnish to do?');
  no(local,'What did the cork drums use ink to do?');
  no(local,'What did the pulp pump use steam to do?');
  no(local,'What did the mica valve use steam to do?');
  no(local,'What was the purpose of the unlisted axle?');
});

test('the unchanged shipped Relate file supports both the receipt and the excluded-edge replay',async()=>{
  const q='What did the fuel cells use oxygen to do?';
  const result=yes(apollo,q,'fuel-flow',/generate electricity/);
  assert.deepEqual(result.paths,[{nodes:['fuel-flow','fuel-cells'],edges:['fuel-flow.affected.fuel-cells']}]);
  no(apollo,q,['fuel-flow.affected.fuel-cells']);
  no(apollo,'What did the fuel cells use helium to do?');
  const sha256=await fingerprint(apollo.exportBytes());
  for (const excludedEdgeIds of [[],['fuel-flow.affected.fuel-cells']]) {
    const current=apollo.search(q,{excludeEdgeIds:excludedEdgeIds});
    const receipt=describeReceipt({sha256,graph:apollo.graph(),result:current,question:q,excludedEdgeIds});
    const replay=await replayReceipt(new Blob([JSON.stringify(receipt)]),apollo);
    assert.deepEqual(replay.result.claims,current.claims);
    assert.deepEqual(replay.result.paths,current.paths);
  }
});
