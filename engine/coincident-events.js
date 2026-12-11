// A source must connect the alarm, equipment identifier and observed signal
// change in the same event. Two nearby search hits do not establish simultaneity.
const alarm=/\b(?:alarm|alert|warning)\b/i;
const link=/\b(?:at (?:the|that) same (?:moment|instant|time)|at that (?:moment|instant)|simultaneously|at the very same time|at (?:the|that) same point|concurrently)\b/i;
const equipment=/\b(?:bus|channel|circuit|line|panel|zone|station|loop|unit)\b/i;
const signal=/\b(?:telemetry|transmi(?:t\w*|ssion\w*)|send\w*|sent|signal|data|stream|feed|sample\w*|reading\w*|reception|receiv\w*|communication\w*)\b/i;
const change=/\b(?:stopp?\w*|ceas\w*|interrupt\w*|resum\w*|drop\w*|disappear\w*|return\w*|lost|loss|went (?:silent|offline|blank|out)|cut out|cut off|came back|remained normal|continued|fallen silent)\b/i;
const missing=/\b(?:not|never|hypothetical|planned|scheduled|expected|rumoured|unconfirmed|unclear|might|would|could|if|whether)\b/i;
const quantities=/\b(?:how (?:many|much|long|far)|serial|model|exact time|why|duration|cause|caused|which (?:person|individual)|who|frequency|amplitude|material|rate)\b/i;
const omit=new Set(('a an the is was were did does do had has its it which what that on in from with during at and as of to by for into when then this '+
  'simultaneously moment time instant same concurrently briefly momentarily temporarily happened happen happening occurred occur '+
  'seen see detect detected register registered raised sounded triggered showing showed show displayed display gave appear appeared went '+
  'reported issued warning alarm alert else other associated recorded also spacecraft ship system immediately suddenly change changed changes '+
  'actually very point particular indicated indicate give lost lose loss readings communication communications transmitting transmit transmitted '+
  'transmission transmissions sending send sent received receiving stopped interrupted stop interruption stream feed signal signals data reading '+
  'samples returned cut out off resumed sample identified problem event trigger rang ring suffered saw activated experienced experience noticed sound').split(' '));
function tokens(s){
  return (s.toLowerCase().replace(/[’']/g,' ').replace(/\bset off\b/g,'triggered').replace(/\b(?:electrical|electric)\b/g,'electrical')
    .replace(/\b(?:lost pressure|pressure (?:fell|dropped)|pressure loss)\b/g,'pressure drop')
    .replace(/\b(?:tank|channel|circuit|line|bus)\s*(?:no\.?|number|#)\s*/g,m=>m.split(/\s/)[0]+' ')
    .match(/[a-z]+|\d+/g)||[]).filter(w=>!omit.has(w)).map(w=>w.length>3&&w.endsWith('s')?w.slice(0,-1):w);
}
function subset(needed,source){const present=new Set(tokens(source));if(/\b(?:voltage|bus|power)\b/i.test(source))present.add('electrical');return needed.every(t=>present.has(t));}
export function coincidentRequest(question){
  const q=question.trim();
  if(!alarm.test(q)||quantities.test(q))return null;
  const parts=q.split(/,?\s+and\s+(?=(?:(?:on|in|to|from|at)\s+)?(?:which|what|how|did|was|were)\b)|[?;]\s+(?=(?:which|what|how|did|was|were)\b)/i);
  if(parts.length!==2)return null;
  const n=parts.findIndex(p=>alarm.test(p));
  if(n<0)return null;
  const primary=parts[n], secondary=parts[1-n];
  if(!equipment.test(primary)&&!(/\b(?:what|which)\s+(?:\w+\s+)?(?:alarm|alert|warning)\b/i.test(primary)))return null;
  if(!signal.test(secondary)&&!(link.test(secondary)&&/\bwhat else\b/i.test(secondary)))return null;
  const sub=primary.split(/,\s*(?=(?:(?:on|in|at)\s+)?(?:which|what)\b)/i);
  return {type:'coincident',joint:true,context:sub.length>1?sub[0]:'',primary:sub.at(-1),secondary};
}
function hardware(text){
  // The designation is bound to the alarm clause itself and must name an item.
  const labels=[...text.matchAll(/\b(?:bus|channel|circuit|line|panel|zone|station|loop|unit)\s+([a-z0-9-]+)\b/gi)];
  return labels.some(m=>/^(?:[A-Z]|\d+[A-Za-z]?|[A-Z][A-Z0-9-]*\d[A-Z0-9-]*)$/.test(m[1])) ||
    /\b(?:port|starboard|east|west|north|south|upper|lower) (?:bus|channel|circuit|line|panel|zone|station|loop|unit)\b/i.test(text);
}
export function findCoincident(request,graph){
  const answers=[];
  for(const n of graph.nodes.filter(n=>n.kind==='event')){
    const sentences=n.summary.split(/(?<=[.!?])\s+|;\s*/u);
    for(let i=0;i<sentences.length;i++){
      const a=sentences[i],b=sentences[i+1];
      if(!alarm.test(a)||!hardware(a)||missing.test(a)||/\b(?:no|without)\b/i.test(a)||!b||!link.test(b)||!signal.test(b)||!change.test(b)||missing.test(b))continue;
      if(!subset(tokens(request.secondary),b))continue;
      const pieces=a.split(/\s+(?:as|when|while|but|whereas)\s+|;\s*/i);
      const alarmClause=pieces.some((c,j)=>alarm.test(c)&&hardware(c)&&subset(tokens(request.primary),c)&&
        subset(tokens(request.context),(pieces.length===1?c:pieces.filter((_,k)=>k!==j).join(' '))+' '+n.label));
      if(!alarmClause)continue;
      const recovery=/\b(?:resum\w*|restor\w*|recovered|came back|return\w*)\b/i;
      const interruption=/\b(?:stopp?\w*|ceas\w*|interrupt\w*|cut out|cut off|lost|went (?:silent|offline|blank))\b/i;
      if((recovery.test(request.secondary)&&!recovery.test(b))||(interruption.test(request.secondary)&&!interruption.test(b)))continue;
      answers.push({id:n.id,a,b});
    }
  }
  if(answers.length!==1)return {reason:'The cited archive does not uniquely connect the requested alarm and signal behavior at the same time.'};
  const [{id,a,b}]=answers;
  return {ids:[id],paths:[],excerpts:{[id]:a+' '+b},
    subclaims:[a,b].map(text=>({text,evidenceIds:[id]})),
    verifiedClauses:[request.primary,request.secondary].map(question=>({question,evidenceIds:[id]}))};
}
