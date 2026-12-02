import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {createApp} from '../server.js';
import {syncTrainee} from '../training-workflow.js';
import {activeTraining,phaseQuestions} from '../phase-training.js';

const induction=["Company introduction & history","Vision, mission & core values","Clinics network & skincare product line overview","Introduction to Gleuhr, Geographical distribution, USP's of the brand","Can articulate the GLEUHR difference — inside-out approach vs laser-only clinics","Gleuhr's Holistic approach"];
const inductionQuestions=['In your own words, explain the vision, mission and core values of Gleuhr and give one example of how you will apply them in your role.','Describe Gleuhr: its clinics network and its skincare product line.'];
const firstPhase={Counsellor:'Sales Training','Branch Manager':'Operations Training','Regional Head':'Operations Training'};

async function portal(ctx){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'reskilling-')),app=createApp({dataDir:dir,scheduler:false,mailer:{configured:false,send:async()=>({})}});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));ctx.after(async()=>{await new Promise(r=>app.server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+app.server.address().port;let cookie;
 const call=async(route,body)=>{const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const data=await r.json();assert.equal(r.status,200,JSON.stringify(data).slice(0,300));return data;};
 await call('/api/setup',{name:'HR',email:'hr@example.test',password:'test-password-long'});
 const create=async(name,designation,purpose)=>{const c=await call('/api/action',{action:'createTrainee',payload:{name,designation,purpose,trainingPhase:firstPhase[designation],email:name.toLowerCase().replace(/\W/g,'')+'@example.test',branch:'Demo',department:'Training',ownerId:app.store.data.users[0].id,flowEnabled:true}});return app.store.data.trainees.find(t=>t.id===c.id);};
 const state=()=>call('/api/action',{action:'state',payload:{}});
 return {app,create,state,db:app.store.data};
}

for(const designation of Object.keys(firstPhase))test(designation+': reskilling training leaves out company and brand induction',async ctx=>{
 const p=await portal(ctx),t=await p.create('Reskill '+designation,designation,'Reskilling');
 assert.equal(t.stage,firstPhase[designation]);
 assert.deepEqual(t.checklist.filter(r=>induction.includes(r.topic)).map(r=>r.topic),[]);
 assert.deepEqual(t.assessments.filter(r=>inductionQuestions.includes(r.question)).map(r=>r.question),[]);
 const shown=(await p.state()).trainees.find(x=>x.id===t.id).activeTraining;
 assert.deepEqual(shown.checklist.filter(r=>induction.includes(r.topic)),[]);
 assert.deepEqual(shown.assessments.filter(r=>inductionQuestions.includes(r.question)),[]);
 assert.ok(shown.checklist.filter(r=>r.type!=='Practical').length>3,'department theory topics must remain');
 assert.ok(!phaseQuestions(t,p.db,{questions:[],modules:[]}).some(q=>inductionQuestions.some(x=>q.question.includes(x))));
});

test('new joiners and revaluation keep the company and brand introduction',async ctx=>{
 const p=await portal(ctx);
 for(const purpose of ['New Joiner','Revaluation']){
  const t=await p.create(purpose+' counsellor','Counsellor',purpose);
  if(purpose==='New Joiner'){assert.equal(t.stage,'Induction');t.stage='Sales Training';syncTrainee(t,p.db);}
  const topics=activeTraining(t,p.db).checklist.map(r=>r.topic);
  for(const topic of induction.slice(0,5))assert.ok(topics.includes(topic),purpose+' is missing: '+topic);
 }
});

test('existing reskilling trainees lose unsaved induction rows; saved work is kept',async ctx=>{
 const p=await portal(ctx),t=await p.create('Earlier trainee','Counsellor','New Joiner');
 t.stage='Sales Training';syncTrainee(t,p.db);
 const rows=t.checklist.filter(r=>induction.includes(r.topic)),before=t.checklist.length;assert.ok(rows.length>=5);
 rows[0].covered=true;rows[0].coveredAt='2026-12-01T00:00:00Z';
 const question=t.assessments.find(r=>inductionQuestions.includes(r.question));assert.ok(question);
 t.purpose='Reskilling';syncTrainee(t,p.db);
 assert.deepEqual(t.checklist.filter(r=>induction.includes(r.topic)).map(r=>r.id),[rows[0].id]);
 assert.equal(t.checklist.length,before-rows.length+1);
 assert.ok(!t.assessments.some(r=>inductionQuestions.includes(r.question)));
 assert.deepEqual(activeTraining(t,p.db).checklist.filter(r=>induction.includes(r.topic)),[]);
 // Changing the purpose back restores the topics.
 t.purpose='New Joiner';syncTrainee(t,p.db);
 assert.equal(t.checklist.filter(r=>induction.includes(r.topic)).length,rows.length);
});
