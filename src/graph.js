import { html, icon, plural } from './ui.js';

const colors = { seed: '#91d2d3', graph: '#ffa675', intermediate: '#e6ddbe', context: '#a9b6b2' };
const ruler = document.createElement('canvas').getContext('2d');

export function indexGraph(graph) {
  const nodes = new Map(graph.nodes.map(node => [node.id, node]));
  const edges = new Map(graph.edges.map(edge => [edge.id, edge]));
  const sources = new Map(graph.sources.map(source => [source.id, source]));
  const adjacent = new Map(graph.nodes.map(node => [node.id, []]));
  for (const edge of graph.edges) {
    adjacent.get(edge.from)?.push(edge);
    if (edge.to !== edge.from) adjacent.get(edge.to)?.push(edge);
  }
  return { nodes, edges, sources, adjacent };
}

export function initialPath(result) {
  if (!result.paths?.length) return 0;
  let best = 0;
  result.paths.forEach((path, i) => {
    if (path.nodes.length > result.paths[best].nodes.length) best = i;
  });
  return best;
}

function linesFor(text, limit, maxLines) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [''];
  for (const word of words) {
    const last = lines.length - 1;
    const line = lines[last];
    if (line && line.length + word.length + 1 > limit) {
      lines.push(word);
    } else {
      lines[last] = line ? `${line} ${word}` : word;
    }
  }
  return lines.slice(0, maxLines).map((line, i) => {
    const truncated = line.length > limit + 3 || (i === maxLines - 1 && lines.length > maxLines);
    return truncated ? `${line.slice(0, limit + 1).trimEnd()}…` : line;
  });
}

function labelText(words, x, y, fontSize, weight, color, lineHeight = 14) {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${fontSize}" font-weight="${weight}" fill="${color}">${words.map((line, i) => `<tspan x="${x}" dy="${i ? lineHeight : 0}">${html(line)}</tspan>`).join('')}</text>`;
}

function wrapNodeLabel(text, available, size, weight) {
  ruler.font = `${weight} ${size}px "Inter Variable", sans-serif`;
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (line && ruler.measureText(next).width > available) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3).map((item, i) => {
    if (ruler.measureText(item).width <= available && !(i === 2 && lines.length > 3)) return item;
    let clipped = item;
    while (clipped && ruler.measureText(clipped + '…').width > available) clipped = clipped.slice(0, -1);
    return clipped + '…';
  });
}

function mapNode(node, point, role, prominence, width) {
  const { x, y } = point;
  const main = prominence === 'main';
  const context = prominence === 'context';
  const radius = main ? 9 : context ? 4.8 : 6.5;
  const color = colors[role];
  const size = main ? 14 : context ? 11.5 : 12.5;
  const weight = main ? 600 : 480;
  const available = Math.max(50, Math.min(main ? 154 : 146, (x - 5) * 2, (width - x - 5) * 2));
  const words = wrapNodeLabel(node.label || node.id, available, size, weight);
  const labelY = y + (main ? 26 : 19);
  const outer = main ? `<circle cx="${x}" cy="${y}" r="15" fill="${color}" fill-opacity=".11" stroke="${color}" stroke-opacity=".54"/>` : '';
  const time = main && node.time ? `<text x="${x}" y="${labelY + (words.length - 1) * 15 + 16}" text-anchor="middle" fill="#c8d4cf" font-family="IBM Plex Mono, monospace" font-size="11.5">GET ${html(node.time)}</text>` : '';
  return `<g class="map-node" role="button" tabindex="0" aria-label="Inspect ${html(node.label)}" data-action="node" data-id="${html(node.id)}">
    <title>${html(node.label)}${node.time ? ' · GET ' + html(node.time) : ''}</title>
    <rect class="hit" x="${x - 64}" y="${y - 17}" width="128" height="${main ? (time ? 82 : 67) : 53}" rx="6"/>
    ${outer}<circle cx="${x}" cy="${y}" r="${radius}" stroke="${color}" stroke-width="${context ? 1.6 : 2}" fill="${context ? '#26353a' : main ? color : '#775848'}"/>
    ${main ? `<circle cx="${x}" cy="${y}" r="2.8" fill="#28363b"/>` : ''}
    ${labelText(words, x, labelY, size, weight, context ? '#c2cec8' : main ? '#fff7e9' : '#eadacc', main ? 15 : 13)}${time}
  </g>`;
}

function mapEdge(edge, points, mode, markerId, showType = true) {
  const a = points.get(edge.from);
  const b = points.get(edge.to);
  if (!a || !b) return '';
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const main = mode === 'main';
  const cited = mode !== 'context';
  const x1 = a.x + dx / length * (main ? 15 : 8);
  const y1 = a.y + dy / length * (main ? 15 : 8);
  const x2 = b.x - dx / length * (cited ? 16 : 8);
  const y2 = b.y - dy / length * (cited ? 16 : 8);
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const title = edge.label || edge.type || '';
  const labelY = midY + (main ? -12 : Math.min(a.y, b.y) < 60 ? 9 : -7);
  const label = cited && showType ? `<text class="map-edge-label" x="${midX}" y="${labelY}" text-anchor="middle" fill="${main ? '#ffc29b' : '#d4b097'}" font-size="${main ? 11.5 : 10.5}" font-weight="500">${html(linesFor(title, 20, 1)[0])}</text>` : '';
  return `<g><title>${html(title)}</title><path d="M${x1} ${y1} L${x2} ${y2}" fill="none" stroke="${main ? '#f3a473' : cited ? '#ba876b' : '#829493'}" stroke-width="${main ? 2.4 : cited ? 1.4 : 1}" ${cited ? `marker-end="url(#${markerId}${main ? '' : '-branch'})"` : 'opacity=".74" stroke-dasharray="3 4"'}/>${label}</g>`;
}

function placeNodes(active, secondary, index, excluded, width, height, compact) {
  const points = new Map();
  const contextEdges = [];
  const contextIds = [];
  const used = new Set([...active, ...secondary]);
  const count = active.length;
  const margin = count === 2 ? Math.max(69, width * (compact ? .2 : .25)) : Math.max(68, Math.min(100, width * .12));
  const span = Math.max(10, width - 2 * margin);
  const step = count > 1 ? span / (count - 1) : 0;
  const mid = height * .45;
  active.forEach((id, i) => {
    points.set(id, { x: count === 1 ? width / 2 : margin + i * step, y: mid + (i % 2 ? 8 : -6) });
  });
  // All returned paths stay in view. Their unselected observations occupy
  // the upper and lower bands around the currently highlighted chain.
  secondary.forEach((id, i) => {
    const top = i % 2 === 0;
    const rowCount = top ? Math.ceil(secondary.length / 2) : Math.floor(secondary.length / 2);
    const fraction = (Math.floor(i / 2) + 1) / (rowCount + 1);
    points.set(id, {x: width * (.10 + .80 * fraction), y: height * (top ? .10 : .78)});
  });
  if (compact) return {points, contextEdges, contextIds};
  for (const [i, id] of active.entries()) {
    const center = points.get(id);
    const nearby = (index.adjacent.get(id) || []).filter(edge => edge.id !== excluded);
    // Hardware and people make useful context around the highlighted evidence events.
    const sorted = [...nearby].sort((a, b) => {
      const other = edge => index.nodes.get(edge.from === id ? edge.to : edge.from)?.kind === 'event' ? 1 : 0;
      return other(a) - other(b);
    });
    let added = 0;
    const available = secondary.length ? 1 : Math.min(2, Math.ceil(5 / count));
    for (const edge of sorted) {
      const other = edge.from === id ? edge.to : edge.from;
      if (used.has(other) || !index.nodes.has(other)) continue;
      used.add(other);
      const top = (i + added) % 2 === 0;
      const offset = Math.min(55, Math.max(26, step * .25));
      const side = secondary.length && count === 2;
      const x = side ? width * (i === 0 ? .11 : .89) : Math.min(width - 62, Math.max(62, center.x + (top ? -offset : offset)));
      const y = height * (side ? (top ? .20 : .75) : (top ? .105 : .79));
      // Keep a hardware label out of the way of any returned evidence label.
      const crowded = [...points.values()].some(previous => Math.abs(previous.x - x) < 117 && Math.abs(previous.y - y) < 45);
      if (crowded) continue;
      points.set(other, {x, y});
      contextEdges.push(edge);
      contextIds.push(other);
      if (++added >= available) break;
    }
  }
  return { points, contextEdges, contextIds };
}

export function drawMap(container, state, expanded = false) {
  const { result, index } = state;
  if (!result || !index) return;
  const paths = result.paths || [];
  const path = paths[state.pathIndex];
  const seeds = new Set(result.retrieval?.seeds?.map(seed => seed.id) || []);
  const graphOnly = new Set(result.evidence.filter(record => record.origin === 'graph').map(record => record.id));
  const fallback = [...seeds].slice(0, 4);
  const active = [...new Set(path?.nodes?.length ? path.nodes : fallback)].filter(id => index.nodes.has(id));
  const secondary = [...new Set(paths.flatMap(item => item.nodes))].filter(id => !active.includes(id) && index.nodes.has(id));
  const noPath = !path || !path.edges?.length;
  const markerId = expanded ? 'map-large-arrow' : 'map-arrow';
  const viewWidth = Math.max(265, Math.floor(container.getBoundingClientRect().width));
  const compact = viewWidth < 510;
  const width = Math.max(viewWidth, active.length * (compact ? 127 : 145) + 22, Math.ceil(secondary.length/2) * 145 + 22, 298);
  const height = expanded ? Math.min(440, Math.max(280, window.innerHeight * .50)) : 248;
  const zoom = state.zoom;
  const { points, contextEdges, contextIds } = placeNodes(active, secondary, index, state.withheld, width, height, compact);
  // A seed-only result has no returned traversal. Do not draw a path inferred from proximity.
  const backdrop = noPath ? '' : contextEdges.map(edge => mapEdge(edge, points, 'context', markerId)).join('');
  const highlighted = (path?.edges || []).map(id => index.edges.get(id)).filter(edge => edge && edge.id !== state.withheld);
  const selectedEdges = new Set(path?.edges || []);
  const otherEdges = [...new Set(paths.flatMap(item => item.edges))].filter(id => !selectedEdges.has(id) && id !== state.withheld).map(id => index.edges.get(id)).filter(Boolean);
  const context = noPath ? '' : contextIds.map(id => mapNode(index.nodes.get(id), points.get(id), 'context', 'context', width)).join('');
  const role = id => seeds.has(id) ? 'seed' : graphOnly.has(id) ? 'graph' : 'intermediate';
  const secondaryNodes = secondary.map(id => mapNode(index.nodes.get(id), points.get(id), role(id), 'branch', width)).join('');
  const foreground = active.map(id => mapNode(index.nodes.get(id), points.get(id), role(id), 'main', width)).join('');
  const pathLabel = paths.length ? `Path ${state.pathIndex + 1} of ${paths.length}` : (active.length ? 'Direct matches' : 'No returned path');
  const description = active.map(id => index.nodes.get(id).label).join(' · ');
  const picture = active.length ? `<div class="map-viewport" tabindex="0" role="region" aria-label="Scrollable evidence map" style="height:${height}px">
    <svg role="group" aria-label="${html(description)}" viewBox="0 0 ${width} ${height}" width="${Math.round(width * zoom)}" height="${Math.round(height * zoom)}">
      <defs>${[['','#efa17a'],['-branch','#ba876b']].map(([suffix,color]) => `<marker id="${markerId}${suffix}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0,0 L9,5 L0,10z" fill="${color}"/></marker>`).join('')}</defs>
      ${backdrop}${otherEdges.map(edge => mapEdge(edge, points, 'branch', markerId, width >= 650)).join('')}${highlighted.map(edge => mapEdge(edge, points, 'main', markerId)).join('')}${context}${secondaryNodes}${foreground}
    </svg></div>` : '<div class="map-empty">No evidence path was returned for this question.</div>';
  container.innerHTML = `<div class="map-top"><span class="map-path-label"><span class="path-mark"></span>${pathLabel}${highlighted.length ? ' · ' + plural(highlighted.length, 'link') : ''}</span>
    <div class="map-path-actions"><button class="map-button" data-action="prev-path" aria-label="Previous evidence path" title="Previous path" ${paths.length < 2 ? 'disabled' : ''}>${icon('left')}</button><button class="map-button" data-action="next-path" aria-label="Next evidence path" title="Next path" ${paths.length < 2 ? 'disabled' : ''}>${icon('right')}</button></div></div>
    ${picture}
    <div class="map-bottom"><div class="map-legend"><span class="legend-item"><i class="legend-dot seed"></i>Direct match</span><span class="legend-item"><i class="legend-dot graph"></i>Graph-linked</span><span class="legend-item"><i class="legend-dot context"></i>Context</span></div>
    <div class="zoom-controls"><button class="map-button" data-action="zoom-out" aria-label="Zoom out" title="Zoom out" ${zoom <= .76 ? 'disabled' : ''}>${icon('minus')}</button><button class="map-button" data-action="zoom-fit" aria-label="Fit map to view" title="Fit map to view">${icon('scope')}</button><button class="map-button" data-action="zoom-in" aria-label="Zoom in" title="Zoom in" ${zoom >= 1.74 ? 'disabled' : ''}>${icon('plus')}</button></div></div>`;
}
