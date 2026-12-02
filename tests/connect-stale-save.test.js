import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {createApp} from '../server.js';
const source=fs.readFileSync(new URL('../public/transition-ui.js',import.meta.url),'utf8');
const appSource=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
// The shared save routine from app.js plus the always-retry wrapper used by the connect pages.
const helper=appSource.slice(appSource.indexOf('const BACKGROUND_FIELDS'),appSource.indexOf('let flowSaving'))+source.slice(source.indexOf('const mutateLatest'),source.indexOf('async function handleTransition'));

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
 const page=vm.createContext({api,__state:await api('state'),Error});
 vm.runInContext('var S=__state;async function refresh(next){S=next||await api("state");}'+helper+';globalThis.mutateLatest=mutateLatest;',page);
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

test('connect page shows that feedback was sent and whether the trainee email went out',()=>{
 const page=vm.createContext({esc:String,dt:v=>v.slice(0,10)});
 vm.runInContext(source.slice(source.indexOf('const connectLatest'),source.indexOf('function connectWorkspace')),page);
 const t={transitionAssessments:[],lifecycle:{notifications:[],acknowledgements:[]}};
 assert.match(page.connectStatus(t,'hr'),/No feedback given yet/);
 t.transitionAssessments.push({id:'old',kind:'hr',name:'HR',at:'2026-11-01T00:00:00Z'},{id:'m',kind:'management',name:'Head',at:'2026-11-05T00:00:00Z'},{id:'r',kind:'hr',name:'HR',at:'2026-12-02T00:00:00Z'});
 t.lifecycle.notifications.push({assessmentId:'r',status:'Queued',to:'learner@example.test'});
 assert.match(page.connectStatus(t,'hr'),/Feedback sent.*2026-12-02[\s\S]*is being sent/);
 Object.assign(t.lifecycle.notifications[0],{status:'Sent',sentAt:'2026-12-02T00:01:00Z'});
 assert.match(page.connectStatus(t,'hr'),/Emailed to learner@example\.test[\s\S]*Waiting for trainee acknowledgement/);
 t.lifecycle.acknowledgements.push({kind:'hr-assessment',ref:'r',at:'2026-12-03T00:00:00Z'});
 assert.match(page.connectStatus(t,'hr'),/Acknowledged by trainee · 2026-12-03/);
 Object.assign(t.lifecycle.notifications[0],{status:'Failed',error:'SMTP down'});
 assert.match(page.connectStatus(t,'hr'),/not delivered: SMTP down/);
 assert.match(page.connectStatus(t,'management'),/Feedback saved.*Head · 2026-11-05/);assert.doesNotMatch(page.connectStatus(t,'management'),/Email/);
});
