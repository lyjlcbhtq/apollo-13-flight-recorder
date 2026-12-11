import { words } from './features.js';

// A calendar date belongs to an activity. An object's presence in a dated
// record does not date its publication, construction, or another activity.
const calendarActivities = [
  [
    /\b(?:publish\w*|publication|print(?:ed|ing))\b/i,
    /\b(?:published|publication|first printed|appeared in print)\b/i,
  ],
  [/\b(?:manufactur\w*|built|construct\w*|produc\w*)\b/i, /\b(?:manufactured|built|constructed|produced)\b/i],
  [/\b(?:found(?:ed|ing)|establish\w*|incorporat\w*)\b/i, /\b(?:founded|established|incorporated)\b/i],
  [/\b(?:born|birth)\b/i, /\b(?:born|birth)\b/i],
  [/\b(?:released?|issued?|debut\w*)\b/i, /\b(?:released|issued|debuted)\b/i],
];
const year = /\b[12]\d{3}\b/;
const day =
  /\b(?:(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)|[12]\d{3}-\d{2}-\d{2})\b/i;
const calendarTerms =
  /\b(?:years?|dates?|days?|months?|calendar|exact|first|originally|original|activity|edition|occurred|happen(?:ed)?)\b/gi;
const quantitativeTerms =
  /\b(?:how|measur\w*|stated?|value|figure|dimension\w*|amount|size|exact|approximately|roughly|about|expressed|given|reported|recorded)\b/gi;

const axes = [
  /\b(?:width|wide|breadth)\b/i,
  /\b(?:height|high|tall|altitude)\b/i,
  /\b(?:thickness|thick)\b/i,
  /\b(?:depth|deep)\b/i,
  /\b(?:diameter|diametric)\b/i,
  /\b(?:radius|radial)\b/i,
  /\b(?:circumference|perimeter)\b/i,
  /\b(?:length|long)\b/i,
  /\b(?:distance|far|apart)\b/i,
];
const units = [
  /\b(?:inch(?:es)?|in\.)/i,
  /\b(?:feet|foot|ft)\b/i,
  /\b(?:yards?|yd)\b/i,
  /\b(?:miles?|mi)\b/i,
  /\b(?:millimet(?:er|re)s?|mm)\b/i,
  /\b(?:centimet(?:er|re)s?|cm)\b/i,
  /\b(?:kilomet(?:er|re)s?|km)\b/i,
  /\b(?:met(?:er|re)s?|m)\b/i,
];
const unitsText =
  '(?:inches?|inch|in\\.|feet|foot|ft|yards?|yd|miles?|mi|millimet(?:er|re)s?|mm|centimet(?:er|re)s?|cm|kilomet(?:er|re)s?|km|met(?:er|re)s?|m)';
const magnitude = new RegExp(
  '(?:\\b\\d[\\d.,]*|\\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve))\\s*' +
    unitsText +
    '(?![a-z])',
  'i'
);
const tuple = new RegExp('\\b\\d[\\d.]*\\s*(?:×|x|by)\\s*\\d[\\d.]*[^.!?]{0,18}' + unitsText, 'i');
const allUnits = new RegExp('\\b' + unitsText + '(?![a-z])', 'gi');
const global = (pattern) => new RegExp(pattern.source, 'gi');

const delayAsk =
  /^(?:how long|how much time|how many (?:seconds?|minutes?|hours?|days?))\b[^?]{0,90}\b(?:afterwards?|later|after|before|elapsed|between|follow(?:ed)?)\b/i;
const delayLanguage =
  /\b(?:long|much|many|time|seconds?|minutes?|hours?|days?|afterwards?|beforehand|later|earlier|after|before|elapsed|between|follow(?:ed)?|pass(?:ed)?|subsequently|then)\b/gi;
const duration =
  /\b(?:\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|sixty|seventy|half(?: an?)?)\s+(?:seconds?|minutes?|hours?|days?)\b/i;
const elapsedRelation = /\b(?:later|earlier|elapsed|after|before|followed|preceded|between)\b/i;
const electrical = [
  {
    name: 'electric charge',
    ask: /\b(?:amp(?:ere)?[ -]?hours?|mAh|Ah|coulombs?|charge capacity|charge transferred|electric(?:al)? charge|how much charge)\b/i,
    unit: /\b(?:amp(?:ere)?[ -]?hours?|mAh|Ah|coulombs?)\b/i,
    value: /\d[\d.]*\s*(?:m?Ah|amp(?:ere)?[ -]?hours?|coulombs?|C)\b/i,
  },
  {
    name: 'electric current',
    ask: /\b(?:amperes?|amps?|milliamps?|milliamperes?|amperage|current draw|electrical current)\b/i,
    unit: /\b(?:amperes?|amps?|milliamps?|milliamperes?|amperage|current draw|electrical current)\b/i,
    value: /\d[\d.]*\s*(?:mA|A|milliamps?|milliamperes?|amperes?|amps?)\b(?![ -]?(?:hours?|h)\b)/i,
  },
  {
    name: 'electrical energy',
    ask: /\b(?:watt[ -]?hours?|kWh|Wh|joules?|kilojoules?)\b/i,
    unit: /\b(?:watt[ -]?hours?|kWh|Wh|joules?|kilojoules?)\b/i,
    value: /\d[\d.]*\s*(?:k?Wh|(?:kilo)?watt[ -]?hours?|(?:kilo)?joules?|k?J)\b/i,
  },
];
const transferTerms =
  /\b(?:many|much|electric(?:al)?|capacity|capacit(?:ies|y)|current|energy|charge|charged|charging|transferred|transfer|receive[ds]?|deliver(?:ed)?|draw|drew|supplied|begin|began|start(?:ed)?)\b/gi;
export function equipmentTags(question) {
  return [
    ...question.matchAll(
      /\b(battery|tank|channel|pump|panel|unit|bank|loop|sensor|engine|bus|circuit|port|line|motor|relay|radio|receiver|transmitter|antenna|beacon)\s+([A-Z]|\d+[A-Za-z]?)\b/gi
    ),
  ].map((match) => new RegExp('\\b' + match[1] + '\\s+' + match[2] + '\\b', 'i'));
}
const chargeUnits = [
  [/\b(?:mAh|milliamp(?:ere)?[ -]?hours?)\b/i, /\d[\d.]*\s*(?:mAh|milliamp(?:ere)?[ -]?hours?)\b/i],
  [/\b(?:Ah|amp(?:ere)?[ -]?hours?)\b/i, /\d[\d.]*\s*(?:Ah|amp(?:ere)?[ -]?hours?)\b/i],
  [/\bcoulombs?\b/i, /\d[\d.]*\s*(?:coulombs?|C)\b/i],
];

export function specificAttribute(question) {
  if (delayAsk.test(question)) {
    return {
      type: 'attribute',
      name: 'elapsed interval for that sequence',
      subject: words(question.replace(delayLanguage, ' ')),
      matches: (text) => duration.test(text) && elapsedRelation.test(text),
    };
  }
  const dateQuery = /^(?:when\b|(?:in |on |during )?(?:what|which)\b[^?]{0,70}\b(?:year|date|day)\b)/i.test(
    question
  );
  const activity = dateQuery && calendarActivities.find(([query]) => query.test(question));
  if (activity) {
    const requiredDay = /\b(?:exact date|which day|what day|day of the month)\b/i.test(question);
    return {
      type: 'attribute',
      name: 'date for that activity',
      subject: words(question.replace(global(activity[0]), ' ').replace(calendarTerms, ' ')),
      matches: (text) => activity[1].test(text) && (requiredDay ? day : year).test(text),
    };
  }
  if (
    /^(?:(?:on|in|during) )?(?:what|which) (?:was (?:the )?)?(?:calendar )?(?:date|day|year)\b/i.test(question)
  ) {
    const precision = /\byear\b/i.test(question) ? year : day;
    return {
      type: 'attribute',
      name: 'calendar date of that event',
      subject: words(question.replace(calendarTerms, ' ')),
      matches: (text) => precision.test(text),
    };
  }
  if (!/^(?:how|what|which|in (?:what|which)|at (?:what|which))\b/i.test(question)) return null;
  const measure = electrical.find((kind) => kind.ask.test(question));
  if (measure && /^(?:how (?:many|much)|what|which)\b/i.test(question)) {
    const tags = equipmentTags(question);
    const exactUnit = chargeUnits.find(([asked]) => asked.test(question))?.[1];
    return {
      type: 'attribute',
      name: measure.name + ' for that equipment',
      subject: words(
        question.replace(global(measure.unit), ' ').replace(transferTerms, ' ').replace(quantitativeTerms, ' ')
      ),
      matches: (text) =>
        measure.value.test(text) && (!exactUnit || exactUnit.test(text)) && tags.every((tag) => tag.test(text)),
    };
  }
  // "High-gain antenna" describes an object. "How high" requests a value.
  // An adjective or mention of separation elsewhere is not a dimension request.
  const dimensionHead = /^(?:how\s+(?:wide|tall|high|thick|deep|long|far)|(?:in\s+)?(?:what|which)\s+(?:(?:was|were|is|are)\s+)?(?:(?:the|exact|physical|maximum|minimum|measured|reported|focal|overall)\s+)*(?:width|breadth|height|altitude|thickness|depth|diameter|radius|circumference|perimeter|length|distance|dimensions?)\b)/i;
  if (!dimensionHead.test(question)) return null;
  const axis = axes.find((pattern) => pattern.test(question));
  const unit = units.find((pattern) => pattern.test(question));
  const asksDimensions = /\bdimensions?\b/i.test(question);
  if (
    !unit &&
    /\bhigh\b/i.test(question) &&
    /\b(?:pressure|voltage|temperature|concentration|speed)\b/i.test(question)
  )
    return null;
  // "How long" commonly asks for a duration. The duration resolver owns that
  // form unless the question names a length unit or a physical dimension.
  if (!asksDimensions && (!axis || (/^how long\b/i.test(question) && !unit))) return null;
  const subjectText = question
    .replace(axis ? global(axis) : /\bdimensions?\b/gi, ' ')
    .replace(allUnits, ' ')
    .replace(quantitativeTerms, ' ');
  return {
    type: 'attribute',
    name: 'dimension of that object',
    subject: words(subjectText),
    matches: (text) =>
      (asksDimensions && !axis ? tuple.test(text) : axis.test(text) && magnitude.test(text)) &&
      (!unit || unit.test(text)),
  };
}
