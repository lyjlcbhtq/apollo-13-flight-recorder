import { mentions, words } from './features.js';
import { hasIdentifier, hasLocation, nameMentions } from './fact-requests.js';
import { equipmentTags } from './attributes.js';
import { findMilestone } from './milestones.js';
import { findDocumentedRelations } from './documented-relations.js';
import { findRelative } from './relative-position.js';
import { findPurpose } from './purpose.js';
import { findMaterial } from './materials.js';
import { findCoincident } from './coincident-events.js';

const noise = new Set(
  (
    'individual person member held camera originally actual actually planned intended origin destination ' +
    'location site place center centre what name numbered number serial registration identifier part model named ' +
    'lift off launch depart team original heading team first last tell find document according flight ' +
    'vessel ship boat aircraft airplane aeroplane helicopter information give company corporation manufacturer ' +
    'exact measured maximum minimum precise measurement much many number what team individual based located established'
  ).split(' ')
);
const similar = [
  ['vehicle','craft','spacecraft','vessel'],
  ['left', 'leave', 'depart', 'departure', 'departed', 'launch', 'launched', 'liftoff'],
  ['collect', 'collected', 'recover', 'recovered', 'recovery', 'retrieve', 'retrieved', 'pickup'],
  ['return', 'returned', 'home', 'splashdown', 'landing', 'landed', 'arrive', 'arrival', 'arrived'],
  ['damage', 'damaged', 'missing', 'cracked'],
  ['photo', 'photograph', 'picture', 'pictured', 'photographed', 'camera'],
  ['call', 'called', 'radio', 'radioed', 'report', 'reported', 'contact', 'contacted', 'notify', 'notified'],
  ['see', 'saw', 'observed', 'spot', 'spotted', 'witnessed'],
  ['problem', 'accident', 'incident', 'issue', 'emergency'],
  ['assemble', 'assembly', 'assembled', 'assembling', 'assemblies'],
  ['build', 'built', 'construction', 'constructed', 'construct'],
  ['complete', 'completed', 'completion', 'finished', 'finish'],
  ['publish', 'published', 'publication', 'publishing'],
  ['install', 'installed', 'installation', 'installing'],
  ['beside', 'alongside', 'near', 'next'],
  ['operate', 'operated', 'operating'],
];
function root(word) {
  const family = similar.find((group) => group.includes(word));
  if (family) return family[0];
  return word.replace(/(?:ing|ed)$/, '').replace(/e$/, '');
}
function content(text) {
  return new Set(words(text).map(root));
}
function subjectFits(subject, sources, exact = false) {
  const recorded = new Set(
    sources.flatMap((node) => words([node.summary, node.label, node.aliases].join(' ')))
  );
  const stems = new Set([...recorded].map(root));
  return subject.every((word) => stems.has(root(word)) || (!exact && mentions(word, recorded)));
}
function sentenceParts(text) {
  // A decimal or a mission timestamp does not split a sentence.
  return text.split(/(?<=[.!?])\s+(?=[A-Z“])|;\s*/u).filter(Boolean);
}
function detailClauses(text, strict) {
  const clauses = sentenceParts(text).flatMap((sentence) =>
    sentence.split(
      /,?\s+(?:whereas|while|but)\s+|,?\s+and\s+(?=(?:the\s+)?(?:battery|channel|sensor|unit|tank|pump)\s+(?:[a-z]|\d+)\b)/i
    )
  );
  if (!strict) return clauses;
  // Keep coordinated subjects intact ("the lamp and the curtain fell").
  // Split two assertions ("the lamp measured 5 V and the fan was idle").
  return clauses.flatMap((clause) => {
    const pieces = clause.split(
      /,?\s+and\s+(?=(?:the|a|an|another)\s+(?:[a-z-]+\s+){1,4}(?:was|were|is|are|had|has|[a-z]+ed)\b)/i
    );
    return pieces.reduce((result, piece) => {
      const last = result.at(-1);
      if (last && !/\b(?:was|were|is|are|had|has|took|saw|sent|read|[a-z]+ed)\b/i.test(last))
        result[result.length - 1] += ' and ' + piece;
      else result.push(piece);
      return result;
    }, []);
  });
}
const unobserved =
  /\b(?:planned|intended|expected|proposed|scheduled|hoped|aimed)\s+to\b|\b(?:could|might|would)\s+(?:have\s+)?(?:take|reach|record|collect|measure|operate|transmit)\b/i;
function topicalScore(question, node, action) {
  const query = [
    ...new Set(
      words(question)
        .filter((w) => !noise.has(w) && !action?.question.test(w))
        .map(root)
    ),
  ];
  if (!query.length) return 0.5;
  const literal = content(node.summary + ' ' + node.label);
  const searchable = content(node.aliases ?? '');
  return (
    query.reduce((sum, word) => sum + (literal.has(word) ? 1 : searchable.has(word) ? 0.4 : 0), 0) /
    query.length
  );
}
function strongCandidates(question, graph, ranking, request) {
  const events = new Map(graph.nodes.filter((n) => n.kind === 'event').map((n) => [n.id, n]));
  const candidates = ranking.map((r, i) => ({ node: events.get(r.id), rank: i })).filter((r) => r.node);
  if (request.type !== 'actor') {
    const query = question.toLowerCase();
    for (const node of graph.nodes.filter(
      (n) => n.kind !== 'event' && query.includes(n.label.toLowerCase())
    )) {
      candidates.push({ node, rank: -1 });
    }
  }
  return candidates
    .map((r) => ({ ...r, fit: topicalScore(question, r.node, request.action) }))
    .sort((a, b) => b.fit - a.fit || a.rank - b.rank);
}
function namedClass(request, text) {
  // An unidentified vessel or manufacturer establishes a class, not an identity.
  return sentenceParts(text).some((sentence) => {
    const match = request.pattern.exec(sentence);
    if (!match) return false;
    const after = sentence.slice(match.index + match[0].length);
    const before = sentence.slice(0, match.index);
    return (
      /^\s*(?:(?:was|is|named|called)\s+)?(?:the\s+)?[A-Z][\p{L}\d-]+/u.test(after) ||
      /[A-Z][\p{L}-]+(?:\s+[A-Z][\p{L}-]+)*,?\s+(?:the|a|an)\s+(?:recovery\s+)?$/u.test(before) ||
      /\b(?:USS|HMS|USNS)\s+[A-Z]/.test(sentence)
    );
  });
}
function findActor(question, request, candidates, graph, attributionEdges) {
  const action = request.action;
  if (!action) return { reason: 'The case does not establish the requested participant and action.' };
  const people = graph.nodes.filter((n) => n.kind === 'person');
  const eligible = candidates
    .map((candidate) => {
      const { node } = candidate;
      const sentences = sentenceParts(node.summary).filter((s) => action.source.test(s));
      const links = graph.edges
        .filter((e) => e.from === node.id && attributionEdges.has(e.id))
        .map((edge) => ({ edge, person: people.find((p) => p.id === edge.to) }))
        .filter((link) => link.person);
      const bestSentence = Math.max(
        0,
        ...sentences.map((s) => topicalScore(question, { summary: s, label: '', aliases: '' }, action))
      );
      return { ...candidate, sentences, links, fit: 0.65 * candidate.fit + 0.35 * bestSentence };
    })
    .filter((c) => c.sentences.length || c.links.length)
    .sort((a, b) => b.fit - a.fit || a.rank - b.rank);
  const best = eligible[0];
  if (!best || best.fit < 0.28)
    return { reason: 'The case does not connect a named participant to this action and subject.' };
  const subject = words(question).filter((word) => !noise.has(word) && !action.question.test(word));
  if (!subjectFits(subject, [best.node]))
    return { reason: 'The action is recorded, but its subject does not match the requested detail.' };
  const askedVerb = action.question.exec(question);
  const mentionedObject = askedVerb
    ? nameMentions(question.slice(askedVerb.index + askedVerb[0].length), people)
    : [];
  if (
    mentionedObject.some(
      (person) =>
        !best.sentences.some((sentence) => {
          const verb = action.source.exec(sentence);
          return nameMentions(sentence.slice(verb.index + verb[0].length), people).some(
            (p) => p.id === person.id
          );
        })
    )
  )
    return { reason: 'The record does not attribute that action toward the person named in the question.' };
  if (eligible[1] && Math.abs(best.fit - eligible[1].fit) < 0.025 && !/\b(?:first|last)\b/i.test(question))
    return {
      reason: 'Several records match the action. The question does not distinguish a single attribution.',
    };
  const direct = [];
  for (const sentence of best.sentences) {
    const match = action.source.exec(sentence);
    const before = sentence
      .slice(0, match.index)
      .split(/[,;]|\b(?:that|while|when|then)\b/i)
      .at(-1);
    const passive = sentence.slice(match.index + match[0].length).match(/^\s+by\s+([^,.!?;]+)/i);
    const named = nameMentions(passive ? passive[1] : before, people);
    // An explicit subject takes precedence over a participant on another clause.
    for (const person of named)
      direct.push({ person, edge: best.links.find((link) => link.person.id === person.id)?.edge });
    if (direct.length && /\bfirst\b/i.test(question)) break;
  }
  const attributable = direct.length ? direct : best.links;
  if (!attributable.length) {
    const creditsGroup = best.sentences.some((sentence) => {
      const verb = action.source.exec(sentence);
      const subject = sentence
        .slice(0, verb.index)
        .split(/[,;]|\bthen\b/i)
        .at(-1);
      return /\b(?:crew|team|group|controllers|mission control)\b/i.test(subject);
    });
    if (creditsGroup && !request.individual) return { ids: [best.node.id], paths: [], groupOnly: true };
    return {
      reason: creditsGroup
        ? 'The matching record credits the group. It does not identify the individual responsible for this action.'
        : 'The matching record does not identify a participant responsible for this action.',
    };
  }
  const identities = [...new Map(attributable.map((p) => [p.person.id, p])).values()];
  return {
    ids: [best.node.id, ...identities.map((s) => s.person.id)],
    actors: identities.map((s) => s.person.id),
    paths: identities
      .filter((s) => s.edge)
      .map((s) => ({ nodes: [best.node.id, s.person.id], edges: [s.edge.id] })),
  };
}

const placeLanguage = new Set(
  words(
    'leave left takeoff take took off depart departed departure launch launched liftoff ' +
      'set out start started begin began end ended up arrive arrived arrival land landed landing ' +
      'reach reached targeted scheduled destination home head headed down return voyage journey ' +
      'trip party team landing region port facility base goal go going travel bound'
  ).map(root)
);

function placeSubjectFits(question, sources) {
  const subject = words(question).filter((word) => !noise.has(word) && !placeLanguage.has(root(word)));
  return subjectFits(subject, sources);
}

export function findFacts(question, request, graph, ranking, attributionEdges, excluded = []) {
  if (request.type === 'composition') return findMaterial(request, graph);
  if (request.type === 'coincident') return findCoincident(request, graph);
  if (request.type === 'relative') return findRelative(request, graph);
  if (request.type === 'purpose') return findPurpose(request, graph);
  const candidates = strongCandidates(question, graph, ranking, request);
  if (request.type === 'milestone') return findMilestone(request, candidates, graph, excluded);
  if (request.type === 'documentedRelation') return findDocumentedRelations(request, candidates, graph);
  if (request.type === 'actor') return findActor(question, request, candidates, graph, attributionEdges);
  if (request.type === 'attribute') {
    const tags = request.exactSubject ? equipmentTags(question) : [];
    const matchedPairs=[];
    if(request.vehiclePair){
      const ranked=new Set(candidates.map(c=>c.node.id));
      for(const node of graph.nodes.filter(n=>n.kind==='event'&&!ranked.has(n.id)))candidates.push({node});
    }
    for (const { node } of candidates) {
      if(request.vehiclePair&&!/\b(?:two|both|pair of) (?:craft|vehicles?|vessels?|aircraft|ships?)\b/i.test(node.summary)){
        const flatten=s=>' '+s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
        const description=flatten(node.summary);
        const named=graph.nodes.filter(n=>n.kind!=='event'&&n.kind!=='person'&&
          /\b(?:modules?|spacecraft|aircraft|vehicles?|vessels?|ships?|trucks?|boats?)\b/i.test(n.summary)&&
          n.label.length>1&&description.includes(flatten(n.label)));
        if(named.length!==2)continue;
      }
      const clauses = detailClauses(node.summary, request.exactSubject);
      const sentences = request.splitClause ? clauses.flatMap(request.splitClause) : clauses;
      for (let i = 0; i < sentences.length; i++) {
        const sentence = sentences[i];
        if (!request.matches(sentence) || (request.measured && unobserved.test(sentence))) continue;
        let excerpt = sentence;
        if (!subjectFits(request.subject, [{ summary: sentence }], request.exactSubject)) {
          if (request.sameClause) continue;
          const referring = sentence.match(/^(?:It|Its|The ([a-z-]+))\s+(?:was|is|measured|reached|had)\b/i);
          const refersToPrevious =
            request.priorContext?.(sentence) ||
            (referring &&
              (!referring[1] || words(sentences[i - 1] ?? '').includes(referring[1].toLowerCase())));
          if (!i || !refersToPrevious) continue;
          excerpt = sentences[i - 1] + ' ' + sentence;
          if (!subjectFits(request.subject, [{ summary: excerpt }], request.exactSubject)) continue;
        }
        if (!tags.every((tag) => tag.test(excerpt))) continue;
        const fact={ ids: [node.id], paths: [], excerpts: { [node.id]: excerpt } };
        if(request.vehiclePair)matchedPairs.push(fact);
        else return fact;
      }
    }
    if(matchedPairs.length===1)return matchedPairs[0];
    return { reason: 'No cited passage establishes the requested ' + request.name + '.' };
  }
  if (request.type === 'field') {
    for (const { node } of candidates) {
      const passages = detailClauses(node.summary, true);
      const relevant = passages.find(
        (passage) =>
          namedClass(request, passage) && subjectFits(request.subject, [{ summary: passage }], true)
      );
      if (relevant) return { ids: [node.id], paths: [], excerpts: { [node.id]: relevant } };
    }
    return { reason: 'The case does not name the requested entity in the passage about this event.' };
  }
  if (request.type === 'location') {
    const ids = [];
    for (const slot of request.slots) {
      const found = candidates.find((c) => hasLocation(slot, c.node.summary, question));
      if (!found) return { reason: 'The cited case records do not establish every requested location.' };
      // A named place must belong to an event with the requested subject, or to a
      // recognized departure/destination/arrival question with no additional subject.
      const topicMismatch =
        slot === 'located'
          ? found.fit < Math.max(0.38, (candidates[0]?.fit ?? 0) * 0.72)
          : found.fit < 0.16 && candidates[0]?.fit > 0.65;
      if (topicMismatch) return { reason: 'The available place is attached to a different event.' };
      ids.push(found.node.id);
    }
    const sources = candidates.filter((c) => ids.includes(c.node.id)).map((c) => c.node);
    if (!placeSubjectFits(question, sources))
      return { reason: 'The location records do not connect the requested subject to that place.' };
    return { ids: [...new Set(ids)], paths: [] };
  }
  // A numbered facility must serve the activity in the same source passage.
  const subject = words(question).filter((word) => !noise.has(word) && word !== request.key);
  for (const { node } of candidates) {
    const passage = detailClauses(node.summary, true).find(
      (text) => hasIdentifier(request.key, text) && subjectFits(subject, [{ summary: text }], true)
    );
    if (passage) return { ids: [node.id], paths: [], excerpts: { [node.id]: passage } };
  }
  return { reason: 'The case does not document the requested identifier for that item.' };
}
