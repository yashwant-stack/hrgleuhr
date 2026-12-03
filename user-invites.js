import {createHash,randomBytes} from 'node:crypto';
import {id,now,passwordHash} from './store.js';
import {trainingEmail} from './training-email.js';

const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const sha=value=>createHash('sha256').update(value).digest('hex');
const LINK_DAYS=7;
export const validEmail=value=>/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(value);
// "mehak.sharma@…" → "Mehak Sharma". Only a starting point: each person confirms their own name.
export const nameFromEmail=email=>String(email).split('@')[0].split(/[._-]+/)[0].replace(/^\p{L}/u,c=>c.toLocaleUpperCase())||'New user';

// A personal, single-use link with which someone chooses their own password.
// Nobody else ever sees or types that password, and only a hash of the link is stored.
export function issuePasswordLink(user,origin){
 const token=randomBytes(32).toString('hex');
 user.passwordLink={hash:sha(token),at:now(),expiresAt:Date.now()+LINK_DAYS*864e5};
 return `${origin}/set-password.html#${token}`;
}
const linkOwner=(db,token)=>{
 if(!/^[a-f0-9]{64}$/.test(token||''))fail('This link is not valid.',404);
 const user=db.users.find(u=>u.passwordLink?.hash===sha(token));
 if(!user||user.passwordLink.expiresAt<Date.now()||!user.active)fail('This link has expired or was already used. Ask HR to send a new one.',410);
 return user;
};
export function passwordLinkAction(db,p){
 const user=linkOwner(db,p.token);
 if(!p.submit)return {name:user.name,email:user.email,role:user.role,newAccount:!user.password};
 const name=String(p.name||'').trim().slice(0,200),password=String(p.password||'');
 if(!name)fail('Enter your full name');
 if(password.length<10)fail('Use at least 10 characters for the password');
 if(password.length>200)fail('Use at most 200 characters for the password');
 const created=!user.password;
 user.name=name;user.password=passwordHash(password);delete user.passwordLink;
 (db.audit??=[]).push({id:id(),at:now(),actor:user.email,action:created?'Account activated':'Password changed by link',traineeId:null,detail:user.email});
 return {done:true,email:user.email,userId:user.id};
}
export function passwordLinkEmail({user,url,invited}){
 const role=user.role==='admin'?'HR / Admin':'Trainer',subject=invited?'Your Gleuhr HR Portal account':'Set your Gleuhr HR Portal password';
 const details=(invited?`An account has been created for you on the Gleuhr HR Portal.\n\nSign-in email: ${user.email}\nAccess: ${role}`:`A new password was requested for your Gleuhr HR Portal account.\n\nSign-in email: ${user.email}`)+`\n\nChoose your own password with the button above. This personal link works once and expires in ${LINK_DAYS} days. Do not forward it.`;
 return {subject,body:`Dear ${user.name},\n\n${invited?'Set your password':'Choose a new password'}:\n${url}\n\n${details}`,html:trainingEmail({title:subject,body:details,url,action:invited?'Set your password':'Choose a new password',recipientName:user.name})};
}

// PORTAL_USERS (hosting setting, never in source control): "trainer:a@x.com, admin:b@x.com".
// Listing an address under both roles gives it the higher one.
export function parsePortalUsers(value){
 const roles=new Map();
 for(const entry of String(value||'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean)){
  const [kind,address]=entry.split(':').map(x=>x.trim().toLowerCase()),role=({trainer:'trainer',admin:'admin',hr:'admin'})[kind];
  if(!role||!validEmail(address||''))continue;
  if(roles.get(address)!=='admin')roles.set(address,role);
 }
 return [...roles].map(([email,role])=>({email,role}));
}
// Creates the listed accounts once per list. Existing accounts keep their password and name;
// a listed trainer who should be HR is raised to HR, and nobody is ever lowered or removed.
export function provisionPortalUsers(db,value,origin){
 const list=parsePortalUsers(value),stamp=sha(JSON.stringify(list));
 if(!list.length||db.provisionedPortalUsers===stamp)return null;
 const invites=[];let raised=0;
 for(const {email,role} of list){
  let user=db.users.find(u=>u.email===email);
  if(user){if(role==='admin'&&user.role!=='admin'&&user.active){user.role='admin';delete user.access;raised++;(db.audit??=[]).push({id:id(),at:now(),actor:'Portal setup',action:'User raised to HR/admin',traineeId:null,detail:email});}continue;}
  user={id:id(),name:nameFromEmail(email),email,role,branch:'',active:true};
  db.users.push(user);
  (db.audit??=[]).push({id:id(),at:now(),actor:'Portal setup',action:'User added',traineeId:null,detail:email+' · '+role});
  invites.push({user,url:issuePasswordLink(user,origin),invited:true});
 }
 db.provisionedPortalUsers=stamp;
 return {invites,raised};
}
