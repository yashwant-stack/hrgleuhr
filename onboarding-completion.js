import {id,now} from './store.js';
import {switchTrainingPhase} from './phase-training.js';
import {closeTraining,syncTrainee,summary} from './training-workflow.js';
import {managementCc} from './management-mail.js';

export const finalEmailSent=t=>!!(t.finalEmailSentAt||t.communications?.final?.sentAt||t.lifecycle?.finalEmailSentAt);
export const assetsReady=t=>!!t.lifecycle?.assetsReviewed&&(t.lifecycle.assets||[]).every(a=>t.lifecycle.acknowledgements?.some(r=>r.kind==='asset'&&r.ref===a.id));
export function finalEmailDelivered(db,t,at){
 for(const key of ['handovers','checklist','scores','assessments'])t[key]??=[];
 t.finalEmailSentAt=at;t.lifecycle??={};t.lifecycle.finalEmailSentAt=at;
 if(t.stage!=='Asset Allotment')switchTrainingPhase(t,'Asset Allotment');
 t.status='Active';t.closedAt=null;syncTrainee(t,db);
}
export function completeAssetAllotment(db,u,t,p){
 if(u.role!=='admin'&&u.id!==t.ownerId)throw Object.assign(Error('Only HR or the assigned owner can complete asset allotment.'),{status:403});
 if(t.version!==p.version)throw Object.assign(Error('Record changed. Refresh before completing asset allotment.'),{status:409});
 if(t.stage!=='Asset Allotment'||!finalEmailSent(t))throw Object.assign(Error('Send the approved final onboarding email before completing asset allotment.'),{status:409});
 if(!assetsReady(t))throw Object.assign(Error('Record assets (or a reason none apply) and wait for trainee receipt acknowledgements.'),{status:409});
 finishOnboarding(db,t,u);
 return {ok:true};
}
export const COMPLETION_CERTIFICATE='certificate:completion';
export const onboardingReady=t=>t.stage==='Asset Allotment'&&!t.assetAllotmentCompletedAt&&finalEmailSent(t)&&assetsReady(t);
// Closes training, issues the completion certificate and queues its email. Safe to call twice.
function finishOnboarding(db,t,u){
 if(t.assetAllotmentCompletedAt)return false;
 const at=now();
 t.assetAllotmentCompletedAt=at;t.lifecycle.completedAt=at;closeTraining(t);t.version++;
 (db.audit??=[]).push({id:id(),at,actor:u?.email||'Portal',action:'Asset allotment completed',traineeId:t.id,detail:'Final onboarding email and asset receipt requirements completed.'});
 queueCompletionCertificate(db,t,u);
 return true;
}
// The last requirement can be met by the trainee (asset receipt) or by HR (recording assets),
// so onboarding completes as soon as nothing is pending, without another click.
export function completeOnboardingWhenReady(db,t,u){
 return !!t&&onboardingReady(t)&&finishOnboarding(db,t,u);
}
export function completionCertificate(t){
 const c=t.completionCertificate;
 return c&&{...c,completion:true,phase:'Training & onboarding',nextTraining:'Onboarding completed'};
}
export function queueCompletionCertificate(db,t,u,{resend=false}={}){
 if(!t.assetAllotmentCompletedAt)throw Object.assign(Error('Complete asset allotment before sending the completion certificate.'),{status:409});
 const score=summary(t).overallScore;
 t.completionCertificate??={id:id(),at:t.assetAllotmentCompletedAt,by:u?.name||'Gleuhr HR',score:Number.isFinite(score)?score:null};
 if(!t.email)return null;
 db.lifecycleNotifications??=[];
 const mine=db.lifecycleNotifications.filter(n=>n.traineeId===t.id&&n.kind===COMPLETION_CERTIFICATE),last=mine.at(-1);
 if(last&&(!resend||['Pending','Queued','Sending'].includes(last.status)))return last;
 const c=t.completionCertificate,n={id:id(),traineeId:t.id,key:'completion-certificate:'+c.id+':'+(mine.length+1),kind:COMPLETION_CERTIFICATE,to:t.email,cc:managementCc(db.lifecycleSettings,COMPLETION_CERTIFICATE,t.email),title:'Training completion certificate — '+t.name,
  body:'Dear '+t.name+',\n\nCongratulations on completing your training and onboarding at Gleuhr.\n\nYour completion certificate is attached to this email as a PDF.\n\nDesignation: '+t.designation+'\nCompleted on: '+c.at.slice(0,10)+'\nCertificate ID: '+c.id+'\n\nWe wish you every success in your role.\n\nGleuhr HR',at:now(),status:'Pending',readBy:[]};
 db.lifecycleNotifications.push(n);
 (db.audit??=[]).push({id:id(),at:now(),actor:u?.email||'Portal',action:'Completion certificate email queued',traineeId:t.id,detail:t.email});
 return n;
}
