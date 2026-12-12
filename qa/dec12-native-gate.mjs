// Exercise the release engine and independently check its receipts with native Python.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import init from '@relate/relate-wasm';
import {openMission} from '../engine/mission.js';
import {describeReceipt, fingerprint} from '../src/receipt.js';
import {replayReceipt} from '../src/replay.js';

const directory = await mkdtemp(join(tmpdir(),'relate-release-receipts-'));
const native = process.env.RELATE_BIN;
const python = process.env.RELATE_PYTHON;
assert.ok(native && python,'Set RELATE_BIN and RELATE_PYTHON to the native executable and project interpreter.');
const sample = join(directory,'bench.rl');
const manual = join(directory,'bench.json');
const system = (id,label,summary) => ({id,label,summary,kind:'system',sourceId:'manual'});
await writeFile(manual,JSON.stringify({
  sources:[{id:'manual',title:'Fictional calibration manual',url:'https://example.org/calibration'}],
  entities:[
    system('gauge','Copper gauge','The copper gauge is listed in the inventory.'),
    system('heater','Heater','Heater is designed to warm water to 2.5 degrees.'),
    system('controller','Controller','Controller uses power to make workers inspect valves.'),
    system('pump','Pump','Pump is designed to circulate water. Pump is not designed to compress air.'),
    system('mixer','Mixer','Mixer uses water and salt to produce brine.'),
    system('rotor','Rotor','Rotor is designed to rotate.'),
  ],
  events:[{id:'measured',label:'Tank reading',summary:'The copper gauge measured tank pressure in the west chamber.',sourceId:'manual',loc:'Sheet 1'}],
  entityLinks:[['measured','INVOLVES','gauge']],
}));
execFileSync(process.execPath,['engine/build.mjs','--input',manual,'--output',sample,'--relate',native],{windowsHide:true});
await init({module_or_path:await readFile(new URL(import.meta.resolve('@relate/relate-wasm/relate_bg.wasm')))});

const fuel = 'What did the fuel cells use oxygen to do?';
const measure = 'What did the copper gauge measure in the west chamber?';
const cases = [
  ['apollo-oxygen','apollo',fuel,'fuel-flow',/generate electricity/],
  ['apollo-withheld','apollo',fuel,null,null,['fuel-flow.affected.fuel-cells']],
  ['apollo-helium','apollo','What did the fuel cells use helium to do?',null],
  ['webb-material','webb','What material was the Webb secondary mirror tripod made from?',null],
  ['decimal','bench','What does Heater do?','heater',/warm water to 2\.5 degrees\./],
  ['other-actor','bench','What does Controller do with power?',null],
  ['different-denial','bench','What does Pump do?','pump',/circulate water\./],
  ['both-inputs','bench','What does Mixer use water and salt to do?','mixer',/produce brine\./],
  ['unlisted-input','bench','What does Mixer use water and oil to do?',null],
  ['single-verb','bench','What does Rotor do?','rotor',/rotate\./],
  ['measurement','bench',measure,'measured',/tank pressure in the west chamber/],
  ['measurement-withheld','bench',measure,null,null,['measured.involves.gauge']],
  ['wrong-location','bench','What did the copper gauge measure in the east chamber?',null],
];
const stores = {apollo:resolve('public/data/apollo13.rl'),webb:resolve('public/data/webb-mirrors.rl'),bench:sample};
const rows = [];
for (const [name,store] of Object.entries(stores)) {
  const bytes = await readFile(store);
  const sha256 = await fingerprint(bytes);
  const archive = await openMission(bytes);
  try {
    for (const [id,which,question,witness,excerpt,excludedEdgeIds=[]] of cases) {
      if (which!==name) continue;
      const result = archive.search(question,{excludeEdgeIds:excludedEdgeIds});
      assert.equal(result.status,witness ? 'supported' : 'no_evidence',id);
      if (witness) {
        assert.equal(result.evidence[0].id,witness,id);
        assert.match(result.claims[0].text,excerpt,id);
      } else {
        assert.deepEqual(result.claims,[],id);
        assert.deepEqual(result.evidence,[],id);
        assert.deepEqual(result.paths,[],id);
      }
      const receipt = describeReceipt({sha256,graph:archive.graph(),result,question,excludedEdgeIds});
      const raw = JSON.stringify(receipt,null,2);
      const replay = await replayReceipt(new Blob([raw]),archive);
      assert.deepEqual(replay.result.claims,result.claims,id);
      assert.deepEqual(replay.result.paths,result.paths,id);
      const path = join(directory,id+'.json');
      await writeFile(path,raw+'\n');
      const checked = JSON.parse(execFileSync(python,['-B','scripts/verify_receipt.py',path,'--store',store],{encoding:'utf8',windowsHide:true}));
      assert.equal(checked.verified,true,id);
      assert.equal(checked.records,receipt.records.length,id);
      assert.equal(checked.paths,receipt.paths.length,id);
      assert.deepEqual(checked.withheld,[...excludedEdgeIds].sort(),id);
      rows.push({id,status:result.status,records:checked.records,paths:checked.paths,withheld:checked.withheld});
    }
    assert.equal(await fingerprint(await readFile(store)),sha256);
  } finally { archive.close(); }
}
assert.equal(rows.length,cases.length);
await writeFile(join(directory,'results.json'),JSON.stringify(rows,null,2)+'\n');
console.table(rows);
console.log('Evidence directory:',directory);
