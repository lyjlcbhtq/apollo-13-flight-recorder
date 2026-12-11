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
