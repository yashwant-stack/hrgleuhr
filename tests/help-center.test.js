import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
import {SECTIONS,allowedSections} from '../access.js';

const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const contentSource=read('public/help-content.js'),pageSource=read('public/help-center.js'),appSource=read('public/app.js');
const CONTENT=(()=>{const c=vm.createContext({});vm.runInContext(contentSource,c);return c.HELP_CONTENT;})();
const ROLES=['sysadmin','hr','trainer'],SECTION_KEYS=new Set(SECTIONS.map(s=>s.key));
const everything=[...CONTENT.categories,...CONTENT.faqs,...CONTENT.guide,...CONTENT.guide.flatMap(c=>c.blocks),...CONTENT.roles,...CONTENT.troubleshooting,...CONTENT.errors,...CONTENT.notices];

// The portal's own code and seed text: everything a user can actually see on screen or receive.
const portalText=(()=>{
 const root=new URL('../',import.meta.url),files=[...fs.readdirSync(new URL('public/',root)).filter(f=>/\.(js|html|json)$/.test(f)&&!/^help-(content|center)\./.test(f)).map(f=>'public/'+f),...fs.readdirSync(root).filter(f=>f.endsWith('.js')),'api/index.js'];
 return normalise(files.map(read).join('\n'));
})();
// Values built inside the page sandbox belong to another realm; copy them before comparing.
const plain=value=>JSON.parse(JSON.stringify(value));
function normalise(text){return text.replace(/&amp;/g,'&').replace(/\\u2019|’|\\'/g,"'");}

// A signed-in portal page for one kind of user, running the real help-center.js.
function portal({role='trainer',systemAdmin=false,sections=null,users=[],settings={},mentoring=0}={}){
 const user={id:'me',name:'Reader',role,systemAdmin,sections:sections||allowedSections({role,active:true})};
 const c=vm.createContext({HELP_CONTENT:CONTENT,view:'help',selected:null,window:{scrollTo(){}},document:{getElementById:()=>null,querySelector:()=>null},
  S:{user,users,accessSections:SECTIONS,lifecycleSettings:settings,email:{from:'hr-sender@example.test'},mentorAssignments:Array(mentoring).fill({})},
  esc:x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])),
  button:(label,action,extra='',cls='')=>`<button type="button" data-action="${action}" ${extra} class="${cls}">${label}</button>`,
  heading:(title,desc='',actions='')=>`<h1>${title}</h1><p>${desc}</p>${actions}`,empty:text=>`<div class="empty">${text}</div>`,uiIcon:()=>'',
  isAdmin:()=>role==='admin',canOpen:id=>!SECTION_KEYS.has(id)||user.sections.includes(id),render(){}});
 vm.runInContext(read('public/material-search.js')+'\n'+pageSource+'\nglobalThis.api={helpRole,helpChapters,helpRoles,helpCategories,helpVisible,helpSearch,helpPage,helpRouteGet,helpRouteSet,handleHelp,setView:v=>{view=v;},state:()=>helpState};',c);
 return c.api;
}
const sysadmin=()=>portal({role:'admin',systemAdmin:true}),hr=()=>portal({role:'admin'}),trainer=o=>portal({role:'trainer',...o});

test('every on-screen name and message quoted in the help content exists in the portal',()=>{
 const labels=[...new Set([...JSON.stringify(CONTENT).matchAll(/\[\[(.+?)\]\]/g)].map(m=>JSON.parse('"'+m[1]+'"')))];
 assert.ok(labels.length>150,'expected the content to quote on-screen names');
 const unknown=labels.filter(label=>!portalText.includes(normalise(label)));
 assert.deepEqual(unknown,[],'these [[labels]] are not in the portal: '+unknown.join(' | '));
 const messages=CONTENT.errors.filter(e=>!portalText.includes(normalise(e.msg))).map(e=>e.msg);
 assert.deepEqual(plain(messages),[],'these messages are not in the portal: '+messages.join(' | '));
});

test('help content is well formed and only names real roles and pages',()=>{
 for(const entry of everything){
  for(const r of entry.for||[])assert.ok(ROLES.includes(r),'unknown role "'+r+'"');
  if(entry.section)assert.ok(SECTION_KEYS.has(entry.section),'unknown page "'+entry.section+'"');
 }
 for(const list of [CONTENT.categories,CONTENT.faqs,CONTENT.guide,CONTENT.roles,CONTENT.troubleshooting]){const ids=list.map(x=>x.id);assert.equal(new Set(ids).size,ids.length,'duplicate id in '+ids.join(','));}
 const cats=new Set(CONTENT.categories.map(c=>c.id)),chapters=new Set(CONTENT.guide.map(c=>c.id)),roles=new Set(CONTENT.roles.map(r=>r.id));
 for(const f of CONTENT.faqs){assert.ok(cats.has(f.cat),f.id+' has no category');assert.ok(f.q&&f.a.length,f.id+' needs a question and an answer');if(f.link)assert.ok((f.link[0]==='guide'?chapters:roles).has(f.link[1]),f.id+' links to a missing page');}
 for(const c of CONTENT.categories)assert.ok(CONTENT.faqs.some(f=>f.cat===c.id),'category '+c.id+' is empty');
 for(const c of CONTENT.guide){assert.ok(c.title&&c.summary&&c.blocks.length,c.id);for(const b of c.blocks)assert.ok(b.p?.length||b.steps?.length,c.id+' has an empty block');}
 // The roles documented are exactly the ones the portal has: its two login roles, the System Admin, the mentor assignment and the trainee.
 assert.deepEqual(plain([...roles]),['sysadmin','hr','trainer','mentor','trainee']);
 for(const r of CONTENT.roles)assert.ok(r.who&&r.access.length&&r.can.length&&r.limits.length&&r.workflows.length,r.id);
});

test('each reader sees only the guides their role allows',()=>{
 assert.equal(sysadmin().helpRole(),'sysadmin');assert.equal(hr().helpRole(),'hr');assert.equal(trainer().helpRole(),'trainer');
 assert.deepEqual(plain(sysadmin().helpRoles().map(r=>r.id)),['sysadmin','hr','trainer','mentor','trainee']);
 assert.deepEqual(plain(hr().helpRoles().map(r=>r.id)),['hr','trainer','mentor','trainee']);
 assert.deepEqual(plain(trainer().helpRoles().map(r=>r.id)),['trainer','mentor','trainee']);
 const t=trainer(),adminOnly=new Set(SECTIONS.filter(s=>s.adminOnly).map(s=>s.key));
 for(const c of t.helpChapters()){assert.ok(!c.for||c.for.includes('trainer'),c.id);assert.ok(!adminOnly.has(c.section),c.id);for(const b of c.blocks)assert.ok(!b.for||b.for.includes('trainer'),c.id+': '+b.h);}
 for(const id of ['add-trainee','tickets','templates','users','connect'])assert.ok(!t.helpChapters().some(c=>c.id===id),'a trainer must not see '+id);
 assert.ok(!t.helpCategories().some(c=>['people','tickets'].includes(c.id)));
 // HR sees the users chapter, but not the System Admin's steps inside it.
 const users=hr().helpChapters().find(c=>c.id==='users');assert.deepEqual(plain(users.blocks.map(b=>b.h)),['The list','If you are not the System Admin']);
 assert.ok(sysadmin().helpChapters().find(c=>c.id==='users').blocks.some(b=>b.h==='Add a user'));
 // Asking for another role's guide falls back to the reader's own.
 t.setView('roleguides');t.helpRouteSet({role:'sysadmin'});const html=t.helpPage('roleguides');assert.match(html,/<h2>Trainer<\/h2>/);assert.doesNotMatch(html,/Add a user/);
});

test('a page switched off for a user hides its help as well',()=>{
 const limited=trainer({sections:['dashboard','trainees','mentoring']}),full=trainer();
 for(const id of ['modules','academy','resources','reports','emails'])assert.ok(full.helpChapters().some(c=>c.id===id)&&!limited.helpChapters().some(c=>c.id===id),id);
 assert.ok(limited.helpChapters().some(c=>c.id==='stages'));
 // The tests chapter stays (tests are done on the trainee page) but drops the Test centre page it cannot open.
 assert.ok(full.helpChapters().find(c=>c.id==='tests').blocks.some(b=>b.h==='The Test centre page'));assert.ok(!limited.helpChapters().find(c=>c.id==='tests').blocks.some(b=>b.h==='The Test centre page'));
 assert.ok(!limited.helpSearch('upload module').some(r=>/Add a module|add a new module/i.test(r.title)));
 const noTickets=portal({role:'admin',sections:allowedSections({role:'admin',active:true}).filter(k=>k!=='tickets')});
 assert.ok(!noTickets.helpChapters().some(c=>c.id==='tickets'));assert.ok(!noTickets.helpCategories().some(c=>c.id==='tickets'));
});

test('search finds answers, forgives typos and never returns another role\'s help',()=>{
 const admin=sysadmin(),titles=q=>admin.helpSearch(q).map(r=>r.title);
 assert.match(titles('pass mark')[0],/pass mark/i);
 assert.ok(titles('certifcate').some(x=>/certificate/i.test(x)),'a small typo still finds certificate help');
 assert.ok(titles('email not received').length>0);
 assert.deepEqual(plain(titles('zzzqqq')),[]);
 assert.ok(titles('add user').some(x=>/How do I add a user/.test(x)));
 const t=trainer();
 for(const q of ['add user','section access','raise ticket','sync trainee rows','disable user'])for(const r of t.helpSearch(q))assert.doesNotMatch(r.title+' '+r.text,/Add user \/ trainer|\+ Raise ticket|Sync trainee rows|Account active/,q+' leaked: '+r.title);
 for(const r of admin.helpSearch('handover'))assert.ok(['help','guide','roleguides'].includes(r.target.view));
});

test('the three pages render with search, breadcrumbs, steps and live contact details',()=>{
 const admin=portal({role:'admin',systemAdmin:true,users:[{name:'Sys <Admin>',email:'sys@example.test',systemAdmin:true,active:true}],settings:{hrHeadEmail:'head@example.test',hrContact:'HR desk'},mentoring:2});
 let html=admin.helpPage('help');
 assert.match(html,/id="helpSearch"/);assert.match(html,/Start here/);assert.match(html,/class="hc-faq"/);assert.match(html,/data-action="helpCat" data-id="troubleshooting"/);
 admin.helpRouteSet({cat:'contact'});html=admin.helpPage('help');
 assert.match(html,/Sys &lt;Admin&gt;/,'names from the user list are escaped');assert.match(html,/head@example\.test/);assert.match(html,/HR desk/);assert.match(html,/hr-sender@example\.test/);
 const nobody=trainer();nobody.helpRouteSet({cat:'contact'});assert.match(nobody.helpPage('help'),/No contact details have been saved|hr-sender@example\.test/);
 admin.helpRouteSet({cat:'errors'});assert.match(admin.helpPage('help'),/Email or password is incorrect/);
 admin.setView('guide');admin.helpRouteSet({chapter:'handover'});html=admin.helpPage('guide');
 assert.match(html,/role="navigation" aria-label="Breadcrumb"/);assert.match(html,/Chapter \d+ of \d+/);assert.match(html,/<ol class="hc-steps">/);assert.match(html,/<span class="hc-ui">\+ Add handover<\/span>/);assert.match(html,/id="helpJump"/);
 admin.setView('roleguides');admin.helpRouteSet({role:'mentor'});html=admin.helpPage('roleguides');
 assert.match(html,/You are mentoring 2 trainees now/);assert.match(html,/Pages by role/);assert.equal(html.split('data-label="Page"').length-1,SECTIONS.length,'the pages table lists the portal\'s real pages');
 assert.deepEqual(JSON.parse(JSON.stringify(admin.helpRouteGet())),{cat:'',chapter:'',role:'mentor'});
});

test('the pages are part of the portal: menu, router, deep links and static files',()=>{
 for(const [id,label] of [['help','Help Center'],['guide','User Guide'],['roleguides','Role guides']])assert.ok(appSource.includes(`["${id}", "${label}"]`),label+' is in the menu');
 assert.match(appSource,/else if\(isHelpView\(view\)\)content=helpPage\(view\);/);
 assert.match(appSource,/\["mentoring","help","guide","roleguides"\]\.includes\(v\)/,'?view= deep links');
 // Help is always available: it is not a page the System Admin can switch off.
 for(const id of ['help','guide','roleguides'])assert.ok(!SECTION_KEYS.has(id));
 const index=read('public/index.html'),server=read('server.js');
 for(const file of ['help-content.js','help-center.js','help-center.css']){assert.ok(index.includes('/'+file),file+' is loaded by the page');assert.ok(server.includes(`"/${file}": "${file}"`),file+' is served locally');}
 assert.ok(index.indexOf('/help-center.js')<index.indexOf('/app.js'));
});
