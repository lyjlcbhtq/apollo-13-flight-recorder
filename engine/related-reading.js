import { passageRow } from './source-passages.js';

// Query terms come from the original question. Literal overlap in the displayed
// record gates the full-text shortlist because the index also covers curator aliases.
const stop = new Set(('a an the and or but about are at be been before after by did do does during for from '+
  'has have had how if in into is it its me my of on one our she should that their them then there these they '+
  'this those to was were what when where which who whom why will with would you your can could give tell '+
  'please show need want know find much many more actual really exact named individual stated '+
  'record records source sources case archive question answer us we any also such some same').split(/\s+/u));
const searchIndex = `MATCH (e:Event)
SEARCH e IN (FULLTEXT INDEX event_text FOR $terms LIMIT 24) SCORE AS score
RETURN e.id AS id, score ORDER BY score DESC, id`;
const citedRecords = `MATCH (e:Event)-[citation:DOCUMENTED_BY]->(s:Source)
WHERE e.id IN $ids AND e.sourceId = s.id AND NOT citation.id IN $excluded
RETURN e.id AS id, e.label AS label, e.summary AS text, e.loc AS loc, e.sourceFragment AS fragment,
       s.title AS sourceTitle, s.url AS sourceUrl ORDER BY id`;

function tokens(text) {
  const normalized = text.normalize('NFKC').toLowerCase().replace(/[’']s\b/gu, '');
  return [...new Set((normalized.match(/[\p{L}\p{N}]+/gu) || [])
    .filter(word => word.length>1 && word.length<=48 && !stop.has(word)))];
}

export function findRelatedReading(read, question, excluded = []) {
  if (typeof question !== 'string' || question.length>1500) return [];
  const terms = tokens(question).slice(0,32);
  if (!terms.length) return [];
  const indexHits = read(searchIndex,{terms:terms.map(term=>'"'+term+'"').join(' OR ')}).rows;
  if (!indexHits.length) return [];
  const ranks = new Map(indexHits.map((row,i)=>[row.id,i]));
  const records = read(citedRecords,{ids:[...ranks.keys()],excluded}).rows;
  const ranked = [];
  for (const row of records) {
    const passage = passageRow(row);
    if (!passage.sourceUrl || !passage.loc) continue;
    const title = new Set(tokens(passage.label));
    const body = new Set(tokens(passage.text));
    const matched = terms.filter(term=>title.has(term)||body.has(term));
    const sufficient = matched.length>=2 || (terms.length===1 && matched.length===1 && terms[0].length>=5);
    if (!sufficient || !matched.some(term=>/[\p{L}]/u.test(term))) continue;
    const strength = matched.length + matched.filter(term=>title.has(term)).length*.25;
    ranked.push({passage,strength,rank:ranks.get(row.id)});
  }
  ranked.sort((a,b)=>b.strength-a.strength || a.rank-b.rank);
  if (!ranked.length) return [];
  return ranked.filter(row=>row.strength>=ranked[0].strength*.6).slice(0,2).map(row=>row.passage);
}
