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

export function specificAttribute(question) {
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
  if (!/^(?:how|what|which|in (?:what|which)|at (?:what|which))\b/i.test(question)) return null;
  const axis = axes.find((pattern) => pattern.test(question));
  const unit = units.find((pattern) => pattern.test(question));
  const asksDimensions = /\bdimensions?\b/i.test(question);
  if (!unit && /\bhigh\b/i.test(question) && /\b(?:pressure|voltage|temperature|concentration|speed)\b/i.test(question))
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
