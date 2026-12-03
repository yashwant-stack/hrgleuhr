import test from 'node:test';import assert from 'node:assert/strict';import pg from 'pg';import {randomUUID} from 'node:crypto';
import {cloudWorkPending} from '../cloud-store.js';

// Needs a real database (DATABASE_URL_UNPOOLED); uses its own temporary row and removes it.
test('the scheduled job\'s idle check reports work exactly when there is some',{skip:!process.env.DATABASE_URL_UNPOOLED},async()=>{
 const key='verification-idle-'+randomUUID(),db=new pg.Client({connectionString:process.env.DATABASE_URL_UNPOOLED});await db.connect();
 const ago=hours=>new Date(Date.now()-hours*3600000).toISOString();
 const check=async state=>{await db.query('INSERT INTO gleuhr_state(id,data) VALUES ($1,$2) ON CONFLICT (id) DO UPDATE SET data=EXCLUDED.data',[key,JSON.stringify(state)]);return cloudWorkPending({key});};
 try{
  assert.equal(await check({}),false,'a record without these lists');
  assert.equal(await check({emailJobs:[],tickets:[],outbox:[]}),false);
  assert.equal(await check({emailJobs:[{id:'a',status:'Sent'},{id:'b',status:'Cancelled'}]}),false);
  assert.equal(await check({emailJobs:[{id:'a',status:'Sent'},{id:'b',status:'Queued'}]}),true,'an email waiting to be sent');
  assert.equal(await check({emailJobs:[{id:'b',status:'Sending'}]}),true,'an email mid-send may need recovery');
  assert.equal(await check({tickets:[{id:'t',status:'Open',createdAt:ago(1)}]}),false,'a ticket younger than two hours');
  assert.equal(await check({tickets:[{id:'t',status:'Open',createdAt:ago(3)}]}),true,'an overdue ticket with no escalation yet');
  assert.equal(await check({tickets:[{id:'t',status:'In progress',createdAt:ago(3)}],outbox:[{id:'ticket-escalation-t',status:'Sent'}]}),false,'already escalated');
  assert.equal(await check({tickets:[{id:'t',status:'Open',createdAt:ago(3)}],outbox:[{id:'ticket-escalation-t',status:'Failed'}]}),true,'a failed escalation is retried');
  assert.equal(await check({tickets:[{id:'t',status:'Open',createdAt:ago(3)}],outbox:[{id:'ticket-escalation-other',status:'Sent'}]}),true);
  assert.equal(await check({tickets:[{id:'t',status:'Closed',createdAt:ago(30)}]}),false,'closed tickets');
  assert.equal(await check({tickets:[{id:'t',status:'Open',createdAt:'not a date'},{id:'u',status:'Open'}]}),false,'tickets without a usable date are skipped, as in the job');
  await assert.rejects(cloudWorkPending({key:'missing-'+randomUUID()}),/not been initialized/);
 }finally{await db.query('DELETE FROM gleuhr_state WHERE id=$1',[key]);await db.end();}
});
