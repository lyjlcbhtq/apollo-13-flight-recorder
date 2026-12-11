import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openFixture} from './open-fixture.mjs';

// All data here is deliberately fictional. The assertions require the
// document contents, so changing an object changes the expected extraction.
const dir=await mkdtemp(join(tmpdir(),'relation-archive-')),file=join(dir,'log.json');
const rec=(id,label,summary)=>({id,label,summary,sourceId:'s',loc:'Workshop notebook, '+id,aliases:''});
await writeFile(file,JSON.stringify({sources:[{id:'s',title:'Fictional workshop notebook',url:'https://example.org/workshop'}],events:[
 rec('folio','Archival task','The archivist told Mira to use twine when bracing the folio. A stiff birch board was needed.'),
 rec('split','Supplies','The potter told Kai to use clay. Jules needed a stiff linen sheet for a kiln.'),
 rec('spool','Spool inspection','After the spool was removed, the technician photographed a missing blue collar next to the copper spool.'),
 rec('negated','Hinge repair','Leo was told to use cord. A firm leather flap was not needed.'),
 rec('generic','Stencil repair','The guide told Rhea to bring wax. A rigid item was needed.'),
 rec('different','Two walls','The team saw a missing handle, while a bracket sat next to the orange rail.'),
 rec('intact','Latch inspection','The yellow latch was not missing next to the stone frame.')
],evidenceLinks:[]}));
const db=await openFixture(pathToFileURL(file));
after(async()=>{db.close();await rm(dir,{force:true,recursive:true});});
const yes=(q,id,...terms)=>{const r=db.search(q);assert.equal(r.status,'supported',q+' '+r.answer);assert.deepEqual(r.evidence.map(e=>e.id),[id]);for(const re of terms)assert.match(r.answer,re);assert.ok(r.evidence[0].sourceUrl);};
const no=q=>{const r=db.search(q);assert.equal(r.status,'no_evidence',q+' '+r.answer);assert.deepEqual(r.evidence,[]);};
test('asks for an instructed material in a particular task',()=>{
 yes('What rigid object did the archivist ask Mira to bring alongside twine?','folio',/stiff birch board/);
 yes('Who received the instructions about twine, and what rigid object did the instructions require?','folio',/Mira/,/birch board/);
 no('What soft object did the archivist ask Mira to bring alongside twine?');
 no('What rigid object did Mira ask the archivist to bring alongside twine?');
 no('What rigid object did the potter ask Kai to bring with clay?');
 no('What firm material did Leo need with cord?');
 no('What rigid object did the guide ask Rhea to bring with wax?');
});
test('a missing item and a neighbouring landmark must belong to the same observation in the right order',()=>{
 yes('What was missing beside the copper spool?','spool',/missing blue collar next to the copper spool/);
 no('What was missing beside the blue collar?');
 no('What was missing beside the orange rail?');
 no('What was missing beside the stone frame?');
 no('What was missing beside the red spool?');
});
