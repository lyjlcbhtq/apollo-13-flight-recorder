// An index over the text of the opened archive. Positional frames are only an
// aid to finding candidate passages. Users see the source wording, and each
// passage still needs its own DOCUMENTED_BY edge in Relate.
const cache = new WeakMap();
const symbols = [
  ['off', /\b(?:shut(?:ting)?\s+(?:off|down)|switch(?:ed|ing)?\s+off|turn(?:ed|ing)?\s+off|power(?:ed|ing)?\s+down|deactivat(?:e|es|ed|ing)|shutoffs?)\b/i],
  ['on', /\b(?:reactivat(?:e|ed|ing)|restart(?:ed|ing)?|power(?:ed|ing)?\s+(?:back\s+)?up|switch(?:ed|ing)?\s+on|turn(?:ed|ing)?\s+on)\b/i],
  ['secure', /\b(?:latch(?:es|ed|ing)?|lock(?:s|ed|ing)?|secur(?:e|es|ed|ing))\b/i],
  ['deploy', /\b(?:deploy(?:s|ed|ing)?|unfold(?:s|ed|ing)?)\b/i],
  ['stow', /\b(?:stow(?:s|ed|ing)?|retract(?:s|ed|ing)?)\b/i],
  ['open', /\b(?:open(?:s|ed|ing)?|unseal(?:s|ed|ing)?)\b/i],
  ['close', /\b(?:clos(?:e|ed|es|ing)|seal(?:s|ed|ing)?)\b/i],
];
const scarcity = /\b(?:starv(?:ed|ing|ation)|depriv(?:ed|ation)|(?:received?|getting|got|had)\s+(?:(?:absolutely|almost|nearly|virtually|practically)\s+)?(?:no|zero)|(?:(?:almost|nearly|virtually|practically|completely|entirely|totally)\s+)?(?:(?:ran|run|running)\s+)?out of|(?:ran|run|running)\s+(?:short of|low on)|lost (?:their |its )?(?:supply|feed|flow)|(?:supply|flow|feed)\b.{0,50}\b(?:collapsed|fell|dropped|cut off|near(?:ly)? zero))\b/i;
const degreeNear = /\b(?:almost|nearly|virtually|practically|close to|near)\b/i;
const degreeZero = /\b(?:absolutely|exactly|entirely|completely|zero|no)\b/i;
const negated = /\b(?:not|never|failed|scheduled|planned|intended|expected|proposed|could|would|might|may|probably|possibly|if|whether|before)\b/i;
const quant = /\b(?:how|rate|duration|percent|pressure|voltage|mass|weight|thickness|width|serial|code|frequency|temperature|per|litres?|liters?|pounds?|amp(?:ere)?s?|seconds?|minutes?|hours?|height|price|cost|manufacturer|model number|photographer)\b|\d\s*\/\s*/i;
const months='january february march april may june july august september october november december'.split(' ');
const datePattern=new RegExp('\\b('+months.join('|')+')\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b|\\b(\\d{4})-(\\d{2})-(\\d{2})\\b','i');
function calendar(text) {
  const m=datePattern.exec(text); return !m ? null : m[4] ? [+m[5],+m[6],+m[4]] :
    [months.indexOf(m[1].toLowerCase())+1,+m[2],m[3]?+m[3]:null];
}
const numbers={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9};
const generic=new Set('component part piece unit device item thing one something hardware equipment'.split(' '));
const omit=new Set(('a an the which what did does has had have were was are is been be get got one other remaining different both recorded nearly near almost absolutely virtually practically entirely completely exactly really later then originally first finally eventually at of from in to by for with into on out that their its and no zero nothing down before after place position back up do as some subsequently members member').split(' '));
const sourceNoise=new Set('flow feed supply delivery falling fell dropped drop to zero loss'.split(' '));
const irregular={supplies:'supply',batteries:'battery',assemblies:'assembly',indices:'index',people:'person',valves:'valve',switches:'switch',boxes:'box',aerials:'antenna'};
function tokens(text) {return (text.toLowerCase().match(/[a-z][a-z-]*|\d+/g)||[]).map(w=>irregular[w]??(w.length>3&&!w.endsWith('ss')&&w.endsWith('s')?w.slice(0,-1):w));}
const propTerms=s=>tokens(s).filter(w=>!omit.has(w));
const sourceTerms=s=>tokens(s).filter(w=>!omit.has(w)&&!sourceNoise.has(w));
const identifiers=phrase=>[...phrase.matchAll(/\b(?:\d+|[A-Z])\b/g)]
  .filter(m=>!(m[0]==='A'&&!phrase.slice(0,m.index).trim())).map(m=>m[0]);
function soundex(word) {
  const bins=['bfpv','cgjkqsxz','dt','l','mn','r'];
  const code=c=>bins.findIndex(s=>s.includes(c))+1;
  let key=word[0], prior=code(word[0]);
  for(const c of word.slice(1)){const n=code(c); if(n&&n!==prior)key+=n;prior=n;}
  return (key+'000').slice(0,4);
}
function oneEdit(a,b) {
  if(a===b)return true;
  if(Math.abs(a.length-b.length)>1)return false;
  if(a.length>b.length)return oneEdit(b,a);
  let i=0;while(i<a.length&&a[i]===b[i])i++;
  if(a.length<b.length)return a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1) || (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function scope(text){
  return text.replace(/^\s*(?:and|then|the team then)\s+/i,'').trim()
    .split(/[,;]|\s+\b(?:at|on|during|for|because|when|while|after|before|by|until|from|into|to)\b\s+/i)[0].replace(/[.,:;?!]+$/,'').trim();
}
function patientFrame(sentence,re) {
  const m=re.exec(sentence);if(!m)return null;
  const left=sentence.slice(0,m.index).trim(), right=sentence.slice(m.index+m[0].length).trim();
  const np=scope(right);
  const passive=/\b(?:was|were|is|are|had been|has been|have been|got)\s*$/i.test(left);
  if(passive||!right||/^(?:on|at|after|during|before|in|by|for)\b|^[.,;]/i.test(right)){
    return {patient:scope(left.replace(/\b(?:was|were|is|are|had been|has been|have been|got)\s*$/i,'')),actor:right.match(/\bby\s+(.*)/i)?.[1]||''};
  }
  if(!np)return null;
  return {patient:np,actor:left};
}
function deprivation(sentence) {
  const recipient=sentence.match(/^(.+?)\s+(?:flow|feed|supply|delivery)\s+(?:to|into|for)\s+(.+?)\s+(?:(?:had|was|were|has)\s+)?(?:fell|dropped|dwindled|collapsed|plummeted|declined|cut off|stopped)\b(.*)/i);
  if(recipient){
    const [,material,patient,tail]=recipient;
    const drop=/^\s*(?:(?:almost|nearly|virtually|practically)\s+)?(?:to|at)\s+(?:(?:almost|nearly|virtually|practically)\s+)?(?:zero|nothing)\b/i.test(tail);
    if(!drop&&!/\b(?:was cut off|stopped)\s*[.!]?$/i.test(sentence))return null;
    return {patient,resource:material,degree:degreeNear.test(tail)?'near':'zero',actor:''};
  }
  const starved=sentence.match(/^(.+?)\s+(?:was|were|became|had been)\s+(?:starved|deprived)\s+of\s+(.+?)[.!;]?$/i);
  return starved ? {patient:starved[1],resource:scope(starved[2]),degree:'unspecified',actor:''} : null;
}
function indexFor(graph) {
  if(cache.has(graph))return cache.get(graph);
  const actions=new Map(), postings=new Map(), vocabulary=new Set(), sounds=new Map();
  for(const node of graph.nodes.filter(n=>n.kind==='event')){
    const sentences=node.summary.split(/(?<=[.!?])\s+(?=[A-Z“])|;\s*|,?\s+(?:whereas|while|but)\s+/u);
    for(const raw of sentences){
      // Keep enumerations such as pumps 2 and 5. Separate a second assertion
      // before extracting an event and its arguments.
      for(const sentence of raw.split(/\s+and\s+(?=(?:the |an? )?[\w-]+(?: [\w-]+){0,3} (?:was|were|had|remained|stayed|became|went|began|shut|closed|opened)\b)/i)){
        if(negated.test(sentence))continue;
        for(const [kind,extract] of [['deprived',()=>deprivation(sentence)],...symbols.map(([id,re])=>[id,()=>patientFrame(sentence,re)])]){
          const f=extract();if(!f?.patient)continue;
          const record={...f, id:node.id, sentence:sentence.trim(), kind, date:calendar(sentence)};
          const all=new Set(tokens(([f.patient,f.actor,f.resource||'']).join(' ')));
          if(!actions.has(kind))actions.set(kind,[]);actions.get(kind).push(record);
          for(const t of all){vocabulary.add(t);if(!postings.has(t))postings.set(t,new Set());postings.get(t).add(record);}
        }
      }
    }
  }
  for(const t of vocabulary){const key=soundex(t);if(!sounds.has(key))sounds.set(key,[]);sounds.get(key).push(t);}
  const index={actions,postings,canon(word){if(vocabulary.has(word)||word.length<6)return word;
    const near=(sounds.get(soundex(word))||[]).filter(t=>oneEdit(word,t));return near.length===1?near[0]:word;}};
  cache.set(graph,index);return index;
}
export function passageRequest(question) {
  const q=question.trim().replace(/[?!.]+$/,'');
  if(!/^(?:which|what)\s/i.test(q)||quant.test(q)||/\band\s+(?:(?:on|in|at|by|from|for)\s+)?(?:what|which|who|when|where|how)\b/i.test(q))return null;
  const scarcityMatch=scarcity.exec(q), entry=scarcityMatch ? null : symbols.find(([,re])=>re.test(q));
  if(!scarcityMatch&&!entry)return null;
  const m=scarcityMatch || entry[1].exec(q);
  const lhs=q.slice(0,m.index).replace(/^(?:which|what)\s+/i,'').trim();
  const after=q.slice(m.index+m[0].length).trim();
  // A source receiving a depleted supply differs from an actor causing it.
  const wrongRole=scarcityMatch && /^(?:starved|deprived)$/i.test(m[0]) && !/^of\b/i.test(after);
  const aux=/\b(?:did|does|were|was|has|have|had|got|received|lost|became|ran)\b/i.exec(lhs);
  let noun=(aux?lhs.slice(0,aux.index):lhs).trim().replace(/\b(?:other|different|remaining|later|both)\b/gi,' ').trim();
  const count=noun.match(/^\s*(one|two|three|four|five|six|seven|eight|nine|\d+)\s+/i);
  if(count)noun=noun.slice(count[0].length);
  const raw=propTerms(noun);
  if(!raw.length && !/\b(?:what|which (?:one|ones))\b/i.test(q))return null;
  const actor=aux&&/^(?:did|does)$/i.test(aux[0])?propTerms(lhs.slice(aux.index+aux[0].length)):[];
  const namedType=raw.filter(t=>!generic.has(t));
  const date=calendar(q);
  const rest=propTerms(after.replace(datePattern,' ')).filter(t=>!['shutdown','operation'].includes(t));
  const requirement=scarcityMatch?(degreeNear.test(q)?'near':degreeZero.test(q)||/out of/i.test(m[0])?'zero':null):null;
  return {type:'passage',kind:scarcityMatch?'deprived':entry[0],noun,subject:namedType,actor,
    count:count?numbers[count[1].toLowerCase()]||Number(count[1]):null,date,requirement,
    resource:scarcityMatch&&!wrongRole?sourceTerms(after):[],qualifiers:scarcityMatch?[]:rest};
}
export function passageClauses(q){
  const parts=q.split(/(?:,?\s+and\s+(?:(?:then|also|later)\s+)?|[?;]\s+)(?=(?:which|what)\b)/i);
  if(parts.length!==2)return null;
  const first=passageRequest(parts[0]);if(!first?.subject.length)return null;
  const next=parts[1].replace(/^(which|what)\s+(?:other |remaining |different )?(?:one|ones)\b/i,'$1 '+first.noun)
    .replace(/^(which|what)\s+(?:other|remaining|different)\s+(?=(?:did|was|were)\b)/i,'$1 '+first.noun+' ');
  return passageRequest(next)?[parts[0],next]:null;
}
export function fromPassageIndex(request,graph) {
  const index=indexFor(graph);
  const canon=terms=>terms.map(t=>index.canon(t));
  const subject=canon(request.subject), actor=canon(request.actor), resource=canon(request.resource);
  const qual=canon(request.qualifiers);
  let candidates=index.actions.get(request.kind)||[];
  for(const t of [...subject,...actor,...resource])candidates=candidates.filter(r=>index.postings.get(t)?.has(r));
  const subset=(terms,list)=>terms.every(t=>list.includes(t));
  const matches=[];
  for(const r of candidates){
    const pt=propTerms(r.patient),rt=sourceTerms(r.resource||'');
    if(!subset(subject,pt)||!subset(actor,propTerms(r.actor))||!subset(resource,rt)||!subset(qual,propTerms(r.sentence)))continue;
    if(request.kind==='deprived' && (!resource.length || (request.requirement&&r.degree!==request.requirement)))continue;
    if(request.date&&(!r.date||request.date.some((n,i)=>n!==null&&n!==r.date[i])))continue;
    const ids=identifiers(r.patient);
    if(request.count && new Set(ids).size!==request.count)continue;
    // The requested object needs an identifier or a concrete name that wasn't
    // supplied in the question. A repeated class noun alone answers nothing.
    if(!ids.length && !pt.some(t=>!subject.includes(t)&&!generic.has(t)))continue;
    matches.push(r);
  }
  if(matches.length!==1)return {reason:'No unique cited passage establishes the requested object, action and qualifiers.'};
  const [r]=matches;return {ids:[r.id],paths:[],excerpts:{[r.id]:r.sentence},
    indexed:{kind:r.kind,noun:subject.at(-1),patient:r.patient,identifiers:identifiers(r.patient)}};
}
