// Narrative context can answer an independent "why" question only if a source
// actually gives a reason for the requested action.
const omit=new Set('why did does was were is are a an the of on to for at until as in its their shortly roughly briefly just actually eventually'.split(' '));
function terms(s){
  return (s.toLowerCase().replace(/\b(?:re[- ]?entry|entry)\b/g,'entry').replace(/\b(?:held|holding)\b/g,'hold')
    .replace(/\b(?:kept|keeping)\b/g,'keep').replace(/\b(?:stopped|stopping)\b/g,'stop')
    .replace(/\b(?:took|taking)\b/g,'take').match(/[a-z0-9]+/g)||[]).filter(w=>!omit.has(w));
}
export function purposeRequest(q){
  if(!/^why (?:did|does|was|were|is|are)\b/i.test(q))return null;
  return {type:'purpose',tokens:terms(q)};
}
const reason=/\b(?:because(?: of)?|in order to|so (?:that|the)|to (?=conserve|protect|preserve|avoid|prevent|maintain|ensure|save|reduce|allow|keep|permit|help|secure|stop))\b/i;
export function findPurpose(req,graph){
  const hits=[];
  for(const n of graph.nodes.filter(n=>n.kind==='event')){
    for(const s of n.summary.split(/(?<=[.!?])\s+|;\s*|,?\s+(?:whereas|while|but)\s+/)){
      const at=reason.exec(s);
      if(!at||/\b(?:not|never|might|possibly|whether|if)\b/i.test(s))continue;
      const action=terms(s.slice(0,at.index));
      if(req.tokens.length&&req.tokens.every(t=>action.includes(t)))hits.push({id:n.id,text:s});
    }
  }
  if(hits.length!==1)return {reason:'The archive does not uniquely connect an explicit reason to this action.'};
  return {ids:[hits[0].id],paths:[],excerpts:{[hits[0].id]:hits[0].text}};
}
