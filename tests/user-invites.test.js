import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {createApp} from '../server.js';
import {openStore} from '../store.js';
import {parsePortalUsers,provisionPortalUsers} from '../user-invites.js';

async function portal(ctx,{hosted=false}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'user-invites-')),sent=[];
 const store=openStore(dir),app=createApp({store,scheduler:false,hosted,mailer:{configured:true,send:async m=>{sent.push(m);return {messageId:'mock-'+sent.length};}}});
 await new Promise(r=>app.server.listen(0,'127.0.0.1',r));ctx.after(async()=>{await new Promise(r=>app.server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+app.server.address().port;
 const session=()=>{let cookie;const call=async(route,body)=>{const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return {status:r.status,data:await r.json()};};return {call,act:(action,payload={})=>call('/api/action',{action,payload,includeState:true})};};
 const hr=session();await hr.call('/api/setup',{name:'HR',email:'hr@example.test',password:'test-password-long'});
 const link=mail=>mail.body.match(/set-password\.html#([a-f0-9]{64})/)[1];
 return {store,db:store.data,sent,hr,session,link,base};
}

test('a user added without a password is emailed a personal link and chooses their own password',async ctx=>{
 const p=await portal(ctx);
 let r=await p.hr.act('createUser',{name:'New Trainer',email:'trainer@example.test',role:'trainer'});assert.equal(r.status,200,JSON.stringify(r.data));
 assert.equal(p.sent.length,1);const mail=p.sent[0];assert.equal(mail.to,'trainer@example.test');assert.equal(mail.subject,'Your Gleuhr HR Portal account');assert.match(mail.body,/Access: Trainer/);assert.match(mail.html,/Set your password/);
 const token=p.link(mail),listed=r.data.state.users.find(u=>u.email==='trainer@example.test');
 assert.equal(listed.passwordSet,false);assert.ok(listed.linkSentAt);
 // Neither the link nor anything derived from it is visible to portal users.
 const visible=JSON.stringify(r.data);assert.ok(!visible.includes(token));assert.ok(!visible.includes('passwordLink'));assert.ok(!JSON.stringify(p.db.outbox).includes(token));assert.ok(!JSON.stringify(p.db.users).includes(token));
 const visitor=p.session();
 assert.equal((await visitor.call('/api/login',{email:'trainer@example.test',password:''})).status,401);
 r=await visitor.call('/api/password-link',{token});assert.equal(r.status,200);assert.deepEqual(r.data,{name:'New Trainer',email:'trainer@example.test',role:'trainer',newAccount:true});
 assert.equal((await visitor.call('/api/password-link',{token,submit:true,name:'New Trainer',password:'short'})).status,400);
 r=await visitor.call('/api/password-link',{token,submit:true,name:'Priya Trainer',password:'my-own-password-1'});assert.equal(r.status,200);assert.deepEqual(r.data,{done:true,email:'trainer@example.test'});
 assert.equal((await visitor.call('/api/password-link',{token})).status,410,'the link works once');
 r=await visitor.call('/api/login',{email:'trainer@example.test',password:'my-own-password-1'});assert.equal(r.status,200);assert.equal(r.data.name,'Priya Trainer');assert.equal(r.data.role,'trainer');
 assert.equal((await p.hr.act('createUser',{name:'X',email:'x@example.test',role:'trainer',password:'short'})).status,400);
 assert.equal((await p.hr.act('createUser',{name:'With Password',email:'direct@example.test',role:'admin',password:'chosen-by-admin-1'})).status,200);assert.equal(p.sent.length,1);
});

test('a password link for an existing user replaces the password and signs out old sessions',async ctx=>{
 const p=await portal(ctx);
 await p.hr.act('createUser',{name:'Trainer',email:'trainer@example.test',role:'trainer',password:'first-password-1'});
 const trainer=p.session();assert.equal((await trainer.call('/api/login',{email:'trainer@example.test',password:'first-password-1'})).status,200);
 const user=p.db.users.find(u=>u.email==='trainer@example.test');
 assert.equal((await trainer.act('sendPasswordLink',{id:user.id})).status,403);
 let r=await p.hr.act('sendPasswordLink',{id:user.id});assert.equal(r.status,200,JSON.stringify(r.data));
 assert.equal(p.sent.at(-1).subject,'Set your Gleuhr HR Portal password');
 assert.equal((await p.hr.act('sendPasswordLink',{id:user.id})).status,409,'no repeat sending within a minute');
 assert.equal((await trainer.act('state')).status,200,'the old password keeps working until a new one is chosen');
 r=await p.session().call('/api/password-link',{token:p.link(p.sent.at(-1)),submit:true,name:'Trainer',password:'second-password-2'});assert.equal(r.status,200);
 assert.equal((await trainer.act('state')).status,401);
 assert.equal((await p.session().call('/api/login',{email:'trainer@example.test',password:'first-password-1'})).status,401);
 assert.equal((await p.session().call('/api/login',{email:'trainer@example.test',password:'second-password-2'})).status,200);
});

test('the account list setting is read safely',()=>{
 assert.deepEqual(parsePortalUsers('trainer:a@example.test, trainer:B@Example.test ; hr:b@example.test\nadmin:c@example.test, trainer:c@example.test, owner:d@example.test, trainer:not-an-email, '),
  [{email:'a@example.test',role:'trainer'},{email:'b@example.test',role:'admin'},{email:'c@example.test',role:'admin'}]);
 assert.deepEqual(parsePortalUsers(undefined),[]);
});

test('listed accounts are created once; existing accounts are only ever raised, never changed otherwise',()=>{
 const db={users:[{id:'1',name:'Existing Trainer',email:'b@example.test',role:'trainer',active:true,password:'salt:hash',access:['trainees']},{id:'2',name:'Existing Admin',email:'d@example.test',role:'admin',active:true,password:'salt:hash'}],audit:[]};
 const list='trainer:a@example.test, admin:b@example.test, trainer:d@example.test';
 const first=provisionPortalUsers(db,list,'https://portal.example');
 assert.deepEqual(first.invites.map(i=>i.user.email),['a@example.test']);assert.equal(first.raised,1);assert.match(first.invites[0].url,/^https:\/\/portal\.example\/set-password\.html#[a-f0-9]{64}$/);
 assert.deepEqual(db.users.map(u=>[u.email,u.role,!!u.password]),[['b@example.test','admin',true],['d@example.test','admin',true],['a@example.test','trainer',false]]);
 assert.equal(db.users[0].name,'Existing Trainer');assert.equal(db.users[2].name,'A');
 // Later choices by the System Admin are not undone by the same list.
 db.users[0].role='trainer';assert.equal(provisionPortalUsers(db,list,'https://portal.example'),null);assert.equal(db.users[0].role,'trainer');
 const second=provisionPortalUsers(db,list+', trainer:e@example.test','https://portal.example');assert.deepEqual(second.invites.map(i=>i.user.email),['e@example.test']);
});

test('the hosted portal sets up the listed accounts on its next request and invites each person',async ctx=>{
 process.env.PORTAL_USERS='trainer:one@example.test, trainer:two@example.test, admin:lead@example.test, trainer:lead@example.test';ctx.after(()=>{delete process.env.PORTAL_USERS;});
 const p=await portal(ctx,{hosted:true});
 assert.equal(p.sent.length,0);assert.equal((await p.hr.act('state')).status,200);
 assert.deepEqual(p.sent.map(m=>m.to).sort(),['lead@example.test','one@example.test','two@example.test']);
 assert.deepEqual(p.db.users.map(u=>u.email+':'+u.role),['hr@example.test:admin','one@example.test:trainer','two@example.test:trainer','lead@example.test:admin']);
 await p.hr.act('state');await p.hr.act('state');assert.equal(p.sent.length,3,'invitations are sent once');
 const lead=p.sent.find(m=>m.to==='lead@example.test');assert.match(lead.body,/Access: HR \/ Admin/);
 const visitor=p.session();let r=await visitor.call('/api/password-link',{token:p.link(lead),submit:true,name:'Team Lead',password:'lead-password-12'});assert.equal(r.status,200,JSON.stringify(r.data));
 r=await visitor.call('/api/login',{email:'lead@example.test',password:'lead-password-12'});assert.equal(r.status,200);assert.equal(r.data.role,'admin');
});
