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

const workshop = await openFixture(new URL('./fixtures/workshop-log.json', import.meta.url));
after(workshop.close);
function workshopCheck(question, passage, source) {
  const result = workshop.search(question);
  if (!passage) {
    assert.equal(result.status, 'no_evidence', question + '\n' + result.answer);
    assert.deepEqual(result.evidence, []);
    return;
  }
  assert.equal(result.status, 'supported', question + '\n' + result.answer);
  assert.match(result.answer, passage);
  assert.ok(result.evidence.some((row) => row.id === source && row.sourceUrl));
}
test('counts bind a written number to the requested objects and qualifier', () => {
  workshopCheck('How many photographs of the green housing did the crew take?', /four pictures/i, 'porch');
  workshopCheck('What was the number of images taken of the blue housing?', null);
  workshopCheck('How many bronze washers did the crew collect?', /11 bronze washers/i, 'samples');
  workshopCheck('How many steel washers were collected at the pier?', null);
  workshopCheck('How many pictures of the black frame did the team take?', null);
});
test('a frequency needs the right channel and units, and an identifier needs the right object', () => {
  workshopCheck('At what radio frequency did the east relay operate?', /72 MHz/, 'bench');
  workshopCheck('What frequency did the west relay use for its message?', null);
  workshopCheck('What was the serial number of the latch?', /J-184/, 'serials');
  workshopCheck('What was the serial number of the winch?', null);
});
test('an observation names its object and a mechanism is tied to what separated', () => {
  workshopCheck('What was photographed next to the high-pressure pipe?', /keel/i, 'serials');
  workshopCheck('What pushed the green and orange trays apart?', /compressed spring/i, 'seam');
  workshopCheck('What pushed the green housing and orange trays apart?', null);
  workshopCheck('What pushed the black frames apart?', null);
});
test('a measurement or named field in the same record cannot move to a different subject', () => {
  workshopCheck('What was the blue intake pressure?', /7 kPa/i, 'intake');
  workshopCheck('What was the orange intake pressure?', null);
  workshopCheck('What was the silver inlet pressure?', null);
  workshopCheck("What was relay A's frequency?", /135 MHz/i, 'intake');
  workshopCheck("What was relay B's frequency?", null);
  workshopCheck('At what frequency in GHz did relay A transmit?', null);
  workshopCheck('Which vessel collected the copper float?', /Osprey/i, 'recovery');
  workshopCheck('Which vessel collected the red float?', null);
});
