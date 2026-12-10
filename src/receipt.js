// A portable manifest of the rows and graph walks shown in one investigation.
export async function fingerprint(bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function describeReceipt({ sha256, graph, result, question, excludedEdgeIds = [] }) {
  const edges = new Map(graph.edges.map(edge => [edge.id, edge]));
  return {
    format: 'flight-recorder/receipt-v1',
    database_sha256: sha256,
    question,
    status: result.status,
    excluded_edge_ids: [...excludedEdgeIds],
    records: result.evidence.map(row => ({
      id: row.id, title: row.title, text: row.text, source_id: row.sourceId,
      url: row.sourceUrl, locator: row.loc ?? '', origin: row.origin,
    })),
    paths: result.paths.map(path => ({
      nodes: path.nodes,
      edges: path.edges.map(id => {
        const edge = edges.get(id);
        if (!edge) throw new Error('A cited path edge is missing from the current database.');
        return { id, from: edge.from, type: edge.type, to: edge.to };
      }),
    })),
  };
}

export async function saveReceipt({ bytes, ...investigation }) {
  const receipt = describeReceipt({ ...investigation, sha256: await fingerprint(bytes) });
  const blob = new Blob([JSON.stringify(receipt, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'flight-recorder-brief.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

