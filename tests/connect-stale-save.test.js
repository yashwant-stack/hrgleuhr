import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {createApp} from '../server.js';
const source=fs.readFileSync(new URL('../public/transition-ui.js',import.meta.url),'utf8');
const helper=source.slice(source.indexOf('async function mutateLatest'),source.indexOf('async function handleTransition'));

// Runs the browser's save helper against a real server, starting from a page loaded earlier.
async function portal(ctx){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'connect-stale-')),sent=[];
 const app=createApp({dataDir:dir,scheduler:false,mailer:{configured:true,send:async m=>{sent.push(m);return {messageId:'mock-'+sent.length};}}});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));ctx.after(async()=>{await new Promise(r=>app.server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+app.server.address().port;let cookie;
 const call=async(route,body)=>{const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});const data=await r.json();if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];if(!r.ok)throw Object.assign(Error(data.error),{status:r.status});return data;};
 const api=(action,payload={},includeState=false)=>call('/api/action',{action,payload,includeState});
 await call('/api/setup',{name:'HR',email:'hr@example.test',password:'test-password-long'});
 const created=await api('createTrainee',{name:'Demo Learner',designation:'Counsellor',email:'learner@example.test',branch:'Demo',department:'Training',ownerId:app.store.data.users[0].id});
 const trainee=()=>app.store.data.trainees.find(t=>t.id===created.id);
 const page=vm.createContext({api,S:await api('state'),Error});
 vm.runInContext('async function refresh(next){S=next||await api("state");}async function mutate(action,p={}){const result=await api(action,p,true);await refresh(result.state);return result;}'+helper,page);
 return {app,api,sent,trainee,page,id:created.id};
}
const hr={departments:'Complete',discipline:'Satisfactory',feedback:'Yes',gaps:'None',documentation:'Yes'};
const management={competency:'Yes',behaviour:'Satisfactory',patientHandling:'Meets standards',responsibilities:'Yes',recommendation:'Recommended'};

test('HR head connect saves and emails the trainee even when the record changed after the page loaded',async ctx=>{
 const p=await portal(ctx),loaded=p.trainee().version;
 // e.g. the trainee acknowledged an email, or a queued email was delivered, while the form was open
 p.app.store.transaction(()=>{p.trainee().version++;});
 await assert.rejects(p.api('saveTransitionAssessment',{traineeId:p.id,version:loaded,kind:'hr',answers:hr}),/Record changed/);
 const result=await p.page.mutateLatest('saveTransitionAssessment',{traineeId:p.id,version:loaded,kind:'hr',answers:hr});
 assert.equal(result.emailed,true);assert.equal(p.trainee().transitionAssessments.length,1);
 assert.equal(p.sent.length,1);assert.equal(p.sent[0].to,'learner@example.test');assert.match(p.sent[0].subject,/HR head assessment/);
});
test('Management connect saves from a stale page and keeps one review per save',async ctx=>{
 const p=await portal(ctx),loaded=p.trainee().version;
 p.app.store.transaction(()=>{p.trainee().version++;});
 await p.page.mutateLatest('saveTransitionAssessment',{traineeId:p.id,version:loaded,kind:'management',answers:management});
 assert.deepEqual(p.trainee().transitionAssessments.map(r=>r.kind),['management']);
});
test('other save errors are shown, not retried',async ctx=>{
 const p=await portal(ctx);
 await assert.rejects(p.page.mutateLatest('saveTransitionAssessment',{traineeId:p.id,version:p.trainee().version,kind:'hr',answers:{...hr,gaps:''}}),/Please complete/);
 assert.equal(p.trainee().transitionAssessments,undefined);assert.equal(p.sent.length,0);
});
