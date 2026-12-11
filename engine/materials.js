// A dated deployment or a material mentioned elsewhere in a record does not
// establish an object's composition. Bind the material to the named part.
const designation=/\b(?:materials?|material composition|composition|constituent materials?|substance|alloy|metal|polymer|fabric)\b/i;
const production='made|constructed|built|fabricated|manufactured|machined|moulded|molded|cast|forged|fashioned|woven|cut|assembled|composed';
const making=new RegExp('\\b(?:'+production+')\\s+(?:out\\s+)?(?:of|from|using)\\b','i');
const kind=/\b(?:material|alloy|metal|steel|iron|alumin(?:i)?um|copper|silver|gold|platinum|nickel|titanium|brass|bronze|magnesium|beryllium|tungsten|carbon|fibre|fiber|fibreglass|fiberglass|composite|ceramic|glass|plastic|polymer|rubber|silicone|silicon|nylon|resin|polyethylene|polypropylene|acrylic|wood|timber|plywood|oak|pine|birch|paper|cardboard|cloth|cotton|polyester|leather|stone|concrete|graphite)\b/i;
const reject=/\b(?:not|never|unknown|unspecified|undisclosed|unavailable|undocumented|unreported|undetermined|confidential|unclear|unidentified|maybe|perhaps|probably|hypothetical|considered|proposed|scheduled|planned|might|would|may|could|if|whether)\b/i;
const stop=new Set('a an the what which did do does is are was were it its s has have been to be that actually exactly primarily originally of on for'.split(' '));
const tokens=s=>(s.toLowerCase().replace(/[’']/g,' ').match(/[a-z0-9]+/g)||[]).filter(w=>!stop.has(w)).map(w=>w.length>3&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w);
function noun(phrase){
  const subject=phrase.trim().replace(/^[, :]+|[?.,:; ]+$/g,'');
  const core=subject.split(/\s+(?:of|on|for|in|inside|beside|near|around|that|which)\s+/i)[0];
  return {terms:tokens(subject),head:tokens(core).at(-1)};
}
export function materialRequest(question){
  const q=question.trim().replace(/[?.!]+$/,'');
  const confirm=q.match(new RegExp('^(?:is|are|was|were)\\s+(.+?)\\s+(?:'+production+')\\s+(?:out\\s+)?(?:of|from)\\s+(.+)$','i'));
  if(confirm)return {type:'composition',target:noun(confirm[1]),expected:tokens(confirm[2])};
  if(!/^(?:(?:from|of)\s+)?(?:what|which)\b/i.test(q))return null;
  if(!designation.test(q)&&!making.test(q)&&!/\bconsist(?:s|ed)? of\b/i.test(q))return null;
  // Other attributes may use "material" to identify the subject, e.g. "What
  // thickness was the material?" Do not replace those measurement requests.
  if(/^(?:what|which)\s+(?:was\s+the\s+)?(?:date|day|time|thickness|length|width|cost|price|frequency|mass|weight|pressure|model|number)\b/i.test(q))return null;
  let target=q.replace(/^(?:(?:from|of)\s+)?(?:what|which)\s+/i,'')
    .replace(/^(?:(?:is|are|was|were)\s+)?(?:the\s+)?(?:(?:constituent|main|primary|material)\s+)?(?:materials?|composition|substance|alloy|metal|polymer|fabric)(?:\s+(?:is|are|was|were|of|in|did))?\s*/i,'')
    .replace(/^(?:is|are|was|were|did|does|do)\s+/i,'')
    .replace(/^(?:used|chosen|selected)\s+(?:to\s+(?:make|build|construct|fabricate)|(?:in|for)\s+(?:making|building|constructing))\s+/i,'')
    .replace(new RegExp('\\s+(?:(?:was|were|is|are)\\s+)?(?:'+production+')\\s*(?:(?:out\\s+)?(?:from|of|using))?$','i'),'')
    .replace(/\s+consist(?:s|ed)? of$/i,'').trim();
  // If the head asks for a different property, it must be handled elsewhere.
  if(!making.test(q)&&!/^\s*(?:(?:from|of)\s+)?(?:what|which)\s+(?:(?:is|are|was|were)\s+)?(?:the\s+)?(?:(?:constituent|primary|main|material)\s+)?(?:materials?|composition|substance|alloy|metal|polymer|fabric)\b/i.test(q)&&!/\bconsist(?:s|ed)? of\b/i.test(q))return null;
  const asked=q.match(/^(?:of |from )?(?:what|which) (?:type of )?(alloy|metal|polymer|fabric)\b/i)?.[1].toLowerCase();
  return {type:'composition',target:noun(target),asked};
}
const passive=new RegExp('^(.+?)\\s+(?:was|were|is|are|had been|has been)\\s+(?:(?:chiefly|mainly|primarily)\\s+)?(?:'+production+')\\s+(?:out\\s+)?(?:of|from|using)\\s+(.+)','i');
const active=new RegExp('\\b(?:'+production+')\\s+(.+?)\\s+(?:out\\s+)?(?:of|from|using)\\s+(.+)','i');
function composition(s){
  if(reject.test(s))return null;
  let m=s.match(/^(?:the\s+)?(?:material|composition|constituent material)\s+of\s+(.+?)\s+(?:was|is|were|are)\s+(.+)$/i);
  if(m)return {part:m[1],value:m[2],declared:true};
  m=s.match(/^(.+?)(?:['’]s)?\s+(?:material|composition)\s+(?:was|is)\s+(.+)$/i);
  if(m)return {part:m[1],value:m[2],declared:true};
  m=passive.exec(s)||s.match(/^(.+?)\s+consist(?:s|ed)? of\s+(.+)$/i)||active.exec(s);
  return m?{part:m[1],value:m[2],declared:false}:null;
}
export function findMaterial(request,graph){
  const found=[];
  for(const n of graph.nodes.filter(n=>n.kind==='event')){
    for(const sentence of n.summary.split(/(?<=[.!?])\s+|;\s*|,?\s+(?:but|whereas|while)\s+/i)){
      const relation=composition(sentence);if(!relation)continue;
      const {part,declared}=relation;
      const value=relation.value.split(/\s+(?:using|with|beside|near|next to|but|whereas|while|after|before)\s+|\s+and\s+(?:(?:the|a|an)\s+[\w-]+\s+)?(?:stood|was|were|rested|sat|waited|passed|used)\b/i)[0];
      // Avoid assigning a copula to an unrelated subject in a relative clause.
      if(/[,;]|\b(?:which|who|that)\b/i.test(part))continue;
      const namedMaterial=/^[A-Z][a-zA-Z\d™®-]*(?:\s+[A-Z\d][a-zA-Z\d.-]*){0,3}[.!]?$/u.test(value.trim());
      if(!kind.test(value)&&!(declared&&namedMaterial))continue;
      const classes={alloy:/\b(?:alloy|steel|bronze|brass)\b/i,metal:/\b(?:metal|steel|alloy|alumin(?:i)?um|iron|copper|titanium|nickel|tin|silver|gold|bronze|brass)\b/i,
        polymer:/\b(?:polymer|nylon|polyethylene|polypropylene|acrylic|polyester|silicone)\b/i,
        fabric:/\b(?:fabric|cotton|polyester|linen|wool|textile|cloth)\b/i};
      if(request.asked&&!classes[request.asked].test(value))continue;
      const key=t=>t.replace('aluminum','aluminium').replace('fiber','fibre');
      if(request.expected&&!request.expected.every(t=>tokens(value).map(key).includes(key(t))))continue;
      const linked=part.split(/\s+and\s+/i).map(noun);
      if(!request.target.head||!linked.some(p=>p.head===request.target.head&&request.target.terms.every(t=>p.terms.includes(t))))continue;
      found.push({id:n.id,text:sentence});
    }
  }
  if(found.length!==1)return {reason:'The cited archive does not uniquely state the material of the requested component.'};
  const [{id,text}]=found;return {ids:[id],paths:[],excerpts:{[id]:text}};
}
