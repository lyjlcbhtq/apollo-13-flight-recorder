import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { openFixture } from './open-fixture.mjs';

const { search, close } = await openFixture(new URL('./fixtures/station-log.json', import.meta.url));
after(close);
function check(q, facts, record) {
  const r = search(q);
  assert.equal(r.status, facts ? 'supported' : 'no_evidence', q + '\n' + r.answer);
  if (!facts) {
    assert.deepEqual(r.evidence, []);
    return;
  }
  for (const f of facts) assert.match(r.answer, f);
  assert.ok(r.evidence.some((e) => e.id === record && e.sourceUrl));
}
test('elapsed follow-up and physical length each require their own measurement', () => {
  check(
    'Which pump did the team shut down, and how long afterwards did the station clock and cabin fan follow?',
    [/pump 3/i, /eight minutes later/],
    'shutdown'
  );
  check('How long was the research trolley in metres?', [/6 metres long/], 'delivery');
  check('How long afterwards did the coolant valve follow?', null);
});
test('a coordinated calendar-date question inherits its event and needs a calendar date', () => {
  check(
    'Where did the research trolley arrive and on what calendar date?',
    [/Cedar Pier/, /June 3, 2024/],
    'delivery'
  );
  check('On what calendar date was the backup converter switched off?', null);
});
test('charge, current, and start time have distinct physical dimensions and retain the equipment label', () => {
  check('How many amp-hours did battery C receive?', [/4.5 amp-hours/], 'buffer');
  check('How many amp-hours did battery B receive when charging began at 09:10?', null);
  check('How many amp-hours did Battery B receive?', null);
  check('How many coulombs did battery C receive?', null);
  check('How many amperes did battery C draw?', null);
});
test('coordinated dates each require a completed event and its own citation', () => {
  const q = 'On which dates did the sensor dish support deploy and the east rail latch?';
  const r = search(q);
  assert.equal(r.status, 'supported');
  assert.match(r.answer, /June 7, 2024.*\[1\].*June 8, 2024.*\[2\]/);
  assert.deepEqual(r.evidence.map(row => row.id), ['trestle', 'rail']);
  const missing = search(q, { excludeEdgeIds: ['rail.documented_by.log'] });
  assert.equal(missing.status, 'no_evidence');
  assert.deepEqual(missing.evidence, []);
  assert.deepEqual(missing.claims, []);
  check('When did the sensor dish support deploy and the east rail latch?', [/June 7, 2024/, /June 8, 2024/], 'rail');
  check('When was the docking clamp retracted?', [/002:17:32/], 'pin');
  check('On what date was the docking clamp retracted?', null);
  check('On which dates did the sensor dish support deploy and the west rail latch?', null);
  check('On which dates did the sensor dish support deploy and the paper seal melt?', null);
  check('On which June day did the west rail latch?', null);
});
test('a physical choice or support name must be in the record and attached to that object', () => {
  check('Which rail was locked into place, and on which date?', [/east rail/i, /June 8, 2024/], 'rail');
  check('Which rail latched, and when?', [/east rail/i, /June 8, 2024/], 'rail');
  check('Which rail was locked by the pilot, and on which date?', null);
  check('Which shutter was locked into place, and on what date?', null); // A date is not a distinguishing name.
  check('What supported the sensor dish, and on which June day did that structure deploy?',
    [/trestle/i, /June 7, 2024/], 'trestle');
  check('What supported the sensor dish, and on which March day did that structure deploy?', null);
  check('What supported the sample tray?', [/steel strut/i], 'rack');
  check('What structure held up the sample tray?', [/steel strut/i], 'rack');
  check('What was the sample tray supported by?', [/steel strut/i], 'rack');
  check('What supported the engine cover?', null); // The cover supported another object.
  check('What supported the weather vane?', null);
});
