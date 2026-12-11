import assert from 'node:assert/strict';
import {test,after} from 'node:test';
import {readFile} from 'node:fs/promises';
import {openFixture} from './open-fixture.mjs';
import {openMission} from '../engine/mission.js';
const shop=await openFixture(new URL('./fixtures/parts-and-alerts.json',import.meta.url));
const webb=await openMission(await readFile(new URL('../public/data/webb-mirrors.rl',import.meta.url)));
const apollo=await openMission(await readFile(new URL('../public/data/apollo13.rl',import.meta.url)));
after(()=>{shop.close();webb.close();apollo.close();});
function supports(m,q,id,...patterns){
  const r=m.search(q);assert.equal(r.status,'supported',q+'\n'+r.answer);
  for(const p of patterns)assert.match(r.answer,p);
  assert.ok(r.evidence.some(e=>e.id===id&&e.loc&&e.sourceUrl));
}
function absent(m,q,options){
  const r=m.search(q,options);assert.equal(r.status,'no_evidence',q+'\n'+r.answer);
  assert.deepEqual(r.evidence,[]);assert.deepEqual(r.claims,[]);
}
test('material or composition must be asserted for the requested component',()=>{
  supports(shop,'What material was the yellow tripod made from?','tripod',/anodized aluminium/i);
  supports(shop,'What was the survey panel made out of?','panel',/birch plywood/i);
  supports(shop,'What material was the beacon housing made of?','panel',/Vespel SP-1/i);
  supports(shop,'What was the bracket on the yellow tripod made of?','tripod',/stainless steel/i);
  supports(shop,'What material was the base of the amber stand made from?','stem',/nickel alloy/i);
  absent(shop,'What material was the orange tripod made from?');
  absent(shop,'What was the amber stand made of?');
  absent(shop,'What material was the sample box made from?');
  absent(shop,'What material was the yellow tripod made from?',{excludeEdgeIds:['tripod.documented_by.shop']});
  absent(webb,'What material was the secondary mirror tripod constructed from?');
  absent(webb,'What material was the Webb secondary mirror tripod made from?');
  absent(webb,"What was Webb's secondary mirror tripod made out of?");
  absent(webb,'What is the material composition of the secondary mirror tripod?');
  absent(webb,'Was the secondary mirror tripod made from aluminium?');
  supports(shop,'Was the yellow tripod made from aluminum?','tripod',/anodized aluminium/i);
  absent(shop,'Was the yellow tripod made from titanium?');
  absent(shop,'Which metal was the survey panel made of?');
  absent(shop,'What material was the meter casing built from?');
  absent(shop,'What material was the blue awning made of?');
});
test('an alarm and the simultaneous signal observation require one attributable sequence',()=>{
  supports(apollo,'Which main bus registered the voltage alarm, and what happened to spacecraft telemetry at the same time?',
    'tank-rupture',/main bus B/i,/stopped sending telemetry/i);
  const incident='At the instant oxygen tank 2 lost pressure, which electrical bus set off an alarm, and what briefly happened to the telemetry?';
  supports(apollo,incident,'tank-rupture',/main bus B/i,/stopped sending telemetry/i);
  const proof=apollo.search(incident);
  assert.deepEqual(proof.claims.map(c=>c.evidenceIds),[['tank-rupture'],['tank-rupture']]);
  assert.deepEqual(proof.evidence.map(r=>r.id),['tank-rupture']);
  assert.ok(proof.evidence[0].sourceUrl.startsWith('https://www.nasa.gov/history/detailed-chronology-of-events-surrounding-the-apollo-13-accident/'));
  assert.match(proof.evidence[0].loc,/055:54:53/);
  absent(apollo,incident,{excludeEdgeIds:['tank-rupture.documented_by.chronology']});
  absent(apollo,incident.replace('lost pressure','lost voltage'));
  supports(shop,'Which service channel registered the temperature alarm, and what happened to pressure samples at the same moment?',
    'cold',/service channel H/i,/stopped sending pressure samples/i);
  absent(shop,'Which service channel registered the temperature alarm, and what happened to humidity samples at the same moment?');
  absent(shop,'Which service channel registered the smoke alarm, and what happened to pressure samples at the same moment?');
  absent(shop,'Which service channel registered the temperature alarm, and what pressure signal resumed at the same moment?');
  supports(shop,'Which bus registered the radiation warning and what happened to wind readings at the same instant?',
    'wind',/warning sounded on Bus D/i,/stopped sending wind readings/i);
  absent(shop,'Did Bus C register the radiation warning and what happened to wind readings at the same instant?');
  absent(shop,'Which service channel registered the temperature alarm, and what happened to pressure samples at the same moment?',{excludeEdgeIds:['cold.documented_by.shop']});
  absent(webb,'Which main bus registered the voltage alarm, and what happened to spacecraft telemetry at the same time?');
});
