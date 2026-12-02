import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {createApp} from '../server.js';
import {openStore} from '../store.js';
import {queuedMailer,drainMailQueue} from '../mail-queue.js';

// Takes a trainee through final feedback and the final onboarding email, to Asset Allotment.
async function atAssetAllotment(ctx,{queued=false}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'onboarding-complete-')),sent=[],smtp={configured:true,send:async m=>{sent.push(m);return {messageId:'mock-'+sent.length};}};
 const store=openStore(dir),app=createApp({store,scheduler:false,mailer:queued?queuedMailer(store,smtp):smtp});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));ctx.after(async()=>{await new Promise(r=>app.server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+app.server.address().port;let cookie;
 const drain=()=>drainMailQueue({withStore:fn=>fn(store),mailer:smtp});
 const call=async(route,body)=>{const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const out={status:r.status,data:await r.json()};if(queued)await drain();return out;};
 await call('/api/setup',{name:'HR',email:'hr@example.test',password:'test-password-long'});
 const owner=store.data.users[0],created=(await call('/api/action',{action:'createTrainee',payload:{name:'Demo Learner',designation:'Counsellor',email:'learner@example.test',branch:'Demo',department:'Training',ownerId:owner.id}})).data;
 const get=()=>store.data.trainees.find(t=>t.id===created.id);get().stage='Final Feedback';get().flowEnabled=true;
 const act=async(action,p={})=>{const r=await call('/api/action',{action,payload:{traineeId:created.id,version:get().version,...p},includeState:true});return r;};
 const ok=async(action,p)=>{const r=await act(action,p);assert.equal(r.status,200,action+': '+JSON.stringify(r.data).slice(0,300));return r;};
 await ok('finalFeedback',{rating:'Good',completion:'Complete',strengths:'Communication',improve:'None',comments:'Ready',decision:'continue',ownerId:owner.id});
 await ok('communicationSave',{kind:'final',to:get().email,cc:'',phone:'',subject:'Onboarding confirmed',body:'Dear Demo Learner, your training is confirmed. Asset allotment is next.',attachments:[]});
 await ok('communicationApprove',{kind:'final',reviewed:true,revision:get().communications.final.revision});
 await ok('communicationSend',{kind:'final'});
 assert.equal(get().stage,'Asset Allotment');
 const acknowledge=async subject=>{const mail=sent.find(m=>m.subject===subject);assert.ok(mail,'missing email: '+subject);const r=await call('/api/ack',{token:mail.body.match(/#([a-f0-9]{64})/)[1],submit:true,confirm:true,name:'Demo Learner'});assert.equal(r.status,200,JSON.stringify(r.data));};
 const certificates=()=>sent.filter(m=>m.subject==='Training completion certificate — Demo Learner');
 return {store,sent,get,act,ok,acknowledge,certificates,base};
}

test('onboarding completes by itself when the trainee acknowledges the last asset, and the certificate is emailed once',async ctx=>{
 const p=await atAssetAllotment(ctx);
 await p.ok('lifecycleAssets',{assets:[{type:'Official laptop',details:'DEMO-001',date:'2026-12-02'},{type:'Official mobile',details:'DEMO-002',date:'2026-12-02'}]});
 await p.acknowledge('Asset receipt: Official laptop');
 assert.equal(p.get().status,'Active');assert.equal(p.get().assetAllotmentCompletedAt,undefined);assert.equal(p.certificates().length,0);
 await p.acknowledge('Asset receipt: Official mobile');
 assert.equal(p.get().status,'Completed');assert.ok(p.get().closedAt);assert.ok(p.get().assetAllotmentCompletedAt);
 const [mail]=p.certificates();assert.equal(p.certificates().length,1);assert.equal(mail.to,'learner@example.test');
 assert.equal(mail.attachments[0].filename,'Training-completion-certificate.pdf');assert.equal(mail.attachments[0].content.subarray(0,4).toString(),'%PDF');
 let r=await p.ok('state');const view=r.data.state.trainees[0];
 assert.equal(view.journey.Finish.complete,true);assert.equal(view.lifecycle.notifications.find(n=>n.kind==='certificate:completion').status,'Sent');
 // The old manual button stays harmless and does not send a second certificate.
 await p.ok('completeAssetAllotment');assert.equal(p.certificates().length,1);
 r=await p.ok('completionCertificate');assert.equal(Buffer.from(r.data.base64,'base64').subarray(0,4).toString(),'%PDF');
 await p.ok('sendCompletionCertificate');assert.equal(p.certificates().length,2);
});

test('recording that no assets apply completes onboarding immediately',async ctx=>{
 const p=await atAssetAllotment(ctx);
 await p.ok('lifecycleAssets',{assets:[],reason:'Works on clinic equipment'});
 assert.equal(p.get().status,'Completed');assert.equal(p.certificates().length,1);
});

test('the certificate cannot be sent or downloaded before onboarding is complete',async ctx=>{
 const p=await atAssetAllotment(ctx);
 assert.equal((await p.act('sendCompletionCertificate')).status,409);assert.equal((await p.act('completionCertificate')).status,404);
 assert.equal(p.certificates().length,0);assert.equal(p.get().status,'Active');
});

test('hosted email queue delivers the completion certificate with its PDF',async ctx=>{
 const p=await atAssetAllotment(ctx,{queued:true});
 await p.ok('lifecycleAssets',{assets:[{type:'Official laptop',details:'DEMO-001',date:'2026-12-02'}]});
 await p.acknowledge('Asset receipt: Official laptop');
 assert.equal(p.get().status,'Completed');
 const [mail]=p.certificates();assert.ok(mail,'certificate email was not delivered by the queue');
 assert.equal(Buffer.from(mail.attachments[0].content).subarray(0,4).toString(),'%PDF');
 assert.equal(p.store.data.lifecycleNotifications.find(n=>n.kind==='certificate:completion').status,'Sent');
});

test('a record that was already fully acknowledged completes when the portal is next opened',async ctx=>{
 const p=await atAssetAllotment(ctx);
 // State left behind by the earlier version: every requirement met, but never completed.
 p.store.transaction(()=>{const l=p.get().lifecycle;l.assets=[{id:'a1',type:'Official laptop',details:'DEMO-001',date:'2026-12-02'}];l.assetsReviewed={at:'2026-12-02T00:00:00Z',by:'hr@example.test',reason:''};l.acknowledgements.push({id:'k1',kind:'asset',ref:'a1',at:'2026-12-02T01:00:00Z',by:'learner@example.test'});});
 assert.equal(p.get().status,'Active');
 const r=await p.ok('state');
 assert.equal(p.get().status,'Completed');assert.equal(r.data.trainees[0].journey.Finish.complete,true);assert.equal(p.certificates().length,1);
 await p.ok('state');assert.equal(p.certificates().length,1);
});

test('resending an asset receipt email replaces the earlier link',async ctx=>{
 const p=await atAssetAllotment(ctx);
 await p.ok('lifecycleAssets',{assets:[{type:'Official laptop',details:'DEMO-001',date:'2026-12-02'}]});
 const asset=p.get().lifecycle.assets[0],emails=()=>p.sent.filter(m=>m.subject==='Asset receipt: Official laptop'),token=m=>m.body.match(/#([a-f0-9]{64})/)[1];
 assert.equal(emails().length,1);
 await p.ok('resendAssetReceipt',{assetId:asset.id});
 assert.equal(emails().length,2);assert.equal(emails()[1].to,'learner@example.test');assert.notEqual(token(emails()[0]),token(emails()[1]));
 const ack=t=>fetch(p.base+'/api/ack',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:t,submit:true,confirm:true,name:'Demo Learner'})});
 assert.equal((await ack(token(emails()[0]))).status,410);assert.equal(p.get().status,'Active');
 assert.equal((await ack(token(emails()[1]))).status,200);assert.equal(p.get().status,'Completed');assert.equal(p.certificates().length,1);
 assert.equal((await p.act('resendAssetReceipt',{assetId:asset.id})).status,409);
});
