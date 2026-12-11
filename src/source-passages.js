import { html, webLink } from './ui.js';

export function passageForm() {
  return `<section class="passage-panel" aria-labelledby="passage-label">
    <form id="passage-form" role="search" aria-labelledby="passage-label">
      <label id="passage-label" for="passage-query">Search source passages</label>
      <p id="passage-help">Find one or two words in this file’s record titles and text. Results show the curator’s stored wording. Open a citation to read the original publication.</p>
      <div class="passage-controls"><input id="passage-query" type="search" maxlength="80" autocomplete="off" aria-describedby="passage-help">
        <button id="passage-submit" type="submit" class="outline-button">Search</button></div>
    </form>
    <p id="passage-status" class="passage-status" role="status" aria-live="polite" aria-atomic="true">Keyword matches are separate from the investigation brief.</p>
    <ol id="passage-results" class="passage-results" aria-label="Matching archive passages"></ol>
  </section>`;
}

function resultRows(rows) {
  return rows.map(r => `<li><h4>${html(r.label)}</h4><p>${html(r.text)}</p>
    <div>${webLink(r.sourceUrl,r.sourceTitle,'source-link')}
    <small>${html(r.loc || 'No finer locator stored in this file.')}</small></div></li>`).join('');
}

export function relatedReadingHtml(result, mission, excluded = []) {
  if (result.status !== 'no_evidence') return '';
  let rows;
  try { rows=mission.relatedPassages(result.question,excluded); }
  catch { return ''; }
  if (!rows.length) return '';
  return `<section class="related-reading" aria-labelledby="related-reading-title">
    <h3 id="related-reading-title">Related passages</h3>
    <p class="related-note">For context only. Open the cited publication to check the detail you asked about.</p>
    <ul class="passage-results" aria-label="Related passages to inspect">${resultRows(rows)}</ul>
  </section>`;
}

// One instance per open source dialog. Invalidation protects the screen if
// a case closes, is switched, or its read finishes after a newer request.
export function bindPassageForm(root, getMission, defer = () => new Promise(r => setTimeout(r,0))) {
  const at = key => root.querySelector('#passage-'+key);
  const form=at('form'), input=at('query'), submit=at('submit'), status=at('status'), list=at('results');
  let generation=0, alive=true, available=true;
  function clear(message) {
    generation++;
    list.innerHTML=''; list.setAttribute('aria-busy','false'); status.textContent=message;
  }
  function edited() { clear(input.value.trim() ? 'Press Enter to search this case.' : 'Enter one or two words.'); }
  async function search(event) {
    event.preventDefault();
    const mission=getMission();
    if (!alive || !available || !mission) return;
    const query=input.value.trim();
    if (!query) { clear('Enter one or two words.'); input.focus(); return; }
    clear('Searching this case…');
    const token=generation;
    list.setAttribute('aria-busy','true');
    await defer();
    if (!alive || token!==generation || getMission()!==mission) return;
    try {
      const r=mission.searchPassages(query);
      if (r.status==='invalid') { clear('Enter one or two words, up to 80 characters.'); return; }
      const n=r.rows.length;
      list.innerHTML=resultRows(r.rows);
      status.textContent=n ? (r.more ? 'Showing the first '+n+' matches. Narrow your search for more specific results.' : n+' matching '+(n===1?'passage.':'passages.'))+' These matches do not validate an answer.'
        : 'No matching passages in this file. Try a different word or spelling.';
    } catch { clear('The passage search could not finish. Try another word.'); }
    finally { list.setAttribute('aria-busy','false'); }
  }
  form.addEventListener('submit',search);
  input.addEventListener('input',edited);
  return {
    focus(){input.focus();},
    setAvailable(next) {
      if (available===next) return;
      available=next; input.disabled=!next; submit.disabled=!next; input.value='';
      clear(next ? 'Enter one or two words.' : 'Opening the case. Passage search is temporarily unavailable.');
    },
    dispose(){
      alive=false; input.value=''; clear('');
      form.removeEventListener('submit',search);input.removeEventListener('input',edited);
    }
  };
}
