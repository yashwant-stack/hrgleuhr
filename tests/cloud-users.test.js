import test from 'node:test';import assert from 'node:assert/strict';import pg from 'pg';import {randomUUID} from 'node:crypto';import {Readable} from 'node:stream';
import {withCloudStore} from '../cloud-store.js';import {createApp} from '../server.js';import {queuedMailer,drainMailQueue} from '../mail-queue.js';

// Needs a real database (DATABASE_URL_UNPOOLED); uses its own temporary row and removes it.
test('hosted portal: listed accounts are created once, invited through the email queue, and can set a password',{skip:!process.env.DATABASE_URL_UNPOOLED},async ctx=>{
 const key='verification-users-'+randomUUID(),db=new pg.Client({connectionString:process.env.DATABASE_URL_UNPOOLED});await db.connect();
 process.env.PORTAL_USERS='trainer:one@example.test, admin:lead@example.test, trainer:lead@example.test';ctx.after(()=>{delete process.env.PORTAL_USERS;});
 const run=fn=>withCloudStore(fn,{key}),sent=[],smtp={configured:true,send:async m=>{sent.push(m);return {messageId:'mock-only'};}};let cookie='';
 // One request the way api/index.js serves it: a fresh app per request, saved before the answer, queue drained after.
 const call=async(url,data)=>{const out=await run(async(store,runtime)=>{const app=createApp({store,runtime,scheduler:false,hosted:true,mailer:queuedMailer(store,smtp)});const req=Readable.from(data?[JSON.stringify(data)]:[]);req.method=data?'POST':'GET';req.url=url;req.headers={host:'test.example',origin:'https://test.example','content-type':'application/json',cookie};req.socket={remoteAddress:'127.0.0.1'};const res={headers:{},setHeader(k,v){this.headers[k]=v;},writeHead(status,h){this.status=status;Object.assign(this.headers,h);},end(body){this.body=JSON.parse(body);}};await app.handler(req,res);if(res.headers['Set-Cookie'])cookie=res.headers['Set-Cookie'].split(';')[0];return res;});await drainMailQueue({withStore:run,mailer:smtp});return out;};
 const state=()=>run(async store=>structuredClone(store.data));
 try{
  await db.query('INSERT INTO gleuhr_state(id,data) VALUES ($1,$2)',[key,JSON.stringify({schema:1,users:[],trainees:[],records:[],outbox:[],audit:[],customQuestions:[],resources:[],customDesignations:{}})]);
  let r=await call('/api/session');assert.equal(r.status,200);assert.equal(sent.length,0,'nothing happens before the portal has its first admin');
  r=await call('/api/setup',{name:'System Admin',email:'admin@example.test',password:'Temporary-test-password-2026'});assert.equal(r.status,200,JSON.stringify(r.body));
  r=await call('/api/session');assert.equal(r.status,200,JSON.stringify(r.body));
  assert.deepEqual(sent.map(m=>m.to).sort(),['lead@example.test','one@example.test']);
  let data=await state();
  assert.deepEqual(data.users.map(u=>u.email+':'+u.role+':'+(u.password?'password':'invited')),['admin@example.test:admin:password','one@example.test:trainer:invited','lead@example.test:admin:invited']);
  assert.deepEqual(data.outbox.filter(m=>m.kind==='user-link').map(m=>m.status),['Sent','Sent']);
  assert.ok(!JSON.stringify(data).includes(sent[0].body.match(/#([a-f0-9]{64})/)[1]),'the link itself is not kept in the database');
  r=await call('/api/session');r=await call('/api/action',{action:'state',payload:{}});assert.equal(r.status,200);assert.equal(sent.length,2,'invitations are sent once');
  const lead=sent.find(m=>m.to==='lead@example.test'),token=lead.body.match(/https:\/\/\S+\/set-password\.html#([a-f0-9]{64})/)[1];
  cookie='';r=await call('/api/password-link',{token,submit:true,name:'Team Lead',password:'lead-password-12'});assert.equal(r.status,200,JSON.stringify(r.body));
  r=await call('/api/login',{email:'lead@example.test',password:'lead-password-12'});assert.equal(r.status,200);assert.equal(r.body.role,'admin');assert.equal(r.body.name,'Team Lead');
  r=await call('/api/password-link',{token});assert.equal(r.status,410);
 }finally{await db.query('DELETE FROM gleuhr_state WHERE id=$1',[key]);await db.query("DELETE FROM gleuhr_material_files WHERE id LIKE 'upload-%'").catch(()=>{});await db.end();}
});
