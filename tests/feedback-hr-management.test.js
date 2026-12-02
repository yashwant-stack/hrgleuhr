import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {createApp} from '../server.js';

async function portal(ctx){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'feedback-chain-')),sent=[];
 const app=createApp({dataDir:dir,scheduler:false,mailer:{configured:true,send:async m=>{sent.push(m);return {messageId:'mock-'+sent.length};}}});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));ctx.after(async()=>{await new Promise(r=>app.server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+app.server.address().port,db=app.store.data;
 const session=()=>{let cookie;const call=async(route,body)=>{const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return {status:r.status,data:await r.json()};};return {call,act:(action,payload={})=>call('/api/action',{action,payload,includeState:true})};};
 const hr=session();await hr.call('/api/setup',{name:'HR Head',email:'hr@example.test',password:'test-password-long'});
 let r=await hr.act('createUser',{name:'Trainer One',email:'trainer@example.test',password:'test-password-long',role:'trainer'});assert.equal(r.status,200,JSON.stringify(r.data));
 const trainerUser=db.users.find(u=>u.email==='trainer@example.test'),trainer=session();await trainer.call('/api/login',{email:'trainer@example.test',password:'test-password-long'});
 r=await hr.act('createTrainee',{name:'Demo Learner',designation:'Counsellor',email:'learner@example.test',branch:'Demo',department:'Training',ownerId:trainerUser.id});assert.equal(r.status,200,JSON.stringify(r.data));
 const get=()=>db.trainees.find(t=>t.id===r.data.id);get().stage='Final Feedback';get().flowEnabled=true;
 const feedback={rating:'Good',completion:'Complete',strengths:'Clear communication',improve:'Needs CRM practice',comments:'Ready with support',decision:'save'};
 const as=(who,action,p={})=>who.act(action,{traineeId:get().id,version:get().version,...p});
 const settings=managementEmails=>hr.act('lifecycleSettings',{hrHeadEmail:'hr@example.test',managementEmails,departmentEmails:'',hrContact:''});
 return {db,sent,hr,trainer,get,feedback,as,settings};
}

test('saving final feedback emails the trainee and notifies HR; management hears only when HR sends it',async ctx=>{
 const p=await portal(ctx);await p.settings('ceo@example.test, coo@example.test');
 let r=await p.as(p.trainer,'finalFeedback',p.feedback);assert.equal(r.status,200,JSON.stringify(r.data));
 assert.deepEqual(p.sent.map(m=>m.to),['learner@example.test','hr@example.test']);
 const notice=p.sent[1];assert.equal(notice.subject,'Final feedback saved — Demo Learner');assert.match(notice.body,/Overall rating: Good[\s\S]*Needs CRM practice[\s\S]*Send feedback to management/);assert.equal(notice.cc,'');
 assert.ok(!p.sent.some(m=>/ceo@example\.test/.test(m.to+m.cc)),'management must not be emailed before HR sends it');
 r=await p.as(p.trainer,'sendFeedbackToManagement');assert.equal(r.status,403);
 r=await p.as(p.hr,'sendFeedbackToManagement');assert.equal(r.status,200,JSON.stringify(r.data));
 const mail=p.sent.at(-1);assert.equal(p.sent.length,3);assert.equal(mail.to,'ceo@example.test, coo@example.test');assert.equal(mail.cc,'hr@example.test');
 assert.equal(mail.subject,'Final training feedback — Demo Learner');assert.match(mail.body,/Counsellor[\s\S]*Clear communication[\s\S]*Ready with support[\s\S]*Shared by: HR Head/);
 const view=r.data.state.trainees[0].lifecycle.notifications;
 assert.equal(view.find(n=>n.kind==='final-feedback-hr').status,'Sent');assert.equal(view.find(n=>n.kind==='final-feedback-management').status,'Sent');
 r=await p.as(p.hr,'sendFeedbackToManagement');assert.equal(r.status,200);assert.equal(p.sent.length,4);
});

test('management addresses are required, and HR is not notified about feedback HR saved',async ctx=>{
 const p=await portal(ctx);
 let r=await p.as(p.hr,'sendFeedbackToManagement');assert.equal(r.status,409);assert.match(r.data.error,/Save the final feedback first/);
 r=await p.as(p.hr,'finalFeedback',p.feedback);assert.equal(r.status,200,JSON.stringify(r.data));
 assert.deepEqual(p.sent.map(m=>m.to),['learner@example.test']);
 r=await p.as(p.hr,'sendFeedbackToManagement');assert.equal(r.status,409);assert.match(r.data.error,/management email addresses/);
 assert.equal(p.sent.length,1);
});
