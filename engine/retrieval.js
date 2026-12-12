import { encode, knownConcept } from './features.js';
import { crewRole, durationRecord, missingAttribute, outsideNamedMission, queryWords, timeQuestion } from './questions.js';
import { factRequest, requestedPeople, rosterRequest } from './fact-requests.js';
import { findFacts } from './fact-evidence.js';
import { combineAnswers, independentClauses, visiblyCovers } from './compound.js';
import { passageRequest, fromPassageIndex } from './passage-index.js';
import { purposeRequest } from './purpose.js';
import { functionRequest, findFunction } from './system-function.js';
import { equipmentActionRequest, findEquipmentAction } from './equipment-action.js';

export const investigations = [
  { id: 'lifeboat', shortLabel: 'The lifeboat', question: 'Why did Aquarius become the crew’s lifeboat?' },
  { id: 'carbon', shortLabel: 'Cabin air', question: 'How did the crew adapt the square carbon dioxide filters?' },
  { id: 'trajectory', shortLabel: 'Return trajectory', question: 'How did the crew restore a free-return trajectory?' },
  { id: 'reentry', shortLabel: 'Reentry power', question: 'How did Odyssey regain power for reentry?' },
];

const textSearch = `MATCH (e:Event)
SEARCH e IN (FULLTEXT INDEX event_text FOR $terms LIMIT 8) SCORE AS score
RETURN e.id AS id, score ORDER BY score DESC, id`;
const vectorSearch = `MATCH (e:Event)
SEARCH e IN (VECTOR INDEX event_vector FOR $vector LIMIT 8) SCORE AS score
RETURN e.id AS id, score ORDER BY score DESC, id`;

// Only typed investigative relations connect evidence. Including common people
// or the same bibliography page as an intermediate can invent a spurious cause.
const traverse = `MATCH p=(seed:Event)-[*1..3]-(e:Event)
WHERE seed.id IN $seeds AND e <> seed
  AND all(r IN relationships(p) WHERE r.role = 'evidence' AND NOT r.id IN $excluded)
RETURN seed.id AS seed, e.id AS id, length(p) AS hops,
       [n IN nodes(p) | n.id] AS nodes, [r IN relationships(p) | r.id] AS edges
ORDER BY hops, id`;
const citations = `MATCH (e:MissionNode)-[r:DOCUMENTED_BY]->(s:Source)
WHERE e.id IN $ids AND NOT r.id IN $excluded AND s.id = e.sourceId
RETURN e.id AS id, e.label AS title, e.summary AS text, e.time AS time,
       s.id AS sourceId, s.title AS sourceTitle, s.url AS sourceUrl,
       e.loc AS loc, e.sourceFragment AS sourceFragment
ORDER BY id`;
const manifest = `MATCH (e:Event)-[r:CARRIED]->(p:Person)
WHERE e.id IN $candidates AND NOT r.id IN $excluded
RETURN e.id AS seed, p.id AS person, r.id AS edge ORDER BY seed, person`;
const attribution = `MATCH (e:Event)-[r]->(p:Person)
WHERE e.id IN $candidates AND type(r) IN $types AND NOT r.id IN $excluded
RETURN r.id AS edge ORDER BY edge`;

function fuse(textHits, vectorHits) {
  const byId = new Map();
  for (const [channel, rows, weight] of [['fulltext', textHits, 1.25], ['vector', vectorHits, 1]]) {
    rows.forEach((row, i) => {
      let item = byId.get(row.id);
      if (!item) {
        item = { id: row.id, score: 0, channels: [] };
        byId.set(row.id, item);
      }
      item.score += weight / (12 + i + 1);
      item.channels.push(channel);
      item[channel + 'Score'] = row.score;
    });
  }
  return [...byId.values()].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

function compileAnswer(evidence, question, edgeIndex, duration) {
  const seed = evidence[0];
  const byId = new Map(evidence.map(item => [item.id, item]));
  const edges = [...new Set(evidence.flatMap(item => item.path.edges))]
    .map(id => edgeIndex.get(id)).filter(edge => byId.has(edge.from) && byId.has(edge.to));
  let selected = [seed];
  if (duration) {
    selected = [duration];
  } else if (/^why\b/i.test(question)) {
    const previous = evidence.slice(1).filter(e => e.time && e.time < seed.time)
      .sort((left, right) => left.time.localeCompare(right.time));
    selected = [...previous.slice(0, 2), seed];
  } else if (/^how\b/i.test(question) && !/^how (?:long|much|many|high|far)/i.test(question)) {
    // Derive a method from the recorded direction of implementation, remedy
    // or prerequisite edges. Include a measured outcome only when it survived traversal.
    const remedies = edges.filter(edge => edge.from === seed.id && edge.type === 'ADDRESSED_BY').map(edge => edge.to);
    const relevant = edges.filter(edge => edge.from === seed.id || edge.to === seed.id ||
      (edge.type === 'IMPLEMENTED_AS' && remedies.includes(edge.to)));
    const method = ['IMPLEMENTED_AS', 'ADDRESSED_BY', 'ENABLED', 'REVERSED_BY']
      .map(type => relevant.find(edge => edge.type === type)).find(Boolean);
    if (method) selected = [byId.get(method.from), byId.get(method.to)];
    const result = edges.find(edge => edge.type === 'VERIFIED_BY' && selected.some(row => row.id === edge.from));
    if (result) selected.push(byId.get(result.to));
  } else if (/\b(?:effective|worked|success|improv\w*|verif\w*|measur\w*|outcome)\b/i.test(question)) {
    const result = edges.find(edge => edge.type === 'VERIFIED_BY');
    if (result) selected = [byId.get(result.from), byId.get(result.to)];
  }
  const claims = selected.map(item => ({ text: item.text, evidenceIds: [item.id] }));
  const answer = selected.map(item => {
    const explicitClock = /\b\d{1,3}:\d\d\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}\b/i.test(item.text);
    const time = timeQuestion.test(question) && item.time && !explicitClock ? 'Mission elapsed time was ' + item.time + '. ' : '';
    return time + item.text + ' [' + (evidence.indexOf(item) + 1) + ']';
  }).join(' ');
  return { answer, claims };
}

export function investigate(read, graph, vocabulary, input, options = {}) {
  const started = performance.now();
  const question = investigations.find(preset => preset.id === input)?.question ?? String(input ?? '').trim();
  const excluded = options.excludeEdgeIds ?? [];
  if (!Array.isArray(excluded) || excluded.some(id => typeof id !== 'string')) {
    throw new Error('Excluded relationships must be a list of IDs.');
  }
  if (question.length > 1500) throw new Error('Please keep the investigation under 1,500 characters.');
  const trace = [];
  function step(stage, cypher, params) {
    const result = read(cypher, params);
    trace.push({ stage, cypher, params, rows: result.rows.length, elapsedMs: result.elapsed_ms });
    return result.rows;
  }
  function abstain(message) {
    return { question, status: 'no_evidence', answer: message, claims: [], evidence: [], paths: [], trace,
      retrieval: { seeds: [], expanded: [] }, ablationEdgeId: null, elapsedMs: performance.now() - started };
  }
  const people = graph.nodes.filter(node => node.kind === 'person');
  if (!options.singleClause) {
    const parts = independentClauses(question, clause => rosterRequest(clause,people,crewRole(clause)) ? 'roster' : factRequest(clause)?.type);
    if (parts.length) {
      const results=[];
      for(const part of parts){
        const row=investigate(read,graph,vocabulary,part,{...options,singleClause:true,requireGrounding:true});
        results.push(row);
        if(row.status!=='supported')break;
      }
      if (/(?:\band\s+(?:(?:then|also|later)\s+)?|[?;]\s+)(?:which|what)\s+(?:other|remaining|different)\b/i.test(question) && results.length===2) {
        const [a,b]=results.map(r=>r.retrieval?.passage);
        if(a&&b&&a.noun===b.noun&&a.identifiers.some(id=>b.identifiers.includes(id))){
          const missing=abstain('The two cited events involve the same identifier. They do not establish another device.');
          missing.trace=results.flatMap(r=>r.trace);
          return missing;
        }
      }
      const combined=combineAnswers(question,results,performance.now()-started);
      if(/^why\b/i.test(question)&&combined.status==='supported'){
        // Preserve the connected account only after independently proving every
        // clause. Each visible passage must still appear under its own source.
        const narrative=investigate(read,graph,vocabulary,question,{...options,singleClause:true});
        if(narrative.status==='supported' && visiblyCovers(combined.claims,narrative))
          return {...narrative,trace:[...combined.trace,...narrative.trace],elapsedMs:performance.now()-started,
            retrieval:{...narrative.retrieval,verifiedClauses:combined.retrieval.verifiedClauses}};
      }
      return combined;
    }
  }
  const objectRequest = passageRequest(question);
  // In "which fan did the engineer restart", the profession is the actor
  // named by the question. The unknown is the object, not a roster member.
  const roster = objectRequest?.actor.length ? null : rosterRequest(question, people, crewRole(question));
  const primary = roster ? null : (functionRequest(question,graph) ?? factRequest(question) ?? (options.requireGrounding ? purposeRequest(question) : null));
  const passage = !roster && (!primary || primary.type === 'milestone') ? objectRequest : null;
  const request = primary?.type==='milestone' && passage?.date ? passage
    : (primary ?? passage ?? (!roster ? equipmentActionRequest(question,graph) : null));
  const equipmentRequest = request?.type === 'systemFunction' || request?.type === 'equipmentAction';
  const searchText = roster ? question + ' crew manifest roster launch departure pilot commander' : question;
  const tokens = [...new Set(queryWords(searchText, vocabulary))];
  if (!tokens.length) return abstain('Enter a mission event, person or system to look for a cited record.');
  const terms = tokens.map(token => '"' + token + '"').join(' OR ');
  const textHits = step('Full-text search', textSearch, { terms });
  const vectorHits = step('Vector search', vectorSearch, { vector: encode(tokens.join(' ')) });
  if (outsideNamedMission(question, graph.sources)) return abstain('The named mission is outside this archive.');
  if (/\b(?:what if|suppos(?:e|ing)|hypothetic\w*|guarantee\w*|(?:would|could|might) have|would\b[^?.]{0,120}\b(?:have|if)|if\b[^?.]{0,120}\b(?:would|could|might))\b/i.test(question)) {
    return abstain('These flight records document what happened. They cannot establish the outcome of that hypothetical scenario.');
  }
  const recognized = tokens.filter(term => vocabulary.has(term) || knownConcept(term)).length;
  const enoughContext = recognized / tokens.length >= 0.55;
  const unrelated = !textHits.length && (vectorHits[0]?.score ?? 0) < 0.68;
  if ((unrelated && !roster && !passage && !equipmentRequest) || (!roster && !request && (!enoughContext || missingAttribute(question, vocabulary)))) {
    return abstain('The archive does not provide enough evidence to answer this question.');
  }
  const ranking = fuse(textHits, vectorHits);
  if (!ranking.length && !equipmentRequest) return abstain('No cited record matched this investigation.');
  if (options.requireGrounding && !roster && !request)
    return abstain('A related event was found, but no cited passage establishes this part of the compound question.');
  if (roster) {
    const walks = step('Crew manifest traversal', manifest, { candidates: ranking.map(item => item.id), excluded });
    const anchor = ranking.find(hit => walks.some(walk => walk.seed === hit.id));
    if (!anchor) return abstain('The archived crew manifest does not establish this assignment.');
    const peopleAtAnchor = people.filter(p => walks.some(w => w.seed === anchor.id && w.person === p.id));
    const selected = new Set(requestedPeople(roster, peopleAtAnchor).map(p => p.id));
    if (!selected.size) return abstain('The cited roster does not cover every requested person or role.');
    const crew = walks.filter(walk => walk.seed === anchor.id && selected.has(walk.person));
    const ids = [anchor.id, ...new Set(crew.map(walk => walk.person))];
    const verified = step('Source verification', citations, { ids, excluded });
    const rows = new Map(verified.map(record => [record.id, record]));
    if (!ids.every(id => rows.has(id))) return abstain('The archived crew manifest is missing a required citation.');
    const paths = crew.map(walk => ({ nodes: [walk.seed, walk.person], edges: [walk.edge] }));
    const evidence = ids.map((id, i) => {
      const row = rows.get(id);
      return { ...row, loc: row.loc || '', sourceUrl: row.sourceUrl + (row.sourceFragment || ''),
        origin: i ? 'graph' : 'seed', channels: i ? ['graph'] : anchor.channels,
        reason: i ? 'Named participant connected by CARRIED.' : 'Matching flight record with a crew manifest.',
        path: i ? paths.find(path => path.nodes[1] === id) : { nodes: [id], edges: [] } };
    });
    const assignments = evidence.slice(1);
    const answer = roster.all
      ? 'This flight record links ' + assignments.length + ' crew members. ' + assignments.map((p, i) => p.title + ' [' + (i + 2) + ']').join(', ') + '.'
      : assignments.map((p, i) => p.title + ' — ' + p.text + ' [' + (i + 2) + ']').join(' ');
    return { question, status: 'supported', answer, evidence, paths, trace, ablationEdgeId: null,
      claims: assignments.map(p => ({ text: p.text, evidenceIds: [p.id] })),
      retrieval: { seeds: [anchor], expanded: assignments.map(p => p.id) }, elapsedMs: performance.now() - started };
  }
  if (request) {
    const attributionEdges = request.type === 'actor' && request.action
      ? new Set(step('Action attribution traversal', attribution, {
          candidates: ranking.map(hit => hit.id), types: request.action.edges, excluded
        }).map(row => row.edge))
      : new Set();
    let result = request.type === 'systemFunction' ? findFunction(request,step,excluded)
      : request.type === 'equipmentAction' ? findEquipmentAction(request,step,excluded)
      : request.type === 'passage' ? fromPassageIndex(request,graph) : findFacts(question, request, graph, ranking, attributionEdges, excluded);
    if (result.reason && passage && request !== passage) result=fromPassageIndex(passage,graph);
    if (result.reason) return abstain(result.reason);
    const verified = step('Source verification', citations, { ids: result.ids, excluded });
    const records = new Map(verified.map(record => [record.id, record]));
    if (result.ids.some(id => !records.has(id))) return abstain('A record required for this answer has no available source link.');
    if (equipmentRequest && result.subclaims.some(claim =>
      !claim.evidenceIds.every(id => records.get(id)?.text.includes(claim.text))))
      return abstain('The verified source record does not contain the stated equipment claim.');
    const evidence = result.ids.map(id => {
      const record = records.get(id), hit = ranking.find(item => item.id === id);
      const path = result.paths.find(path => path.nodes.at(-1) === id);
      return { ...record, loc: record.loc || '', sourceUrl: record.sourceUrl + (record.sourceFragment || ''),
          origin: path ? 'graph' : 'seed', channels: path ? ['graph'] : result.indexed ?
            [...(hit?.channels ?? []),'passage index'] : hit?.channels ?? ['record label'],
          reason: result.contextIds?.includes(id) ? (result.contextReason ?? 'Connected source naming the project for this event.') :
            path ? 'Participant linked to the documented action.' : 'The cited record supplies a requested fact.',
        path: path ?? {nodes:[id],edges:[]} };
    });
    const actorSource = id => '[' + (result.ids.indexOf(id) + 1) + ']';
    const names = (result.actors ?? []).map(id => records.get(id).title + ' ' + actorSource(id));
      const answer = (names.length ? names.join(', ') + '. ' : '') + evidence.filter(r => !result.actors?.includes(r.id) && !result.contextIds?.includes(r.id))
      .map(r => (result.excerpts?.[r.id] ?? r.text) + ' ' + actorSource(r.id)).join(' ') +
      (result.groupOnly ? ' The record credits the group and does not identify an individual.' : '');
    return { question, status: 'supported', answer, evidence, paths:result.paths, trace, ablationEdgeId:result.ablationEdgeId ?? null,
      claims:result.subclaims ?? evidence.map(r => ({text:result.excerpts?.[r.id] ?? r.text,evidenceIds:[r.id]})),
      retrieval:{...(result.verifiedClauses?{verifiedClauses:result.verifiedClauses}:{}),...(result.indexed?{passage:result.indexed}:{}),seeds:evidence.filter(r=>r.origin==='seed').map(row=>ranking.find(r=>r.id===row.id) ??
        {id:row.id,channels:row.channels}), expanded:result.paths.map(p=>p.nodes.at(-1))},
      elapsedMs:performance.now()-started };
  }
  const seed = ranking[0];
  const seedIds = [seed.id];
  const paths = step('Graph traversal', traverse, { seeds: seedIds, excluded });
  const rankOrder = new Map(ranking.map((hit, i) => [hit.id, i]));
  const edgeIndex = new Map(graph.edges.map(edge => [edge.id, edge]));
  const nodeIndex = new Map(graph.nodes.map(node => [node.id, node]));
  function priority(path) {
    const rank = rankOrder.get(path.id);
    const verified = path.edges.some(id => edgeIndex.get(id)?.type === 'VERIFIED_BY');
    return 1 / path.hops + (rank === undefined ? 0 : 0.25 / (rank + 1)) + (verified ? 0.2 : 0);
  }
  const bestPaths = new Map();
  for (const path of [...paths].sort((a, b) => priority(b) - priority(a) || a.id.localeCompare(b.id))) {
    if (!bestPaths.has(path.id)) bestPaths.set(path.id, path);
  }
  const confirmed = step('Source verification', citations, { ids: [...seedIds, ...bestPaths.keys()], excluded });
  const records = new Map(confirmed.map(row => [row.id, row]));
  if (!records.has(seed.id)) return abstain('The strongest matching record has no available source link.');
  // A connected finding is included only if all observations on its path have citations.
  const accepted = [...bestPaths.values()].filter(path => path.nodes.every(id => records.has(id))).slice(0, 3);
  const evidence = [seed.id, ...accepted.map(path => path.id)].map(id => {
    const record = records.get(id), path = bestPaths.get(id), isSeed = id === seed.id;
    const labels = path?.edges.map(edgeId => edgeIndex.get(edgeId)?.type) || [];
    const reason = isSeed ? 'Highest fused rank from the mission indexes.'
      : 'Connected to ' + nodeIndex.get(seed.id).label + ' through ' + labels.join(' → ') + '.';
    return { ...record, sourceUrl: record.sourceUrl + (record.sourceFragment || ''),
      origin: isSeed ? 'seed' : 'graph', channels: isSeed ? [...seed.channels] : ['graph'], reason,
      path: isSeed ? { nodes: [id], edges: [] } : { nodes: path.nodes, edges: path.edges },
    };
  });
  const ablationEdgeId = accepted.flatMap(path => path.edges.slice(-1))
    .find(edge => accepted.some(path => paths.filter(p => p.id === path.id).every(p => p.edges.includes(edge)))) ?? null;
  const duration = durationRecord(question, evidence, graph);
  if (duration === null) return abstain('The retrieved records do not give a duration for the event named in this question.');
  if (timeQuestion.test(question) && !duration) {
    const anchor=evidence[0];
    const hasExplicitTime=/\b\d{1,3}:\d\d\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}\b/i.test(anchor.text);
    // A timestamp can anchor the preceding event while its source describes a later observation.
    if ((!anchor.time && !hasExplicitTime) || (!hasExplicitTime && /^After\s+[^,]+,/i.test(anchor.text) &&
        /\b(?:photograph\w*|camera|observ\w*|saw|see)\b/i.test(question))) {
      return abstain('The case does not give a time for the specific action named in the question.');
    }
  }
  return {
    question, status: 'supported', ...compileAnswer(evidence, question, edgeIndex, duration), evidence,
    paths: accepted.map(({ nodes, edges }) => ({ nodes, edges })), trace, ablationEdgeId,
    retrieval: { seeds: [seed], expanded: accepted.map(p => p.id) }, elapsedMs: performance.now() - started,
  };
}
