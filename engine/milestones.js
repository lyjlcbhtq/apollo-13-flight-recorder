import { words } from './features.js';

// A dated event has a subject, a completed action and a calendar date.
// Keep these in the same assertion; search aliases alone are never evidence.
const actions = [
  [/\b(?:deploy(?:ed|ing|ment|s)?|unfold(?:ed|ing|s)?)\b/i, /\b(?:deployed|deploying|unfolded|unfolding)\b/i],
  [/\b(?:latch(?:ed|ing|es)?|lock(?:ed|ing|s)?|secur(?:e|ed|ing))\b/i, /\b(?:latched|latching|locked|locking|secured|securing)\b/i],
  [/\b(?:retract(?:ed|ing|ion|s)?|stow(?:ed|ing|s)?)\b/i, /\b(?:retracted|retracting|stowed|stowing)\b/i],
];
const months = 'January February March April May June July August September October November December'.split(' ');
const month = new RegExp('\\b(' + months.join('|') + ')\\b','i');
const day = new RegExp('\\b(?:(' + months.join('|') + ')\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}\\s+(' + months.join('|') + ')|\\d{4}-(\\d{2})-\\d{2})\\b','i');
const supports = /\b(?:tripod|strut|bracket|brace|frame|stand|mount|cradle|pedestal|mast|truss|beam|gantry|scaffold|trestle)s?\b/i;
const distinguishingWord = /^(?:port(?:side)?|starboard|left|right|fore|aft|upper|lower|north|south|east|west|inner|outer|red|black|blue|green|white|yellow|first|second|third)$/i;
const notCompleted = /\b(?:not|never|failed|scheduled|planned|intended|expected|aimed|could|would|may|might|preparing|preparation|attempted|unsuccessful|before)\b/i;
const uncertainty = /\b(?:how many|how much|how (?:thick|wide|long|high|deep)|thickness|width|cost|pressure|mass|weight|flow rate|serial number)\b/i;
const supportQuestion = /^(?:what|(?:what|which) (?:structure|component|part|piece|assembly))\s+(?:supported|carried|held(?: up)?)\s+(.+?)(?:\s+in place)?$/i;
const ongoingSupport = /^what\s+(?:was|is)\s+(?:supporting|carrying|holding(?: up)?)\s+(.+?)(?:\s+in place)?$/i;
const passiveSupport = /^what\s+(?:was|is)\s+(.+?)\s+(?:supported|held|carried)\s+by$/i;
const dateHead = /^(?:(?:on|in)\s+)?(?:what|which)\s+(?:(?:calendar|[a-z]+)\s+)?(?:date|day)\b\s*/i;
const whenHead = /^when\s+(?:did|was|were)\s+/i;
const timeTail = /^(?:when\b|(?:on\s+)?(?:what|which)\s+(?:(?:calendar|[a-z]+)\s+)?(?:date|day)\b)\s*/i;
const actionFor = text => actions.find(([pattern]) => pattern.test(text));
const clean = text => text.replace(/[?,;.\s]+$/g, '').trim();
const terms = text => words(text.replace(/\b(?:into|in|its|place|position|side|which|the|then|finally)\b/gi,' '));
function fits(subject, text) {
  const tokens = new Set(words(text));
  return subject.length > 0 && subject.every(t => tokens.has(t));
}
function identifiesChoice(subject, text) {
  const tokens = text.toLowerCase().match(/[a-z]+(?:-[a-z]+)?|\d+/g) || [];
  const head = subject.at(-1);
  return tokens.some((t,i) => (t === head || t === head + 's') &&
    (tokens.slice(Math.max(0, i - subject.length - 1),i).some(t => distinguishingWord.test(t) && !subject.includes(t)) ||
    /^(?:\d+|[a-z])$/.test(tokens[i+1] ?? '')));
}
function supportSource(subject, text, heading) {
  const active = text.match(/^(.*?)\b(?:supported|supports|held|carried)\b(.*)$/i);
  if (active && supports.test(active[1]) && fits(subject,active[2])) return 'text';
  const passive = text.match(/^(.*?)\b(?:supported by|mounted on|rested on|held by|carried by)\b(.*)$/i);
  if (passive && fits(subject,passive[1]) && supports.test(passive[2])) return 'text';
  const supportAt = text.search(/\bsupport\b/i);
  if (supportAt >= 0 && fits(subject,text.slice(0,supportAt)) &&
      fits(subject,heading) && supports.test(heading)) return 'heading';
  return null;
}
function dated(text, selectedMonth) {
  const d = day.exec(text);
  if (!d) return false;
  if (!selectedMonth) return true;
  return (d[1] || d[2] || months[Number(d[3])-1] || '').toLowerCase() === selectedMonth.toLowerCase();
}

// Explicitly coordinated actions inherit the requested calendar field. A list of
// objects under one verb must not be broken into spurious independent events.
export function coordinatedDates(question) {
  const head = clean(question).match(/^((?:(?:on|in) )?(?:what|which) (?:calendar )?dates?|when) (?:did|were|was) (.+)$/i);
  if (!head) return null;
  const events = head[2].split(/\s+and\s+/i);
  return events.length > 1 && events.some(actionFor) &&
    events.every(event => actionFor(event) || words(event).length >= 2) ?
    events.map(event => (whenHead.test(event) || dateHead.test(event) ? event :
      (/^when$/i.test(head[1]) ? 'When did ' : 'On what date did ') + event) + '?') : null;
}

export function milestoneRequest(question) {
  const parts = clean(question).split(/,?\s+and\s+(?=(?:on\s+)?(?:what|which|when|how|who)\b)/i);
  if (parts.length > 2 || uncertainty.test(question)) return null;
  const [q, rest] = parts;
  const support = supportQuestion.exec(q) || ongoingSupport.exec(q) || passiveSupport.exec(q);
  let action = actionFor(q), subject, qualifiers = [], needsName = false, owner = null;
  const needsDate = dateHead.test(q) || !!rest;
  const needsTime = whenHead.test(q) || /^when\b/i.test(rest ?? '');
  if (rest) {
    if (!timeTail.test(rest)) return null;
    const ref = rest.replace(timeTail, '').trim();
    if (ref && !(support && /^(?:did|was) (?:it|(?:that|this|the) (?:structure|support|component|assembly)) [\w -]+$/i.test(ref))) return null;
    if (ref) { action = actionFor(ref); if (!action) return null; }
  }
  if (support) subject = terms(support[1]);
  else if (action && (dateHead.test(q) || whenHead.test(q))) {
    const eventText=q.replace(dateHead,'').replace(whenHead,'').replace(/^did\s+/i,'');
    // Keep a named archive owner separate from the hardware it refers to.
    // Each candidate must independently substantiate this name (see below).
    const possessive=eventText.match(/^([\p{Lu}][\p{L}-]+)\s+\w+\s+its\s+/u);
    owner=possessive?.[1]||null;
    subject=terms((owner?eventText.slice(owner.length):eventText).replace(action[0],' '));
  }
  else if (action && /^which\b/i.test(q)) {
    const afterWhich = q.replace(/^which\s+/i,'');
    const verb = /\b(?:was|were|has been|had been|deployed|unfolded|latched|locked|secured|retracted|stowed)\b/i.exec(afterWhich);
    if (!verb) return null;
    const item = afterWhich.slice(0,verb.index), qualifier = afterWhich.slice(verb.index);
    subject = terms(item);
    qualifiers = terms(qualifier.replace(action[0],' '));
    needsName = true;
  } else return null;
  if (!subject.length) return null;
  return { type:'milestone', subject, qualifiers, owner, eventAction:action, support:!!support, needsName, needsDate, needsTime,
    selectedMonth: needsDate ? month.exec(rest || q)?.[1] : null, joint: !!rest };
}

export function findMilestone(request, candidates, graph, excluded = []) {
  const matches = [];
  for (const {node} of candidates) {
    const heading = node.label || '';
    const statements = node.summary.split(/(?<=[.!?])\s+|;\s*|,?\s+(?:and|while|whereas|but)\s+/i);
    for (const statement of statements) {
      if (notCompleted.test(statement) || !fits(request.subject, statement)) continue;
      if (request.qualifiers.length && !fits(request.qualifiers, statement)) continue;
      let support = null;
      if (request.owner && !new RegExp('\\b'+request.owner+'\\b','i').test(statement)) {
        const source=graph.sources.find(s=>s.id===node.sourceId);
        let section=false;
        try { section=new URL(source.url).pathname.toLowerCase().split('/').includes(request.owner.toLowerCase()); } catch {}
        const possessive=new RegExp('\\b'+request.owner+"['’]s\\b",'i');
        // A URL section alone cannot attribute an action. Require the same
        // project as an explicit possessor in directly connected source text.
        if(!section)continue;
        if(!possessive.test(node.summary)){
          for(const edge of graph.edges.filter(e=>e.role==='evidence'&&!excluded.includes(e.id)&&(e.from===node.id||e.to===node.id))){
            const other=graph.nodes.find(n=>n.id===(edge.from===node.id?edge.to:edge.from));
            if(other&&possessive.test(other.summary)){support={id:other.id,edge:edge.id};break;}
          }
          if(!support)continue;
        }
      }
      if (request.eventAction && !request.eventAction[1].test(statement)) continue;
      let clock = '';
      if ((request.needsDate || request.needsTime) && !dated(statement, request.selectedMonth)) {
        if (!request.needsTime || !/^\d{2,3}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(node.time ?? '')) continue;
        clock = ' Mission elapsed time was ' + node.time + '.';
      }
      const qualified = request.needsName && !identifiesChoice(request.subject, statement) && fits(request.subject, heading) &&
        request.eventAction?.[1].test(heading) && identifiesChoice(request.subject, heading);
      if (request.needsName && !(qualified || identifiesChoice(request.subject, statement))) continue;
      let withTitle = qualified;
      if (request.support) {
        const from = supportSource(request.subject, statement, heading);
        if (!from) continue;
        withTitle ||= from === 'heading';
      }
      const excerpt = (withTitle ? heading + '. ' + statement : statement.trim()) + clock;
      matches.push({id:node.id,excerpt,support});
    }
  }
  if (matches.length !== 1) return {reason: matches.length ?
    'Several passages match the requested event. The archive does not distinguish one answer.' :
    'No cited passage establishes that component and the requested event details.'};
  const [{id,excerpt,support}] = matches;
  return {ids:support?[id,support.id]:[id], contextIds:support?[support.id]:[],
    paths:support?[{nodes:[id,support.id],edges:[support.edge]}]:[], excerpts:{[id]:excerpt}};
}
