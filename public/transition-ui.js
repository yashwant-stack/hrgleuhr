let transitionFields;
function finalFeedbackPanel(t){
 const f=t.finalFeedback||t.summary?.feedback||{};
 return `<section class="card final-feedback-card"><div class="flow-heading"><div><small>TRAINING REVIEW</small><h2>Final Feedback & Confirmation</h2><p>Review the learning journey, record feedback and choose who takes the next step.</p></div><span class="badge">${esc(t.name)}</span></div>
 <details class="notice"><summary>View training results and history</summary><pre class="prewrap">${esc(t.handoverSummary||'No training records yet.')}</pre></details>
 <div id="finalFeedbackStatus">${finalFeedbackStatus(t)}</div>
 <form id="finalFeedbackForm"><div class="final-feedback-grid"><div>${field('rating','Overall rating',f.rating||'','select',Object.keys(S.ratings),true)}</div><div>${field('completion','Training completion',f.completion||'','select',['Complete','Incomplete'],true)}</div><div>${field('strengths','Strengths',f.strengths||'','textarea',[],true)}</div><div>${field('improve','Training gaps / support needed',f.improve||'','textarea',[],true)}</div></div>
 ${field('comments','Final feedback',f.comments||'','textarea',[],true)}
 <div class="final-feedback-next"><h3>What happens next?</h3>${field('decision','Next action','save','select',[['save','Save feedback & email trainee'],['continue','Confirm & continue to final onboarding email'],['restart','Restart incomplete training']],true)}
 <div id="feedbackOwner" hidden>${field('ownerId','Person responsible for the next step','','select',S.users.filter(u=>u.active).map(u=>[u.id,u.name+' · '+(u.role==='admin'?'HR / Admin':'Trainer')]))}</div>
 <div id="feedbackRestart" hidden>${field('restartPhase','Department to restart','','select',['Induction','CRM & Tech Training','Sales Training','Operations Training','Assessment'])}<p class="notice">Assigned trainer and HR receive the restart notification. Previous attempts stay in training history.</p></div></div>
 <p id="finalFeedbackError" class="error" role="alert"></p><button class="primary" type="submit" id="saveFinalFeedback">Save feedback</button><p class="muted">Use “None” where no additional support is needed.</p></form></section>
 ${(t.feedbackRows||[]).some(r=>r.at)?`<details class="card"><summary>Previous feedback (${t.feedbackRows.filter(r=>r.at).length})</summary>${t.feedbackRows.filter(r=>r.at).slice().reverse().map(r=>`<article class="item"><div><h3>${esc(r.completion||r.recommendation)}</h3><small>${esc(r.by)} · ${dt(r.at)}</small><p class="prewrap">${esc(r.comments)}</p></div></article>`).join('')}</details>`:''}`;
}
// After "Save feedback & email trainee": trainee is emailed, HR is notified, then HR sends it to management.
function finalFeedbackStatus(t){
 const r=t.finalFeedback;if(!r?.id||r.decision!=='save')return '';
 const all=t.lifecycle?.notifications||[],line=(n,none)=>!n?none:n.status==='Sent'?'✓ Emailed to '+esc(n.to)+' · '+dt(n.sentAt):['Pending','Queued','Sending'].includes(n.status)&&!n.error?'Email to '+esc(n.to)+' is being sent…':'Not delivered'+(n.error?': '+esc(n.error):'')+'. Check Email delivery.';
 const read=(t.lifecycle?.acknowledgements||[]).find(a=>a.kind==='final-feedback'&&a.ref===r.id);
 const trainee=all.filter(n=>n.key?.startsWith('ack:')&&n.title==='Final feedback & confirmation — '+t.name&&n.at>=r.at).at(-1),hr=all.filter(n=>n.key==='final-feedback-hr:'+r.id).at(-1),mgmt=all.filter(n=>n.kind==='final-feedback-management'&&n.feedbackId===r.id).at(-1);
 const busy=mgmt&&['Pending','Queued','Sending'].includes(mgmt.status)&&!mgmt.error,recipients=S.lifecycleSettings?.managementEmails;
 const send=!isAdmin()?'':!recipients?'<p class="muted">Management email addresses are not set.</p>'+button('Email & HR settings','lifeSettings'):button(mgmt?.status==='Sent'?'Send to management again':'Send feedback to management','sendFeedbackToManagement',busy?'disabled':'',mgmt?.status==='Sent'?'':'primary');
 return `<article class="item"><div><h3>✓ Feedback saved · ${esc(r.by)} · ${dt(r.at)}</h3>
 <p><strong>1. Trainee</strong> — ${line(trainee,'Email queued.')}${read?' · ✓ Acknowledged '+dt(read.at):''}</p>
 <p><strong>2. HR</strong> — ${hr?line(hr):'Saved by HR; no separate notification needed.'}</p>
 <p><strong>3. Management</strong> — ${mgmt?line(mgmt):isAdmin()?'Not sent yet.'+(recipients?' Will go to '+esc(recipients)+'.':''):'HR sends this to management after review.'}</p>
 <div class="actions">${send}</div></div></article>`;
}
function bindFinalFeedback(){
 const form=$('finalFeedbackForm');if(!form)return;
 const update=()=>{const action=$('f-decision').value,transfer=action!=='save';$('feedbackOwner').hidden=!transfer;$('f-ownerId').required=transfer;$('feedbackRestart').hidden=action!=='restart';$('f-restartPhase').required=action==='restart';$('saveFinalFeedback').textContent=action==='restart'?'Restart training & notify trainer / HR':action==='continue'?'Confirm & continue':'Save feedback & email trainee';};
 $('f-decision').onchange=update;update();
 form.onsubmit=async e=>{
  e.preventDefault();if(!form.reportValidity())return;
  const p=Object.fromEntries(new FormData(form)),t=current(),button=$('saveFinalFeedback');
  button.disabled=true;button.textContent='Saving…';$('finalFeedbackError').textContent='';
  try{await mutate('finalFeedback',{...p,traineeId:t.id,version:t.version});selectedFlowStep=null;section='Training stages';render();toast(p.decision==='restart'?'Training restarted. Assigned trainer and HR have been notified in the portal; email delivery is being processed.':p.decision==='continue'?'Feedback confirmed. Review and send the final onboarding email.':'Feedback saved and emailed to the trainee. Status for HR and management is shown above the form.');}
  catch(error){if($('finalFeedbackError'))$('finalFeedbackError').textContent=error.message;}
  finally{if(button.isConnected){button.disabled=false;update();}}
 };
}
async function transitionSchema(){return transitionFields??=await fetch('/assessment-fields.json').then(r=>{if(!r.ok)throw Error('Unable to load assessment questions');return r.json();});}
async function showTraineeFeedback(traineeId){
 await refresh();
 const t=S.trainees.find(t=>t.id===traineeId);if(!t)throw Error('This trainee is no longer available in your workspace.');
 const schema=await transitionSchema(),rows=[...(t.handoverFeedback||[])].reverse();
 modal('Trainee feedback — '+t.name,`<p>Submitted training feedback, saved in the trainee profile. HR/admins receive the feedback notification.</p>${rows.map(r=>`<article class="card"><h2>${esc(r.moduleTitle||r.phase||'Training')}</h2><p><strong>${r.rating}/5 stars</strong> · ${dt(r.at)}${r.trainer?' · Trainer: '+esc(r.trainer):''}</p>${r.answers?schema.trainee.map(([key,label])=>`<h3>${esc(label)}</h3><p class="prewrap">${esc(r.answers[key]||'—')}</p>`).join(''):'<p>This earlier response contains a star rating only.</p>'}</article>`).join('')||'<p>No trainee feedback has been submitted yet.</p>'}`,async()=>{},'Close');
}
function transitionPanel(t){
 const rows=t.transitionAssessments||[],feedback=t.handoverFeedback||[];
 return `<details class="card transition-review" ${document.querySelector('.transition-review')?.open||['hrconnect','mgmtconnect'].includes(view)?'open':''}><summary><strong>Feedback & connect history</strong><span class="muted"> · ${rows.length} reviews · ${feedback.length} trainee responses</span></summary><p>Optional feedback, saved in this trainee’s profile. It does not block training.</p><label class="answer"><input type="checkbox" data-action="completionFeedback" ${t.completionFeedbackEnabled!==false?'checked':''}> Email trainee a feedback request after each completed module or department</label><div class="actions">${button('Trainer review','transitionReview','data-kind="trainer"')}</div>${[...rows].reverse().map(r=>`<article class="item"><div><span class="badge">${esc(r.kind==='trainer'?'Department trainer':r.kind==='hr'?'HR head connect':'Management connect')}</span><h3>${esc(trainingPhaseLabel(r.phase,t))}</h3><p>${esc(r.name||r.by)} · ${dt(r.at)}</p>${button('View answers','transitionView',`data-id="${r.id}"`)}${r.kind==='hr'&&isAdmin()?assessmentEmailButton(t,r):''}</div></article>`).join('')}${feedback.map(r=>`<article class="item"><div><h3>Trainee feedback · ${esc(r.moduleTitle||r.phase||'Department')}</h3><p>${esc(t.name)} · ${r.rating}/5 stars · ${dt(r.at)}</p>${r.answers?button('View trainee answers','transitionView',`data-id="${r.id}" data-kind="trainee"`):''}</div></article>`).join('')}</details>`;
}
// A review only adds a new record. If the trainee acknowledged an email or an email was
// delivered while this page was open, load the latest record and save once more.
async function mutateLatest(action,p){
 try{return await mutate(action,p);}
 catch(error){
  if(error.status!==409||!error.message.startsWith('Record changed'))throw error;
  const next=await api('state'),latest=next.trainees.find(t=>t.id===p.traineeId);
  if(!latest){await refresh(next);throw Error('This trainee is no longer available in your workspace.');}
  S=next;
  return mutate(action,{...p,version:latest.version});
 }
}
async function handleTransition(action,b){
 if(action==='viewTraineeFeedback'){await showTraineeFeedback(b.dataset.trainee||current().id);return true;}
 if(action==='completionFeedback'){await mutateLatest('completionFeedback',payload({enabled:b.checked}));return true;}
 if(action==='completeAssetAllotment'){await mutateLatest(action,payload({}));toast('Asset allotment complete. Onboarding finished. Completion certificate email queued.');return true;}
 if(action==='sendFeedbackToManagement'){await mutateLatest(action,payload({}));toast('Feedback is being sent to management. Check Email delivery.');return true;}
 if(action==='resendAssetReceipt'){await mutateLatest(action,payload({assetId:b.dataset.id}));toast('Receipt email sent again. The earlier link no longer works.');return true;}
 if(action==='sendCompletionCertificate'){await mutateLatest(action,payload({}));toast('Completion certificate email queued. Check Email delivery.');return true;}
 if(action==='downloadCompletionCertificate'){downloadData(await api('completionCertificate',{traineeId:current().id}));return true;}
 if(action==='emailTransitionAssessment'){await mutateLatest(action,payload({assessmentId:b.dataset.id}));toast('HR assessment email queued. Check Email delivery.');return true;}
 if(!['transitionReview','transitionView'].includes(action))return false;
 const t=current(),schema=await transitionSchema();
 if(action==='transitionView'){const r=(b.dataset.kind==='trainee'?t.handoverFeedback:t.transitionAssessments).find(r=>r.id===b.dataset.id),kind=b.dataset.kind==='trainee'?'trainee':r.kind;modal('Assessment record',`<p>${esc(t.name)} · ${esc(r.phase||'')} · ${dt(r.at)}</p>`+schema[kind].map(([key,label])=>`<h3>${esc(label)}</h3><p class="prewrap">${esc(r.answers[key])}</p>`).join(''),async()=>{},'Close');return true;}
 const kind=b.dataset.kind,prior=(t.transitionAssessments||[]).filter(r=>r.kind===kind&&r.phase===canonicalPhase(t.stage)).at(-1);
 modal(kind==='trainer'?'Department transition — trainer review':kind==='hr'?'HR head connect':'Management connect',`<p>${esc(t.name)} · ${esc(trainingPhaseLabel(t.stage,t))}</p><details class="notice"><summary>Review training history, scores & feedback</summary><pre class="prewrap" style="max-height:260px;overflow:auto">${esc(t.handoverSummary||'No records yet.')}</pre></details>`+schema[kind].map(([key,label,choices])=>field(key,label,prior?.answers[key]||'',choices?'select':'textarea',choices||[],true)).join('')+(kind==='hr'?'<p class="notice">This assessment will be emailed to '+esc(t.email||'the trainee')+' with a personal acknowledgement link.</p>':'')+'<p>All answers are required. Enter “None” if there are no gaps or additional support needs. Saving keeps the previous review in history.</p>',async p=>{await mutateLatest('saveTransitionAssessment',payload({kind,answers:p}));setTimeout(()=>toast(kind==='hr'?'Feedback sent. Email to trainee is on its way.':'Feedback saved.'),0);},kind==='hr'?'Save assessment & email trainee':'Save assessment');return true;
}

const connectLatest=(t,kind)=>(t.transitionAssessments||[]).filter(r=>r.kind===kind).at(-1);
const connectEmail=(t,r)=>(t.lifecycle?.notifications||[]).filter(n=>n.assessmentId===r.id).at(-1);
// Shows, on the connect page itself, that feedback was saved and whether the trainee's email went out.
function connectStatus(t,kind){
 const r=connectLatest(t,kind);if(!r)return '<p class="muted">No feedback given yet.</p>';
 const saved=`<span class="badge">✓ Feedback ${kind==='hr'?'sent':'saved'}</span> ${esc(r.name||r.by)} · ${dt(r.at)}`;
 if(kind!=='hr')return `<p>${saved}</p>`;
 const n=connectEmail(t,r),read=(t.lifecycle?.acknowledgements||[]).find(a=>a.kind==='hr-assessment'&&a.ref===r.id);
 const email=!n?'Email to trainee: not requested. Use “Email assessment to trainee” in the history below.':n.status==='Sent'?'✓ Emailed to '+esc(n.to)+' · '+dt(n.sentAt):['Pending','Queued','Sending'].includes(n.status)&&!n.error?'Email to '+esc(n.to)+' is being sent…':'Email to trainee not delivered'+(n.error?': '+esc(n.error):'')+'. Check Email delivery.';
 return `<p>${saved}</p><p class="muted">${email}${read?'<br>✓ Acknowledged by trainee · '+dt(read.at):n?.status==='Sent'?'<br>Waiting for trainee acknowledgement':''}</p>`;
}
function connectWorkspace(kind){
 if(!isAdmin())return empty('Administrator access required.');
 const t=current(),label=kind==='hr'?'HR head connect':'Management connect';
 return heading(label,'Optional feedback for any trainee. Separate from the training workflow.')+selectTrainee()+(t?`<div class="card"><h2>${esc(t.name)}</h2><p>${esc(t.designation)} · ${esc(trainingPurpose(t))} · ${esc(trainingPhaseLabel(t.stage,t))}</p>${connectStatus(t,kind)}${button(connectLatest(t,kind)?'Give new feedback':'Give feedback','transitionReview',`data-kind="${kind}"`,'primary')}</div>`+transitionPanel(t):empty('Select a trainee to give feedback.'));
}

function assessmentEmailButton(t,r){
 const n=(t.lifecycle.notifications||[]).filter(n=>n.assessmentId===r.id).at(-1),busy=n&&['Queued','Sending','Sent'].includes(n.status);
 return `<p class="muted">Trainee email: ${esc(n?.status||'Not requested')}</p>${button(busy?'Email '+n.status.toLowerCase():'Email assessment to trainee','emailTransitionAssessment',`data-id="${r.id}" ${busy?'disabled':''}`)}`;
}
function completionCertificatePanel(t){
 const n=(t.lifecycle?.notifications||[]).filter(n=>n.kind==='certificate:completion').at(-1),busy=n&&['Pending','Queued','Sending'].includes(n.status)&&!n.error;
 const status=!t.email?'Add the trainee email in Edit details, then send the certificate.':!n?'Not emailed yet.':n.status==='Sent'?'Emailed to '+esc(n.to)+' · '+dt(n.sentAt):busy?'Email is being sent to '+esc(n.to)+'…':'Email not delivered'+(n.error?': '+esc(n.error):'')+'. Check Email delivery, then send again.';
 return `<article class="item"><div><h3>✓ Onboarding completed · ${dt(t.assetAllotmentCompletedAt)}</h3><p>Completion certificate: ${status}</p><div class="actions">${button('Download certificate (PDF)','downloadCompletionCertificate')}${t.email?button(n?.status==='Sent'?'Email certificate again':'Email certificate to trainee','sendCompletionCertificate',busy?'disabled':'',n?.status==='Sent'?'':'primary'):''}</div></div></article>`;
}
function assetReceiptEmail(t,a){
 const n=(t.lifecycle?.notifications||[]).filter(n=>n.title==='Asset receipt: '+a.type&&n.key?.startsWith('ack:')).at(-1),busy=n&&['Pending','Queued','Sending'].includes(n.status)&&!n.error;
 const status=!n?'Receipt email not sent.':n.status==='Sent'?'Receipt email sent to '+esc(n.to)+' · '+dt(n.sentAt)+'. The trainee must open it and confirm.':busy?'Receipt email is being sent to '+esc(n.to)+'…':'Receipt email not delivered'+(n.error?': '+esc(n.error):'')+'.';
 return `<p class="muted">${status}</p>${button('Resend receipt email','resendAssetReceipt',`data-id="${esc(a.id)}" ${busy?'disabled':''}`)}`;
}
function assetAllotmentPanel(t){
 const l=t.lifecycle||{},assets=l.assets||[],sent=!!(t.finalEmailSentAt||t.communications?.final?.sentAt||l.finalEmailSentAt),received=a=>(l.acknowledgements||[]).some(r=>r.kind==='asset'&&r.ref===a.id),ready=sent&&l.assetsReviewed&&assets.every(received);
 return `<section class="card"><small>FINAL ONBOARDING STEP</small><h2>Asset Allotment</h2><p>Record the assets provided to ${esc(t.name)}. The trainee receives an email to acknowledge each asset.</p><p class="notice">${t.assetAllotmentCompletedAt?'All assets are acknowledged. Onboarding is complete.':assetsWaiting(t)?'Waiting for '+esc(t.name)+' to confirm '+assetsWaiting(t)+' asset'+(assetsWaiting(t)>1?'s':'')+' using the link in the receipt email. Onboarding completes automatically as soon as they do.':sent?'Final onboarding email sent. Onboarding completes automatically once assets are recorded and the trainee acknowledges each one.':'Send the approved final onboarding email before allotting assets.'}</p>${assets.map(a=>`<article class="item"><div><h3>${esc(a.type)}</h3><p>${esc(a.details)} · ${dt(a.date)}</p><span class="badge">${received(a)?'Receipt acknowledged':'Waiting for trainee acknowledgement'}</span>${received(a)?'':assetReceiptEmail(t,a)}</div></article>`).join('')}${l.assetsReviewed&&!assets.length?'<p>No assets applicable: '+esc(l.assetsReviewed.reason)+'</p>':''}${t.assetAllotmentCompletedAt?completionCertificatePanel(t):''}<div class="actions">${!l.assetsReviewed&&isAdmin()?button('Record assets / no assets','lifeAssets',sent?'':'disabled','primary'):''}${t.assetAllotmentCompletedAt?'<span class="badge">Onboarding completed</span>':button('Complete asset allotment','completeAssetAllotment',ready?'':'disabled','primary')}${button('Refresh receipt status','refresh')}</div></section>`;
}
let connectRefreshing=false;
async function refreshConnectStatus(){
 const t=current();
 if(!S||!['hrconnect','mgmtconnect'].includes(view)||!t||document.hidden||connectRefreshing||$('modal')?.open)return;
 // Only while an email is on its way, so an idle tab does not keep querying the database.
 const r=connectLatest(t,'hr'),n=r&&connectEmail(t,r);
 if(!n||n.error||!['Pending','Queued','Sending'].includes(n.status))return;
 connectRefreshing=true;const snapshot=S,watched=x=>JSON.stringify([(x?.transitionAssessments||[]).length,(x?.lifecycle?.notifications||[]).map(n=>[n.id,n.status]),(x?.lifecycle?.acknowledgements||[]).length]);
 try{const next=await api('state');if(S===snapshot&&!$('modal')?.open&&['hrconnect','mgmtconnect'].includes(view)){const changed=watched(next.trainees.find(x=>x.id===t.id))!==watched(t);S=next;if(changed)render();}}catch{}finally{connectRefreshing=false;}
}
let feedbackStatusRefreshing=false;
async function refreshFinalFeedbackStatus(){
 const box=$('finalFeedbackStatus'),t=current();
 if(!box||!t?.finalFeedback||document.hidden||feedbackStatusRefreshing||$('modal')?.open)return;
 if(!(t.lifecycle?.notifications||[]).some(n=>['Pending','Queued','Sending'].includes(n.status)&&!n.error))return;
 feedbackStatusRefreshing=true;const snapshot=S;
 try{const next=await api('state');if(S===snapshot&&$('finalFeedbackStatus')===box&&next.trainees.some(x=>x.id===t.id)){S=next;box.innerHTML=finalFeedbackStatus(current());}}catch{}finally{feedbackStatusRefreshing=false;}
}
