import { words } from './features.js';

// These requests need an explicit assertion in the source. A matching event
// title, equipment number, or another quantity in the record is insufficient.
const questionFiller =
  /\b(?:exact(?:ly)?|stated|reported|recorded|actual|total|value|using|used|use|taking|taken|take|took|there|altogether|many|much|number|quantity|count)\b/gi;
const integer =
  '(?<![\\w.])(?:\\d+(?:,\\d{3})*|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|a single|no)';
const countLead =
  /^(?:(?:exactly\s+)?how many|(?:what|which)\s+(?:(?:was|were|is|are)\s+)?(?:the\s+)?(?:(?:total|exact|reported|recorded)\s+)?(?:number|count|quantity)\s+of)\s+/i;
const countHeadEnd =
  /\s+(?:of|were|was|is|are|do|did|does|has|have|had|can|could|at|on|in|for|from|after|before|during|by|with|that|the|taken|collected|remained|appeared)\b|[?,.]/i;
const measuredUnit =
  /\b(?:seconds?|minutes?|hours?|days?|years?|volts?|amperes?|amps?|degrees?|kilograms?|pounds?|metres?|meters?|inches|kilometres?|kilometers?)\b/i;
const photoNoun = /^(?:photo(?:graph)?s?|pictures?|images?)$/i;

function nounPattern(token) {
  if (photoNoun.test(token)) return '(?:photos?|photographs?|pictures?|images?)';
  if (/ies$/.test(token)) return token.slice(0, -3) + '(?:y|ies)';
  if (/[^s]s$/.test(token)) return token.slice(0, -1) + 's?';
  return token + 's?';
}

function countedObjects(question) {
  const lead = countLead.exec(question);
  if (!lead) return null;
  const rest = question.slice(lead[0].length).trim();
  const head = rest.split(countHeadEnd)[0].trim();
  if (measuredUnit.test(head)) return null;
  const nouns = head
    .toLowerCase()
    .replace(/^(?:(?:the|different|separate|distinct|individual|total)\s+)+/, '')
    .split(/\s+/);
  const supportedHead = nouns.length <= 4 && nouns.every((word) => /^[a-z]+(?:-[a-z]+)*$/.test(word));
  const noun = supportedHead ? nouns.map(nounPattern).join('\\s+') : '';
  const directCount = noun
    ? new RegExp(
        '(?:' +
          integer +
          '\\s+(?:(?:separate|distinct|different)\\s+)?' +
          noun +
          '\\b|\\b(?:count|number|total) of (?:the )?' +
          noun +
          '\\s+(?:was|is|reached|totalled|totaled)\\s+' +
          integer +
          '\\b)',
        'i'
      )
    : null;
  return {
    type: 'attribute',
    name: 'count of those objects',
    exactSubject: true,
    measured: true,
    subject: words(rest.slice(head.length).replace(questionFiller, ' ')),
    matches: (text) => Boolean(directCount?.test(text)),
  };
}

const frequencyHead =
  /^(?:(?:at|on|in)\s+)?(?:which|what)\s+(?:(?:was|were|is|are)\s+)?(?:the\s+)?(?:(?:exact|radio|carrier|signal|sampling|operating|transmission|broadcast|center|centre)\s+)*frequenc(?:y|ies)\b/i;
const possessiveFrequency =
  /^(?:which|what)\s+(?:was|were|is|are)\s+[^?,]{1,70}?['’]s\s+(?:(?:radio|signal|operating|transmission)\s+)?frequenc(?:y|ies)\b/i;
const frequencyUnit = /\b(?:[kmg]?hz|(?:kilo|mega|giga)?hertz)\b/i;
const frequencyValue = /\b\d+(?:[.,]\d+)?\s*(?:[kmg]?hz|(?:kilo|mega|giga)?hertz)\b/i;
const frequencyWords =
  /\b(?:frequenc(?:y|ies)|radio|signal|carrier|broadcast|operat(?:e|ed|ing)|transmi(?:t|tted|ssion)|tuned|tune|communicat(?:e|ed|ing)|send|sent)\b/gi;
const frequencyUnits = {
  hertz: 'hz',
  khz: 'khz',
  kilohertz: 'khz',
  mhz: 'mhz',
  megahertz: 'mhz',
  ghz: 'ghz',
  gigahertz: 'ghz',
  hz: 'hz',
};
const repeats =
  /\b(?:every\s+(?:\d+\s+)?(?:hour|minute|second|day|week|month|year)s?|(?:once|twice|\d+\s+times?)\s+(?:per|a|each)\s+(?:hour|minute|second|day|week|month|year)|hourly|daily|weekly|monthly|annually)\b/i;

const photoVerb =
  /\b(?:photographed|pictured|imaged|(?:took|captured|recorded)\s+(?:an?\s+|the\s+)?(?:photos?|photographs?|pictures?|images?)\s+of)\b/i;
const photoQuestion =
  /\b(?:photograph(?:ed)?|picture(?:d)?|take\s+(?:(?:a|the)\s+)?(?:photos?|photographs?|pictures?|images?)\s+of)\b/i;
const separation = /\b(?:separat\w*|apart|detach\w*|away|jettison\w*|undock\w*)\b/i;
const mechanismQuestion =
  /^(?:what (?:(?:actually|exactly|physically) )?(?:push(?:ed|es)?|forc(?:e|ed)|drove|propel(?:led|s)?|separat(?:ed|es)|caus(?:ed|es)|made)\b|(?:what|which) (?:force|mechanism|method|means)\b|what did\b[^?]{0,55}\buse to\s+(?:separate|detach|release)\b)/i;
const mechanism =
  /\b(?:pushed|forced|propelled|drove|separated|detached|pulled|split|drew)\s+(?:the|both|these|those|them|it|an?)\b|\b(?:separated|detached|propelled|pushed)\s+by\b|\b(?:pressure|force|spring|thrust|gravity|buoyancy)\b[^.!?;]{0,40}\b(?:caused|provided)\b/i;
const motionWords =
  /\b(?:push(?:ed|es)?|force[ds]?|mechanism|method|means|propel(?:led|s)?|drove|cause[ds]?|away|apart|separat\w*|detach\w*|jettison\w*|undock\w*|against|other|each)\b/gi;

export function detailRequest(question) {
  if (
    frequencyHead.test(question) ||
    possessiveFrequency.test(question) ||
    (/^how many\b/i.test(question) && frequencyUnit.test(question))
  ) {
    const units = frequencyUnit.exec(question);
    const expected = units && frequencyUnits[units[0].toLowerCase()];
    return {
      type: 'attribute',
      name: 'frequency of that signal',
      exactSubject: true,
      measured: true,
      subject: words(
        question
          .replace(frequencyHead, ' ')
          .replace(frequencyUnit, ' ')
          .replace(frequencyWords, ' ')
          .replace(questionFiller, ' ')
      ),
      matches: (text) => {
        const value = frequencyValue.exec(text);
        return Boolean(
          value && (!expected || frequencyUnits[value[0].match(/[a-z]+$/i)[0].toLowerCase()] === expected)
        );
      },
    };
  }
  if (/^how (?:often|frequently)\b/i.test(question))
    return {
      type: 'attribute',
      name: 'repeat interval for that event',
      exactSubject: true,
      subject: words(question.replace(/^how (?:often|frequently)/i, '').replace(questionFiller, ' ')),
      matches: (text) => repeats.test(text),
    };
  const count = countedObjects(question);
  if (count) return count;
  if (separation.test(question) && mechanismQuestion.test(question))
    return {
      type: 'attribute',
      name: 'mechanism that separated these objects',
      exactSubject: true,
      vehiclePair: /\b(?:two|both) (?:craft|vehicles?|vessels?|aircraft|ships?)\b/i.test(question),
      subject: words(question.replace(motionWords, ' ').replace(questionFiller, ' ')
        .replace(/\b(?:actually|physically)\b|\b(?:two|both) (?=(?:craft|vehicles?|vessels?|aircraft|ships?)\b)/gi,' ')),
      matches: (text) => mechanism.test(text),
      // A directly stated cause can refer back to named objects in the previous sentence.
      priorContext: (text) =>
        /\b(?:the (?:two |paired )?[a-z-]+s|the (?:pair|assembly)|them|both)\b/i.test(text),
    };
  if (
    /^(?:what (?:exactly )?(?:did|was|were)|(?:what|which) (?:object|item|feature|damage|part)\b)/i.test(
      question
    ) &&
    photoQuestion.test(question)
  ) {
    return {
      type: 'attribute',
      name: 'object of that observation',
      exactSubject: true,
      subject: words(
        question
          .replace(photoQuestion, ' ')
          .replace(questionFiller, ' ')
          .replace(/\b(?:object|item|feature|part)\b/gi, ' ')
      ),
      matches: (text) => photoVerb.test(text),
    };
  }
  return null;
}
