/*
 * Recognize two relationships in ordinary prose: an instructed material and
 * a visibly absent component beside a landmark. The answer is a cited
 * passage from the open graph. Query vocabulary never supplies a fact.
 */
const rigidity = [
  ['rigid', /\b(?:rigid|stiff|firm|hard|inflexible)\b/i],
  ['flexible', /\b(?:flexible|pliable|bendable)\b/i],
  ['soft', /\bsoft\b/i],
];
const instruction = /\b(?:ask(?:ed)?|instruct(?:ed|ions?)?|direct(?:ed|ions?)?|told|want(?:ed)?|request(?:ed)?|requir(?:e|ed)|need(?:ed)?)\b/i;
const missing = /\b(?:missing|absent|gone|had fallen (?:off|away)|was torn (?:off|away))\b/i;
const adjacent = /\b(?:beside|alongside|next to|adjacent to|near(?:by)?|alongside of)\b/i;
const disqualifier = /\b(?:not|never|no longer required|might|probably|perhaps|maybe|uncertain|unconfirmed|unclear|speculated|imagined|rumou?red)\b|\b(?:whether|if)\b/i;
const units = /\b(?:how (?:much|many|long|wide|tall|thick|heavy)|thickness|width|mass|weight|length|serial|model number|frequency|temperature|price|cost|distance|dimensions?|degrees?|pounds?|millimeters?|inches?|kilograms?|what date|which day|what time|how far)\b/i;
export function documentedRelationRequest(question) {
  const q=String(question);
  if(units.test(q)) return null;
  const property=rigidity.find(([,test])=>test.test(q));
  const recipient=/\b(?:who|which (?:person|individual|worker|crew member))\b[^?]{0,35}\b(?:receiv(?:e|ed)|got|was (?:told|asked|instructed))\b/i.test(q);
  if(property && instruction.test(q) && /\b(?:what|which)\b/i.test(q) && (!/^(?:who|which (?:person|individual))\b/i.test(q) || recipient)){
    if(/\b(?:and|as well as)\s+(?:what|which|who|where|how|when)\b/i.test(q) && !recipient) return null;
    return {type:'documentedRelation',form:'material',question:q,property:property[0],recipient,joint:recipient};
  }
  if(missing.test(q) && adjacent.test(q) && /\b(?:what|which)\b/i.test(q)){
    if(/\b(?:and|as well as)\s+(?:who|where|how|when)\b/i.test(q))return null;
    return {type:'documentedRelation',form:'adjacency',question:q,joint:/\band\b/i.test(q)};
  }
  return null;
}

const ignored=new Set(('a an the to of on in at by for from with or and about did do does as was were be is are been had has have what which that it who whom how enough would should could might can more something some one another any else both first last once after then when before besides use using used serve serving seen saw see seen viewing looked look looking back ask asked need needed tell told instructed instructions request requested wants want wanted received receive require requires required bring fetch provide obtain team crew their they the its something that it s part component item object thing material backing piece beside alongside near next adjacent nearby other also after once where missing absent went gone lost in pictured pictures camera photos photographs alongside got were discarded released detached jettisoned separated serviceable makeshift improvised rigid stiff hard firm soft flexible pliable bendable inflexible required document records reported person individual member').split(' '));
function normalized(s){
  return s.toLowerCase().replace(/[’']/g,' ').replace(/\b(?:ground (?:team|controllers?)|mission control)\b/g,' controllers ')
    .replace(/\b(?:communications? hardware|communications? equipment|aerials?)\b/g,' antenna ')
    .replace(/\b(?:air|cab(?:in)? air) filter\b/g,'filter')
    .replace(/\b(?:foto|photo(?:graph(?:ed|s)?)?|pictures?)\b/g,' pictures ')
    .replace(/\b(?:was|were|is|are)?\s*(?:torn|fallen|fell) (?:off|away)\b/g,' missing ');
}
function tokens(s){
  return (normalized(s).match(/[a-z0-9]+/g)||[]).filter(t=>!ignored.has(t)).map(t=>t.replace(/(?<=[a-z]{3})s$/,''));
}
function literalScope(q,node,passage,graph){
  const extras=[];
  // A first name may be absent from a passage that names its unambiguous
  // surname. Only expand a graph participant actually mentioned in the prose.
  const people=graph.nodes.filter(n=>n.kind==='person');
  for(const n of people) {
    const name=n.label.split(/\s+/),last=name.at(-1);
    if(last.length>1 && people.filter(p=>p.label.split(/\s+/).at(-1)===last).length===1 && new Set(tokens(passage)).has(last.toLowerCase()))extras.push(n.label);
  }
  const available=new Set(tokens([passage,node.label,...extras].join(' ')));
  const seeking=tokens(q);
  // At least one requested subject or ingredient must identify the passage.
  return seeking.length>0 && seeking.every(t=>available.has(t));
}
const supplied=/\b(?:told|instructed|asked|directed|requested|required|needed|bring|use|fetch|provide|obtain|take)\b/i;
function identifiesMaterial(sentence,property) {
  const at=property.exec(sentence);
  const name=at && sentence.slice(at.index+at[0].length).trim().match(/^([a-z][a-z-]*)/i);
  return !!name && !/^(?:object|material|item|piece|thing|backing|substance|was|is|were|are|enough|to|for|and|or)$/i.test(name[1]);
}
function namedRecipient(question,window) {
  const asked=question.match(/\b(?:ask(?:ed)?|tell|told|want(?:ed)?|instruct(?:ed)?|direct(?:ed)?)\s+((?:the|a)\s+[a-z][a-z-]*|[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+to\b/);
  if(!asked)return true;
  const surname=asked[1].toLowerCase().split(/\s+/).at(-1);
  const actual=[...window.matchAll(/\b(?:told|asked|instructed|directed)\s+((?:the|a)\s+[a-z][a-z-]*|(?:[A-Z][a-z]+\s+)?[A-Z][a-z]+)\b/g),
    ...window.matchAll(/\b((?:[A-Z][a-z]+\s+)?[A-Z][a-z]+)\s+was (?:told|asked|instructed|directed)\b/g)];
  return actual.some(m=>m[1].toLowerCase().split(/\s+/).includes(surname));
}
const specificRecipient=/\b(?:told|instructed|asked|directed)\s+(?:(?:the|a)\s+)?[A-Z][a-z]+\b|\b[A-Z][a-z]+\s+was (?:told|asked|instructed)\b/;
function material(node,request,graph){
  const ss=node.summary.split(/(?<=[.!?])\s+|;\s*/u);
  const prop=rigidity.find(([kind])=>kind===request.property)[1], out=[];
  for(let i=0;i<ss.length;i++) {
    if(!identifiesMaterial(ss[i],prop) || disqualifier.test(ss[i]))continue;
    // Accept a preceding speaker instruction, never a following independent task.
    const window=(i?[ss[i-1],ss[i]]:[ss[i]]).join(' ');
    // A new explicit speaker or recipient begins a separate instruction.
    // Do not attach the previous task's recipient and supplies to that task.
    if(i && !literalScope(request.question,node,ss[i],graph) &&
      /^(?:[A-Z][a-z]+(?: [A-Z][a-z]+)?|The [a-z-]+) (?:needed|asked|told|required|wanted|requested)\b/.test(ss[i]))continue;
    if(!supplied.test(ss[i]) || !namedRecipient(request.question,window) || disqualifier.test(window) || (request.recipient && !specificRecipient.test(window)))continue;
    if(literalScope(request.question,node,window,graph))out.push(window);
  }
  return out;
}
function location(node,request,graph){
  return node.summary.split(/(?<=[.!?])\s+|;\s*|,?\s+(?:but|whereas|while)\s+/iu).filter(s=>{
    if(disqualifier.test(s) || !missing.test(s) || !adjacent.test(s))return false;
    // The missing object and landmark must be described in one assertion.
    if(/\band\s+(?:the |an? )?[\w-]+\s+(?:was|were|is|are|stood|sat)\b/i.test(s))return false;
    const loc=adjacent.exec(s), ask=adjacent.exec(request.question);
    const landmark=tokens(s.slice(loc.index+loc[0].length)), queryTail=tokens(request.question.slice(ask.index+ask[0].length));
    const reverse=request.question.slice(0,ask.index).match(/(?:what|which) ([\w -]{1,50}?) (?:was|were|is|are)\s*$/i);
    const sought=queryTail.length?queryTail:reverse?tokens(reverse[1]):[];
    if(!landmark.length || sought.some(t=>!landmark.includes(t)))return false;
    return literalScope(request.question,node,s,graph);
  });
}
export function findDocumentedRelations(request,candidates,graph){
  const matches=[];
  for(const {node} of candidates){
    const snippets=request.form==='material'?material(node,request,graph):location(node,request,graph);
    for(const excerpt of snippets)matches.push({id:node.id,excerpt});
  }
  if(matches.length!==1)return {reason:matches.length?'More than one cited passage fits these relationships.':'The cited archive does not establish the requested object and its relationship in this context.'};
  const {id,excerpt}=matches[0];
  return {ids:[id],paths:[],excerpts:{[id]:excerpt}};
}
