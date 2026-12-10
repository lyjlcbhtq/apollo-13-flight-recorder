import { describeReceipt, fingerprint } from './receipt.js';

// Object property order may change in a JSON editor. Record and path order
// preserve retrieval rank and traversal direction, and therefore matter.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}

export async function replayReceipt(file, mission) {
  if (!mission) throw new Error('Open the corresponding .rl case first.');
  if (file.size > 2 * 1024 * 1024) throw new Error('Receipt exceeds the 2 MiB limit.');
  let supplied;
  try { supplied = JSON.parse(await file.text()); }
  catch { throw new Error('This file does not contain a JSON receipt.'); }
  if (supplied?.format !== 'flight-recorder/receipt-v1') throw new Error('Unrecognized receipt format.');
  const sha256 = await fingerprint(await mission.exportBytes());
  if (supplied.database_sha256 !== sha256) throw new Error('Open the .rl case matching this receipt’s fingerprint.');
  const question = supplied.question;
  const excludedEdgeIds = supplied.excluded_edge_ids;
  const graph = mission.graph();
  if (typeof question !== 'string' || !question.trim() || !Array.isArray(excludedEdgeIds) ||
      excludedEdgeIds.length > 1 || excludedEdgeIds.some(id => !graph.edges.some(edge => edge.id === id))) {
    throw new Error('Invalid investigation question or withheld relationship.');
  }
  const baseline = mission.search(question);
  const result = excludedEdgeIds.length ? mission.search(question, { excludeEdgeIds: excludedEdgeIds }) : baseline;
  const expected = describeReceipt({ sha256, graph, result, question, excludedEdgeIds });
  if (JSON.stringify(canonical(expected)) !== JSON.stringify(canonical(supplied))) {
    throw new Error('The current query could not reproduce this receipt’s evidence records and paths.');
  }
  return { question, excludedEdgeIds, result, baseline };
}

