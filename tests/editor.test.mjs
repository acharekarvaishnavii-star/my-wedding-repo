import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,readFile,rm,access,readdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
const root=fileURLToPath(new URL('../',import.meta.url));

test('editor API previews, validates, persists, and protects updates in an isolated project',async()=>{
  const temp=await mkdtemp(path.join(os.tmpdir(),'invitation-editor-test-'));
  let child;
  try {
    for(const folder of ['src','scripts','reference'])await cp(path.join(root,folder),path.join(temp,folder),{recursive:true});
    try { await access(path.join(root,'assets')); await cp(path.join(root,'assets'),path.join(temp,'assets'),{recursive:true}); } catch (error) { if(error.code!=='ENOENT') throw error; }
    await cp(path.join(root,'package.json'),path.join(temp,'package.json'));
    execFileSync(process.execPath,['scripts/build.mjs'],{cwd:temp});
    child=spawn(process.execPath,['--input-type=module','-e',"import {createServer} from './scripts/serve.mjs'; const s=createServer(); s.listen(0,'127.0.0.1',()=>console.log(s.address().port));"],{cwd:temp,stdio:['ignore','pipe','pipe']});
    const port=await new Promise((resolve,reject)=>{child.stdout.once('data',data=>resolve(Number(data.toString().trim())));child.once('error',reject);child.once('exit',code=>reject(new Error('Test server exited '+code)));});
    const base=`http://127.0.0.1:${port}`;
    const send=(route,payload,headers={})=>fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(payload)});
    assert.equal((await fetch(base+'/edit')).status,200);
    const originalSource=await readFile(path.join(temp,'src/wedding.config.js'),'utf8');
    const initial=await (await fetch(base+'/api/config')).json();
    const draft=structuredClone(initial.settings);draft.couple.groom.name='Preview <script>alert(1)</script>';
    const imageBytes=await readFile(path.join(temp,'reference/images/ganapati.jpg'));
    const upload=async(bytes,type='image/jpeg',headers={})=>fetch(base+'/api/upload-image',{method:'POST',headers:{'Content-Type':type,...headers},body:bytes});
    let uploadResponse=await upload(imageBytes);assert.equal(uploadResponse.status,201);
    const uploaded=await uploadResponse.json();assert.match(uploaded.path,/^assets\/uploads\/[0-9a-f-]+\.jpg$/);
    assert.deepEqual(await readFile(path.join(temp,uploaded.path)),imageBytes);
    const second=await (await upload(imageBytes)).json();assert.notEqual(uploaded.path,second.path,'uploads must never overwrite each other');
    const filesBefore=await readdir(path.join(temp,'assets/uploads'));
    assert.equal((await upload(Buffer.from('<html>not a photo</html>'))).status,400);
    assert.equal((await upload(Buffer.from('<svg/>'),'image/svg+xml')).status,415);
    assert.equal((await upload(Buffer.alloc(0))).status,400);
    assert.equal((await upload(Buffer.alloc(12*1024*1024+1))).status,413);
    assert.equal((await upload(imageBytes,'image/jpeg',{Origin:'https://untrusted.example'})).status,403);
    assert.deepEqual(await readdir(path.join(temp,'assets/uploads')),filesBefore,'failed uploads must not leave files');
    assert.equal(await readFile(path.join(temp,'src/wedding.config.js'),'utf8'),originalSource,'upload does not save configuration');
    draft.media.groom.path=uploaded.path;

    let response=await send('/api/preview',{settings:draft});assert.equal(response.status,200);
    const preview=await response.json();assert.match(preview.html,/Preview &lt;script&gt;/);assert.match(preview.html,/id="preview-settings"/);
    assert.equal(await readFile(path.join(temp,'src/wedding.config.js'),'utf8'),originalSource,'preview must not save');
    assert.equal((await send('/api/config',{settings:draft,revision:initial.revision},{Origin:'https://untrusted.example'})).status,403);
    const invalid=structuredClone(draft);invalid.wedding.dateTime='not-a-date';
    assert.equal((await send('/api/config',{settings:invalid,revision:initial.revision})).status,400);
    invalid.wedding.dateTime=draft.wedding.dateTime;invalid.media.groom.path='src/wedding.config.js';
    assert.equal((await send('/api/config',{settings:invalid,revision:initial.revision})).status,400);
    assert.equal((await fetch(base+'/api/media?path=src/wedding.config.js')).status,400);
    assert.equal(await readFile(path.join(temp,'src/wedding.config.js'),'utf8'),originalSource,'failed saves must not modify source');
    response=await send('/api/config',{settings:draft,revision:initial.revision});assert.equal(response.status,200);
    const result=await response.json();assert.notEqual(result.revision,initial.revision);
    const publicPage=await (await fetch(base+'/')).text();assert.match(publicPage,/Preview &lt;script&gt;/);
    assert.deepEqual(await readFile(path.join(temp,'dist/media/groom.jpg')),imageBytes,'saved build includes uploaded photo');
    const reloaded=await (await fetch(base+'/api/config')).json();assert.equal(reloaded.settings.couple.groom.name,draft.couple.groom.name);
    assert.equal((await send('/api/config',{settings:initial.settings,revision:initial.revision})).status,409,'stale tab cannot overwrite');
    const media=await fetch(base+'/api/media?path='+encodeURIComponent(draft.media.opening.path));assert.equal(media.status,200);assert.equal(media.headers.get('content-type'),'image/jpeg');await media.arrayBuffer();
    assert.equal((await send('/api/config',{settings:initial.settings,revision:result.revision})).status,200,'saved content can be reverted');
  }finally{
    if(child&&child.exitCode===null){child.kill();await once(child,'exit');}
    await rm(temp,{recursive:true,force:true});
  }
});
