// Bind a request for a piece of equipment's purpose to a source assertion
// with that equipment as its subject. Similarity hits alone have no role.
const functionOf = /^what (?:is|was|were|are) (?:the )?(?:function|purpose|job|role) of (.+)$/i;
const usedFor = /^what (?:is|was|were|are) (.+?) (?:(?:used|designed|built) (?:for|to do)|for)$/i;
const withInput = /^what (?:does|do|did) (.+?) (?:use|need|require) (.+?) to do$/i;
const didJob = /^what (?:job|purpose|function|role|task) (?:did|does|do|was|were|is|are) (.+?) (?:perform(?:ing)?|do(?:ing)?|serve)(?: (?:that |which )?(?:depends?|depended|relies|relied) on (.+))?$/i;
const doWith = /^what (?:does|do|did) (.+?) do(?: with (.+))?$/i;
const extraQualifiers = /^(?:what (?:job|function|purpose|role|task)\b|what (?:is|are|was|were) .+ (?:used|built|designed) for\b|what (?:did|does|do) .+ (?:use|need|require) .+ to do\b)/i;
const impossible = /\b(?:not|never|no|without|only if|unless|may|might|could|would|possibly|perhaps|apparently|supposedly|probably|allegedly|unconfirmed|whether|if|planned|proposed|hypothetical|sometimes mistaken|failed|instead of|rather than)\b|n['’]t\b/i;

function phrase(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[-‐‑]/g,' ').replace(/^the\s+/,'')
    .replace(/\b([a-z]{3,})(?<![su])s\b/g,'$1').replace(/\s+/g,' ').trim();
}
function resource(text) {
  return phrase(text.replace(/^(?:the|its|their)\s+/i,'').replace(/\s+(?:supply|feed|input)$/i,''));
}

export function functionRequest(question, graph) {
  const q = question.trim().replace(/[?.!]+$/,'');
  const match = functionOf.exec(q) || usedFor.exec(q) || withInput.exec(q) || didJob.exec(q) || doWith.exec(q);
  if (!match) {
    const scoped = extraQualifiers.test(q) && graph.nodes.some(n =>
      n.kind === 'system' && (' ' + phrase(q) + ' ').includes(' ' + phrase(n.label) + ' '));
    return scoped ? {type:'systemFunction',system:null} : null;
  }
  const subject = phrase(match[1]);
  const entities = graph.nodes.filter(n => n.kind !== 'event' && phrase(n.label) === subject);
  // A crew assignment belongs to the roster handler.
  if (entities.some(n => n.kind === 'person')) return null;
  const system = entities.length === 1 && entities[0].kind === 'system' ? entities[0] : null;
  if (!system && doWith.test(q) && !match[2]) return null;
  return {type:'systemFunction', system:impossible.test(q) ? null : system, input:match[2] ? resource(match[2]) : null};
}

export const linkedObservations = `MATCH (e:Event)-[r]->(n:System), (e)-[c:DOCUMENTED_BY]->(s:Source)
WHERE n.id = $systemId AND r.role = 'context' AND NOT r.id IN $excluded
  AND s.id = e.sourceId AND NOT c.id IN $excluded
RETURN e.id AS id, e.summary AS summary, r.id AS edge ORDER BY id, edge`;

const inputAction = /^(.{1,100}?)\s+(?:uses?|used|requires?|required|(?:depends?|depended|relies|relied) on)\s+(.{1,100}?)\s+(?:in order )?to\s+([a-z][a-z-]*(?:\s+.+)?)$/i;
const design = /^(.{1,100}?)\s+(?:is|are|was|were)\s+(?:used|built|designed)\s+to\s+([a-z][a-z-]*(?:\s+.+)?)$/i;
const inflow = /^(.{1,50}?)\s+(?:flow|feed|supply|delivery)\s+to\s+(.{1,80}?)\s+(?:fell|dropped|stopped|rose|decreased|increased)(?:\s+(?:nearly|almost|sharply|briefly))?(?:\s+(?:to|by)\s+(?:(?:nearly|almost)\s+)?(?:zero|nothing|\d+(?:\.\d+)?(?:\s*(?:%|percent))?))?[.!]?$/i;

function inputs(value) {
  return value.split(/\s*,\s*(?:and\s+)?|\s+and\s+/i).map(resource);
}

function supportsInput(asked, given, denied = false) {
  if (!asked) return true;
  if (/\b(?:either|or)\b/i.test(asked)) return false;
  if (/\b(?:either|or)\b/i.test(given)) {
    // An alternative supply is not required for a positive action. A denial
    // of using either material does rule out each of them.
    if (!denied) return false;
    given = given.replace(/\beither\s+/ig,'').replace(/\s+or\s+/ig,' and ');
  }
  const supplied = new Set(inputs(given));
  return inputs(asked).every(part => part && supplied.has(part));
}

function contradicts(hit, denial) {
  const sameAction = hit.key === denial.key || hit.key.startsWith(denial.key + ' ') ||
    denial.key.startsWith(hit.key + ' ');
  if (!sameAction) return false;
  if (!hit.supply || !denial.supply) return true;
  return supportsInput(hit.supply,denial.supply,true) || supportsInput(denial.supply,hit.supply);
}

function observations(row, request) {
  const target = phrase(request.system.label);
  // A decimal point belongs to the source number, including a leading .5.
  const sentences = row.summary.match(/(?:[^.!?]|\.(?=\d))+[.!?]*/g)?.map(s => s.trim()) ?? [];
  const facts = [];
  for (const [i,sentence] of sentences.entries()) {
    // An explicit denial of a matching role is a reason to withhold even if
    // a second observation asserts it. Modal or conditional prose is weaker.
    const check = sentence.replace(/\b(?:did|does|do)(?: not|n['’]t)\s+|\b(?:not|never)\s+/ig,'');
    if (sentence.endsWith('?') || impossible.test(check) || /[;:]|\b(?:but|whereas|while|although)\b/i.test(check)) continue;
    const assertion = check.replace(/[.!]+$/,'');
    const active = inputAction.exec(assertion);
    const frame = active || design.exec(assertion);
    if (!frame) continue;
    // The infinitive must describe the instrument's own action. A complement
    // that introduces another actor cannot establish that role.
    const action = active ? active[3] : frame[2];
    if (/\b(?:whether|that|which|allow|help|enable|ask|tell|instruct|let|have|cause|force|persuade|order|require|compel|permit|encourage|command|authorize|get)\b/i.test(action)) continue;
    if (/\b(?:to|by|at|of|about|approximately|approx)$|^(?:be|do|make|use)$/i.test(action)) continue;
    // "Make brine" is a direct product. Longer make-complements can assign
    // the action to a different subject ("make workers inspect valves").
    if (/\bmake\b/i.test(action) && !/^make\s+(?:(?:a|an|the)\s+)?[a-z][a-z-]*$/i.test(action)) continue;
    const key = action.toLowerCase().replace(/\b(?:a|an|the)\s+/g,'').replace(/\s+/g,' ').trim();
    const denied = check !== sentence;
    const actor = phrase(frame[1]);
    if (actor === target && (active ? supportsInput(request.input, active[2], denied) : !request.input)) {
      facts.push({text:sentence,key,denied,supply:active?.[2]});
      continue;
    }
    // A short anaphoric pair is allowed only when the preceding assertion
    // names the same recipient and the second names both its head and supply.
    if (!active || !i || actor !== target.split(' ').at(-1) ||
        !/^(?:this|that|the) (?:supply|input|feed)$/i.test(active[2])) continue;
    const previous = sentences[i-1], feed = inflow.exec(previous);
    if (!feed || impossible.test(previous) || /[,;:]|\b(?:but|while|whereas)\b/i.test(previous)) continue;
    const recipient = phrase(feed[2].replace(/\s+\d+(?:\s+and\s+\d+)*$/,''));
    if (recipient === target && supportsInput(request.input,feed[1],denied) &&
        row.summary.includes(previous + ' ' + sentence)) {
      facts.push({text:previous + ' ' + sentence,key,denied,supply:feed[1]});
    }
  }
  return facts;
}

export function findFunction(request, step, excluded) {
  const system = request.system;
  if (!system) return {reason:'The archive does not identify one named system with the requested function and qualifiers.'};
  const linked = step('Equipment observations', linkedObservations,{systemId:system.id,excluded});
  // Parallel relationships to a single observation carry identical text.
  const rows = new Map([[system.id,system], ...linked.map(row => [row.id,row])]);
  const hits = [], denials = [];
  for (const row of rows.values()) {
    for (const fact of observations(row,request)) {
      if (fact.denied) denials.push(fact);
      else hits.push({row,...fact});
    }
  }
  if (hits.some(hit => denials.some(denial => contradicts(hit,denial)))) {
    return {reason:'A cited passage explicitly denies the requested function or input relationship.'};
  }
  if (hits.length !== 1) return {reason:'The cited system records do not uniquely connect that equipment and input to a stated function.'};
  const [{row,text}] = hits;
  const viaEvent = Boolean(row.edge);
  return {ids:viaEvent ? [row.id,system.id] : [system.id],
    paths:viaEvent ? [{nodes:[row.id,system.id],edges:[row.edge]}] : [],
    excerpts:{[row.id]:text},contextIds:viaEvent ? [system.id] : [],
    contextReason:'Named equipment linked from the cited observation.',ablationEdgeId:row.edge ?? null,
    subclaims:[{text,evidenceIds:[row.id]}]};
}
