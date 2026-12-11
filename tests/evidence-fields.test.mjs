import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { openFixture } from './open-fixture.mjs';

const fixture = await openFixture(new URL('./fixtures/harbour-log.json', import.meta.url));
after(fixture.close);

function ask(query, expected, source) {
  const result = fixture.search(query);
  if (expected === null) {
    assert.equal(result.status, 'no_evidence', query + '\n' + result.answer);
    assert.deepEqual(result.evidence, []);
    assert.deepEqual(result.claims, []);
  } else {
    assert.equal(result.status, 'supported', query + '\n' + result.answer);
    assert.match(result.answer, expected);
    assert.ok(result.evidence.some((row) => row.id === source && row.sourceUrl));
  }
  return result;
}

test('a reported completion can be expressed as a verb or the resulting assembly', () => {
  ask('Which individual reported that the first sampling rig had been assembled?', /Iris Melo/, 'rig');
  ask('Who reported that the first tunnel crane had been assembled?', null);
});
test('a publication year needs a dated publication of the requested work', () => {
  ask('In what year was the Coastal Channels field guide published?', /2008/, 'book');
  ask('What was the publication year of the Winter Tides book?', null);
  ask('When was the Winter Tides book published?', null);
});
test('a dimension needs matching units, object and axis in the evidence', () => {
  ask('How wide was the guard plate in inches?', /15 inches wide/, 'plates');
  ask('How wide was the missing spare plate in inches?', null);
  ask('What was the thickness of the guard plate in inches?', null);
});
test('an identity and another claim sharing an evidence record display the source text only once', () => {
  const result = ask(
    'Who reported the rig assembly and what was the sampling loop pressure?',
    /Iris Melo/,
    'rig'
  );
  assert.match(result.answer, /42 kPa/);
  assert.equal(result.answer.split('42 kPa').length - 1, 1);
  assert.equal(new Set(result.evidence.map((row) => row.id)).size, result.evidence.length);
});
