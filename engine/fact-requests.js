import { specificAttribute } from './attributes.js';
import { flowRateRequest, withoutFlowValues } from './flow-rate.js';
import { milestoneRequest } from './milestones.js';
import { documentedRelationRequest } from './documented-relations.js';
import { relativeRequest } from './relative-position.js';
import { materialRequest } from './materials.js';
import { coincidentRequest } from './coincident-events.js';
import { detailRequest } from './detail-requests.js';
import { words } from './features.js';

// Interpret the kind of evidence requested. The answers, participants and places
// are read from the open case, never from this vocabulary.
const roleNouns =
  /\b(commanders?|pilots?|navigators?|engineers?|scientists?|coordinators?|directors?|leaders?|technicians?|operators?|specialists?|captains?|analysts?)\b/i;
const filler = new Set(
  (
    'the a an who whom which what was were is are as did does on of for and or both ' +
    'their its our from in at aboard name list tell give identify held assigned served acted serving the ' +
    'roster manifest crew person member members people astronaut astronauts individual flight mission team ' +
    'expedition originally would planned intended site location under had named please enter each respectively'
  ).split(/\s+/)
);
const simpleWords = (text) =>
  (text.toLowerCase().match(/[a-z0-9]+/g) || []).map((t) =>
    t.replace(/ies$/, 'y').replace(/(?<=[a-z]{3})s$/, '')
  );
const withoutMission = (text) =>
  text
    .toLowerCase()
    .replace(/\b(?:apollo|mission|flight)\s*[-#]?\s*\d+\b(?:['’]s)?/g, ' ')
    .replace(/\blmp\b/g, 'lunar module pilot')
    .replace(/\bcmp\b/g, 'command module pilot')
    .replace(/\bcdr\b/g, 'commander')
    .replace(/\blm\b/g, 'lunar module')
    .replace(/\bcm\b/g, 'command module')
    .replace(/\b(?:pilot of (?:the )?)([\w -]+? module)\b/g, '$1 pilot');

export function nameMentions(text, people) {
  const tokens = new Set(simpleWords(text));
  return people.filter((p) => {
    const parts = simpleWords(p.label);
    return (
      parts.every((s) => tokens.has(s)) ||
      (parts.length > 1 &&
        tokens.has(parts.at(-1)) &&
        people.filter((o) => simpleWords(o.label).at(-1) === parts.at(-1)).length === 1)
    );
  });
}

export function rosterRequest(question, people, legacyRole) {
  const q = withoutMission(question).replace(/\b(?:on|in) the [^,?]{0,28}(?:roster|manifest)[, ]*/g, ' ');
  const normalized = q
    .replace(/\b(?:who )?piloted (?:the )?([\w-]+ module)\b/g, 'who was the $1 pilot')
    .replace(/\bcommanded (?:the )?(?:mission|expedition|flight|trip)\b/g, 'was the commander');
  const occupationalHeads = new Set(
    people.map((p) => {
      const tokens = simpleWords(p.summary);
      return tokens.length <= 7 && !/\b(?:born|lived|worked in|trained at)\b/i.test(p.summary)
        ? tokens.at(-1)
        : '';
    })
  );
  const isRole = (term) => roleNouns.test(term) || occupationalHeads.has(term);
  if (legacyRole === 'all') return { all: true };
  const asksForRoster =
    /\b(?:who|list|name|how many)\b/.test(q) &&
    /\b(?:on board|aboard|on the crew|made up the crew|members of the crew|crew roster|crew members)\b/.test(q);
  if (
    asksForRoster &&
    !/\b(?:held|operat\w*|report\w*|photograph\w*|observ\w*|saw|call\w*|test\w*|design\w*|which|responsible)\b/.test(
      q
    ) &&
    !simpleWords(q).some(isRole)
  )
    return { all: true };
  const names = nameMentions(q, people);
  if (names.length && /\b(?:roles?|positions?|assignments?|jobs?|duties)\b/.test(q)) {
    const labels = [...question.matchAll(/(?:\bof|\bfor|\band|,)\s+([A-Z][a-z]+\s+[A-Z][a-z]+)\b/g)].map(
      (m) => m[1]
    );
    if (labels.some((label) => !nameMentions(label, people).length)) return { names: [] };
    return { names: names.map((p) => p.id) };
  }
  if (legacyRole) return { roles: [simpleWords(legacyRole)] };
  if (
    !simpleWords(normalized).some(isRole) ||
    !/\b(?:who|which|name|identify|list|give|roles?|assignments?)\b/.test(normalized)
  )
    return null;
  // An event attribution is separate from the participant's job assignment.
  if (
    /\b(?:photograph\w*|report\w*|call(?:ed)?|see|saw|observ\w*|test(?:ed)?|said|radioed|build|built|used|operated|held the camera)\b/.test(
      q
    )
  )
    return null;
  const clauses = normalized
    .split(/\s+(?:and|or)\s+|[,;&]/)
    .map((clause) => simpleWords(clause).filter((term) => !filler.has(term)))
    .filter((terms) => terms.length);
  const roles = [];
  for (let i = 0; i < clauses.length; i++) {
    const terms = clauses[i],
      head = terms.findIndex(isRole);
    if (head >= 0) roles.push(terms.slice(Math.max(0, head - 3), head + 1));
    else if (i + 1 < clauses.length && terms.length < 4) {
      const shared = clauses[i + 1].find(isRole);
      if (shared) roles.push([...terms, shared]);
    }
  }
  return roles.length ? { roles } : null;
}

export function requestedPeople(plan, people) {
  if (plan.all) return people;
  if (plan.names)
    return plan.names.map((id) => people.find((p) => p.id === id)).filter(Boolean).length === plan.names.length
      ? people.filter((p) => plan.names.includes(p.id))
      : [];
  const groups = plan.roles.map((role) =>
    people.filter((p) => {
      const described = new Set(simpleWords(p.summary));
      return role.every((word) => described.has(word));
    })
  );
  return groups.every((group) => group.length) ? [...new Set(groups.flat())] : [];
}

// These are linguistic variants of actions; each accepted attribution still
// requires an explicit actor in that case's cited sentence or matching typed edge.
const actions = [
  [
    'photograph',
    /\b(?:photograph\w*|photographer|camera|snapshot|pictures?|photos?)\b/i,
    /\b(?:photographed|took (?:a |the )?(?:photos?|pictures?) of|imaged)\b/i,
    ['PHOTOGRAPHED_BY'],
  ],
  [
    'receive',
    /\b(?:receiv\w*|recipient|relayed to|told about|was told)\b/i,
    /\b(?:received|was told|was informed)\b/i,
    ['RECEIVED_BY', 'RELAYED_TO'],
  ],
  [
    'report',
    /\b(?:report\w*|call(?:ed)?|radio\w*|contact\w*|notif\w*|inform\w*|alert\w*|announc\w*|said|spoke|transmit\w*|sent|sender|relay\w*)\b/i,
    /\b(?:reported|called|radioed|contacted|notified|informed|alerted|announced|said|spoke|transmitted|sent|relayed)\b/i,
    ['REPORTED_BY'],
  ],
  [
    'identify',
    /\b(?:identif\w*|detected|discovered)\b/i,
    /\b(?:identified|detected|discovered)\b/i,
    ['DETECTED_BY', 'IDENTIFIED_BY'],
  ],
  [
    'observe',
    /\b(?:see|saw|seen|observ\w*|spot(?:ted)?|notice\w*|witness\w*)\b/i,
    /\b(?:saw|observed|spotted|noticed|witnessed)\b/i,
    ['OBSERVED_BY'],
  ],
  [
    'test',
    /\b(?:test\w*|verif\w*|validated)\b/i,
    /\b(?:tested|verified|validated)\b/i,
    ['TESTED_BY', 'VERIFIED_BY'],
  ],
  [
    'design',
    /\b(?:design\w*|develop\w*|invent\w*|creat\w*)\b/i,
    /\b(?:designed|developed|invented|created)\b/i,
    ['DESIGNED_BY', 'DEVELOPED_BY'],
  ],
  [
    'construct',
    /\b(?:assembl\w*|build|built|construct\w*|installed)\b/i,
    /\b(?:assembled|built|constructed|installed)\b/i,
    ['BUILT_BY', 'ASSEMBLED_BY'],
  ],
  [
    'operate',
    /\b(?:operat\w*|activat\w*|switch\w*|pilot\w*)\b/i,
    /\b(?:operated|activated|switched|piloted)\b/i,
    ['OPERATED_BY', 'ACTIVATED_BY'],
  ],
].map(([name, question, source, edges]) => ({ name, question, source, edges }));

const places = {
  origin:
    /\b(?:left|departed(?: from)?|(?:launched|lifted off|took off|set out|started|began) (?:at|from))\s+(?:the\s+)?[A-Z][\p{L}'-]+/u,
  planned:
    /\b(?:(?:planned|intended|target|scheduled|original|destination)\b[^.!?]{0,65}\b(?:was|were|at|for|to|in)|(?:headed|heading|bound) for)\s+(?:the\s+)?[A-Z][\p{L}'-]+/u,
  arrival:
    /\b(?:arrived|landed|splashed down|touched down|returned|recovered)\s+(?:in|at|near|to|from)\s+(?:the\s+)?[A-Z][\p{L}'-]+/u,
  located:
    /\b(?:[Ii]n|[Aa]t|[Nn]ear|from|over|outside|inside)\s+(?:the\s+)?([A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)*)/u,
};
const locationSignal =
  /\bwhere\b|\b(?:which|what)\b[^,?]{0,40}\b(?:destination|origins?|sites?|locations?|cent(?:er|re)|ocean|port|place|region)\b/i;
const hasOrigin =
  /\b(?:lift[ -]?off|liftoff|take[ -]?off|took off|depart\w*|origin|launch\w*|set out|start(?:ed)?)\b/i;
const hasPlanned = /\b(?:planned|target(?:ed)?|intended|destination|heading for|originally|scheduled)\b/i;
const hasArrival =
  /\b(?:actual(?:ly)?|arriv\w*|land\w*|come (?:back )?down|came (?:back )?down|touch\w* down|splash\w*|end(?:ed)? up)\b/i;
const fieldClasses = [
  ['vessel', /\b(?:vessels?|ships?|boats?)\b/i],
  ['aircraft', /\b(?:aircraft|airplanes?|aeroplanes?|helicopters?)\b/i],
  ['manufacturer', /\b(?:manufacturers?|manufactured|makers?|built by)\b/i],
  ['company', /\b(?:compan(?:y|ies)|corporations?|contractors?|firms?)\b/i],
  ['brand', /\b(?:brand|brand name)\b/i],
];
const field = (text) => fieldClasses.find(([, pattern]) => pattern.test(text));
const measurements = [
  ['pressure', /\bpressur\w*\b/i, /\d(?:[\d.]*\d)?\s*(?:mm\s*hg|psi|(?:kilo)?pascals?|kpa|pa|bar)\b/i],
  ['voltage', /\bvoltage|\bhow many volts?\b/i, /\d(?:[\d.]*\d)?\s*(?:volts?|[mk]?v)\b/i],
  [
    'mass',
    /\b(?:mass|weight|weigh\w*|kilograms?|pounds?)\b/i,
    /\d(?:[\d.]*\d)?\s*(?:kg|g|lb[s]?|pounds?|grams?|kilograms?|tonnes?)\b/i,
  ],
  [
    'temperature',
    /\b(?:temperature|how (?:hot|cold)|degrees?)\b/i,
    /\d(?:[\d.]*\d)?\s*(?:°|degrees?|kelvins?\b)/i,
  ],
  [
    'distance',
    /\b(?:distance|height|altitude|how far|how high)\b/i,
    /\d(?:[\d.]*\d)?\s*(?:km|m|miles?|feet|foot|metres?|meters?|kilometres?|kilometers?)\b/i,
  ],
  [
    'cost',
    /\b(?:price|cost|budget|premium)\b/i,
    /(?:[$€£]\s*\d|\d[\d,.]*\s*(?:dollars?|euros?|yuan|pounds?))\b/i,
  ],
];
const physicalUnit =
  /\b(?:mm\s*Hg|psi|kPa|Pa|bar|pascals?|[mk]?volts?|kilograms?|pounds?|kelvins?|kilomet(?:er|re)s?|feet|miles?)\b/i;
const subjectFiller =
  /\b(?:names?|exact|precise|measured|recorded|reported|maximum|minimum|level|value|quantity|reading|many|much|heavy|far|high|hot|cold|reach(?:ed)?|indicat(?:e|ed)|inside|during|following)\b/gi;

export function factRequest(question) {
  const q = question.trim();
  const attribute = flowRateRequest(q) ?? relativeRequest(q) ?? materialRequest(q) ?? coincidentRequest(q) ?? milestoneRequest(q) ?? documentedRelationRequest(q) ??
    specificAttribute(q) ?? detailRequest(q);
  if (attribute) return attribute;
  // A serial/model/pad number is more specific than its containing facility or item.
  const identifier = q.match(
    /\b(serial|model|part|registration|catalog(?:ue)?|inventory) (?:numbers?|codes?|identifiers?)\b/i
  );
  const numbered = q.match(/\bnumbered\s+((?:[a-z][a-z-]*\s+){0,2}[a-z][a-z-]*)/i);
  const numberOf = q.match(/\b(?:([a-z-]+) (?:number|identifier)|number of (?:the )?([a-z-]+))\b/i);
  const equipmentModel = q.match(
    /^(?:what|which)\s+(?:(?:was|is)\s+(?:the\s+)?)?(?:([a-z-]+)\s+model|model\s+of)\b/i
  );
  if (identifier || equipmentModel) {
    const key = identifier?.[1].toLowerCase() ?? 'model';
    const subject = words(
      q
        .replace(identifier?.[0] ?? /\bmodel(?:\s+of)?\b/i, ' ')
        .replace(
          /\b(?:used?|using|stamped|marked|listed|assigned|label(?:led|ed)?|bore|bearing|exact|printed|identify)\b/gi,
          ' '
        )
    );
    return {
      type: 'attribute',
      name: 'identifier for that item',
      subject,
      exactSubject: true,
      matches: (text) => hasIdentifier(key, text),
    };
  }
  if (numbered) {
    const terms = numbered[1]
      .toLowerCase()
      .split(/\b(?:did|does|do|was|were|had|has|have|is|are|on|at|in|from|for|of|the)\b/)[0]
      .trim()
      .split(/\s+/);
    return { type: 'identifier', key: terms.at(-1) };
  }
  if (numberOf && !/\b(?:how many|the number of (?:people|crew|astronauts|members))\b/i.test(q))
    return { type: 'identifier', key: (numberOf[1] || numberOf[2]).toLowerCase() };
  if (
    /^(?:[^?]{1,80},\s*)?who\b|\b(?:know|identify|determine|name|tell me) (?:exactly )?who\b|\b(?:which|what) (?:individual|person|crew ?member|member of the crew|astronaut|pilot|photographer|team|group|agency)\b/i.test(
      q
    )
  ) {
    const main = q.split(/\b(?:when|while|after|before)\b/i)[0];
    const action =
      actions.find((action) => action.question.test(main)) ??
      actions.find((action) => action.question.test(q));
    const individual =
      /\b(?:individual|person|astronaut|crew ?member|member of the crew|pilot|photographer|specifically|exactly who|who exactly|held the camera)\b/i.test(
        q
      );
    return { type: 'actor', action, individual };
  }
  const asked = q.match(
    /\b(?:which|what)\s+(?:(?:was|were|is|are)\s+(?:the\s+)?(?:name of (?:the )?)?)?([^,?]{1,70})/i
  )?.[1];
  const nounPhrase = asked?.split(
    /\b(?:did|does|was|were|is|are|had|has|that|which|after|before|during|collected|recovered|took|picked|used|supplied|made)\b/i
  )[0];
  const specific = nounPhrase && field(nounPhrase);
  if (specific)
    return {
      type: 'field',
      pattern: specific[1],
      name: specific[0],
      subject: words(
        q
          .replace(specific[1], ' ')
          .replace(subjectFiller, ' ')
          .replace(/\b(?:the team|each|named|called)\b/gi, ' ')
      ),
    };
  const quantified =
    /^(?:how (?:much|many|far|high|hot|cold|heavy)|(?:at )?(?:what|which) (?:was |were |is |are )?(?:the )?(?:exact |measured |reported |maximum |minimum )?(?:pressure|voltage|weight|mass|temperature|distance|height|altitude|price|cost|budget|premium)\b)/i.test(
      q
    ) ||
    /^(?:what|which) (?:is|are|was|were) [^,?]{1,70}\b(?:pressure|voltage|weight|mass|temperature|price|cost|budget)\s*\??$/i.test(
      q
    );
  const measure = quantified && measurements.find(([, kind]) => kind.test(q));
  if (measure) {
    const unit = physicalUnit.exec(q)?.[0];
    const requestedValue = unit && new RegExp('\\d[\\d.,]*\\s*' + unit.replace(/\s+/g, '\\s*') + '\\b', 'i');
    return {
      type: 'attribute',
      name: measure[0] + ' for that subject',
      exactSubject: true,
      measured: true,
      subject: words(q.replace(measure[1], ' ').replace(physicalUnit, ' ').replace(subjectFiller, ' ')),
      matches: (text) => {
        const values = measure[0] === 'mass' ? withoutFlowValues(text) : text;
        return measure[2].test(values) && (!requestedValue || requestedValue.test(values));
      },
    };
  }
  if (locationSignal.test(q)) {
    const slots = [];
    for (const clause of q.split(/[,;]|\band\b/i)) {
      if (hasOrigin.test(clause)) slots.push('origin');
      if (hasPlanned.test(clause)) slots.push('planned');
      else if (hasArrival.test(clause)) slots.push('arrival');
    }
    return { type: 'location', slots: slots.length ? [...new Set(slots)] : ['located'] };
  }
  return null;
}

export function hasLocation(slot, text, question = '') {
  if (slot !== 'located') return places[slot].test(text);
  const matches = text.matchAll(new RegExp(places.located.source, 'gu'));
  return [...matches].some((match) => !question.toLowerCase().includes(match[1].toLowerCase()));
}

export function hasIdentifier(key, text) {
  if (!key || !/^[a-z-]+$/.test(key)) return false;
  const word = key.replaceAll('-', '[- ]');
  return new RegExp(
    '\\b' +
      word +
      '(?:\\s+(?:number|code|identifier|platform|pad))?\\s*(?:was|is|no\\.?|#|:)?\\s*[a-z-]{0,3}\\d[\\w-]*\\b',
    'i'
  ).test(text);
}
