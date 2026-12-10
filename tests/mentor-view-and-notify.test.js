import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import vm from 'node:vm';
import {createApp} from '../server.js';

const PASS='test-password-long';
// A trainee taken through the real steps up to "Mentor", with a mentor assigned by the trainer.
async function portal(ctx){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mentor-view-')),sent=[];
 const app=createApp({dataDir:dir,scheduler:false,mailer:{configured:true,send:async m=>{sent.push(m);return {messageId:'mock-'+sent.length};}}});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));ctx.after(async()=>{await new Promise(r=>app.server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+app.server.address().port,db=app.store.data;
 const session=()=>{let cookie;const call=async(route,body)=>{const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return {status:r.status,data:await r.json()};};
  return {call,act:(action,payload={})=>call('/api/action',{action,payload}),state:async()=>(await call('/api/action',{action:'state',payload:{}})).data};};
 const hr=session();await hr.call('/api/setup',{name:'HR Head',email:'hr@example.test',password:PASS});
 const user=async(name,email)=>{const r=await hr.act('createUser',{name,email,password:PASS,role:'trainer'});assert.equal(r.status,200,JSON.stringify(r.data));const s=session();await s.call('/api/login',{email,password:PASS});return {s,id:db.users.find(u=>u.email===email).id,email};};
 const trainer=await user('Trainer One','trainer@example.test'),mentor=await user('Mentor Two','mentor@example.test'),other=await user('Other Three','other@example.test');
 let r=await hr.act('createTrainee',{name:'Demo Learner',designation:'Counsellor',purpose:'New Joiner',email:'learner@example.test',phone:'9876500000',branch:'Delhi',department:'Sales',ownerId:trainer.id,joiningDate:'2026-12-01',flowEnabled:true});assert.equal(r.status,200,JSON.stringify(r.data));
 const id=r.data.id,get=()=>db.trainees.find(t=>t.id===id);
 const as=async(who,action,p={})=>{const r=await who.s.act(action,{traineeId:id,version:get().version,...p});return r;},ok=async(who,action,p)=>{const r=await as(who,action,p);assert.equal(r.status,200,action+': '+JSON.stringify(r.data));return r;};
 const H={s:hr},view=async()=>(await hr.state()).trainees.find(t=>t.id===id);
 const ack=async subject=>{const m=sent.filter(m=>m.subject.includes(subject)&&m.to==='learner@example.test').at(-1),token=m.body.match(/#([a-f0-9]{64})/)[1];const r=await hr.call('/api/ack',{token,submit:true,confirm:true,name:'Demo Learner'});assert.equal(r.status,200,JSON.stringify(r.data));};
 await ok(H,'communicationSave',{kind:'welcome',to:'learner@example.test',cc:'',phone:'',subject:'Welcome',body:'Welcome to the team.',includeTrainingPlan:true,materialIds:[],attachments:[]});
 await ok(H,'communicationApprove',{kind:'welcome',reviewed:true,revision:get().communications.welcome.revision});await ok(H,'communicationSend',{kind:'welcome'});
 let v=await view();
 await ok(trainer,'flowChecklist',{step:'Educate',rows:v.activeTraining.checklist.filter(r=>!r.removed&&r.type!=='Practical').map(r=>({id:r.id,complete:true}))});await ok(trainer,'flowComplete',{step:'Educate'});
 await ok(trainer,'approveMaterial',{materialId:v.materialIds[0],approved:true});await ok(trainer,'sendLearningEmail',{materialId:v.materialIds[0]});await ok(trainer,'flowComplete',{step:'Content'});
 v=await view();await ok(trainer,'flowEvaluation',{step:'TheoryEvaluation',ratings:v.flowCriteria.TheoryEvaluation.map(c=>({id:c.id,score:8}))});await ok(trainer,'flowComplete',{step:'TheoryEvaluation'});
 await ack('Theory evaluation — review & acknowledge');
 await ok(trainer,'assignMentor',{mentorId:mentor.id,startDate:'2026-12-10',focus:'Guide each practical task.'});
 return {db,sent,hr,trainer,mentor,other,id,get,as,ok,view};
}

test('the practical mentor sees the trainee, stage and data, but cannot change the record',async ctx=>{
 const p=await portal(ctx);
 const mine=(await p.mentor.s.state()).trainees;assert.deepEqual(mine.map(t=>t.name),['Demo Learner']);
 const t=mine[0];assert.equal(t.viewOnly,true);assert.equal(t.stage,'Induction');assert.ok(t.trainingFlowStatus.find(s=>s.key==='Educate').complete);assert.ok(t.practicalMentor.total>0);
 assert.equal((await p.trainer.s.state()).trainees[0].viewOnly,false);
 assert.deepEqual((await p.other.s.state()).trainees,[],'an unrelated trainer still sees nothing');
 for(const [action,payload] of [['flowComplete',{step:'Mentor'}],['editTrainee',{name:'Changed'}],['requestUnlock',{step:'Flow:Educate',reason:'x'}],['assignMentor',{mentorId:p.other.id,startDate:'2026-12-10',focus:'x'}]]){
  const r=await p.as(p.mentor,action,payload);assert.equal(r.status,403,action+' must be refused');assert.match(r.data.error,/view-only/);}
 assert.equal(p.get().name,'Demo Learner');
 const r=await p.as(p.mentor,'curriculumDownload');assert.equal(r.status,200,JSON.stringify(r.data).slice(0,200));
 assert.equal((await p.as(p.other,'curriculumDownload')).status,403);
});

test('the trainer, the mentor and HR are notified once the mentor confirms the last practical task',async ctx=>{
 const p=await portal(ctx);const tasks=(await p.view()).practicalMentor.tasks;assert.ok(tasks.length>1);
 const count=()=>(p.db.lifecycleNotifications||[]).filter(n=>n.kind==='mentor-complete').length;
 for(const [i,task] of tasks.entries()){
  const r=await p.ok(p.mentor,'mentorTask',{taskId:task.id,complete:true,evidence:'Observed.'});
  assert.equal(!!r.data.allComplete,i===tasks.length-1);assert.equal(count(),i===tasks.length-1?1:0);}
 const n=p.db.lifecycleNotifications.find(n=>n.kind==='mentor-complete');
 assert.equal(n.title,'Mentor tasks completed — Demo Learner');assert.equal(n.to,'trainer@example.test, mentor@example.test');assert.equal(n.status,'Sent');
 const mail=p.sent.find(m=>m.subject==='Mentor tasks completed — Demo Learner');assert.ok(mail,'the completion email is sent');assert.equal(mail.to,'trainer@example.test, mentor@example.test');
 assert.match(mail.body,new RegExp('All '+tasks.length+' practical tasks have been confirmed'));assert.match(mail.body,/Mentor Two \(mentor@example\.test\)/);
 for(const who of [p.trainer,p.mentor,{s:p.hr}])assert.ok((await who.s.state()).lifecycleNotifications.some(n=>n.kind==='mentor-complete'),'shown in portal notifications');
 assert.ok(!(await p.other.s.state()).lifecycleNotifications.some(n=>n.kind==='mentor-complete'));
 // the trainer can now finish the mentor stage
 await p.ok(p.trainer,'flowComplete',{step:'Mentor'});
});

test('the portal switches off editing controls on a view-only trainee page',()=>{
 const source=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(source,/lockJourneyControls\(\);\n  lockViewOnly\(\);/);
 const start=source.indexOf('const VIEW_ONLY_ACTIONS'),end=source.indexOf('function lockJourneyControls(){');assert.ok(start>0&&end>start);
 const el=(action,extra={})=>({dataset:{action},disabled:false,closest:()=>extra.header?{}:null,...extra});
 const controls=[el('flowComplete'),el('flowSaveChecklist'),el('editTrainee'),el('flowOpen'),el('mentorTask'),el('curriculumOpen'),el('logout',{header:true})];
 const main={querySelectorAll:()=>controls,querySelector:()=>({})};
 const run=viewOnly=>{for(const c of controls)c.disabled=false;const ctx={document:{querySelector:()=>main},view:'trainees',current:()=>({viewOnly})};vm.runInNewContext(source.slice(start,end)+';lockViewOnly();',ctx);return controls.filter(c=>c.disabled).map(c=>c.dataset.action);};
 assert.deepEqual(run(true),['flowComplete','flowSaveChecklist','editTrainee']);
 assert.deepEqual(run(false),[]);
});

test('a trainer hands the trainee to another trainer, keeping the completed work',async ctx=>{
 const p=await portal(ctx);
 let r=await p.as(p.other,'transferAssignment',{role:'trainer',toUserId:p.other.id});assert.equal(r.status,403,'an unrelated user cannot take a trainee');
 r=await p.as(p.mentor,'transferAssignment',{role:'trainer',toUserId:p.other.id});assert.equal(r.status,403,'the mentor cannot move the trainer role');
 r=await p.as(p.trainer,'transferAssignment',{role:'trainer',toUserId:p.trainer.id});assert.equal(r.status,400);assert.match(r.data.error,/already the trainer/);
 r=await p.as(p.trainer,'transferAssignment',{role:'trainer',toUserId:'missing'});assert.equal(r.status,400);
 r=await p.ok(p.trainer,'transferAssignment',{role:'trainer',toUserId:p.other.id,note:'On leave next week.'});assert.equal(r.data.to.email,'other@example.test');
 const t=p.get();assert.equal(t.ownerId,p.other.id);assert.equal(t.ownerEmail,'other@example.test');assert.equal(t.trainerName,'Other Three');assert.equal(t.transfers.at(-1).from.email,'trainer@example.test');
 assert.deepEqual((await p.trainer.s.state()).trainees,[],'the previous trainer no longer has the trainee');
 const mine=(await p.other.s.state()).trainees[0];assert.equal(mine.viewOnly,false);assert.ok(mine.trainingFlowStatus.find(s=>s.key==='TheoryEvaluation').complete,'completed steps are kept');
 const n=p.db.lifecycleNotifications.find(n=>n.kind==='assignment-transfer');assert.equal(n.title,'Trainer transferred — Demo Learner');assert.equal(n.to,'other@example.test, trainer@example.test');assert.equal(n.status,'Sent');
 const mail=p.sent.find(m=>m.subject==='Trainer transferred — Demo Learner');assert.ok(mail);assert.match(mail.body,/from Trainer One to Other Three \(other@example\.test\)/);assert.match(mail.body,/Note: On leave next week\./);
 for(const who of [p.trainer,p.other,{s:p.hr}])assert.ok((await who.s.state()).lifecycleNotifications.some(n=>n.kind==='assignment-transfer'));
 // the new trainer carries on: the mentor confirms, the new trainer completes the stage
 for(const task of (await p.view()).practicalMentor.tasks)await p.ok(p.mentor,'mentorTask',{taskId:task.id,complete:true,evidence:'Observed.'});
 assert.equal(p.db.lifecycleNotifications.find(n=>n.kind==='mentor-complete').to,'other@example.test, mentor@example.test');
 assert.equal((await p.as(p.trainer,'flowComplete',{step:'Mentor'})).status,403);await p.ok(p.other,'flowComplete',{step:'Mentor'});
});

test('mentor tasks move to another mentor without losing the tasks already confirmed',async ctx=>{
 const p=await portal(ctx);const tasks=(await p.view()).practicalMentor.tasks;
 await p.ok(p.mentor,'mentorTask',{taskId:tasks[0].id,complete:true,evidence:'Observed.'});
 let r=await p.as(p.other,'transferAssignment',{role:'mentor',toUserId:p.other.id});assert.equal(r.status,403);
 r=await p.as(p.mentor,'transferAssignment',{role:'mentor',toUserId:p.mentor.id});assert.equal(r.status,400);assert.match(r.data.error,/already the practical mentor/);
 // the mentor hands over their own tasks (no record version needed from the mentor page)
 r=await p.mentor.s.act('transferAssignment',{traineeId:p.id,role:'mentor',toUserId:p.other.id});assert.equal(r.status,200,JSON.stringify(r.data));
 const t=p.get();assert.equal(t.mentor.userId,p.other.id);assert.equal(t.mentor.name,'Other Three');assert.equal(t.mentorHistory.at(-1).email,'mentor@example.test');assert.equal(t.ownerId,p.trainer.id,'the trainer is unchanged');
 const old=await p.mentor.s.state();assert.deepEqual(old.trainees,[]);assert.deepEqual(old.mentorAssignments,[]);
 const next=await p.other.s.state();assert.equal(next.mentorAssignments[0].progress.complete,1,'confirmed tasks stay confirmed');assert.equal(next.trainees[0].viewOnly,true);
 const n=p.db.lifecycleNotifications.find(n=>n.kind==='assignment-transfer');assert.equal(n.title,'Practical mentor transferred — Demo Learner');assert.equal(n.to,'other@example.test, mentor@example.test, trainer@example.test');
 const mail=p.sent.find(m=>m.subject==='Practical mentor transferred — Demo Learner');assert.ok(mail);assert.match(mail.body,/Practical tasks confirmed so far: 1 of /);assert.match(mail.html,/view=mentoring/);
 assert.equal((await p.as(p.mentor,'mentorTask',{taskId:tasks[1].id,complete:true,evidence:'x'})).status,403,'the previous mentor can no longer confirm');
 for(const task of tasks.slice(1))await p.ok(p.other,'mentorTask',{taskId:task.id,complete:true,evidence:'Observed.'});
 assert.equal(p.db.lifecycleNotifications.find(n=>n.kind==='mentor-complete').to,'trainer@example.test, other@example.test');
 // the trainer (or HR) can also move the mentor tasks
 r=await p.ok(p.trainer,'transferAssignment',{role:'mentor',toUserId:p.mentor.id});assert.equal(p.get().mentor.userId,p.mentor.id);
});

test('the portal offers the transfer to the right people',()=>{
 const src=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(src,/button\("Transfer trainer \/ mentor", "transferAssignment"\)/);assert.match(src,/button\('Transfer to another mentor','transferAssignment'/);
 const ctx={S:{user:{id:'u1',email:'a@x',role:'trainer'}}};vm.createContext(ctx);
 vm.runInContext('const isAdmin=()=>S.user.role==="admin";'+src.match(/const ownsTrainee=.*\n/)[0]+src.match(/function canTransfer\(t\)\{.*\}\n/)[0]+';globalThis.canTransfer=canTransfer;',ctx);
 assert.equal(ctx.canTransfer({ownerId:'u1',status:'Active'}),true,'own trainee');
 assert.equal(ctx.canTransfer({ownerId:'u2',status:'Active'}),false,'someone else’s trainee');
 assert.equal(ctx.canTransfer({ownerId:'u2',viewOnly:true,mentor:{userId:'u1'},status:'Active'}),true,'the mentor can pass on their mentor tasks');
 assert.equal(ctx.canTransfer({ownerId:'u1',status:'Completed'}),false);
 ctx.S.user.role='admin';assert.equal(ctx.canTransfer({ownerId:'u2',status:'Active'}),true,'HR can move any trainee');
});
