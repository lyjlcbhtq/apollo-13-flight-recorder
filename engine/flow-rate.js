import { words } from './features.js';

// An amount and an elapsed time elsewhere in a record do not establish a flow rate.
// Match equivalent spellings of one unit. No unit conversion is performed.
const massUnits = 'kilograms?|kg|milligrams?|mg|grams?|g|pounds?|lbs?|tonnes?';
const volumeUnits = 'millilit(?:er|re)s?|ml|lit(?:er|re)s?|l|gallons?|gal';
const timeUnits = 'seconds?|secs?|s|minutes?|mins?|hours?|hrs?|h|days?';
const amount = new RegExp('\\b(' + massUnits + '|' + volumeUnits + ')\\b', 'i');
const interval = new RegExp('(?:\\b(?:per|each|every)\\s+|/\\s*)(' + timeUnits + ')\\b', 'i');
const flowName = /\b(?:(?:mass|volumetric)[ -]+(?:flow|loss|leak(?:age)?|discharge)(?:[ -]+rate)?|(?:flow|leak(?:age)?|discharge)[ -]+rate|rate of (?:mass )?(?:flow|leakage|discharge))\b/i;
const flowAction = /\b(?:leak(?:ed|ing|age|s)?|flow(?:ed|ing|s)?|vent(?:ed|ing|s)?|discharg(?:e|es|ed|ing))\b/i;
const escapingFluid = /\b(?:fluid|liquid|gas|vapou?r|air|steam|water|oxygen|nitrogen|coolant)\b/i;
const rateValue = new RegExp(
  '(?:\\d+(?:,\\d{3})*(?:\\.\\d+)?|\\.\\d+)\\s*(' + massUnits + '|' + volumeUnits +
  ')\\s*(?:/\\s*|per\\s+)(' + timeUnits + ')\\b', 'gi');
const isMass = new RegExp('^(?:' + massUnits + ')$', 'i');
const unitNames = [
  /^(?:kg|kilograms?)$/, /^(?:mg|milligrams?)$/, /^(?:g|grams?)$/, /^(?:lbs?|pounds?)$/, /^tonnes?$/,
  /^(?:ml|millilit(?:er|re)s?)$/, /^(?:l|lit(?:er|re)s?)$/, /^(?:gal|gallons?)$/,
  /^(?:s|secs?|seconds?)$/, /^(?:mins?|minutes?)$/, /^(?:h|hrs?|hours?)$/, /^days?$/,
];
const key = (unit) => unitNames.findIndex((pattern) => pattern.test(unit.toLowerCase()));
const nonObservation = /\b(?:not|never|unknown|unmeasured|hypothetical|planned|expected|target|rated|nominal|limit|could|would|might)\b/i;

// A flow reading cannot act as the total mass in a vessel.
export const withoutFlowValues = (text) => text.replace(rateValue, ' ');

export function flowRateRequest(question) {
  // Preserve questions asking who, where or why a flow was measured.
  if (!/\b(?:how (?:many|much|fast|quickly)|(?:what|which) (?:was|is|were|are|rate|mass|amount|units?))\b/i.test(question)) return null;
  const label = flowName.exec(question);
  const numerator = amount.exec(question);
  const denominator = interval.exec(question);
  const asksRate = /\b(?:what rate|which rate|how (?:fast|quickly))\b/i.test(question) &&
    (flowAction.test(question) || (escapingFluid.test(question) && /\b(?:escap\w*|lost|losing|loss)\b/i.test(question)));
  if (!label && !(numerator && denominator) && !asksRate) return null;
  if (/\b(?:salary|wages?|pay|cost|price|fee|sterling|GBP)\b/i.test(question)) return null;
  const dimension = /\bmass\b/i.test(label?.[0] ?? '') ? 'mass' :
    /\bvolumetric\b/i.test(label?.[0] ?? '') ? 'volume' :
    numerator ? (isMass.test(numerator[1]) ? 'mass' : 'volume') : null;
  const subject = words(question
    .replace(flowName, ' ').replace(amount, ' ').replace(interval, ' ')
    .replace(/\b(?:many|much|fast|quickly|rate|flow|actual|measured|recorded|reported|being|units?)\b/gi, ' '));
  return {
    type: 'attribute', name: (dimension ? dimension + ' ' : '') + 'flow rate for that subject',
    subject, exactSubject: true, measured: true, sameClause: true,
    // A single sentence may report two substances. Keep separate assertions
    // separate even if the second subject has no article or equipment ID.
    splitClause: (sentence) => sentence.split(/,(?!\d)|\b(?:and|or|but|while|whereas)\b/i)
      .map((clause) => clause.trim()).filter(Boolean),
    matches: (clause) => subject.length > 0 && !nonObservation.test(clause) &&
      [...clause.matchAll(rateValue)].some(([, m, t]) =>
        (!dimension || (isMass.test(m) ? 'mass' : 'volume') === dimension) &&
        (!numerator || key(m) === key(numerator[1])) &&
        (!denominator || key(t) === key(denominator[1]))),
  };
}
