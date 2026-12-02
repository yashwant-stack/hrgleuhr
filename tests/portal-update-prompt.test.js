import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
process.env.PORTAL_BUILD='build-1';
const {createApp}=await import('../server.js');
const source=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');

test('every API response names the deployed version',async ctx=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'portal-build-')),app=createApp({dataDir:dir,scheduler:false,mailer:{configured:false}});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));ctx.after(async()=>{await new Promise(r=>app.server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const r=await fetch('http://127.0.0.1:'+app.server.address().port+'/api/session');
 assert.equal(r.headers.get('x-portal-build'),'build-1');
});

test('an open tab asks for a reload once, only after the deployed version changes',()=>{
 const added=[];let reloaded=0;
 const page=vm.createContext({location:{reload:()=>reloaded++},document:{getElementById:id=>added.find(e=>e.id===id)||null,createElement:()=>{const button={};return {setAttribute(){},querySelector:()=>button,button};},body:{append:e=>added.push(e)}}});
 vm.runInContext(source.slice(source.indexOf('let loadedBuild'),source.indexOf('async function request')),page);
 page.noteBuild(null);page.noteBuild('build-1');page.noteBuild('build-1');page.noteBuild('');
 assert.equal(added.length,0);
 page.noteBuild('build-2');page.noteBuild('build-3');
 assert.equal(added.length,1);assert.match(added[0].innerHTML,/portal has been updated/i);
 added[0].button.onclick();assert.equal(reloaded,1);
});
