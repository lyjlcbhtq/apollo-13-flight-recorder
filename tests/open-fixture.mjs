import { readFile } from 'node:fs/promises';
import init, { RelateDb } from '@relate/relate-wasm';
import { prepareCase } from '../engine/case-data.js';
import { words } from '../engine/features.js';
import { investigate } from '../engine/retrieval.js';
import { batches, indexes } from '../engine/schema.js';
import { findRelatedReading } from '../engine/related-reading.js';

export async function openFixture(url) {
  await init({
    module_or_path: await readFile(new URL(import.meta.resolve('@relate/relate-wasm/relate_bg.wasm'))),
  });
  const input = JSON.parse(await readFile(url));
  const { data, edges } = prepareCase(input);
  const database = new RelateDb();
  function read(statement, params) {
    const result = JSON.parse(database.execute(statement, params ? JSON.stringify(params) : null));
    if (result.error) throw new Error(JSON.stringify(result.error));
    return result;
  }
  for (const { cypher, rows } of batches(data, edges)) read(cypher, { rows });
  for (const sql of indexes) read(sql);
  const graph = {
    nodes: data.filter((n) => n.kind !== 'source'),
    sources: input.sources,
    edges: edges.map(({ from, type, to, props }) => ({ from, type, to, ...props })),
  };
  const vocabulary = new Set(input.events.flatMap((e) => words([e.label, e.summary, e.aliases].join(' '))));
  return {
    search: (q, options) => investigate(read, graph, vocabulary, q, options),
    relatedPassages: (q, excluded) => findRelatedReading(read, q, excluded),
    close: () => database.free(),
  };
}
