import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { events, entities, sources, evidenceLinks, entityLinks } from './archive.js';
import { maxBundleBytes } from './bundle.js';
import { prepareCase } from './case-data.js';
import { batches, indexes } from './schema.js';

const bundledFile = fileURLToPath(new URL('../public/data/apollo13.rl', import.meta.url));
const curated = { sources, events, entities, evidenceLinks, entityLinks };
const usage = `node engine/build.mjs --export-case case.json
node engine/build.mjs --input case.json [--output case.rl] [--relate path-to-cli]
node engine/build.mjs [--output apollo13.rl] [--relate path-to-cli]`;

async function publish(destination, content) {
  const parent = dirname(destination);
  await mkdir(parent, { recursive: true });
  const staging = await mkdtemp(join(parent, '.flight-recorder-build-'));
  try {
    const file = join(staging, 'verified');
    await writeFile(file, content);
    await rename(file, destination);
  } finally { await rm(staging, { recursive: true, force: true }); }
}

async function sameFile(a, b) {
  if (!relative(a, b)) return true;
  try { return !relative(await realpath(a), await realpath(b)); }
  catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function build(cli, destination, { data, edges }) {
  function run(args, script) {
    const result = spawnSync(cli, args, { input: script, encoding: 'utf8', windowsHide: true });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(result.stdout + '\n' + result.stderr);
    return result.stdout;
  }
  const work = await mkdtemp(join(tmpdir(), 'flight-recorder-'));
  try {
    const params = {}, statements = [];
    for (const [i, batch] of batches(data, edges).entries()) {
      const key = 'batch' + i;
      params[key] = batch.rows;
      statements.push(batch.cypher.replace('$rows', '$archive.' + key));
    }
    const store = join(work, 'store'), json = join(work, 'seed.json'), portable = join(work, 'portable.rl');
    await writeFile(json, JSON.stringify(params), 'utf8');
    run(['query', '-d', store, '--snapshot-format', 'json', '--json', '--fetch-params', 'archive=' + json],
      [...statements, ...indexes].join(';\n') + ';\n');
    run(['clone', store, portable, '--to-snapshot-format', 'json']);
    const verified = JSON.parse(run(['-d', portable, '--read-only', '--mode', 'envelope',
      'MATCH (n:ArchiveRecord) WITH count(n) AS records MATCH ()-[r]->() RETURN records, count(r) AS relationships']));
    const counts = verified.rows[0];
    if (counts?.records !== data.length || counts.relationships !== edges.length) {
      throw new Error('Native verification found different record or relationship counts.');
    }
    const bytes = await readFile(portable);
    if (bytes.length > maxBundleBytes) throw new Error('This case exceeds the browser viewer limit of 32 MiB.');
    await publish(destination, bytes);
    console.log('Built ' + destination + ' (' + data.length + ' records, ' + edges.length + ' relationships).');
  } finally { await rm(work, { recursive: true, force: true }); }
}

async function main() {
  const { values } = parseArgs({ options: {
    input: { type: 'string' }, output: { type: 'string' }, relate: { type: 'string' },
    'export-case': { type: 'string' }, help: { type: 'boolean', short: 'h' },
  } });
  if (values.help) { console.log(usage); return; }
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === 'string' && !value.trim()) throw new Error('--' + key + ' requires a path.');
  }
  if (values['export-case']) {
    if (values.input || values.output) throw new Error('--export-case writes the curated JSON starter. Use --input and --output in a separate build.');
    const destination = resolve(values['export-case']);
    if (await sameFile(destination, bundledFile)) throw new Error('Choose a JSON destination separate from the bundled .rl database.');
    prepareCase(curated);
    await publish(destination, JSON.stringify(curated, null, 2) + '\n');
    console.log('Exported editable case to ' + destination);
    return;
  }
  let source = curated, destination = bundledFile;
  if (values.input) {
    const input = resolve(values.input);
    source = JSON.parse((await readFile(input, 'utf8')).replace(/^\uFEFF/, ''));
    destination = join(dirname(input), basename(input, extname(input)) + '.rl');
    destination = resolve(values.output || destination);
    if (await sameFile(input, destination)) throw new Error('The case source and database output must be separate files.');
    if (!values.output && await sameFile(destination, bundledFile)) {
      throw new Error('Specify --output for this custom case. Its default name matches the bundled database.');
    }
  } else if (values.output) {
    destination = resolve(values.output);
  }
  const graph = prepareCase(source);
  await build(values.relate || process.env.RELATE_BIN || 'relate', destination, graph);
}

try { await main(); }
catch (error) { console.error(error.message); process.exitCode = 1; }
