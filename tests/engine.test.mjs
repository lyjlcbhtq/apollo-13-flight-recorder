import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import init from '@relate/relate-wasm';
import { openMission, investigations } from '../engine/mission.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const file = join(root, 'public', 'data', 'apollo13.rl');
const bytes = await readFile(file);
await init({ module_or_path: await readFile(new URL(import.meta.resolve('@relate/relate-wasm/relate_bg.wasm'))) });
const mission = await openMission(bytes);
after(() => mission.close());

test('the two Webb deployment dates are independently cited and cannot be read from the Apollo case', async () => {
  const webb = await openMission(await readFile(join(root, 'public', 'data', 'webb-mirrors.rl')));
  try {
    const q = 'When did the secondary mirror support deploy and the starboard wing latch?';
    const result = webb.search(q);
    assert.equal(result.status, 'supported');
    assert.match(result.answer, /January 5, 2022.*\[1\].*January 8, 2022.*\[2\]/);
    assert.deepEqual(result.evidence.map(({ id }) => id), ['secondary', 'wing']);
    for (const [i, date] of ['2022/01/05', '2022/01/08'].entries()) {
      assert.ok(result.evidence[i].sourceUrl.startsWith('https://science.nasa.gov/blogs/webb/' + date + '/'));
    }
    for (const edge of ['secondary.documented_by.s-secondary', 'wing.documented_by.s-wing']) {
      const without = webb.search(q, { excludeEdgeIds: [edge] });
      assert.equal(without.status, 'no_evidence');
      assert.deepEqual(without.evidence, []);
      assert.deepEqual(without.claims, []);
    }
    assert.equal(mission.search(q).status, 'no_evidence');
  } finally {
    webb.close();
  }
});

test('venting observations do not certify the oxygen mass flow rate', () => {
  for (const question of [
    'When Lovell saw the gas venting, at how many pounds per minute was oxygen being lost?',
    'What was the oxygen mass flow rate when the crew saw gas escaping?',
    'How many pounds of oxygen did Apollo 13 lose per minute while the gas was venting?',
    'At what rate was oxygen escaping from the spacecraft?',
    'What was the oxygen leak rate when the crew saw gas escaping?',
    'How fast was oxygen leaking?',
  ]) {
    const result = mission.search(question);
    assert.equal(result.status, 'no_evidence', question);
    assert.deepEqual(result.evidence, []);
    assert.deepEqual(result.claims, []);
    assert.match(result.answer, /flow rate/i);
  }
});

test('the bundled database contains sourced event, hardware, crew and operation records', () => {
  const graph = mission.graph();
  assert.deepEqual(graph.stats, { nodes: 32, edges: 42, evidence: 20, sources: 7, storedNodes: 39, storedEdges: 74 });
  const nodeIds = new Set(graph.nodes.map(node => node.id));
  const sourceIds = new Set(graph.sources.map(source => source.id));
  for (const node of graph.nodes) assert.ok(sourceIds.has(node.sourceId));
  for (const edge of graph.edges) {
    assert.ok(nodeIds.has(edge.from) && nodeIds.has(edge.to));
    assert.ok(sourceIds.has(edge.sourceId));
  }
});

test('all investigations perform both index searches, traverse stored edges, and verify sources', () => {
  const graph = mission.graph();
  const edges = new Map(graph.edges.map(edge => [edge.id, edge]));
  for (const item of investigations) {
    const result = mission.search(item.id);
    assert.equal(result.status, 'supported');
    assert.deepEqual(result.trace.map(step => step.stage),
      ['Full-text search', 'Vector search', 'Graph traversal', 'Source verification']);
    assert.ok(result.trace.every(step => step.rows > 0 && step.elapsedMs >= 0 && step.cypher.length > 20));
    assert.deepEqual(result.evidence.map(record => record.id), mission.search(item.question).evidence.map(record => record.id));
    assert.equal(result.evidence[0].origin, 'seed');
    assert.ok(result.evidence.some(record => record.origin === 'graph'));
    assert.ok(result.evidence.every(record => record.loc && record.sourceTitle && record.sourceUrl.startsWith('https://')));
    assert.ok(result.claims.every(claim =>
      claim.evidenceIds.some(id => result.evidence.some(record => record.id === id && record.text === claim.text))));
    for (const path of result.paths) {
      assert.equal(path.edges.length, path.nodes.length - 1);
      path.edges.forEach((id, i) => {
        const edge = edges.get(id);
        assert.equal(edge.role, 'evidence');
        assert.deepEqual([edge.from, edge.to].sort(), [path.nodes[i], path.nodes[i + 1]].sort());
      });
    }
  }
  assert.ok(mission.search('lifeboat').paths.some(path => path.edges.length === 3));
  const commander = mission.search('Who was the Apollo 13 commander?');
  assert.equal(commander.evidence.find(r => r.id === 'lovell').origin, 'graph');
  assert.ok(commander.paths.some(path => path.edges.includes('launch.carried.lovell')));
  assert.match(mission.search('At what time did Aquarius detach?').answer, /141:30/);
});

test('withholding one verification link removes only its distinct outcome citation and claim', () => {
  const before = mission.search('carbon');
  const edge = 'adapter-assembly.verified_by.co2-recovery';
  assert.equal(before.ablationEdgeId, edge);
  const afterCut = mission.search('carbon', { excludeEdgeIds: [edge] });
  assert.deepEqual(afterCut.retrieval.seeds, before.retrieval.seeds);
  assert.deepEqual(afterCut.evidence.map(r => r.id), before.evidence.map(r => r.id).filter(id => id !== 'co2-recovery'));
  assert.ok(before.claims.some(c => c.evidenceIds.includes('co2-recovery')));
  assert.ok(afterCut.claims.every(c => !c.evidenceIds.includes('co2-recovery')));
  assert.ok(afterCut.paths.every(p => !p.edges.includes(edge)));
  const restored = mission.search('carbon');
  assert.deepEqual(restored.paths, before.paths);
  assert.deepEqual(restored.evidence, before.evidence);
  assert.equal(restored.answer, before.answer);
});

test('a near neighbor alone cannot substantiate an irrelevant or hypothetical question', () => {
  for (const q of ['Which violin concerto did they practice?', 'What if an extra cartridge had prevented the accident?',
    'What color was oxygen tank 2?', 'How long did the radio blackout last at reentry?', 'Where did Apollo 11 splash down?']) {
    const result = mission.search(q);
    assert.equal(result.status, 'no_evidence');
    assert.deepEqual(result.evidence, []);
    assert.deepEqual(result.paths, []);
    assert.ok(result.trace.find(t => t.stage === 'Vector search').rows > 0);
  }
});

test('byte export and file import round trip, isolate caller buffers, and reject damaged containers', async () => {
  const exported = mission.exportBytes();
  assert.deepEqual(Buffer.from(exported), bytes);
  const reopened = await openMission(new Blob([exported]));
  try {
    exported.fill(0);
    assert.deepEqual(mission.graph().stats, reopened.graph().stats);
    assert.deepEqual(mission.search('reentry').evidence, reopened.search('reentry').evidence);
    assert.deepEqual(Buffer.from(reopened.exportBytes()), bytes);
    await assert.rejects(openMission(exported), /superblock/);
    await assert.rejects(openMission(bytes.subarray(0, 2048)), /superblock/);
    await assert.rejects(openMission(bytes.subarray(0, -4096)), /Truncated committed pages/);
  } finally { reopened.close(); }
  reopened.close();
  assert.throws(() => reopened.search('lifeboat'), /closed/);
});

const localCLI = join(root, '.local', process.platform === 'win32' ? 'relate.exe' : 'relate');
const cli = process.env.RELATE_BIN || (existsSync(localCLI) ? localCLI : 'relate');
const haveCLI = spawnSync(cli, ['--version'], { windowsHide: true }).status === 0;
function native(args) {
  const result = spawnSync(cli, args, { encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}

test('official native CLI executes the same recorded statements and reads identical citation paths', { skip: !haveCLI }, () => {
  const result = mission.search('carbon');
  for (const step of result.trace) {
    const args = ['-d', file, '--read-only', '--mode', 'envelope'];
    for (const [key, value] of Object.entries(step.params)) args.push('--param', key + '=' + JSON.stringify(value));
    const { rows } = JSON.parse(native([...args, '-c', step.cypher]));
    assert.equal(rows.length, step.rows, step.stage);
    if (step.stage === 'Graph traversal') {
      assert.deepEqual(rows.map(row => row.id).sort(), result.retrieval.expanded.toSorted());
      for (const path of result.paths) assert.ok(rows.some(row =>
        JSON.stringify(row.nodes) === JSON.stringify(path.nodes) && JSON.stringify(row.edges) === JSON.stringify(path.edges)));
    }
    if (step.stage === 'Source verification') for (const record of result.evidence) {
      const match = rows.find(row => row.id === record.id);
      assert.equal(match.text, record.text);
      assert.equal(match.sourceUrl + (match.sourceFragment || ''), record.sourceUrl);
    }
  }
});

test('a natively edited and recloned case changes the browser graph and retrieval', { skip: !haveCLI }, async () => {
  const work = await mkdtemp(join(tmpdir(), 'flight-recorder-proof-'));
  try {
    const editable = join(work, 'edited.rl'), cloned = join(work, 'checkpoint.rl');
    await copyFile(file, editable);
    const id = 'adapter-assembly.verified_by.co2-recovery';
    native(['-d', editable, '--param', 'edge=' + id, '-c',
      "MATCH (n:Event {id: 'adapter-assembly'}) SET n.loc = 'Revised locator from the native DB'; " +
      'MATCH ()-[r]->() WHERE r.id = $edge DELETE r']);
    native(['clone', editable, cloned, '--to-snapshot-format', 'json']);
    const reopened = await openMission(await readFile(cloned));
    try {
      const result = reopened.search('carbon');
      assert.equal(reopened.graph().edges.length, mission.graph().edges.length - 1);
      assert.ok(reopened.graph().nodes.some(n => n.id === 'co2-recovery'));
      assert.deepEqual(result.retrieval.seeds, mission.search('carbon').retrieval.seeds);
      assert.equal(result.evidence[0].loc, 'Revised locator from the native DB');
      assert.ok(result.evidence.every(e => e.id !== 'co2-recovery'));
      assert.deepEqual(Buffer.from(reopened.exportBytes()), await readFile(cloned));
    } finally { reopened.close(); }
  } finally { await rm(work, { recursive: true, force: true }); }
});

test('an exported and edited source subset builds an independent case; invalid edits preserve the last good output', async t => {
  const work = await mkdtemp(join(tmpdir(), 'flight-recorder-author-'));
  const starter = join(work, 'starter.json'), input = join(work, 'air.json'), output = join(work, 'air.rl');
  const missingCLI = join(work, 'uninstalled-relate');
  function author(args, bin = missingCLI) {
    return spawnSync(process.execPath, [join(root, 'engine', 'build.mjs'), ...args], {
      encoding: 'utf8', windowsHide: true, env: { ...process.env, RELATE_BIN: bin },
    });
  }
  try {
    const exported = author(['--export-case', starter]);
    assert.equal(exported.status, 0, exported.stderr);
    const source = JSON.parse(await readFile(starter, 'utf8'));
    assert.equal(source.events.length, mission.graph().stats.evidence);
    const eventIds = new Set(['adapter-assembly', 'co2-recovery']);
    source.events = source.events.filter(record => eventIds.has(record.id));
    source.sources = source.sources.filter(record => ['voice', 'report', 'overview'].includes(record.id));
    source.entities = source.entities.filter(record => record.id === 'swigert');
    source.evidenceLinks = source.evidenceLinks.filter(([from, , to]) => eventIds.has(from) && eventIds.has(to));
    source.entityLinks = source.entityLinks.filter(([from, , to]) => eventIds.has(from) && to === 'swigert');
    source.sources.find(record => record.id === 'voice').title = 'NASA transcript · canister exchange';
    await writeFile(input, '\uFEFF' + JSON.stringify(source), 'utf8');
    await writeFile(output, 'previous output');

    // Validate before invoking a CLI or replacing an existing output file.
    const invalid = structuredClone(source);
    invalid.evidenceLinks[0][2] = 'missing-event-id';
    const badInput = join(work, 'invalid.json');
    await writeFile(badInput, JSON.stringify(invalid), 'utf8');
    const refused = author(['--input', badInput, '--output', output]);
    assert.notEqual(refused.status, 0);
    assert.match(refused.stderr, /evidenceLinks\[0\].*missing-event-id/);
    assert.equal(await readFile(output, 'utf8'), 'previous output');
    if (!haveCLI) { t.skip('Native Relate CLI is required for the build and WASM reopen.'); return; }

    const built = author(['--input', input], cli);
    assert.equal(built.status, 0, built.stderr);
    const authored = await openMission(await readFile(output));
    try {
      assert.deepEqual(authored.graph().stats, { nodes: 3, edges: 2, evidence: 2, sources: 3, storedNodes: 6, storedEdges: 5 });
      const result = authored.search('How did the crew adapt the square carbon dioxide filters?');
      assert.deepEqual(result.evidence.map(record => record.id), ['adapter-assembly', 'co2-recovery']);
      assert.equal(result.evidence[0].sourceTitle, 'NASA transcript · canister exchange');
      assert.equal(result.paths[0].edges[0], 'adapter-assembly.verified_by.co2-recovery');
      assert.ok(result.trace.some(step => step.cypher.includes('FULLTEXT INDEX')));
      assert.ok(result.trace.some(step => step.cypher.includes('VECTOR INDEX')));
      const before = await readFile(output);
      const invalidRebuild = author(['--input', badInput, '--output', output], cli);
      assert.notEqual(invalidRebuild.status, 0);
      assert.deepEqual(await readFile(output), before);
    } finally { authored.close(); }
    assert.deepEqual(await readFile(file), bytes);
  } finally { await rm(work, { recursive: true, force: true }); }
});
