import { coordinatedDates, milestoneRequest } from './milestones.js';
import { documentedRelationRequest } from './documented-relations.js';
import { passageClauses } from './passage-index.js';
import { coincidentRequest } from './coincident-events.js';

// Split explicit independent questions only. A list of roles or requested
// places is resolved together by its own evidence validator.
export function independentClauses(question, classify) {
  const dated = coordinatedDates(question);
  if (dated) return dated;
  if (milestoneRequest(question)?.joint) return [];
  if (documentedRelationRequest(question)?.joint) return [];
  if (coincidentRequest(question)?.joint) return [];
  const passages = passageClauses(question);
  if (passages) return passages;
  const shared = question.match(
    /^\s*(when|where)\s+and\s+(when|where)\s+((?:did|does|do|is|are|was|were|has|have|had)\b.+)/i
  );
  if (shared && shared[1].toLowerCase() !== shared[2].toLowerCase())
    return [shared[1] + ' ' + shared[3], shared[2] + ' ' + shared[3]];
  const parts = question
    .split(/(?:,?\s+(?:and|as well as)\s+(?:(?:then|also|later)\s+)?|[?;]\s+)(?=(?:(?:from|by|at|in|on|for|to)\s+)?(?:who|what|which|where|when|how)\b)/i)
    .map((part) => part.replace(/[,;?\s]+$/, '').trim())
    .filter(Boolean);
  if (parts.length < 2) return [];
  // In "where did X land and on what date?", the second request borrows
  // its event from the first. An isolated calendar date has no subject.
  for (let i = 1; i < parts.length; i++) {
    if (/^(?:on |at |in )?(?:what|which) (?:(?:calendar|mission) )?(?:date|day|year|time)$/i.test(parts[i])) {
      const event = parts[i - 1].match(/\b(?:did|does|do|was|were|is|are|had|has|have)\b.+/i)?.[0];
      if (event) parts[i] += ' ' + event;
    }
  }
  const types = parts.map(classify);
  if (types.every((t) => t === 'roster') || types.every((t) => t === 'location'))
    return [];
  return parts;
}

export function visiblyCovers(claims, result) {
  const quoted=[...result.answer.matchAll(/([\s\S]*?)\[(\d+)\]/g)]
    .map(m=>({text:m[1],id:result.evidence[Number(m[2])-1]?.id}));
  return claims.every(claim=>claim.evidenceIds.every(id=>quoted.some(q=>q.id===id&&q.text.includes(claim.text))));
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
  const chunks = [];
  for (const result of results) {
    let end = 0;
    for (const match of result.answer.matchAll(/([\s\S]*?)\[(\d+)\]([.!?]?)/g)) {
      const record = result.evidence[Number(match[2]) - 1];
      const phrase = match[1].trim();
      const earlier = chunks.filter((chunk) => chunk.id === record.id);
      if (!earlier.some((chunk) => chunk.phrase.includes(phrase))) {
        // A second clause can select a sentence already quoted from this record.
        // Preserve other citation anchors, including the separately named person.
        for (const chunk of earlier) if (phrase.includes(chunk.phrase)) chunk.redundant = true;
        chunks.push({ id: record.id, phrase, text: phrase + ' [' + index.get(record.id) + ']' + match[3] });
      }
      end = match.index + match[0].length;
    }
    const tail = result.answer.slice(end).trim();
    if (tail && !chunks.some((chunk) => chunk.text === tail)) chunks.push({ text: tail });
  }
  return {
    question,
    status: 'supported',
    answer: chunks
      .filter((chunk) => !chunk.redundant)
      .map((chunk) => chunk.text)
      .join(' '),
    evidence,
    claims: unique(
      results.flatMap((r) => r.claims),
      (r) => JSON.stringify([r.evidenceIds,r.text])
    ),
    paths: unique(
      results.flatMap((r) => r.paths),
      (p) => p.edges.join('/')
    ),
    trace,
    ablationEdgeId: null,
    retrieval: {
      verifiedClauses: results.map(r=>({question:r.question, evidenceIds:r.evidence.map(e=>e.id)})),
      seeds: unique(
        results.flatMap((r) => r.retrieval.seeds),
        (r) => r.id
      ),
      expanded: [...new Set(results.flatMap((r) => r.retrieval.expanded))],
    },
    elapsedMs,
  };
}
