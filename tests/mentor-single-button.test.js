import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const source=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const panel=source.slice(source.indexOf('function mentorTaskGate('),source.indexOf('function mentorWorkspace('));
const count=(html,action)=>html.split(`data-action="${action}"`).length-1;

test('the mentor step shows one assign button, in the mentor card',()=>{
 const page=vm.createContext({S:{user:{id:'hr'}},esc:String,uiIcon:()=>'',trainingPhaseLabel:x=>x,curriculumTaskDetails:()=>'',button:(label,action)=>`<button data-action="${action}">${label}</button>`});
 vm.runInContext(panel,page);
 const t={stage:'Sales Training',flowEnabled:true,trainingFlowStatus:[{key:'Mentor',complete:false}],practicalMentor:{required:true,assigned:false,total:1,complete:0,tasks:[{id:'a',title:'Task'}]}};
 const withCard=page.mentorProgressView(t,false),alone=page.mentorProgressView(t);
 assert.equal(count(withCard,'assignMentor'),0);assert.match(withCard,/My mentor tasks/);
 assert.equal(count(alone,'assignMentor'),1);
 // The two screens that add their own mentor card ask for the panel without the button.
 assert.match(source,/step\.key==='Mentor'\)body=mentorProgressView\(t,false\)/);assert.match(source,/section==='Mentor'\)return mentorProgressView\(t,false\)/);
});
