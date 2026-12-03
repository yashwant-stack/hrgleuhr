import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const source=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');

test('the trainee directory shows each trainee\'s training purpose',()=>{
 const page=vm.createContext({esc:String,isAdmin:()=>false,selectedTrainees:new Set(),percent:()=>0,scoreAvg:()=>'—',days:()=>1,owner:()=>'HR',whatsAppLink:()=>'',trainingPhaseLabel:x=>x,
  trainingPurpose:t=>({'New Hire Onboarding':'New Joiner','Reskilling / Upskilling':'Reskilling','Re-evaluation / PIP':'Revaluation'})[t.purpose]||t.purpose||'New Joiner',button:(label)=>label});
 vm.runInContext(source.slice(source.indexOf('function purposeChip('),source.indexOf('function workspaceHero(')),page);
 const row=(name,purpose)=>({id:name,name,designation:'Counsellor',branch:'Demo',stage:'Sales Training',status:'Active',purpose});
 const html=page.traineeTable([row('A','New Joiner'),row('B','Reskilling'),row('C','Revaluation'),row('D',undefined),row('E','Reskilling / Upskilling')]);
 assert.match(html,/<th>Trainee<\/th><th>Training purpose<\/th><th>Training phase<\/th>/);
 const chips=[...html.matchAll(/<td data-label="Training purpose"><span class="purpose-chip purpose-(\w+)">([^<]+)<\/span>/g)].map(m=>m[1]+':'+m[2]);
 assert.deepEqual(chips,['new:New Joiner','reskilling:Reskilling','revaluation:Revaluation','new:New Joiner','reskilling:Reskilling']);
});
