import './style.css';
import { openMission, investigations } from '../engine/mission.js';
import { drawMap, indexGraph, initialPath } from './graph.js';
import { duration, html, icon, plural, webLink } from './ui.js';
import { saveReceipt } from './receipt.js';
import { replayReceipt } from './replay.js';
import { renderModelFollowUp } from './model-followup.js';
import { passageForm, bindPassageForm, relatedReadingHtml } from './source-passages.js';
import './source-passages.css';

const byId = id => document.getElementById(id);
const dialog = byId('detail-dialog');
const state = {
  mission: null, graph: null, index: null, result: null, baseline: null,
  question: '', filename: '', withheld: null, selectedEdge: null, filter: 'all', openRecords: new Set(),
  pathIndex: 0, zoom: 1, modal: '', loading: false, fileVersion: 0, isApollo: true,
};
let tour = null;
let noticeTimer;
let resizeFrame;
let passagePanel = null;

document.querySelectorAll('[data-icon]').forEach(element => {
  element.innerHTML = icon(element.dataset.icon);
});

function showNotice(message, { error = false, retry = false } = {}) {
  clearTimeout(noticeTimer);
  const element = byId('notice');
  element.hidden = false;
  element.classList.toggle('is-error', error);
  element.setAttribute('role', error ? 'alert' : 'status');
  element.innerHTML = `<span>${html(message)}</span>${retry ? '<button class="outline-button" data-action="reload">Open bundled case</button>' : `<button class="icon-button" data-action="dismiss" aria-label="Dismiss message">${icon('x',14)}</button>`}`;
  if (!error) noticeTimer = setTimeout(() => { element.hidden = true; }, 4500);
}

function setEnabled() {
  const hasCase = Boolean(state.mission) && !state.loading;
  passagePanel?.setAvailable(hasCase);
  for (const id of ['question', 'run', 'save-file', 'library']) byId(id).disabled = !hasCase;
  byId('demo').disabled = !hasCase || !state.isApollo;
  byId('trace').disabled = !hasCase || !state.result?.trace?.length;
  byId('expand-map').disabled = !hasCase || !state.result;
  const status = byId('db-status');
  status.className = 'db-status ' + (hasCase ? 'ready' : state.loading ? '' : 'error');
  status.innerHTML = `<i></i><span>${hasCase ? 'Relate WASM' : state.loading || 'Case not loaded'}</span>`;
}

function currentLead() {
  return investigations.find(item => item.id === state.question || item.question.toLowerCase() === state.question.toLowerCase());
}

function renderCase() {
  const title = state.isApollo ? 'Apollo 13' : state.filename.replace(/\.rl$/i, '');
  byId('case-title').textContent = title;
  document.title = title + ' · Flight Recorder';
  const hero = document.querySelector('.hero');
  hero.querySelector('.hero-image').hidden = !state.isApollo;
  hero.querySelector('.image-credit').hidden = !state.isApollo;
  hero.querySelector('.hero-meta').innerHTML = state.isApollo
    ? '<span class="archive-dot"></span>Mission case file<span class="meta-rule"></span><span>April 1970</span>'
    : '<span class="archive-dot"></span>Imported case file';
  hero.querySelector('p').textContent = state.isApollo ? 'Trace the evidence behind the crew’s return to Earth.' : 'Explore source records and their relationships.';
  byId('demo').hidden = !state.isApollo;
  document.querySelector('.lead-row').hidden = !state.isApollo;
  byId('file-summary').textContent = `${state.filename} · ${plural(state.graph.nodes.length,'case record')} · ${plural(state.graph.edges.length,'case relationship')} · ${plural(state.graph.sources.length,'source')}`;
}

function resetResult(result, question) {
  state.result = result;
  state.question = String(result.question || question);
  state.pathIndex = initialPath(result);
  state.zoom = 1;
  state.filter = 'all';
  state.openRecords.clear();
  byId('question').value = state.question;
}

function runSearch(input, { automatic = false, exclude = null, resetBaseline = true } = {}) {
  if (!state.mission || state.loading) return false;
  const value = String(input || '').trim();
  if (!value) {
    byId('question').focus();
    return false;
  }
  if (!automatic) endTour();
  try {
    const result = state.mission.search(value, exclude ? { excludeEdgeIds: [exclude] } : {});
    resetResult(result, value);
    state.withheld = exclude;
    if (resetBaseline) {
      state.baseline = result;
      state.selectedEdge = null;
    }
    byId('notice').hidden = true;
    renderResult();
    return true;
  } catch (err) {
    showNotice('The query could not finish. ' + (err?.message || String(err)), { error: true });
    return false;
  }
}

function renderLeads() {
  const active = currentLead()?.id;
  byId('leads').innerHTML = investigations.map(item => `<button class="lead${active === item.id ? ' active' : ''}" data-action="lead" data-id="${html(item.id)}" aria-pressed="${active === item.id}" title="${html(item.question)}">${html(item.shortLabel)}</button>`).join('');
}

function renderMaps() {
  const focused = document.activeElement;
  const host = focused?.closest('.map-figure');
  const action = host && focused.closest('[data-action]')?.dataset;
  drawMap(byId('map-figure'), state);
  const expanded = byId('large-map');
  if (expanded && dialog.open) drawMap(expanded, state, true);
  if (action) {
    const next = [...host.querySelectorAll('[data-action]')].find(element =>
      element.dataset.action === action.action && element.dataset.id === action.id && !element.disabled);
    next?.focus({preventScroll:true});
  } else if (host && focused.classList.contains('map-viewport')) {
    host.querySelector('.map-viewport')?.focus({preventScroll:true});
  }
}

function deltas() {
  const before = state.baseline;
  const after = state.result;
  const afterIds = new Set(after.evidence.map(record => record.id));
  const lost = before.evidence.filter(record => !afterIds.has(record.id));
  const beforeSeeds = (before.retrieval?.seeds || []).map(seed => seed.id).sort();
  const afterSeeds = (after.retrieval?.seeds || []).map(seed => seed.id).sort();
  return {
    lost, sameSeeds: JSON.stringify(beforeSeeds) === JSON.stringify(afterSeeds), seeds: afterSeeds.length,
    before: before.evidence.filter(record => record.origin === 'graph').length,
    after: after.evidence.filter(record => record.origin === 'graph').length,
  };
}

function renderExperiment() {
  const section = byId('experiment');
  const edgeIds = new Set(state.baseline?.paths.flatMap(path => path.edges) || []);
  const chosen = state.withheld || state.selectedEdge || state.baseline?.ablationEdgeId || edgeIds.values().next().value;
  const edge = state.index.edges.get(chosen);
  section.classList.toggle('is-withheld', Boolean(state.withheld));
  if (!edge) {
    section.innerHTML = `<div class="experiment-copy"><strong>Case graph</strong>${plural(state.graph.nodes.length,'node')} · ${plural(state.graph.edges.length,'relationship')} · ${plural(state.graph.sources.length,'source')}</div>`;
    return;
  }
  state.selectedEdge = edge.id;
  const from = state.index.nodes.get(edge.from)?.label || edge.from;
  const to = state.index.nodes.get(edge.to)?.label || edge.to;
  const transition = state.withheld ? deltas() : null;
  const title = transition ? `Link withheld · ${transition.before} → ${transition.after} graph-linked records` : 'Test a relationship';
  const button = transition ? 'Restore link' : 'Withhold link';
  let relation = `<span>${html(from)} → ${html(to)}</span>`;
  if (!transition && edgeIds.size > 1) {
    const options = [...edgeIds].map(id => {
      const stored = state.index.edges.get(id);
      const source = state.index.nodes.get(stored.from)?.label || stored.from;
      const target = state.index.nodes.get(stored.to)?.label || stored.to;
      return `<option value="${html(id)}"${id === chosen ? ' selected' : ''}>${html(source)} · ${html(stored.label || stored.type)} → ${html(target)}</option>`;
    });
    relation = `<select id="experiment-edge" aria-label="Relationship to withhold">${options.join('')}</select>`;
  }
  section.innerHTML = `<div class="experiment-copy"><strong>${html(title)}</strong>${relation}</div>
    <button class="experiment-button" data-action="ablate" title="${html(button + ' and rerun the same query')}">${icon(transition ? 'link' : 'unlink',14)}${button}</button>`;
}

function answerHtml(source, records) {
  return String(source || '').split(/\n+/).filter(Boolean).map(paragraph => {
    const parts = paragraph.split(/(\[[^\]\r\n]{1,80}\])/g).map(part => {
      if (!part.startsWith('[') || !part.endsWith(']')) return html(part);
      const key = part.slice(1,-1);
      const numeric = key.match(/^(?:E)?(\d+)$/i);
      const item = records.find(record => String(record.id) === key) || (numeric ? records[Number(numeric[1])-1] : null);
      if (!item) return html(part);
      return `<button class="inline-cite" data-action="record" data-id="${html(item.id)}" title="${html(item.title)}">${html(part)}</button>`;
    });
    return `<p>${parts.join('')}</p>`;
  }).join('');
}

function renderBrief() {
  const {result} = state;
  const records = result.evidence;
  const graphRecords = records.filter(record => record.origin === 'graph');
  const direct = records.filter(record => record.origin === 'seed');
  const source = graphRecords.find(record => state.result.paths[state.pathIndex]?.nodes.includes(record.id)) || graphRecords[0] || direct[0];
  const labels = { seed: 'Direct source record', graph: 'Linked source record' };
  const delta = state.withheld ? deltas() : null;
  const next = state.isApollo && investigations.length > 1 ? investigations[(Math.max(0, investigations.indexOf(currentLead())) + 1) % investigations.length] : null;
  byId('brief-runtime').innerHTML = `${icon('clock',13)}${html(duration(result.elapsedMs))} <button type="button" class="brief-save" data-action="receipt" aria-label="Save brief" title="Save evidence receipt">${icon('download',13)} Save brief</button>`;
  const preview = source ? `<div class="source-preview"><div class="eyebrow">${labels[source.origin] || 'Source record'}</div><button data-action="record" data-id="${html(source.id)}">${html(source.title)}${icon('arrow-down',14)}</button><small>${html([source.sourceTitle,source.loc].filter(Boolean).join(' · '))}</small></div>` : '';
  const change = delta ? `<div class="change-detail"><strong>${delta.sameSeeds ? 'Same direct matches.' : 'Direct matches changed.'}</strong> ${delta.lost.length ? 'No longer returned: ' + html(delta.lost.map(item => item.title).join(', ')) + '.' : 'Every previous record remains reachable.'}</div>` : '';
  byId('brief').innerHTML = `<div class="answer">${answerHtml(result.answer, records)}</div>
    ${relatedReadingHtml(result,state.mission,state.withheld ? [state.withheld] : [])}
    ${result.status === 'no_evidence' ? '<div class="passage-shortcut"><button class="outline-button" data-action="open-passages">Search source passages</button><span>Look up words in the open file.</span></div>' : ''}
    <div class="retrieval-metrics"><button class="metric" data-action="metric" data-id="seed"><strong>${direct.length}</strong><span>Direct<br>matches</span>${icon('arrow-down',13)}</button><button class="metric graph" data-action="metric" data-id="graph"><strong>+${graphRecords.length}</strong><span>Added by<br>relationships</span>${icon('arrow-down',13)}</button></div>
    ${change}${preview}${next ? `<div class="follow-up"><span>Next lead</span><button data-action="lead" data-id="${html(next.id)}" title="${html(next.question)}">${html(next.shortLabel)} ${icon('arrow-right',13)}</button></div>` : ''}`;
  renderModelFollowUp({result, question:state.question, bytes:() => state.mission.exportBytes(), excludedEdgeIds:state.withheld ? [state.withheld] : []});
}

function timeLabel(record) {
  return record.time ? 'GET ' + record.time : '';
}

function renderLedger() {
  const records = state.result.evidence;
  byId('ledger-count').textContent = records.length;
  const options = [['all','All records'],['seed','Direct matches'],['graph','Graph-linked']];
  byId('filters').innerHTML = options.map(([value,label]) => `<button class="filter${state.filter === value ? ' active' : ''}" data-action="filter" data-id="${value}" aria-pressed="${state.filter === value}">${label}</button>`).join('');
  const visible = records.filter(record => state.filter === 'all' || state.filter === record.origin);
  if (!visible.length) {
    byId('ledger').innerHTML = `<p class="empty-ledger">${records.length ? 'No records in this part of the result.' : 'No cited records for this question. Try a mission event, a spacecraft system or a crew member.'}</p>`;
    return;
  }
  byId('ledger').innerHTML = visible.map(record => {
    const number = records.indexOf(record) + 1;
    const graph = record.origin === 'graph';
    const channels = (record.channels || []).map(channel => ({fulltext:'Full-text',vector:'Vector',graph:'Graph'}[channel] || channel)).join(' + ');
    const time = timeLabel(record);
    const reference = time && record.loc?.includes(time) ? record.loc : [time, record.loc].filter(Boolean).join(' · ');
    return `<details class="record" data-record-id="${html(record.id)}" ${state.openRecords.has(record.id) ? 'open' : ''}>
      <summary><span class="record-index">${String(number).padStart(2,'0')}</span><span class="record-title">${html(record.title)}</span><span class="record-source">${html(record.sourceTitle || '')}</span><span class="record-tag ${graph ? 'graph' : ''}">${icon(graph ? 'link' : 'scope',13)}${graph ? 'Graph-linked' : 'Direct match'}</span><span class="record-caret">${icon('down',14)}</span></summary>
      <div class="record-detail"><p>${html(record.text)}</p><div>${webLink(record.sourceUrl, record.sourceTitle || 'Published source','source-link')}<span class="source-locator">${html(reference)}</span></div>
      ${record.reason || channels ? `<p class="reason">${html([channels, record.reason].filter(Boolean).join(' · '))}</p>` : ''}</div></details>`;
  }).join('');
}

function renderResult() {
  renderLeads();
  renderMaps();
  renderExperiment();
  renderBrief();
  renderLedger();
  setEnabled();
}

function scrollToElement(element, block = 'nearest') {
  element?.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block});
}

function revealRecord(id, scroll = true) {
  if (!state.result.evidence.some(record => record.id === id)) return;
  state.filter = 'all';
  state.openRecords.add(id);
  renderLedger();
  const item = byId('ledger').querySelector(`[data-record-id="${CSS.escape(id)}"]`);
  if (scroll) scrollToElement(item);
}

function setDialog(kind, title, body, wide = false) {
  passagePanel?.dispose(); passagePanel = null;
  state.modal = kind;
  byId('dialog-title').textContent = title;
  byId('dialog-body').innerHTML = body;
  dialog.classList.toggle('wide',wide);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function showSources(focusSearch = false) {
  const {graph} = state;
  const rows = graph.sources.map(source => {
    const rows = graph.nodes.filter(node => node.sourceId === source.id).length;
    return `<div class="source-item"><div><strong>${html(source.title)}</strong><small>${html([source.publisher, plural(rows,'linked node')].filter(Boolean).join(' · '))}</small></div>${webLink(source.url,'Open source','source-link')}</div>`;
  }).join('');
  const otherCase = state.isApollo
    ? '<button class="outline-button" data-action="open-webb">Open Webb mirror deployment</button>'
    : '<button class="outline-button" data-action="reload">Return to Apollo 13</button>';
  setDialog('sources','Source library',`${passageForm()}<h3 class="subheading">Published sources</h3><p class="dialog-intro">Publications cited in this case file.</p>${rows}<div class="case-switch">${otherCase}</div>`);
  passagePanel = bindPassageForm(byId('dialog-body'),() => state.loading ? null : state.mission);
  passagePanel.setAvailable(Boolean(state.mission) && !state.loading);
  if (focusSearch) passagePanel.focus();
}

function showTrace() {
  const trace = state.result.trace || [];
  const steps = trace.map((row, i) => `<section class="trace-row"><div class="trace-head"><h3>${String(i+1).padStart(2,'0')} · ${html(row.stage)}</h3><span class="trace-meta">${html(plural(row.rows, 'row'))} · ${html(duration(row.elapsedMs))}</span></div><pre tabindex="0" aria-label="${html(row.stage)} Cypher"><code>${html(row.cypher)}</code></pre></section>`).join('');
  setDialog('trace','Query trace',`<p class="dialog-intro">${html(state.question)}<br>${html(plural(trace.length,'executed statement'))} · ${html(duration(state.result.elapsedMs))} total${state.withheld ? ' · one link withheld from traversal' : ''}</p>${steps}`);
}

function showNode(id) {
  const node = state.index.nodes.get(id);
  if (!node) return;
  const record = state.result.evidence.find(item => item.id === id);
  const source = state.index.sources.get(node.sourceId);
  const neighbors = (state.index.adjacent.get(id) || []).map(edge => {
    const outgoing = edge.from === id;
    const other = state.index.nodes.get(outgoing ? edge.to : edge.from);
    if (!other) return '';
    const otherButton = `<button data-action="node" data-id="${html(other.id)}">${html(other.label)}</button>`;
    const current = `<strong>${html(node.label)}</strong>`;
    return `<li>${outgoing ? current : otherButton} <span>→ ${html(edge.label || edge.type)} →</span> ${outgoing ? otherButton : current}${edge.id === state.withheld ? ' · withheld from this query' : ''}</li>`;
  }).join('');
  setDialog('node',node.label,`<div class="node-kind">${html([node.kind, timeLabel(node)].filter(Boolean).join(' · '))}</div><p class="node-copy">${html(node.summary)}</p>
    ${source ? webLink(source.url, source.title,'source-link') : ''} <span class="source-locator">${html(record?.loc || node.loc || '')}</span>
    ${neighbors ? `<h3 class="subheading">Stored relationships</h3><ul class="node-relations">${neighbors}</ul>` : ''}`);
}

async function loadCase(file = null, bundledExample = false) {
  const version = ++state.fileVersion;
  state.loading = 'Opening Relate';
  endTour();
  setEnabled();
  let candidate;
  try {
    if (bundledExample) {
      const response = await fetch(new URL('data/webb-mirrors.rl', document.baseURI));
      if (!response.ok) throw new Error('Could not load the Webb archive (' + response.status + ').');
      file = new File([await response.arrayBuffer()], 'Webb mirror deployment.rl');
    }
    candidate = await openMission(file || undefined);
    const graph = candidate.graph();
    const index = indexGraph(graph);
    const isApollo = index.nodes.has('tank-rupture') && index.nodes.has('lifeboat-active');
    const initial = file ? '' : new URLSearchParams(location.search).get('q');
    const query = initial || (isApollo ? (investigations.find(item => item.id === 'carbon') || investigations[0]).question : graph.nodes.find(node => node.kind === 'event')?.label || 'evidence');
    const result = candidate.search(query);
    if (version !== state.fileVersion) { candidate.close(); return; }
    const old = state.mission;
    state.mission = candidate;
    state.graph = graph;
    state.index = index;
    state.filename = file?.name || 'apollo13.rl';
    state.isApollo = isApollo;
    state.loading = false;
    state.withheld = null;
    state.selectedEdge = null;
    state.baseline = result;
    resetResult(result,query);
    if (dialog.open) dialog.close();
    renderCase();
    renderResult();
    old?.close();
    if (file) showNotice('Opened ' + file.name + ' in this browser.');
    else byId('notice').hidden = true;
    if (!file && new URLSearchParams(location.search).get('demo') === '1' && isApollo) startTour();
  } catch (err) {
    if (candidate && candidate !== state.mission) candidate.close();
    if (version !== state.fileVersion) return;
    state.loading = false;
    setEnabled();
    const message = (err?.message || String(err)).slice(0,650);
    showNotice((file ? 'Could not open ' + file.name + '. ' : 'Could not open the bundled case. ') + message, {error:true, retry:!state.mission});
    if (!state.mission) {
      byId('map-figure').innerHTML = '<div class="map-empty">Open a Flight Recorder .rl file to inspect its evidence map.</div>';
      byId('brief').innerHTML = '<p class="muted">A readable case file is required to run an investigation.</p>';
      byId('ledger').innerHTML = '<p class="empty-ledger">No case is open.</p>';
    }
  }
}

async function loadReceipt(file) {
  const mission = state.mission;
  if (!mission) {
    showNotice('Open the matching .rl case before replaying its JSON receipt.', {error:true});
    return;
  }
  const version = ++state.fileVersion;
  state.loading = 'Verifying receipt';
  setEnabled();
  try {
    const verified = await replayReceipt(file,mission);
    if (version !== state.fileVersion || mission !== state.mission) return;
    endTour();
    state.loading = false;
    state.baseline = verified.baseline;
    state.withheld = verified.excludedEdgeIds[0] || null;
    state.selectedEdge = state.withheld;
    resetResult(verified.result,verified.question);
    if (dialog.open) dialog.close();
    renderResult();
    showNotice(`Verified and replayed ${plural(verified.result.evidence.length, 'source record')} from ${file.name}.`);
  } catch (err) {
    if (version !== state.fileVersion) return;
    state.loading = false;
    setEnabled();
    showNotice('Could not verify ' + file.name + '. ' + (err?.message || String(err)),{error:true});
  }
}

async function saveFile() {
  if (!state.mission) return;
  try {
    const bytes = await state.mission.exportBytes();
    const url = URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = state.filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    showNotice('Exported ' + state.filename + ' · ' + bytes.byteLength.toLocaleString('en-US') + ' bytes.');
  } catch (err) { showNotice('Could not export the case. ' + (err?.message || String(err)),{error:true}); }
}

async function saveBrief() {
  try {
    await saveReceipt({bytes:await state.mission.exportBytes(),graph:state.graph,result:state.result,question:state.question,excludedEdgeIds:state.withheld ? [state.withheld] : []});
    showNotice('Exported the evidence receipt. Open this JSON with the matching case to verify and replay the query.');
  } catch (err) { showNotice('Could not export the receipt. ' + (err?.message || String(err)),{error:true}); }
}

function toggleLink(automatic = false) {
  const edge = state.withheld ? null : state.selectedEdge;
  if (!state.withheld && !edge) return false;
  const changed = runSearch(state.question,{automatic, exclude:edge, resetBaseline:false});
  if (changed && !automatic) byId('experiment').querySelector('[data-action="ablate"]')?.focus({preventScroll:true});
  return changed;
}

const tourSteps = ['Search the archive','Follow a relationship','Withhold the link','Verify the source','Inspect the execution'];
function endTour() {
  if (!tour) return;
  clearTimeout(tour.timer);
  tour = null;
  byId('tour').hidden = true;
  byId('demo').innerHTML = `${icon('play',14)}<span>Play guided demo</span>`;
}

function tourText() {
  const direct = state.result.evidence.filter(record => record.origin === 'seed').length;
  const added = state.result.evidence.filter(record => record.origin === 'graph').length;
  const path = state.result.paths[state.pathIndex];
  const text = [
    `Full-text and vector search selected ${plural(direct,'starting record')}. Graph traversal added ${plural(added,'cited record')}.`,
    path ? path.nodes.map(id => state.index.nodes.get(id)?.label || id).join(' → ') : 'This query returned direct evidence only.',
    state.withheld ? `${deltas().before} → ${deltas().after} graph-linked records with the selected connection excluded.` : 'No eligible connection was returned for this case.',
    'The restored record opens in the ledger with its publisher and source location.',
    `${plural(state.result.trace.length,'statement')} ran in Relate. Open Query trace to inspect the full Cypher.`,
  ];
  return text[tour.step];
}

function paintTour() {
  const element = byId('tour');
  element.hidden = false;
  const last = tour.step === tourSteps.length - 1;
  element.innerHTML = `<span class="tour-position">Guided demo · ${tour.step+1}/${tourSteps.length}</span><div class="tour-text"><strong>${tourSteps[tour.step]}</strong><span>${html(tourText())}</span></div>
    <div class="tour-controls"><button class="tour-button" data-action="tour-pause" title="${tour.paused ? 'Resume demo' : 'Pause demo'}" aria-label="${tour.paused ? 'Resume demo' : 'Pause demo'}">${icon(tour.paused ? 'play' : 'pause')}</button><button class="tour-button" data-action="tour-next" title="${last ? 'Finish demo' : 'Next demo step'}" aria-label="${last ? 'Finish demo' : 'Next demo step'}">${icon(last ? 'check' : 'next')}</button><button class="tour-button" data-action="tour-stop" title="End demo" aria-label="End demo">${icon('x')}</button></div>`;
}

function scheduleTour() {
  clearTimeout(tour.timer);
  if (!tour.paused) tour.timer = setTimeout(advanceTour, 5800);
}

function advanceTour() {
  if (!tour) return;
  clearTimeout(tour.timer);
  if (++tour.step >= tourSteps.length) {
    if (dialog.open && state.modal === 'trace') dialog.close();
    endTour();
    showNotice('Guided demo complete. Choose another case lead or ask your own question.');
    return;
  }
  if (tour.step === 1) {
    state.pathIndex = initialPath(state.result);
    renderMaps();
    scrollToElement(byId('map-panel'));
  } else if (tour.step === 2 && state.baseline.ablationEdgeId) {
    toggleLink(true);
  } else if (tour.step === 3) {
    if (state.withheld) toggleLink(true);
    const record = state.result.evidence.find(item => item.origin === 'graph') || state.result.evidence[0];
    if (record) revealRecord(record.id);
  } else if (tour.step === 4) {
    showTrace();
  }
  paintTour();
  scheduleTour();
}

function startTour() {
  endTour();
  const lead = investigations.find(item => item.id === 'carbon') || investigations[0];
  if (!runSearch(lead.question,{automatic:true})) return;
  tour = {step:0,paused:false,timer:null};
  byId('demo').innerHTML = `${icon('x',14)}<span>End guided demo</span>`;
  paintTour();
  scheduleTour();
  scrollToElement(byId('tour'));
}

byId('query-form').addEventListener('submit',event => { event.preventDefault(); runSearch(byId('question').value); });
byId('experiment').addEventListener('change',event => {
  if (event.target.id !== 'experiment-edge' || state.loading || state.withheld) return;
  endTour();
  state.selectedEdge = event.target.value;
});
byId('open-file').addEventListener('click',() => byId('file-picker').click());
byId('file-picker').addEventListener('change',event => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  if (/\.json$/i.test(file.name) || (!/\.rl$/i.test(file.name) && file.type === 'application/json')) loadReceipt(file);
  else loadCase(file);
});
byId('save-file').addEventListener('click',saveFile);
byId('library').addEventListener('click',() => { endTour(); showSources(); });
byId('trace').addEventListener('click',() => { endTour(); showTrace(); });
byId('expand-map').addEventListener('click',() => {
  endTour();
  setDialog('map','Evidence map','<div class="map-figure dialog-map" id="large-map"></div>',true);
  drawMap(byId('large-map'),state,true);
});
byId('demo').addEventListener('click',() => tour ? endTour() : startTour());
byId('close-dialog').addEventListener('click',() => dialog.close());
dialog.addEventListener('click',event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close',() => {
  if (dialog.open) return;
  passagePanel?.dispose(); passagePanel = null; state.modal = '';
});
byId('ledger').addEventListener('toggle',event => {
  const item = event.target;
  if (!item.isConnected || !item.classList.contains('record')) return;
  if (item.open) state.openRecords.add(item.dataset.recordId);
  else state.openRecords.delete(item.dataset.recordId);
},true);

document.addEventListener('keydown',event => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.closest('g[data-action="node"]')) {
    event.preventDefault();
    endTour();
    showNode(event.target.closest('[data-id]').dataset.id);
  }
});

document.addEventListener('click',event => {
  const control = event.target.closest('[data-action]');
  if (!control || control.disabled) return;
  const action = control.dataset.action;
  const id = control.dataset.id;
  if (action === 'dismiss') { byId('notice').hidden = true; return; }
  if (action === 'reload') { loadCase(); return; }
  if (action === 'open-webb') { if (!state.loading) loadCase(null, true); return; }
  if (!state.result || state.loading) return;
  if (action.startsWith('tour-')) {
    if (!tour) return;
    if (action === 'tour-stop') endTour();
    if (action === 'tour-next') advanceTour();
    if (action === 'tour-pause') {
      tour.paused = !tour.paused; paintTour(); scheduleTour();
    }
    return;
  }
  endTour();
  switch (action) {
    case 'open-passages': showSources(true); break;
    case 'lead': {
      const item = investigations.find(lead => lead.id === id);
      if (item) runSearch(item.question);
      break;
    }
    case 'next-path':
    case 'prev-path': {
      const count = state.result.paths.length;
      if (!count) break;
      state.pathIndex = (state.pathIndex + (action === 'next-path' ? 1 : count-1)) % count;
      renderMaps(); renderBrief();
      break;
    }
    case 'zoom-in':
    case 'zoom-out':
    case 'zoom-fit': {
      const viewport = control.closest('.map-figure')?.querySelector('.map-viewport');
      const intrinsic = viewport?.querySelector('svg')?.viewBox?.baseVal?.width;
      const fit = intrinsic ? Math.min(1, viewport.clientWidth / intrinsic) : 1;
      state.zoom = action === 'zoom-fit' ? fit : Math.max(.75,Math.min(1.75,state.zoom + (action === 'zoom-in' ? .25 : -.25)));
      renderMaps();
      break;
    }
    case 'record': revealRecord(id); break;
    case 'node': showNode(id); break;
    case 'receipt': saveBrief(); break;
    case 'filter':
    case 'metric':
      state.filter = id; renderLedger();
      if (action === 'metric') scrollToElement(byId('ledger-panel'),'start');
      break;
    case 'ablate': toggleLink(); break;
  }
});

new ResizeObserver(() => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => { if (state.result) renderMaps(); });
}).observe(byId('map-panel'));

document.fonts.ready.then(() => { if (state.result) renderMaps(); });
loadCase();
