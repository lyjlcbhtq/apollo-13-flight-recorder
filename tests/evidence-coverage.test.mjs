import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import init, { RelateDb } from '@relate/relate-wasm';
import { prepareCase } from '../engine/case-data.js';
import { words } from '../engine/features.js';
import { investigate } from '../engine/retrieval.js';
import { batches, indexes } from '../engine/schema.js';

await init({
  module_or_path: await readFile(new URL(import.meta.resolve('@relate/relate-wasm/relate_bg.wasm'))),
});
const survey = JSON.parse(await readFile(new URL('./fixtures/field-survey.json', import.meta.url)));
const { data, edges } = prepareCase(survey);
const engine = new RelateDb();
after(() => engine.free());
function execute(statement, params) {
  const result = JSON.parse(engine.execute(statement, params ? JSON.stringify(params) : null));
  if (result.error) throw Error(JSON.stringify(result.error));
  return result;
}
for (const { cypher, rows } of batches(data, edges)) execute(cypher, { rows });
for (const sql of indexes) execute(sql);
const graph = {
  nodes: data.filter((n) => n.kind !== 'source'),
  sources: survey.sources,
  edges: edges.map(({ from, type, to, props }) => ({ from, type, to, ...props })),
};
const vocabulary = new Set(survey.events.flatMap((e) => words([e.label, e.summary, e.aliases].join(' '))));
const search = (question, options) => investigate(execute, graph, vocabulary, question, options);

function supported(question, facts, records) {
  const result = search(question);
  assert.equal(result.status, 'supported', question + '\n' + result.answer);
  for (const fact of facts) assert.match(result.answer, fact, question);
  const used = [...result.answer.matchAll(/\[(\d+)\]/g)].map((m) => result.evidence[Number(m[1]) - 1]?.id);
  for (const id of records) assert.ok(used.includes(id), question + ' missing displayed citation for ' + id);
  assert.ok(result.evidence.every((row) => row.sourceUrl));
}
function abstained(question) {
  const result = search(question);
  assert.equal(result.status, 'no_evidence', question + '\n' + result.answer);
  assert.deepEqual(result.claims, []);
  assert.deepEqual(result.evidence, []);
}

test('several requested roles retain their assignments using this imported roster', () => {
  supported(
    'Who were the navigation pilot and survey pilot?',
    [/Rem Ido.{0,55}navigation pilot/i, /Sol Ren.{0,55}survey pilot/i],
    ['navigator', 'surveyor']
  );
  abstained('Who were the navigation pilot and relief pilot?');
});
test('actual origin and intended destination answer different requested locations', () => {
  supported(
    'Where did the team depart from, and what was its planned destination?',
    [/North Reach Station/, /Glass Basin/],
    ['departure']
  );
  supported('Where did the team actually arrive?', [/Tide Pool/], ['arrival']);
});
test('a matching action identifies its individual only when the source does', () => {
  supported('Who reported the hatch jam?', [/Nika Vale/], ['jam']);
  supported('Which individual photographed the calibration board?', [/Sol Ren/], ['calibration']);
  abstained('Which individual photographed the cracked housing?');
});
test('identified recovery equipment and numbered facilities can be answered when in the source', () => {
  supported('Which vessel collected the team?', [/Moorhen/], ['arrival']);
  supported('From which numbered platform did the team depart?', [/platform 17/i], ['departure']);
  abstained('Which aircraft collected the team?');
  abstained('What was the serial number of the cracked housing?');
});
test('an unavailable documentation link removes a factual answer', () => {
  const result = search('Which individual photographed the calibration board?', {
    excludeEdgeIds: ['calibration.documented_by.log'],
  });
  assert.equal(result.status, 'no_evidence');
});
test('an independently asked missing detail does not inherit support from another clause', () => {
  abstained('Who reported the hatch jam and what was the serial number of the cracked housing?');
  supported(
    'Who reported the hatch jam and who photographed the calibration board?',
    [/Nika Vale/, /Sol Ren/],
    ['jam', 'calibration']
  );
});
test('the units appearing in one record cannot substantiate an unstated measurement', () => {
  abstained('What was the exact pressure in the jammed hatch?');
});
test('a known departure site cannot locate an unrelated object or another recorded event', () => {
  abstained('Where did the cobalt excavator depart from?');
  abstained('Where did the cracked housing depart from?');
  supported('Where did the survey party depart from?', [/North Reach Station/], ['departure']);
});
test('a shared time-and-place clause still needs a documented time', () => {
  abstained('When and where did the survey party actually arrive?');
});
test('matching an action alone cannot identify the actor for a different object', () => {
  abstained('Who photographed the cobalt calibration array?');
  abstained('Who photographed Sol Ren?');
});
