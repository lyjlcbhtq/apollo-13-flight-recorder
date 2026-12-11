import init, { RelateDb } from '@relate/relate-wasm';
import { maxBundleBytes, readCheckpoint } from './bundle.js';
import { dimensions, words } from './features.js';
import { investigate } from './retrieval.js';
import { batches, indexes, storageLabels } from './schema.js';
import { findSourcePassages } from './source-passages.js';
import { findRelatedReading } from './related-reading.js';
export { investigations } from './retrieval.js';

const readNodes = `MATCH (n:MissionNode)
RETURN n.id AS id, n.label AS label, n.kind AS kind, n.summary AS summary,
       n.time AS time, n.sourceId AS sourceId, n.loc AS loc, n.aliases AS aliases
ORDER BY id`;
const readEdges = `MATCH (a:MissionNode)-[r]->(b:MissionNode)
RETURN r.id AS id, a.id AS from, b.id AS to, type(r) AS type,
       r.label AS label, r.role AS role, r.sourceId AS sourceId
ORDER BY id`;
const readSources = `MATCH (s:Source)
RETURN s.id AS id, s.title AS title, s.url AS url, s.publisher AS publisher ORDER BY id`;

function execute(db, cypher, params, readOnly = false) {
  const result = JSON.parse(db.execute(cypher, params ? JSON.stringify(params) : null, { readOnly }));
  if (result.error) throw new Error(typeof result.error === 'string' ? result.error : result.error.message);
  return result;
}

function check(condition, message) {
  if (!condition) throw new Error('Incompatible mission archive. ' + message);
}

function restore(db, snapshot) {
  const names = new Map(snapshot.indexes?.map(index => [index.name, index.type]) || []);
  check(names.get('event_text') === 'FULLTEXT' && names.get('event_vector') === 'VECTOR',
    'Expected the event_text and event_vector indexes.');
  const ids = new Map(), keys = new Set();
  const nodes = snapshot.nodes.map(row => {
    const props = row.properties, kind = props?.kind;
    check(Object.hasOwn(storageLabels, kind) && storageLabels[kind].every(label => row.labels?.includes(label)),
      'Expected the Flight Recorder node labels and kinds.');
    check(Number.isSafeInteger(row.id) && !ids.has(row.id) && typeof props.id === 'string' &&
      props.id.length > 0 && !keys.has(props.id), 'Missing or duplicate record identity.');
    ids.set(row.id, props.id);
    keys.add(props.id);
    if (kind === 'source') {
      check(typeof props.title === 'string' && typeof props.url === 'string' && /^https?:\/\//i.test(props.url),
        'Source records need a title and a web URL.');
    } else {
      check(['label', 'summary', 'sourceId', 'time'].every(key => typeof props[key] === 'string'),
        'Mission records need a label, summary, time and source ID.');
    }
    if (kind === 'event') {
      check(typeof props.loc === 'string' && typeof props.aliases === 'string' &&
        Array.isArray(props.embedding) && props.embedding.length === dimensions && props.embedding.every(Number.isFinite),
      'Event records need a citation locator, aliases and a ' + dimensions + '-coordinate mission vector.');
    }
    return props;
  });
  check(nodes.some(n => n.kind === 'event') && nodes.some(n => n.kind === 'source'),
    'The archive needs at least one event and source.');
  const edgeIds = new Set();
  const edges = snapshot.relationships.map(r => {
    check(ids.has(r.start_node) && ids.has(r.end_node) && typeof r.properties?.id === 'string' &&
      !edgeIds.has(r.properties.id), 'Missing endpoint or duplicate relationship identity.');
    edgeIds.add(r.properties.id);
    return { from: ids.get(r.start_node), to: ids.get(r.end_node), type: r.type, props: r.properties };
  });
  db.begin();
  try {
    for (const { cypher, rows } of batches(nodes, edges)) execute(db, cypher, { rows });
    for (const statement of indexes) execute(db, statement);
    db.commit();
  } catch (err) {
    db.rollback();
    throw err;
  }
}

// For Node callers/tests, initialize the same WASM package with init({module_or_path:
// bytes}) before calling this function. Browsers discover the bundled asset normally.
export async function openMission(input) {
  let bytes;
  if (input === undefined) {
    const url = new URL('data/apollo13.rl', document.baseURI);
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not load the case file (' + response.status + ').');
    bytes = new Uint8Array(await response.arrayBuffer());
  } else if (input instanceof Uint8Array) {
    if (input.byteLength > maxBundleBytes) throw new Error('This viewer accepts mission bundles up to 32 MiB.');
    bytes = Uint8Array.from(input);
  } else if (input instanceof ArrayBuffer) {
    if (input.byteLength > maxBundleBytes) throw new Error('This viewer accepts mission bundles up to 32 MiB.');
    bytes = new Uint8Array(input.slice(0));
  } else if (typeof input?.arrayBuffer === 'function') {
    if (input.size > maxBundleBytes) throw new Error('This viewer accepts mission bundles up to 32 MiB.');
    bytes = new Uint8Array(await input.arrayBuffer());
  } else {
    throw new TypeError('Open a Relate .rl case file.');
  }
  const snapshot = readCheckpoint(bytes);
  await init();
  const db = new RelateDb();
  let closed = false;
  const read = (cypher, params) => execute(db, cypher, params, true);
  try {
    db.setStatementTimeout(5000);
    restore(db, snapshot);
    const nodes = read(readNodes).rows, edges = read(readEdges).rows, sources = read(readSources).rows;
    const stats = { nodes: nodes.length, edges: edges.length, evidence: nodes.filter(n => n.kind === 'event').length,
      sources: sources.length, storedNodes: snapshot.nodes.length, storedEdges: snapshot.relationships.length };
    const graph = { nodes, edges, sources, stats };
    const vocabulary = new Set(nodes.filter(n => n.kind === 'event')
      .flatMap(n => words(n.label + ' ' + n.summary + ' ' + n.aliases)));
    function ensureOpen() {
      if (closed) throw new Error('This mission archive has been closed.');
    }
    return {
      graph() { ensureOpen(); return graph; },
      searchPassages(query) { ensureOpen(); return findSourcePassages(read, query); },
      relatedPassages(question, excluded = []) { ensureOpen(); return findRelatedReading(read, question, excluded); },
      search(question, options) { ensureOpen(); return investigate(read, graph, vocabulary, question, options); },
      exportBytes() { ensureOpen(); return Uint8Array.from(bytes); },
      close() {
        if (!closed) db.free();
        closed = true;
      },
    };
  } catch (err) {
    db.free();
    throw err;
  }
}
