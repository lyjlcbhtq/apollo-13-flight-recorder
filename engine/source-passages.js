// Browse the exact record text and its real citation in the open database.
// This route never calls investigate(), creates a claim, or changes a receipt.
const cap = 12;
const statement = `MATCH (n:MissionNode)-[:DOCUMENTED_BY]->(s:Source)
WHERE n.sourceId = s.id
  AND (toLower(n.label) CONTAINS $first OR toLower(n.summary) CONTAINS $first)
  AND ($second = '' OR toLower(n.label) CONTAINS $second OR toLower(n.summary) CONTAINS $second)
RETURN DISTINCT n.id AS id, n.label AS label, n.summary AS text, n.loc AS loc,
       s.title AS sourceTitle, s.url AS sourceUrl, n.sourceFragment AS fragment,
       CASE WHEN toLower(n.summary) CONTAINS $phrase THEN 0 ELSE 1 END AS rank
ORDER BY rank, label, id LIMIT 13`;

export function passageRow(r) {
  let sourceUrl = '';
  try {
    const href = new URL(r.sourceUrl);
    if (typeof r.fragment === 'string' && r.fragment.startsWith('#')) href.hash = r.fragment;
    if (['https:','http:'].includes(href.protocol)) sourceUrl=href.href;
  } catch { /* The UI still displays the stored source title and locator. */ }
  return {id:r.id, label:r.label, text:r.text, loc:r.loc || '', sourceTitle:r.sourceTitle, sourceUrl};
}

export function findSourcePassages(read, input) {
  const query = String(input ?? '').trim();
  const terms = query.toLowerCase().split(/\s+/u);
  if (!query || query.length > 80 || terms.length > 2 || terms.some(t => !/[\p{L}\p{N}]/u.test(t))) {
    return {status:'invalid', rows:[], more:false};
  }
  const rows = read(statement, {first:terms[0], second:terms[1] || '', phrase:terms.join(' ')}).rows;
  return {status:'ok', more:rows.length>cap, rows:rows.slice(0,cap).map(passageRow)};
}
