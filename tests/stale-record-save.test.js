import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {createApp} from '../server.js';
const appSource=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const saveRoutine=appSource.slice(appSource.indexOf('const BACKGROUND_FIELDS'),appSource.indexOf('let flowSaving'));

// An HR browser tab (the real save routine) against a real server, with a trainee at Final Feedback.
async function finalFeedbackPage(ctx){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'stale-save-')),sent=[];
 const app=createApp({dataDir:dir,scheduler:false,mailer:{configured:true,send:async m=>{sent.push(m);return {messageId:'mock-'+sent.length};}}});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));ctx.after(async()=>{await new Promise(r=>app.server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+app.server.address().port;let cookie;
 const call=async(route,body)=>{const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});const data=await r.json();if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];if(!r.ok)throw Object.assign(Error(data.error),{status:r.status});return data;};
 const api=(action,payload={},includeState=false)=>call('/api/action',{action,payload,includeState});
 await call('/api/setup',{name:'HR',email:'hr@example.test',password:'test-password-long'});
 const owner=app.store.data.users[0],created=await api('createTrainee',{name:'Demo Learner',designation:'Counsellor',email:'learner@example.test',branch:'Demo',department:'Training',ownerId:owner.id});
 const get=()=>app.store.data.trainees.find(t=>t.id===created.id);get().stage='Final Feedback';get().flowEnabled=true;
 const page=vm.createContext({api,__state:await api('state'),Error,String,Object,JSON,Array,Set});
 vm.runInContext('var S=__state;async function refresh(next){S=next||await api("state");}'+saveRoutine+';const shown=()=>S.trainees[0];',page);
 const form=decision=>({rating:'Good',completion:'Complete',strengths:'Communication',improve:'None',comments:'Ready',decision,ownerId:owner.id});
 const save=decision=>vm.runInContext(`mutate('finalFeedback',{...${JSON.stringify(form(decision))},traineeId:shown().id,version:shown().version})`,page);
 const acknowledge=async subject=>{const mail=sent.filter(m=>m.subject===subject).at(-1);assert.ok(mail,'missing email: '+subject);await call('/api/ack',{token:mail.body.match(/#([a-f0-9]{64})/)[1],submit:true,confirm:true,name:'Demo Learner'});};
 return {app,api,get,page,save,acknowledge,owner};
}

test('Confirm & continue works after the trainee acknowledged the feedback email on an open page',async ctx=>{
 const p=await finalFeedbackPage(ctx);
 await p.save('save');const loaded=p.get().version;
 await p.acknowledge('Final feedback & confirmation — Demo Learner');
 assert.notEqual(p.get().version,loaded,'the acknowledgement changes the record behind the open page');
 // The old behaviour: the page keeps sending the version it loaded and is refused every time.
 await assert.rejects(p.api('finalFeedback',{rating:'Good',completion:'Complete',strengths:'a',improve:'b',comments:'c',decision:'continue',ownerId:p.owner.id,traineeId:p.get().id,version:loaded}),/Record changed/);
 const result=await p.save('continue');
 assert.equal(result.stage,'Onboard Final Email');assert.equal(p.get().stage,'Onboard Final Email');
});

test('a real edit by someone else is not overwritten silently; the next save goes through',async ctx=>{
 const p=await finalFeedbackPage(ctx);
 // A colleague saves different feedback while this page is open.
 await p.api('finalFeedback',{rating:'Average',completion:'Complete',strengths:'x',improve:'y',comments:'Colleague review',decision:'save',traineeId:p.get().id,version:p.get().version});
 await assert.rejects(p.save('continue'),/updated by someone else[\s\S]*save again/);
 assert.equal(p.get().stage,'Final Feedback');assert.equal(p.get().finalFeedback.comments,'Colleague review');
 const result=await p.save('continue');
 assert.equal(result.stage,'Onboard Final Email');
});
