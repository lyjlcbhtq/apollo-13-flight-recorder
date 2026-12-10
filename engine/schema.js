import { dimensions } from './features.js';

export const storageLabels = {
  event: ['ArchiveRecord', 'MissionNode', 'Event'],
  system: ['ArchiveRecord', 'MissionNode', 'System'],
  person: ['ArchiveRecord', 'MissionNode', 'Person'],
  operation: ['ArchiveRecord', 'MissionNode', 'Operation'],
  source: ['ArchiveRecord', 'Source'],
};

export const indexes = [
  'CREATE FULLTEXT INDEX event_text FOR (e:Event) ON EACH [e.label, e.summary, e.aliases]',
  'CREATE VECTOR INDEX event_vector FOR (e:Event) ON (e.embedding) OPTIONS {indexConfig: {`vector.dimensions`: ' +
    dimensions + ", `vector.similarity_function`: 'cosine'}}",
];

// A fresh engine receives facts only as parameters. Structural identifiers are
// restricted to the app's labels and conventional, uppercase relationship types.
export function batches(nodes, edges) {
  function group(rows, key) {
    const groups = new Map();
    for (const row of rows) {
      const value = row[key];
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value).push(row);
    }
    return groups;
  }
  const nodeGroups = group(nodes, 'kind');
  const edgeGroups = group(edges, 'type');
  const result = [];
  for (const [kind, rows] of nodeGroups) {
    const labels = storageLabels[kind];
    if (!labels) throw new Error('Unsupported mission node kind: ' + kind);
    result.push({ cypher: 'UNWIND $rows AS row CREATE (n:' + labels.join(':') + ') SET n = row', rows });
  }
  for (const [type, rows] of edgeGroups) {
    if (!/^[A-Z][A-Z0-9_]*$/.test(type)) throw new Error('Invalid mission relationship type.');
    result.push({
      cypher: 'UNWIND $rows AS row MATCH (a:ArchiveRecord {id: row.from}), (b:ArchiveRecord {id: row.to}) ' +
        'CREATE (a)-[r:' + type + ']->(b) SET r = row.props',
      rows,
    });
  }
  return result;
}
