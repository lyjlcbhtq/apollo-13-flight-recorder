// A distance can locate one vehicle ahead of another. An interval can put
// one event ahead of another. Only an explicit relationship in the source
// can supply the value, its units, the two endpoints and their order.
const cache = new WeakMap();
const time = {second:'seconds?|secs?',minute:'minutes?|mins?',hour:'hours?|hrs?',day:'days?',week:'weeks?'};
const space = {mile:'miles?|mi',metre:'met(?:re|er)s?|m',kilometre:'kilomet(?:re|er)s?|km',foot:'feet|foot|ft',yard:'yards?|yd'};
const units = Object.entries({...time,...space});
const unitPattern = units.map(([,pattern])=>pattern).join('|');
const direction = 'ahead of|in advance of|prior to|earlier than|before|later than|subsequent to|following|after|behind';
const sign = s => /^(?:later than|subsequent to|following|after|behind)$/i.test(s) ? 1 : -1;
const unitKey = s => units.find(([,pat])=>new RegExp('^(?:'+pat+')$','i').test(s))?.[0];
const unitFrom = s => unitKey(s.match(new RegExp('\\b('+unitPattern+')\\b','i'))?.[1] || '');
const simple = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand';
const amount = '(?:\\d+(?:\\.\\d+)?|(?:'+simple+')(?:[- ](?:'+simple+'))*(?: and (?:a|one) (?:half|quarter))?|half(?: an?)?)';
const relation = new RegExp('\\b(?:(?:roughly|about|approximately|around)\\s+)?('+amount+')\\s+('+unitPattern+')\\s+('+direction+')\\s+','ig');
const head = new RegExp('^(how (?:far|long|much time|many (?:'+unitPattern+')))\\s+','i');
const backwards = new RegExp('^('+direction+')\\s+(.+?)\\s+(?:did|does|was|were|had|has|is|are)\\s+(.+)$','i');
const forwards = new RegExp('^(?:did|does|was|were|had|has|is|are)\\s+(.+?)\\s+('+direction+')\\s+(.+)$','i');
const notObserved = /\b(?:not|never|planned|expected|scheduled|intended|projected|predicted|might|may|could|would|if|whether)\b/i;
const eventWord = /\b(?:entry|enter(?:ing|ed)?|departure|arrival|inspection|docking|landing|launch|release|shutdown|opening|closure|sunrise|sunset|start|began|begin|finish|end|splashdown)\b/i;
const stop=new Set('a an the of with at as was were it its their to in on did does later already still exactly roughly about approximately'.split(' '));
function terms(text) {
  return (text.normalize('NFKC').toLowerCase()
    .replace(/\b(?:re[- ]entry|entry|enter(?:ed|ing)?)\b/g,'enter')
    .replace(/\batmospheric\b/g,'atmosphere')
    .replace(/\b(?:come|comes|came|coming|go|went) back (?:to|at)\b|\bback (?:to|at)\b/g,'return')
    .replace(/\b(?:regain(?:ed)?|restor(?:e|ed))(?=\s+(?:its |the )?full power)/g,'return')
    .replace(/\breturn(?:ed|ing|s)?\b/g,'return')
    .replace(/\barriv(?:e|es|ed|ing|al)\b/g,'arrive')
    .replace(/\b(?:began|beginning|begins|start(?:ed|ing|s)?|commenc(?:e|ed|ing))\b/g,'begin')
    .match(/[a-z0-9]+/g)||[]).filter(w=>!stop.has(w));
}
export function relativeRequest(question) {
  const q=question.trim().replace(/[?.!;]+$/,'');
  const h=head.exec(q);if(!h)return null;
  const rest=q.slice(h[0].length), b=backwards.exec(rest), f=b?null:forwards.exec(rest);
  if(!b&&!f)return null;
  const anchor=b?b[2]:f[3], event=b?b[3]:f[1], rel=b?b[1]:f[2];
  const unit=unitFrom(h[1]), family=unit?(unit in time?'time':'space'):
    (/\b(?:long|time)\b/i.test(h[1])||eventWord.test(anchor)?'time':null);
  const a=terms(anchor), e=terms(event);
  if(!a.length||!e.length)return null;
  return {type:'relative',sign:sign(rel),anchor:a,event:e,family,unit};
}
function records(graph) {
  if(cache.has(graph))return cache.get(graph);
  const result=[];
  for(const node of graph.nodes.filter(n=>n.kind==='event')){
    for(const s of node.summary.split(/(?<=[.!?])\s+(?=[A-Z“])|;\s*|,?\s+(?:while|whereas|but)\s+|\s+and\s+(?=(?:the |an? )?[\w-]+(?: [\w-]+){0,3} (?:\w+ed|began|ran|was|were|rose|went)\b)/iu)){
      if(notObserved.test(s))continue;
      for(const m of s.matchAll(relation)){
        const suffix=s.slice(m.index+m[0].length);
        let left=s.slice(0,m.index).trim(),right=suffix;
        if(!left){ // "Two hours before inspection, the cart arrived."
          const comma=suffix.indexOf(',');if(comma<0)continue;
          right=suffix.slice(0,comma);left=suffix.slice(comma+1);
        }
        const unit=unitKey(m[2]);
        result.push({id:node.id,text:s.trim(),left:terms(left),right:terms(right),sign:sign(m[3]),unit,family:unit in time?'time':'space'});
      }
    }
  }
  cache.set(graph,result);return result;
}
const contains=(small,large)=>small.every(w=>large.includes(w));
export function findRelative(request,graph) {
  const matches=records(graph).filter(r=>{
    if((request.family&&request.family!==r.family)||(request.unit&&request.unit!==r.unit))return false;
    const same=request.sign===r.sign;
    return contains(request.event,same?r.left:r.right)&&contains(request.anchor,same?r.right:r.left);
  });
  if(matches.length!==1)return {reason:'The archive does not give an explicit measurement with these endpoints, units and order.'};
  const [r]=matches;return {ids:[r.id],paths:[],excerpts:{[r.id]:r.text}};
}
