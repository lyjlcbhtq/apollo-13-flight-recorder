import { html, webLink } from './ui.js';
import './model-followup.css';

let version = 0;

export function renderModelFollowUp({ result, question, bytes, excludedEdgeIds = [] }) {
  const target = document.querySelector('#model-followup');
  if (!target) return;
  const token = ++version;
  target.hidden = !document.querySelector('meta[name="flight-recorder-model"]') ||
    !result?.evidence?.length || excludedEdgeIds.length > 0;
  target.replaceChildren();
  if (target.hidden) return;
  const start = result.evidence[0];
  target.innerHTML = `<div class="model-heading"><b>Model follow-up</b><button type="button">Find next record ↗</button></div>
    <p>Ask the connected model to choose a neighbor of <strong>${html(start.title)}</strong>.</p><div role="status"></div>`;
  const button = target.querySelector('button');
  const status = target.querySelector('[role="status"]');
  button.onclick = async () => {
    button.disabled = true;
    status.textContent = 'Querying the model and checking its choice in native Relate…';
    try {
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await bytes()));
      const fingerprint = Array.from(hash, b => b.toString(16).padStart(2, '0')).join('');
      const response = await fetch('/api/follow-up', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, node: start.id, fingerprint }) });
      const data = await response.json();
      if (version !== token) return;
      if (!response.ok) throw new Error(data.error || 'Model request failed.');
      const r = data.record;
      status.innerHTML = `<small>${html(data.model)}</small><p class="model-chain">${html(data.links[0].origin_label)}
        <b>${html(data.links[0].relation)}</b> → ${html(data.links[0].destination_label)}</p>
        <strong>${html(r.node.label)}</strong><p>${html(r.node.summary)}</p>
        ${r.sources.map(source => webLink(source.url, source.title)).join(' · ')}
        <details class="model-alternatives"><summary>Compare ${data.candidates.length} candidate connections</summary>
          <ul>${data.candidates.map(edge => `<li><strong>${html(edge.origin_label)} → ${html(edge.destination_label)}</strong>
            <small>${html(edge.relation)}</small><p>${html(edge.neighbor_summary)}</p></li>`).join('')}</ul>
        </details>`;
    } catch (error) {
      if (version === token) status.textContent = error.message;
    } finally {
      if (version === token) button.disabled = false;
    }
  };
}

