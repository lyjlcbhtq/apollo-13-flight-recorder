import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import init from '@relate/relate-wasm';
import {openMission} from '../engine/mission.js';
import {findSourcePassages} from '../engine/source-passages.js';
import {bindPassageForm,passageForm} from '../src/source-passages.js';

await init({module_or_path:await readFile(new URL(import.meta.resolve('@relate/relate-wasm/relate_bg.wasm')))});
const bytes=await readFile(new URL('../public/data/apollo13.rl',import.meta.url));
const apollo=await openMission(bytes);
const otherBytes=await readFile(new URL('../public/data/webb-mirrors.rl',import.meta.url));
const webb=await openMission(new File([otherBytes],'renamed-user-import.rl'));
after(()=>{apollo.close();webb.close();});

test('real query returns stored text, linked source and preserved page fragment without changing the brief or file',()=>{
  const before=apollo.search('carbon');
  const r=apollo.searchPassages('Cooling GARMENT');
  assert.equal(r.status,'ok');assert.equal(r.rows.length,1);
  assert.equal(r.rows[0].id,'ground-design');
  assert.equal(r.rows[0].text,apollo.graph().nodes.find(n=>n.id===r.rows[0].id).summary);
  assert.match(r.rows[0].sourceUrl,/as13-tec\.pdf#page=387$/);assert.match(r.rows[0].loc,/380/);
  assert.deepEqual(apollo.search('carbon').claims,before.claims);assert.deepEqual(Buffer.from(apollo.exportBytes()),bytes);
});
test('search uses only the imported file, both terms are required, and user terms cannot change query syntax',()=>{
  assert.deepEqual(webb.searchPassages('cooling garment').rows,[]);
  assert.equal(webb.searchPassages('secondary tripod').rows[0].id,'secondary');
  assert.deepEqual(webb.searchPassages('secondary missingword').rows,[]);
  assert.equal(webb.searchPassages('Starboard').rows[0].id,'wing');
  assert.deepEqual(webb.searchPassages("wing'").rows,[]);
  assert.deepEqual(Buffer.from(webb.exportBytes()),otherBytes);
});
test('invalid or excessive terms never query; display caps results and validates source URLs',()=>{
  for (const q of ['', '  ', 'one two three','!?','x'.repeat(81)]) assert.equal(findSourcePassages(()=>assert.fail(),q).status,'invalid');
  const rows=Array.from({length:13},(_,i)=>({id:String(i),label:'L',text:'Text.',sourceTitle:'Source',sourceUrl:'javascript:nonsense'}));
  const view=findSourcePassages((sql,args)=>{assert.match(sql,/DOCUMENTED_BY/);assert.match(sql,/\$first/);assert.equal(args.first,'word');return {rows};},'word');
  assert.equal(view.rows.length,12);assert.equal(view.more,true);assert.equal(view.rows[0].sourceUrl,'');
});

// Minimal event surfaces exercise the actual form handlers without opening a browser.
function elements() {
  const nodes={};
  for(const key of ['form','query','submit','status','results']){
    const listeners=new Map();
    nodes[key]={value:'',innerHTML:'',textContent:'',disabled:false,attrs:{},focus(){this.focused=true;},
      setAttribute(k,v){this.attrs[k]=v;},addEventListener(t,fn){listeners.set(t,fn);},removeEventListener(t){listeners.delete(t);},
      emit(t){let prevented=false;const p=listeners.get(t)?.({preventDefault(){prevented=true;}});return {p,prevented};}};
  }
  return {nodes,querySelector:s=>nodes[s.slice('#passage-'.length)]};
}
test('keyboard submit shows exact local passages and accessible empty state',async()=>{
  assert.match(passageForm(),/label[^>]+for="passage-query"/);
  assert.match(passageForm(),/type="submit"/);assert.match(passageForm(),/role="status"/);
  const dom=elements(),e=dom.nodes;
  let m=apollo;
  const panel=bindPassageForm(dom,()=>m,()=>Promise.resolve());
  panel.focus();assert.ok(e.query.focused);
  e.query.value='cooling garment';const event=e.form.emit('submit');assert.ok(event.prevented);await event.p;
  assert.match(e.results.innerHTML,/bag from a cooling garment/);assert.match(e.results.innerHTML,/page=387/);
  assert.match(e.status.textContent,/do not validate/);
  e.query.value='no-matches-ever';e.query.emit('input');assert.equal(e.results.innerHTML,'');await e.form.emit('submit').p;
  assert.match(e.status.textContent,/No matching passages/);
  e.query.value='';await e.form.emit('submit').p;assert.match(e.status.textContent,/Enter one or two words/);
  panel.dispose();
});
test('switching or reloading a case clears hits immediately and discards a stale pending search',async()=>{
  const dom=elements(),e=dom.nodes;
  let m=apollo,release;
  const panel=bindPassageForm(dom,()=>m,()=>new Promise(r=>{release=r;}));
  e.query.value='cooling';let pending=e.form.emit('submit').p;release();await pending;
  assert.match(e.results.innerHTML,/cooling garment/);
  e.query.value='cooling';pending=e.form.emit('submit').p;
  assert.equal(e.results.attrs['aria-busy'],'true');assert.match(e.status.textContent,/Searching/);
  panel.setAvailable(false);m=null;
  assert.equal(e.query.value,'');assert.equal(e.results.innerHTML,'');assert.ok(e.query.disabled && e.submit.disabled);
  m=webb;panel.setAvailable(true);release();await pending;
  assert.equal(e.results.innerHTML,'');assert.equal(e.results.attrs['aria-busy'],'false');
  e.query.value='tripod';pending=e.form.emit('submit').p;release();await pending;
  assert.match(e.results.innerHTML,/secondary-mirror-deployment-confirmed/);assert.doesNotMatch(e.results.innerHTML,/cooling/);
  panel.dispose();assert.equal(e.results.innerHTML,'');
});
test('imported record text cannot create markup; failed searches show no old results',async()=>{
  const dom=elements(),e=dom.nodes;
  const m={searchPassages:q=>{if(q==='error')throw Error('private error');
    return {status:'ok',rows:[{label:'<svg>',text:'<script>no</script>',sourceTitle:'<i>source',sourceUrl:'javascript:alert(1)',loc:'<b>'}],more:false};}};
  const panel=bindPassageForm(dom,()=>m,()=>Promise.resolve());
  e.query.value='word';await e.form.emit('submit').p;
  assert.doesNotMatch(e.results.innerHTML,/<script>|javascript:/);assert.match(e.results.innerHTML,/&lt;script&gt;/);
  e.query.value='error';await e.form.emit('submit').p;
  assert.match(e.status.textContent,/could not finish/);assert.equal(e.results.innerHTML,'');
  panel.dispose();
});
