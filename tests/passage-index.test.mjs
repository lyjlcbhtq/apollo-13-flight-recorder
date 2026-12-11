import assert from 'node:assert/strict';
import { after, afterEach, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { openFixture } from './open-fixture.mjs';
import { openMission } from '../engine/mission.js';

const port = await openFixture(new URL('./fixtures/port-equipment.json', import.meta.url));
const apollo = await openMission(await readFile(new URL('../public/data/apollo13.rl', import.meta.url)));
const webb = await openMission(await readFile(new URL('../public/data/webb-mirrors.rl', import.meta.url)));
after(() => { port.close(); apollo.close(); webb.close(); });
let checks=[];
function record(q,kind,check) {
  try { check(); checks.push({q,kind,ok:true}); }
  catch (error) { checks.push({q,kind,ok:false,error:error.message}); }
}
afterEach(t=>{
  const bad=checks.filter(c=>!c.ok);
  for (const k of ['supported','absent']) {
    const rows=checks.filter(c=>c.kind===k);
    t.diagnostic(k+' predicates '+rows.filter(c=>c.ok).length+'/'+rows.length);
  }
  checks=[];
  assert.deepEqual(bad.map(c=>c.q+' | '+c.error),[]);
});
const pos = (session,q,expect,opts={}) => {
  return record(q,'supported',()=>{
  const r = session.search(q,opts);
  assert.equal(r.status,'supported',q+'\n'+r.answer);
  for (const [id,patt] of expect) {
    assert.match(r.answer,patt);
    assert.ok(r.evidence.some(e=>e.id===id && e.loc && e.sourceUrl),q+' source '+id);
  }
  });
};
const neg = (s,q,opts={}) => {
  return record(q,'absent',()=>{
  const r = s.search(q,opts); assert.equal(r.status,'no_evidence',q+'\n'+r.answer);
  assert.deepEqual(r.evidence,[]); assert.deepEqual(r.claims,[]);
  });
};
test('resource and switch actions are resolved separately across two real evidence records',()=>{
  const q='Which two fuel cells were starved of oxygen, and which other cell did the crew switch off?';
  pos(apollo,q,[['fuel-flow',/cells 1 and 3/i],['final-cell',/shut down fuel cell 2/i]]);
  pos(apollo,'Which fuel cells received almost no oxygen and which one was shut down?',[
    ['fuel-flow',/cells 1 and 3/i],['final-cell',/shut down fuel cell 2/i]]);
  neg(apollo,q,{excludeEdgeIds:['fuel-flow.documented_by.chronology']});
  neg(apollo,'Which two fuel cells were starved of nitrogen, and which other cell did the crew switch off?');
  neg(apollo,'Which three fuel cells were starved of oxygen?');
  neg(apollo,'Which fuel cells received absolutely zero oxygen?');
  neg(webb,q);
});
test('an unfamiliar archive binds resources and identifiers without confusing a second sentence',()=>{
  const q='Which two main pumps were starved of coolant, and which other pump did the crew shut down?';
  pos(port,q,[['feed',/pumps 4 and 7/i],['off',/switched off main pump 6/i]]);
  pos(port,'Which main pumps received almost no coolant?', [['feed',/pumps 4 and 7/i]]);
  pos(port,'Which main pumps received almost no coolnat?', [['feed',/pumps 4 and 7/i]]); // One unique transposition.
  neg(port,'Which two main pumps were starved of steam?');
  neg(port,'Which pumps lost their supply of liquid helium?');
  neg(port,'Which pump did the inspector shut down?');
  neg(port,'Which pump received precisely 4 litres of coolant per minute?');
  neg(port,q,{excludeEdgeIds:['off.documented_by.port']});
  neg(port,'Which blower was starved of water and which other blower did the team shut down?');
  neg(port,'Which blower received absolutely zero air?');
});
test('other object actions retain explicit qualifiers in two archives',()=>{
  pos(port,'Which fan did the engineer power back up?', [['vent',/reactivated the exhaust fan/i]]);
  pos(webb,'Which component latched on January 8, 2022?', [['wing',/starboard primary mirror wing/i]]);
  neg(webb,'Which component latched on January 5, 2022?');
  neg(webb,'Which wing did the crew latch on January 8, 2022?');
  neg(port,'Which gate was secured on April 4, 2021?');
  neg(port,'Which gate was secured on April 20, 2021?');
  pos(port,'Which gate was secured on April 14, 2021?', [['gate',/east gate/i]]);
});
test('a repeated time question retains each event and checks a named project against the record',()=>{
  const q='When did Webb deploy its secondary mirror and when did the starboard primary mirror wing latch?';
  pos(webb,q,[['secondary',/January 5, 2022/],['wing',/January 8, 2022/]]);
  neg(apollo,q);
  neg(webb,'When did Mariner deploy its secondary mirror and when did the starboard primary mirror wing latch?');
  neg(webb,'When did Webb deploy its missing solar panel and when did the starboard primary mirror wing latch?');
  neg(webb,q,{excludeEdgeIds:['secondary.preceded.wing']});
  neg(webb,q,{excludeEdgeIds:['wing.documented_by.s-wing']});
});
test('two independent equipment questions require both complete source-backed claims',()=>{
  const base='Which two fuel cells were nearly out of oxygen and which other cell did the crew shut down?';
  const accepted=[['fuel-flow',/Oxygen flow to fuel cells 1 and 3 fell nearly to zero/i],['final-cell',/shut down fuel cell 2/i]];
  const local=[['feed',/Coolant flow to the main pumps 4 and 7 dropped almost to zero/i],['off',/switched off main pump 6/i]];
  pos(apollo,base,accepted);
  pos(apollo,'Which two fuel cells almost ran out of oxygen? Which other one did the crew switch off?',accepted);
  pos(port,'Which two main pumps were running low on coolant, and then which other one did the crew shut down?',local);
  neg(apollo,base,{excludeEdgeIds:['fuel-flow.documented_by.chronology']});
  neg(apollo,base,{excludeEdgeIds:['final-cell.documented_by.timeline']});
  neg(apollo,'Which two fuel cells were completely out of oxygen and which other cell did the crew shut down?');
  neg(apollo,'Which two fuel cells were nearly out of helium and which other cell did the crew shut down?');
  neg(port,'Which pump had the prettiest paint job and which other pump did the crew shut down?');
  neg(port,'Which pump did the crew shut down and which other pump had the prettiest paint job?');
  neg(port,'Which two main pumps held almost no coolant in storage and which other pump did the crew shut down?');
  neg(port,'Which blower was low on water? Which other one did the team shut down?');
  const same=port.search('Which two valves were nearly out of brine, and then which other valve did the crew shut down?');
  assert.equal(same.status,'supported');
  assert.deepEqual(same.evidence.map(e=>e.id),['valves']);
  assert.equal(same.claims.length,2);
  assert.match(same.answer,/valves 4 and 8[^[]*\[1\].*valve 9[^[]*\[1\]/i);
});
test('relative time and physical separation require the same two endpoints, units and direction',()=>{
  const p=[['cm-restart',/two and a half hours before atmospheric entry/i]];
  pos(apollo,'How far ahead of atmospheric entry did Odyssey come back to full power?',p);
  pos(apollo,'How long before entering the atmosphere was Odyssey back at full power?',p);
  neg(apollo,'How far ahead of splashdown did Odyssey come back to full power?');
  neg(apollo,'How far after atmospheric entry did Odyssey come back to full power?');
  neg(webb,'How far ahead of atmospheric entry did Odyssey come back to full power?');
  const t=[['shift',/two and a half hours before the pier inspection began/i]];
  pos(port,'How far ahead of the pier inspection did the sample cart arrive?',t);
  pos(port,'How long after the sample cart arrived did the pier inspection begin?',t);
  neg(port,'How many metres before the pier inspection did the sample cart arrive?');
  neg(port,'How far before the pier inspection did the van arrive?');
  neg(port,'How long before the pier inspection did the sample cart arrive?',{excludeEdgeIds:['shift.documented_by.port']});
  pos(port,'How far ahead of the convoy was the pilot truck?', [['road',/three miles ahead of the convoy/i]]);
  neg(port,'How many hours ahead of the convoy was the pilot truck?');
  neg(port,'How far ahead of the convoy was the radio truck?');
  neg(port,'How long before the bell rang did the ferry arrive?');
  pos(port,'How long before the bell rang did the launch arrive?', [['ship',/ten minutes before the bell rang/i]]);
});
test('a connected narrative must visibly cover the reason and mechanism under the right citations',()=>{
  const q='Why did the dock team keep the beacon active, and what pushed the green and orange trays apart?';
  pos(port,q,[['safety',/protect the ferry/i],['safety',/compressed spring/i]]);
  neg(port,'Why did the dock team keep the radio active, and what pushed the green and orange trays apart?');
  neg(port,'Why did the dock team keep the beacon active, and what pushed the purple and orange trays apart?');
  pos(apollo,'Why did the crew hold on to Aquarius until shortly before reentry, and what actually pushed the two craft apart?',
    [['lunar-jettison',/conserve Odyssey’s electrical supply/i],['lunar-jettison',/Pressure in the tunnel separated the vehicles/i]]);
});
