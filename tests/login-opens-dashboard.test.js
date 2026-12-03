import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const source=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const navigation=source.slice(source.indexOf('let navigationReady'),source.indexOf('function rememberNavigation('));

// The page as it is when a session ended on Management connect and the browser kept that page in its history.
function page(search=''){
 const saved={hrPortal:true,userId:'u1',index:4,route:{view:'mgmtconnect',selected:null,section:'Welcome letter'}};
 const history={state:saved,replaceState(state){this.state=state;}};
 const c=vm.createContext({history,location:{search},URLSearchParams,toast(){},S:{user:{id:'u1'},trainees:[{id:'t1',trainingFlowStatus:[]}]},
  view:'mgmtconnect',selected:null,section:'Welcome letter',moduleId:null,selectedFlowStep:null,test:null,roleplay:null,search:'x',status:'Active',pendingTrainee:new URLSearchParams(search).get('trainee')});
 vm.runInContext(navigation,c);return c;
}

test('signing in opens the Dashboard, not the page that was open before',()=>{
 const c=page();
 vm.runInContext('startAtDashboard();initialiseNavigation();',c);
 assert.equal(c.view,'dashboard');assert.equal(c.selected,null);assert.equal(c.history.state.route.view,'dashboard');assert.equal(c.history.state.index,0);
});
test('a reload while signed in keeps the open page',()=>{
 const c=page();vm.runInContext('initialiseNavigation();',c);
 assert.equal(c.view,'mgmtconnect');
});
test('links from emails still open their page after signing in',()=>{
 let c=page('?trainee=t1');vm.runInContext('startAtDashboard();initialiseNavigation();',c);
 assert.equal(c.view,'trainees');assert.equal(c.selected,'t1');
 c=page('?view=mentoring');vm.runInContext('startAtDashboard();initialiseNavigation();',c);
 assert.equal(c.view,'mentoring');
});
test('the sign-in form resets to the Dashboard before loading the portal',()=>{
 assert.match(source,/"\/api\/setup" : "\/api\/login",[\s\S]{0,120}startAtDashboard\(\);\s*await refresh\(\);/);
});
