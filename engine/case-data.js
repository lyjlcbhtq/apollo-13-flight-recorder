import { encode } from './features.js';

function invalid(path, message) {
  throw new Error('Invalid case at ' + path + '. ' + message);
}

function recordFields(row, path, required, optional = []) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) invalid(path, 'Expected a record object.');
  for (const key of required) {
    if (typeof row[key] !== 'string' || !row[key].trim()) invalid(path + '.' + key, 'Expected nonempty text.');
  }
  for (const key of optional) {
    if (key in row && typeof row[key] !== 'string') invalid(path + '.' + key, 'Expected text.');
  }
}

function webUrl(value, path) {
  let parsed;
  try { parsed = new URL(value); } catch { invalid(path, 'Expected an absolute HTTP or HTTPS URL.'); }
  if (!/^https?:\/\//i.test(value) || !['https:', 'http:'].includes(parsed.protocol)) {
    invalid(path, 'Expected an absolute HTTP or HTTPS URL.');
  }
}

function linkFields(link, length, path) {
  if (!Array.isArray(link) || link.length !== length || link.some(value => typeof value !== 'string' || !value.trim())) {
    invalid(path, 'Expected a ' + length + '-element array of nonempty strings.');
  }
  if (!/^[A-Z][A-Z0-9_]*$/.test(link[1]) || link[1] === 'DOCUMENTED_BY') {
    invalid(path + '[1]', 'Use an uppercase relationship type. DOCUMENTED_BY is generated from sourceId.');
  }
}

export function prepareCase(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('root', 'Expected a JSON object.');
  const fields = ['sources', 'events', 'entities', 'evidenceLinks', 'entityLinks'];
  for (const key of Object.keys(input)) if (!fields.includes(key)) invalid(key, 'Unknown case section.');
  for (const key of fields) {
    if (key in input && !Array.isArray(input[key])) invalid(key, 'Expected an array.');
  }
  for (const key of ['sources', 'events']) {
    if (!input[key]?.length) invalid(key, 'At least one record is required.');
  }
  const { sources, events, entities = [], evidenceLinks = [], entityLinks = [] } = input;
  const nodes = new Map(), edges = [], edgeIds = new Set();
  function addNode(row, path) {
    if (nodes.has(row.id)) invalid(path + '.id', 'Duplicate record ID "' + row.id + '".');
    nodes.set(row.id, row);
  }
  function checkSource(id, path) {
    if (nodes.get(id)?.kind !== 'source') invalid(path, 'Unknown source ID "' + id + '".');
  }
  sources.forEach((row, i) => {
    const path = 'sources[' + i + ']';
    recordFields(row, path, ['id', 'title', 'url'], ['publisher', 'catalogueUrl']);
    webUrl(row.url, path + '.url');
    if (row.catalogueUrl) webUrl(row.catalogueUrl, path + '.catalogueUrl');
    addNode({ ...row, kind: 'source' }, path);
  });
  function missionFields(row, path, isEvent) {
    const required = ['id', 'label', 'summary', 'sourceId', isEvent ? 'loc' : 'kind'];
    recordFields(row, path, required, ['aliases', 'time', 'sourceFragment', 'loc']);
    checkSource(row.sourceId, path + '.sourceId');
    if (row.sourceFragment && !row.sourceFragment.startsWith('#')) {
      invalid(path + '.sourceFragment', 'Use a URL fragment beginning with #.');
    }
  }
  entities.forEach((row, i) => {
    const path = 'entities[' + i + ']';
    missionFields(row, path, false);
    if (!['system', 'person', 'operation'].includes(row.kind)) invalid(path + '.kind', 'Expected system, person or operation.');
    addNode({ ...row, time: row.time ?? '' }, path);
  });
  events.forEach((row, i) => {
    const path = 'events[' + i + ']';
    missionFields(row, path, true);
    const aliases = row.aliases ?? '';
    const embedding = encode([row.label, aliases, row.summary].join(' '));
    addNode({ ...row, kind: 'event', time: row.time ?? '', aliases, embedding }, path);
  });
  function addEdge(from, type, to, role, label, sourceId, path) {
    const id = from + '.' + type.toLowerCase() + '.' + to;
    if (edgeIds.has(id)) invalid(path, 'Duplicate relationship ID "' + id + '".');
    edgeIds.add(id);
    edges.push({ from, type, to, props: { id, role, label, sourceId } });
  }
  evidenceLinks.forEach((link, i) => {
    const path = 'evidenceLinks[' + i + ']';
    linkFields(link, 5, path);
    const [from, type, to, label, sourceId] = link;
    if (nodes.get(from)?.kind !== 'event' || nodes.get(to)?.kind !== 'event') {
      invalid(path, 'Both endpoints must be event IDs. Found "' + from + '" to "' + to + '".');
    }
    checkSource(sourceId, path + '[4]');
    addEdge(from, type, to, 'evidence', label, sourceId, path);
  });
  entityLinks.forEach((link, i) => {
    const path = 'entityLinks[' + i + ']';
    linkFields(link, 3, path);
    const [from, type, to] = link;
    const source = nodes.get(from), target = nodes.get(to);
    if (!source || !target || source.kind === 'source' || target.kind === 'source') {
      invalid(path, 'Both endpoints must be event or entity IDs. Found "' + from + '" to "' + to + '".');
    }
    addEdge(from, type, to, 'context', type.toLowerCase().replaceAll('_', ' '), source.sourceId, path);
  });
  for (const row of [...events, ...entities]) {
    addEdge(row.id, 'DOCUMENTED_BY', row.sourceId, 'citation', 'documented by', row.sourceId, row.id);
  }
  return { data: [...nodes.values()], edges };
}
