// Replay the independent questions against the released WASM engine and native case file.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import init from '@relate/relate-wasm';
import { openMission } from '../engine/mission.js';

const fixturePath = process.argv[2] ?? new URL('./independent-questions.json', import.meta.url);
const fixture = JSON.parse(await readFile(fixturePath));
const archive = await readFile(new URL('../public/data/apollo13.rl', import.meta.url));
await init({ module_or_path: await readFile(new URL(import.meta.resolve('@relate/relate-wasm/relate_bg.wasm'))) });
const db = await openMission(archive);

function receipt(result) {
  return {
    status: result.status,
    answer: result.answer,
    evidence: result.evidence.map(row => ({
      id: row.id, why: row.origin, path: row.path, summary: row.text, url: row.sourceUrl, locator: row.loc,
    })),
  };
}

try {
  const questions = fixture.cases.map(({ id, question, expected }) => ({
    id, question, expected, ...receipt(db.search(question)),
  }));
  const question = 'How did the crew adapt the square carbon dioxide filters?';
  const withheldId = 'adapter-assembly.verified_by.co2-recovery';
  const original = db.search(question);
  const withheld = db.search(question, { excludeEdgeIds: [withheldId] });
  const restored = db.search(question);
  const ids = result => result.evidence.map(item => item.id);
  const seeds = result => result.evidence.filter(item => item.origin === 'seed').map(item => item.id);
  const checks = {
    preservedSeeds: isDeepStrictEqual(seeds(original), seeds(withheld)),
    removedVerification: ids(original).includes('co2-recovery') && !ids(withheld).includes('co2-recovery'),
    retainedOtherRecords: ids(original).filter(id => id !== 'co2-recovery').every(id => ids(withheld).includes(id)),
    restored: isDeepStrictEqual(receipt(original), receipt(restored)),
  };
  if (Object.values(checks).includes(false)) throw new Error('Verification-edge comparison failed.');
  console.log(JSON.stringify({
    storeSha256: createHash('sha256').update(archive).digest('hex'),
    questions, excludedEdgeCheck: { question, withheldId, original: ids(original), withheld: ids(withheld), checks },
  }, null, 2));
} finally {
  db.close();
}
