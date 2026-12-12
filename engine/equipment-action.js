// Explicit equipment questions require a sourced assertion with the equipment
// as grammatical subject. An event's subject tags alone cannot prove an action.
import { linkedObservations } from './system-function.js';

const actions = new Set(('measure monitor record detect count track indicate produce generate deliver supply power ' +
  'heat cool drive open close control carry release lift raise lower pull push block lock unlock disconnect').split(' '));
const mechanical = new Set('release lift raise lower pull push block lock unlock disconnect open close'.split(' '));
const irregular = {drive:['drove','driven'], cut:['cut'], carry:['carried'], supply:['supplied']};
const unsafe = /\b(?:not|never|no|neither|without|may|might|could|would|can|if|unless|whether|mistaken\w*|incorrect\w*|alleg\w*|supposed\w*|reportedly|possibly|perhaps|actually failed|attempt\w*|ought|should|believed|claimed|expected|planned|instead|except|but|rather|only|apparently|purported\w*|unconfirmed|formerly|previously|notwithstanding)\b|n['’]t\b/i;
const embedded = /[;:,!?()[\]“”"‘’]|\b(?:while|whereas|although|before|after|despite|because|as if|that|which|who|and|or|to determine|to test whether)\b/i;
const modifiers = /^(?:at|on|in|under|during|from|with|by|for)\s+\S/i;
const unresolvedObject = /^(?:it|this|that|them|something|nothing|whether|how|who|what|when|where|into|across|along|out|up|down|off|on|away|to|from|at|in|with|against|as|\d+)\b/;

function normalized(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[-‐‑]/g,' ').replace(/\s+/g,' ').trim();
}
function bare(text) {
  return normalized(text).replace(/^(?:the|a|an)\s+/,'');
}
function forms(verb) {
  return new Set([verb, verb + 's', verb.endsWith('e') ? verb + 'd' : verb + 'ed',
    ...(irregular[verb] ?? []), ...(/[^aeiou]y$/.test(verb) ? [verb.slice(0,-1)+'ies'] : [])]);
}
const finite = new Map();
for (const verb of actions) {
  for (const form of forms(verb)) finite.set(form,verb);
}

export function equipmentActionRequest(question,graph) {
  const q = normalized(question).replace(/[?.!]+$/,'');
  const opening = /^(?:what|which)\s+(.+)$/.exec(q);
  if (!opening) return null;
  const auxiliary = /(?:^|\s)(?:did|does|do|could|would|might|can|should)(?:n['’]t)?\s+/.exec(opening[1]);
  if (!auxiliary) return null;
  const descriptor = opening[1].slice(0,auxiliary.index);
  const subjectAndAction = bare(opening[1].slice(auxiliary.index+auxiliary[0].length));
  const matching = graph.nodes.filter(n=>n.kind==='system' && subjectAndAction.startsWith(bare(n.label)+' '));
  if (!matching.length) return null;
  const longest = Math.max(...matching.map(n=>bare(n.label).length));
  const exact = matching.filter(n=>bare(n.label).length===longest);
  const body = subjectAndAction.slice(longest+1).replace(/^(?:not|never)\s+/,'');
  const [verb,...tail] = body.split(' ');
  const extra = tail.join(' ');
  const purpose = verb==='do' && extra.startsWith('to ') && !descriptor;
  if (!purpose && !actions.has(verb)) return null;
  // Pass ambiguous names and unsupported restrictions through to an explicit
  // refusal instead of allowing a topical narrative to claim support.
  return {type:'equipmentAction',system:exact.length===1 ? exact[0] : null,
    unsupported:unsafe.test(q) || (!purpose && !!extra && !modifiers.test(extra)),
    verb,descriptor, qualifier:purpose ? '' : extra, purpose:purpose ? extra.slice(3) : ''};
}

function equipmentSentence(sentence,request) {
  const text=bare(sentence.replace(/[.!?]$/,''));
  const head=bare(request.system.label)+' ';
  if (!text.startsWith(head)) return null;
  const predicate=text.slice(head.length);
  const negative=/^(?:did|does|do) not\s+|^never\s+|^(?:did|does|do)n['’]t\s+/.exec(predicate);
  const affirmative=negative ? predicate.slice(negative[0].length) : predicate;
  const split=affirmative.indexOf(' ');
  if (split<1) return null;
  const verb=finite.get(affirmative.slice(0,split));
  const complement=affirmative.slice(split+1);
  if (!verb || !complement || embedded.test(complement) || unsafe.test(affirmative)) return null;
  if (request.purpose) {
    const suffix=' to '+request.purpose;
    if (!mechanical.has(verb) || !complement.endsWith(suffix)) return null;
    const means=complement.slice(0,-suffix.length);
    if (!means || /\b(?:for|by|to|who|with instructions|and asked)\b/.test(means)) return null;
  } else {
    if (verb!==request.verb) return null;
    const suffix=' '+request.qualifier;
    const hasQualifier=request.qualifier && complement.endsWith(suffix);
    if (request.qualifier && !hasQualifier && !negative) return null;
    const object=bare(hasQualifier ? complement.slice(0,-suffix.length) : complement)
      .split(/\s+(?:at|on|in|under|during|from|with|by|for|to|of|beside|near|behind|between|inside|alongside|above|below|next)\s+/)[0];
    if (!object || unresolvedObject.test(object) || (verb==='measure' &&
        /\b(?:long|high|wide|deep|across|tall|centimetres?|centimeters?|feet|inches)\b/.test(object))) return null;
    if (request.descriptor) {
      const descriptor=bare(request.descriptor);
      // Simply repeating the requested class does not distinguish a member.
      if (!object.endsWith(' '+descriptor)) return null;
    }
  }
  return {negative:Boolean(negative),assertion:verb+' '+complement};
}

export function findEquipmentAction(request,step,excluded) {
  if (!request.system || request.unsupported) return {reason:'The archive cannot verify this equipment action with all the stated restrictions.'};
  const system=request.system;
  const events=step('Equipment action evidence',linkedObservations,{systemId:system.id,excluded});
  const rows=new Map([[system.id,system],...events.map(row=>[row.id,row])]);
  const affirmed=new Map(),denied=new Set();
  for (const row of rows.values()) {
    if (/\b(?:retract(?:ed|ion)|withdrawn|disputed|unverified|unconfirmed|superseded|disproved)\b/i.test(row.summary)) continue;
    for (const sentence of row.summary.split(/(?<=[.!?])\s+/).map(s=>s.trim())) {
      const decision=equipmentSentence(sentence,request);
      if (!decision) continue;
      if (decision.negative) denied.add(decision.assertion);
      else if (!affirmed.has(sentence)) affirmed.set(sentence,{row,assertion:decision.assertion});
    }
  }
  if (affirmed.size!==1) return {reason:'The cited equipment records do not uniquely establish this action and its requested object or purpose.'};
  const [[text,{row,assertion}]]=affirmed;
  if ([...denied].some(d=>assertion===d || assertion.startsWith(d+' ')))
    return {reason:'A cited equipment record denies the action stated in another record.'};
  const viaEvent=Boolean(row.edge);
  return {ids:viaEvent ? [row.id,system.id] : [system.id], paths:viaEvent ? [{nodes:[row.id,system.id],edges:[row.edge]}] : [],
    excerpts:{[row.id]:text},contextIds:viaEvent ? [system.id] : [],contextReason:'Equipment named by the cited event.',
    ablationEdgeId:row.edge ?? null,subclaims:[{text,evidenceIds:[row.id]}]};
}
