import { knownConcept, mentions, words } from './features.js';

export const timeQuestion = /^(?:when\s+(?:(?:exactly|precisely|and where)\s+)?(?:did|do|does|was|were|is|are|had|has|will)\b|at what (?:mission )?time\b|what (?:mission )?time\b|(?:on )?what date\b)/i;

// Prefer an inflection that actually occurs in this archive. The stored
// embeddings keep their original, reproducible vocabulary.
export function queryWords(question, vocabulary) {
  return words(question).filter(term => !(timeQuestion.test(question) && ['time', 'date'].includes(term)))
    .map(term => {
      if (vocabulary.has(term)) return term;
      const withoutE = term.endsWith('e') ? term.slice(0, -1) : term;
      return [term + 'd', term + 'ed', withoutE + 'ing'].find(form => vocabulary.has(form)) || term;
    });
}

// Named historical job assignments are a structured lookup. A participant's
// assigned role alone cannot establish who operated an instrument at a given instant.
export function crewRole(question) {
  const q = question.toLowerCase().replace(/\b(?:on |of )?apollo\s+13\b/g, '')
    .replace(/[?'’.]/g, '').replace(/\s+/g, ' ').trim();
  if (/^who (?:was (?:the )?(?:mission )?commander|commanded(?: the mission)?)$/.test(q)) return 'commander';
  for (const module of ['lunar', 'command']) {
    const craft = module + ' module';
    if ([`who was the ${craft} pilot`, `who was ${craft} pilot`, `who piloted the ${craft}`].includes(q)) {
      return craft + ' pilot';
    }
  }
  if (/^how many (?:people|astronauts|crew members) (?:were|flew) (?:aboard|on board|on the mission)$/.test(q)) return 'all';
  if (/^who (?:was on the crew|were the crew members|flew on the mission)$/.test(q)) return 'all';
  return null;
}

// A topic match is insufficient for an information request about a missing field.
export function missingAttribute(question, vocabulary) {
  const field = question.toLowerCase().match(/^\s*(?:what|which)\s+(?:(?:was|is|were|are) the\s+)?([a-z]+)\b/)?.[1];
  if (!field || /^(?:is|was|were|are|had|has|did|do|does|could|should|happened|made|caused|led|happens|role|part|kind|type|time|date|day|hour|minute|year|place|location|number)$/.test(field)) return false;
  const term = words(field)[0];
  return Boolean(term && !vocabulary.has(term) && !knownConcept(term));
}

export function outsideNamedMission(question, sources) {
  const numbers = value => [...value.matchAll(/\bapollo[ -]+(\d+)\b/gi)].map(match => match[1]);
  const requested = numbers(question);
  if (!requested.length) return false;
  const covered = new Set(sources.flatMap(source => numbers(source.title)));
  return covered.size > 0 && requested.some(number => !covered.has(number));
}

export function durationRecord(question, evidence, graph) {
  if (!/\b(?:how long|duration|how many (?:seconds|minutes|hours|days))\b/i.test(question)) return undefined;
  const omit = new Set(['long', 'duration', 'last', 'lasted', 'take', 'took', 'many', 'hour', 'minute', 'second', 'day', 'total']);
  const topics = words(question).filter(term => !omit.has(term));
  const nodeById = new Map(graph.nodes.map(node => [node.id, node]));
  return evidence.find(record => {
    const durationInText = /\b(?:[\d.]+|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|seventy|half)\s+(?:seconds?|minutes?|hours?|days?)\b/i.test(record.text);
    if (!durationInText || !topics.length) return false;
    const node = nodeById.get(record.id);
    const terms = new Set(words(record.title + ' ' + record.text + ' ' + (node?.aliases || '')));
    return topics.filter(term => mentions(term, terms)).length / topics.length >= 0.8;
  }) ?? null;
}
