// Split explicit independent questions only. A list of roles or requested
// places is resolved together by its own evidence validator.
export function independentClauses(question, classify) {
  const shared = question.match(
    /^\s*(when|where)\s+and\s+(when|where)\s+((?:did|does|do|is|are|was|were|has|have|had)\b.+)/i
  );
  if (shared && shared[1].toLowerCase() !== shared[2].toLowerCase())
    return [shared[1] + ' ' + shared[3], shared[2] + ' ' + shared[3]];
  const parts = question
    .split(/\s+(?:and|as well as)\s+(?=(?:(?:from|by|at|in|on)\s+)?(?:who|what|which|where|when|how)\b)/i)
    .map((part) => part.replace(/[,;?\s]+$/, '').trim())
    .filter(Boolean);
  if (parts.length < 2 || parts.length > 5) return [];
  const types = parts.map(classify);
  if (types.every((t) => !t) || types.every((t) => t === 'roster') || types.every((t) => t === 'location'))
    return [];
  return parts;
}

export function combineAnswers(question, results, elapsedMs) {
  const trace = results.flatMap((r) => r.trace);
  const missing = results.find((r) => r.status !== 'supported');
  if (missing)
    return {
      question,
      status: 'no_evidence',
      answer: 'The archive does not establish every requested fact. ' + missing.answer,
      claims: [],
      evidence: [],
      paths: [],
      trace,
      retrieval: { seeds: [], expanded: [] },
      ablationEdgeId: null,
      elapsedMs,
    };
  const unique = (rows, key) => [...new Map(rows.map((r) => [key(r), r])).values()];
  const evidence = unique(
    results.flatMap((r) => r.evidence),
    (r) => r.id
  );
  const index = new Map(evidence.map((r, i) => [r.id, i + 1]));
  const answers = results.map((r) =>
    r.answer.replace(/\[(\d+)\]/g, (_, n) => '[' + index.get(r.evidence[Number(n) - 1].id) + ']')
  );
  return {
    question,
    status: 'supported',
    answer: [...new Set(answers)].join(' '),
    evidence,
    claims: unique(
      results.flatMap((r) => r.claims),
      (r) => r.evidenceIds.join('/')
    ),
    paths: unique(
      results.flatMap((r) => r.paths),
      (p) => p.edges.join('/')
    ),
    trace,
    ablationEdgeId: null,
    retrieval: {
      seeds: unique(
        results.flatMap((r) => r.retrieval.seeds),
        (r) => r.id
      ),
      expanded: [...new Set(results.flatMap((r) => r.retrieval.expanded))],
    },
    elapsedMs,
  };
}
