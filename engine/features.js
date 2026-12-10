// The vector model is a small, inspectable mission glossary plus hashed terms.
// All coordinates are computed locally with the same encoder at build and query time.
const glossary = [
  'electric electricity electrical watt voltage undervolt blackout power powered powerdown',
  'oxygen o2 cryogenic oxidizer',
  'fuel cell cells generator generators',
  'battery batteries recharge recharged charging charge',
  'aquarius lm shelter lifeboat refuge habitat',
  'odyssey cm capsule',
  'reentry entry atmosphere atmospheric restart reactivation',
  'carbon dioxide co2 breath breathing breathable atmosphere air scrub scrubbed scrubber',
  'cartridge cartridges canister canisters hydroxide lioh filter filters',
  'square round incompatible mismatch adapter adapted mailbox fit improvise improvised',
  'tested verified validated measured measurement readings outcome worked effective effectiveness',
  'bag plastic tape cardboard cover book garment materials',
  'trajectory course route path track free-return',
  'burn firing fired maneuver propulsion engine thrust',
  'accelerate accelerated faster speed shorten shortened quicker',
  'recovery splashdown ocean pacific landed landing recovered',
  'vent venting gas leaking leak escaping',
  'gauge sensor pressure quantity reading telemetry',
  'rupture ruptured explosion exploded bang damage damaged',
  'contact spoke called call radio radioed reported message transmission',
  'launch launched liftoff departure departed',
  'pilot commander astronaut astronauts aboard',
  'separation separate separated jettison jettisoned detached undock released',
  'houston ground controllers control team',
  'temperature cold heat thermal',
  'lovell jim james',
  'swigert jack john',
  'haise fred',
  'photo photographs photographed picture',
  'moon lunar flyby',
  'depleted failed loss lose lost exhausted stopped shut shutdown',
  'restore restored regain regained reactivate restart activate',
];

const stop = new Set(('a an the and or for from of in into on to as at by with did does do is are was were been be ' +
  'how why what when which where who whose whom would could should can had has have it its they them their ' +
  'these this that those we us our you tell me show find please about after before then did so during ' +
  'apollo 13 mission spacecraft ship astronaut astronauts crew record records evidence explain get gets got back ' +
  'didn t s something happen happened made make was became become finally eventually actually ultimately').split(/\s+/));

export const dimensions = 96;

function stem(word) {
  if (word.length > 5 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 4 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

export function words(text) {
  const normalized = String(text).normalize('NFKC').toLowerCase()
    .replace(/re[- ]entry/g, 'reentry').replace(/co₂/g, 'co2').replace(/o₂/g, 'o2')
    .replace(/free[- ]return/g, 'free-return').replace(/\bpc\s*\+\s*2\b/g, 'pc2')
    .replace(/\b(?:three|3) (?:astronauts|crew members)\b/g, 'crew')
    .replace(/\b(?:touch(?:ed)?|splash(?:ed)?) down\b/g, 'landing splashdown')
    .replace(/\b(?:come|came|coming) (?:back )?down\b/g, 'landing recovery');
  return (normalized.match(/[a-z0-9]+(?:-[a-z]+)?/g) || [])
    .filter(word => word.length > 1 && !stop.has(word)).map(stem);
}

const concepts = glossary.map(line => new Set(line.split(' ').map(stem)));
const coordinates = new Map();
for (const [index, concept] of concepts.entries()) {
  for (const term of concept) {
    if (!coordinates.has(term)) coordinates.set(term, []);
    coordinates.get(term).push(index);
  }
}

function hash(term) {
  let value = 2166136261;
  for (let i = 0; i < term.length; i++) value = Math.imul(value ^ term.charCodeAt(i), 16777619);
  return value >>> 0;
}

export function encode(text) {
  const vector = Array(dimensions).fill(0);
  for (const term of new Set(words(text))) {
    for (const index of coordinates.get(term) ?? []) vector[index] += 1.6;
    const hashed = hash(term);
    const slot = concepts.length + (hashed % (dimensions - concepts.length));
    vector[slot] += (hashed & 0x80000000) === 0 ? 0.6 : -0.6;
  }
  const length = Math.hypot(...vector) || 1;
  return vector.map(value => Number((value / length).toFixed(6)));
}

export function knownConcept(term) {
  return coordinates.has(term);
}

export function mentions(term, textTerms) {
  if (textTerms.has(term)) return true;
  return (coordinates.get(term) || []).some(index => [...concepts[index]].some(word => textTerms.has(word)));
}
