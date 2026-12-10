// What was done in each department before the current one, so a handover or a transfer never hides earlier progress.
import {activeTraining} from './phase-training.js';
import {canonicalPhase,samePhase,administrativePhase} from './training-phases.js';
import {flowSteps,flowLabels} from './training-flow.js';
import {acknowledged} from './lifecycle.js';

const evaluationOf={TheoryAcknowledgement:'TheoryEvaluation',PracticalAcknowledgement:'PracticalEvaluation'};
export function trainingHistory(t,db){
 const current=canonicalPhase(t.stage),phases=[];
 for(const p of [...(t.phaseHistory||[]).map(h=>h.phase),...Object.keys(t.trainingFlow||{})]){const k=canonicalPhase(p);if(k&&k!==current&&!administrativePhase(k)&&!phases.includes(k))phases.push(k);}
 return phases.map(phase=>{
  const f=Object.entries(t.trainingFlow||{}).find(([k])=>samePhase(k,phase))?.[1]||{},past=(t.phaseHistory||[]).filter(h=>samePhase(h.phase,phase)).at(-1);
  const handover=(t.handovers||[]).filter(h=>h.fromStage&&samePhase(h.fromStage,phase)&&(h.previousTrainerName||h.previousTrainerEmail)).at(-1);
  const rows=activeTraining({...t,stage:phase},db).checklist.filter(r=>!r.removed);
  const mentor=[...(t.mentorHistory||[]),t.mentor].filter(m=>m&&samePhase(m.phase,phase)&&!m.transferredAt).at(-1);
  const anyStep=Object.values(f.steps||{}).some(s=>s.complete);
  const steps=flowSteps.map(key=>{
   const s=f.steps?.[key],ref=f.steps?.[evaluationOf[key]]?.ref;
   const complete=key==='Start'?anyStep||!!t.communications?.welcome?.sentAt:evaluationOf[key]?!!ref&&acknowledged(t,'flow-evaluation',ref):!!s?.complete;
   const ack=evaluationOf[key]&&ref?t.lifecycle?.acknowledgements?.find(a=>a.kind==='flow-evaluation'&&a.ref===ref):null;
   return {key,label:flowLabels[key],complete,by:evaluationOf[key]?(ack?t.name:''):s?.by||'',at:(ack?.at||ack?.acknowledgedAt||s?.at)||''};
  });
  const evaluation=key=>{const e=f.evaluations?.[key];return e?.score==null?null:{score:Number(e.score),items:e.ratings?.length||0,by:e.by||'',at:e.at||''};};
  const count=type=>{const list=rows.filter(r=>(r.type==='Practical')===(type==='Practical'));return {covered:list.filter(r=>r.covered).length,total:list.length};};
  return {phase,completedAt:past?.at||handover?.at||'',trainer:handover?.previousTrainerName||handover?.previousTrainerEmail||'',trainerEmail:handover?.previousTrainerEmail||'',
   steps,stepsDone:steps.filter(s=>s.complete).length,theory:evaluation('TheoryEvaluation'),practical:evaluation('PracticalEvaluation'),
   checklist:{theory:count('Theory'),practical:count('Practical'),rows:rows.map(r=>({topic:r.topic,type:r.type==='Practical'?'Practical':'Theory',covered:!!r.covered}))},
   mentor:mentor?{name:mentor.name,email:mentor.email,complete:(mentor.tasks||[]).filter(x=>x.complete).length,total:(mentor.tasks||[]).length}:null,
   certificate:past?.certificate?{score:past.certificate.score??null,by:past.certificate.by||'',at:past.certificate.at||'',nextTraining:past.certificate.nextTraining||''}:null};
 });
}
// People who trained this trainee earlier (before a handover or a transfer) keep a view-only window on the record.
export const previousTrainer=(u,t)=>!!u&&((t.handovers||[]).some(h=>h.fromStage&&(h.previousTrainerId&&h.previousTrainerId===u.id||h.previousTrainerEmail&&h.previousTrainerEmail===u.email))||(t.transfers||[]).some(x=>x.role==='trainer'&&(x.from?.id&&x.from.id===u.id||x.from?.email&&x.from.email===u.email)));
