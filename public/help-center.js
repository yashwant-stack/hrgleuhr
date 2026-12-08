/* Help & guides: Help Center, User Guide and Role guides.
 *
 * Three pages of the portal (views `help`, `guide`, `roleguides`). All text comes from
 * help-content.js; this file only decides who sees what and draws it.
 * Shared portal helpers used here: esc, button, heading, empty, uiIcon, canOpen, isAdmin,
 * searchMaterials (the same fuzzy search as Modules & handbooks) and the `nav` / `print` actions.
 */
const HELP_VIEWS = ['help', 'guide', 'roleguides'];
const HELP_PAGES = { help: 'Help Center', guide: 'User Guide', roleguides: 'Role guides' };
const HELP_EXTRA = [['troubleshooting', 'Troubleshooting'], ['errors', 'Messages you may see'], ['notices', 'Important to know'], ['contact', 'Contact & support']];
const helpDefaults = () => ({ q: '', cat: '', open: '', chapter: '', role: '', anchor: '' });
let helpState = helpDefaults();

const isHelpView = id => HELP_VIEWS.includes(id);
// Kept in the browser history so Back returns to the chapter or topic you were reading.
function helpRouteGet() { return isHelpView(view) ? { cat: helpState.cat, chapter: helpState.chapter, role: helpState.role } : undefined; }
function helpRouteSet(route) { helpState = { ...helpDefaults(), ...(route || {}) }; }

/* ------------------------------------------------------------ who sees what */
// The reader's role comes from the signed-in account, never from the page.
function helpRole() { return S.user.systemAdmin ? 'sysadmin' : isAdmin() ? 'hr' : 'trainer'; }
function helpSees(entry) { return (!entry.for || entry.for.includes(helpRole())) && (!entry.section || canOpen(entry.section)); }
const helpVisible = list => list.filter(helpSees);
function helpCategories() { const used = new Set(helpVisible(HELP_CONTENT.faqs).map(f => f.cat)); return helpVisible(HELP_CONTENT.categories).filter(c => used.has(c.id)); }
function helpChapters() { return helpVisible(HELP_CONTENT.guide).map(c => ({ ...c, blocks: helpVisible(c.blocks) })).filter(c => c.blocks.length); }
function helpRoles() { return helpVisible(HELP_CONTENT.roles); }
function helpOwnRoleId() { const own = helpRole(); return helpRoles().some(r => r.id === own) ? own : helpRoles()[0]?.id; }

/* ------------------------------------------------------------- small pieces */
// Text is escaped first; [[Label]] then becomes a highlighted on-screen name.
const helpText = s => esc(s).replace(/\[\[(.+?)\]\]/g, '<span class="hc-ui">$1</span>');
const helpPlain = s => String(s || '').replace(/\[\[(.+?)\]\]/g, '$1');
const helpParas = list => (list || []).map(p => `<p>${helpText(p)}</p>`).join('');
const helpSteps = steps => steps?.length ? `<ol class="hc-steps">${steps.map(s => `<li><span>${helpText(s)}</span></li>`).join('')}</ol>` : '';
const helpOutcome = text => text ? `<p class="hc-outcome"><strong>What happens</strong>${helpText(text)}</p>` : '';
const helpNote = text => text ? `<p class="hc-note"><strong>Good to know</strong>${helpText(text)}</p>` : '';
const helpList = (items, cls = '') => `<ul class="hc-list ${cls}">${items.map(i => `<li>${helpText(i)}</li>`).join('')}</ul>`;
const helpAnchor = text => 'hc-' + String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function helpGo(label, target, cls = '') {
  const data = Object.entries(target).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
  return button(label, 'helpGo', data, cls);
}
function helpCrumbs(parts) {
  return `<div class="hc-crumbs" role="navigation" aria-label="Breadcrumb"><ol>${parts.map(([label, target], i) => `<li>${target && i < parts.length - 1 ? helpGo(esc(label), target, 'link') : `<span aria-current="page">${esc(label)}</span>`}</li>`).join('')}</ol></div>`;
}
function helpPageTabs() {
  return `<div class="hc-pages" role="navigation" aria-label="Help and guides">${HELP_VIEWS.map(id => button(uiIcon(id) + `<span>${HELP_PAGES[id]}</span>`, 'helpGo', `data-view="${id}" ${view === id ? 'aria-current="page"' : ''}`, view === id ? 'active' : '')).join('')}</div>`;
}
const helpRoleName = () => HELP_CONTENT.roles.find(r => r.id === helpRole())?.name || 'your role';

/* ------------------------------------------------------------------- search */
// One list of everything this reader may see, in the shape the shared fuzzy search expects.
function helpIndex() {
  const rows = [];
  const cats = Object.fromEntries(HELP_CONTENT.categories.map(c => [c.id, c.title]));
  for (const f of helpVisible(HELP_CONTENT.faqs)) if (helpCategories().some(c => c.id === f.cat))
    rows.push({ kind: 'Question', title: f.q, text: f.a.join(' ') + ' ' + (f.keys || ''), where: cats[f.cat], target: { view: 'help', cat: f.cat, open: 'faq-' + f.id } });
  for (const c of helpChapters()) for (const b of c.blocks)
    rows.push({ kind: 'User Guide', title: b.h ? c.title + ' — ' + b.h : c.title, text: [c.summary, ...(b.p || []), ...(b.steps || []), b.note, b.outcome].join(' '), where: c.title, target: { view: 'guide', chapter: c.id, anchor: b.h ? helpAnchor(c.id + '-' + b.h) : '' } });
  for (const r of helpRoles()) {
    rows.push({ kind: 'Role guide', title: r.name + ' — what this role can do', text: [r.who, ...r.access, ...r.can, ...r.limits].join(' '), where: r.name, target: { view: 'roleguides', role: r.id } });
    for (const w of r.workflows) rows.push({ kind: 'Role guide', title: r.name + ' — ' + w.title, text: [...w.steps, w.outcome].join(' '), where: r.name, target: { view: 'roleguides', role: r.id, anchor: helpAnchor(r.id + '-' + w.title) } });
  }
  for (const t of helpVisible(HELP_CONTENT.troubleshooting)) rows.push({ kind: 'Troubleshooting', title: t.problem, text: t.cause + ' ' + t.fix.join(' '), where: 'Troubleshooting', target: { view: 'help', cat: 'troubleshooting', open: t.id } });
  for (const e of helpVisible(HELP_CONTENT.errors)) rows.push({ kind: 'Message', title: e.msg, text: e.means + ' ' + e.fix, where: 'Messages you may see', target: { view: 'help', cat: 'errors' } });
  return rows;
}
function helpSearch(query) {
  const rows = helpIndex().map(r => ({ title: helpPlain(r.title), originalName: helpPlain(r.text), group: r.where, format: r.kind, roles: [], row: r }));
  // Equal matches: a direct question first, then troubleshooting, then the longer guides.
  const first = { Question: 30, Troubleshooting: 20, Message: 15, 'Role guide': 5 };
  return searchMaterials(rows, query).map(hit => ({ row: hit.material.row, score: hit.score + (first[hit.material.row.kind] || 0) })).sort((a, b) => b.score - a.score).map(hit => hit.row);
}
function helpResults(query) {
  const hits = helpSearch(query).slice(0, 30);
  if (!hits.length) return `<div class="hc-empty">${empty('No help topics match “' + query + '”.')}<p>Try fewer or simpler words, for example <em>certificate</em>, <em>email</em> or <em>mentor</em>.</p><div class="actions">${button('Clear search', 'helpClear', '', 'primary')}${helpGo('Open the User Guide', { view: 'guide' })}</div></div>`;
  return `<p class="hc-count" role="status">${hits.length} result${hits.length === 1 ? '' : 's'} for “${esc(query)}”</p><div class="hc-results">${hits.map(r => `<article class="hc-result"><div><span class="hc-kind hc-kind-${r.kind.toLowerCase().replace(/\s+/g, '-')}">${esc(r.kind)}</span><h3>${esc(helpPlain(r.title))}</h3><p>${esc(helpPlain(r.text).slice(0, 170))}${helpPlain(r.text).length > 170 ? '…' : ''}</p></div>${helpGo('Open ' + uiIcon('arrow'), r.target)}</article>`).join('')}</div>`;
}

/* -------------------------------------------------------------- Help Center */
function helpFaq(f) {
  const link = f.link && { guide: { view: 'guide', chapter: f.link[1] }, roles: { view: 'roleguides', role: f.link[1] } }[f.link[0]];
  const reachable = link && (link.view === 'guide' ? helpChapters().some(c => c.id === link.chapter) : helpRoles().some(r => r.id === link.role));
  return `<details class="hc-faq" id="faq-${esc(f.id)}" ${helpState.open === 'faq-' + f.id ? 'open' : ''}><summary>${esc(f.q)}</summary><div class="hc-answer">${helpParas(f.a)}${reachable ? helpGo('Read the full steps ' + uiIcon('arrow'), link, 'link') : ''}</div></details>`;
}
function helpContact() {
  const admin = (S.users || []).find(u => u.systemAdmin && u.active), settings = S.lifecycleSettings || {}, rows = [];
  if (admin) rows.push(['System Admin', `${esc(admin.name)} · <a href="mailto:${esc(admin.email)}">${esc(admin.email)}</a>`, 'Access to the portal, missing pages and password links.']);
  if (settings.hrHeadEmail) rows.push(['HR Head', `<a href="mailto:${esc(settings.hrHeadEmail)}">${esc(settings.hrHeadEmail)}</a>`, 'Approvals, certificates and questions about a trainee.']);
  if (settings.hrContact) rows.push(['HR contact', esc(settings.hrContact), 'The contact details HR has saved for training questions.']);
  if (S.email?.from) rows.push(['Portal emails come from', esc(S.email.from), 'Ask trainees to look for this sender, and to check Spam or Junk.']);
  const body = rows.length ? `<div class="hc-contact">${rows.map(([label, value, hint]) => `<div><small>${label}</small><strong>${value}</strong><p>${hint}</p></div>`).join('')}</div>` : `<div class="hc-empty">${empty('No contact details have been saved in the portal yet.')}<p>Ask your HR team who looks after the portal.</p></div>`;
  const ticket = isAdmin() && canOpen('tickets') ? `<p class="hc-note"><strong>HR users</strong>To ask another HR user for help, raise a ticket. ${button('Open Tickets', 'nav', 'data-view="tickets"')}</p>` : '';
  return `<h2>Contact & support</h2><p class="muted">These details come from the portal’s own settings and user list.</p>${body}${ticket}`;
}
function helpSection(id) {
  if (id === 'troubleshooting') return `<h2>Troubleshooting</h2><p class="muted">Find the problem, check the likely cause, then follow the steps.</p>${helpVisible(HELP_CONTENT.troubleshooting).map(t => `<details class="hc-faq hc-trouble" id="${esc(t.id)}" ${helpState.open === t.id ? 'open' : ''}><summary>${esc(t.problem)}</summary><div class="hc-answer"><p><strong>Likely cause.</strong> ${helpText(t.cause)}</p>${helpSteps(t.fix)}</div></details>`).join('')}`;
  if (id === 'errors') return `<h2>Messages you may see</h2><p class="muted">The exact words the portal shows, what they mean and what to do.</p><div class="hc-table-wrap"><table class="hc-table"><thead><tr><th>Message</th><th>What it means</th><th>What to do</th></tr></thead><tbody>${helpVisible(HELP_CONTENT.errors).map(e => `<tr><td data-label="Message"><span class="hc-msg">${esc(e.msg)}</span></td><td data-label="What it means">${helpText(e.means)}</td><td data-label="What to do">${helpText(e.fix)}</td></tr>`).join('')}</tbody></table></div>`;
  if (id === 'notices') return `<h2>Important to know</h2><div class="hc-notices">${helpVisible(HELP_CONTENT.notices).map(n => `<div class="hc-notice"><strong>${esc(n.title)}</strong><p>${helpText(n.body)}</p></div>`).join('')}</div>`;
  if (id === 'contact') return helpContact();
  const cat = helpCategories().find(c => c.id === id);
  if (!cat) return `<div class="hc-empty">${empty('This topic is not available for your account.')}</div>`;
  return `<h2>${esc(cat.title)}</h2><p class="muted">${esc(cat.blurb)}</p>${helpVisible(HELP_CONTENT.faqs).filter(f => f.cat === cat.id).map(helpFaq).join('')}`;
}
function helpSideNav() {
  const cats = helpCategories(), current = helpState.cat || cats[0]?.id;
  const link = ([id, label]) => button(esc(label), 'helpCat', `data-id="${id}" ${current === id ? 'aria-current="true"' : ''}`, current === id ? 'active' : '');
  return `<div class="hc-side" role="navigation" aria-label="Help topics"><div class="hc-side-group"><small>Questions by topic</small>${cats.map(c => link([c.id, c.title])).join('')}</div><div class="hc-side-group"><small>More help</small>${HELP_EXTRA.map(link).join('')}</div></div>`;
}
function helpQuickStart() {
  const own = helpRoles().find(r => r.id === helpOwnRoleId());
  const tasks = (own?.workflows || []).slice(0, 4).map(w => helpGo(`<strong>${esc(w.title)}</strong><small>${w.steps.length} steps</small>`, { view: 'roleguides', role: own.id, anchor: helpAnchor(own.id + '-' + w.title) }, 'hc-task'));
  return `<section class="hc-quick" aria-label="Start here"><div class="hc-quick-head"><div><small>FOR YOUR ROLE · ${esc(helpRoleName().toUpperCase())}</small><h2>Start here</h2></div><div class="actions">${helpGo('Your role guide', { view: 'roleguides', role: helpOwnRoleId() }, 'primary')}${helpGo('Open the User Guide', { view: 'guide' })}</div></div><div class="hc-tasks">${tasks.join('')}</div></section>`;
}
function helpCenterBody() {
  const q = helpState.q.trim();
  if (q) return helpResults(q);
  const current = helpState.cat || helpCategories()[0]?.id;
  return helpQuickStart() + `<div class="hc-layout">${helpSideNav()}<section class="hc-main card" aria-live="polite">${helpSection(current)}</section></div>`;
}
function helpCenterView() {
  return heading('Help Center', 'Answers, step-by-step help and troubleshooting, shown for your role.') + helpPageTabs() +
    `<div class="hc-search"><label for="helpSearch">Search help</label><div class="hc-search-box">${uiIcon('help')}<input id="helpSearch" type="search" autocomplete="off" maxlength="120" placeholder="Search questions, steps and messages — try “certificate” or “email not received”" value="${esc(helpState.q)}">${button('Clear', 'helpClear', helpState.q ? '' : 'hidden', 'quiet')}</div><small>Searches the questions, the User Guide, the role guides and troubleshooting. Small spelling mistakes are fine.</small></div><div id="helpBody">${helpCenterBody()}</div>`;
}

/* --------------------------------------------------------------- User Guide */
function helpBlock(chapter, b) {
  return `<section class="hc-block" ${b.h ? `id="${helpAnchor(chapter.id + '-' + b.h)}"` : ''}>${b.h ? `<h3>${esc(b.h)}</h3>` : ''}${helpParas(b.p)}${helpSteps(b.steps)}${helpOutcome(b.outcome)}${helpNote(b.note)}</section>`;
}
function userGuideView() {
  const chapters = helpChapters(), index = Math.max(0, chapters.findIndex(c => c.id === helpState.chapter)), chapter = chapters[index];
  if (!chapter) return heading('User Guide', '') + helpPageTabs() + `<div class="hc-empty">${empty('No guide chapters are available for your account.')}</div>`;
  const prev = chapters[index - 1], next = chapters[index + 1], page = chapter.section && chapter.section !== 'dashboard' && canOpen(chapter.section) && (S.accessSections || []).find(s => s.key === chapter.section);
  const nav = chapters.map((c, i) => button(`<span class="hc-num">${i + 1}</span><span>${esc(c.title)}</span>`, 'helpChapter', `data-id="${c.id}" ${c.id === chapter.id ? 'aria-current="true"' : ''}`, c.id === chapter.id ? 'active' : '')).join('');
  return heading('User Guide', 'How to use every part of the HR Portal, step by step.', button('Print this chapter', 'print')) + helpPageTabs() +
    `<div class="hc-layout"><div class="hc-side hc-chapters" role="navigation" aria-label="Chapters"><label class="hc-jump" for="helpJump">Chapter<select id="helpJump">${chapters.map((c, i) => `<option value="${c.id}" ${c.id === chapter.id ? 'selected' : ''}>${i + 1}. ${esc(c.title)}</option>`).join('')}</select></label><div class="hc-side-group"><small>Chapters · ${chapters.length}</small>${nav}</div></div>` +
    `<article class="hc-main card hc-article">${helpCrumbs([['Help & guides', { view: 'help' }], ['User Guide', { view: 'guide' }], [chapter.title]])}<p class="hc-eyebrow">Chapter ${index + 1} of ${chapters.length}</p><h2>${esc(chapter.title)}</h2><p class="hc-lead">${esc(chapter.summary)}</p>${page ? `<p class="hc-open">${button('Open ' + esc(page.label) + ' ' + uiIcon('arrow'), 'nav', `data-view="${page.key}"`)}</p>` : ''}${chapter.blocks.map(b => helpBlock(chapter, b)).join('')}<div class="hc-pager">${prev ? button('← ' + esc(prev.title), 'helpChapter', `data-id="${prev.id}"`) : '<span></span>'}${next ? button(esc(next.title) + ' →', 'helpChapter', `data-id="${next.id}"`, 'primary') : helpGo('Go to Role guides', { view: 'roleguides' }, 'primary')}</div></article></div>`;
}

/* -------------------------------------------------------------- Role guides */
// Built from the portal's own page list, so it always matches what each role can really open.
function helpPagesByRole() {
  const sections = S.accessSections || [], mine = S.user.sections || sections.map(s => s.key);
  return `<div class="hc-table-wrap"><table class="hc-table hc-pages-table"><thead><tr><th>Page</th><th>HR / Admin</th><th>Trainer</th><th>Your account</th></tr></thead><tbody>${sections.map(s => `<tr><td data-label="Page">${esc(s.label)}</td><td data-label="HR / Admin">Yes</td><td data-label="Trainer">${s.adminOnly ? 'No' : 'Yes'}</td><td data-label="Your account">${mine.includes(s.key) ? '<span class="hc-yes">Open to you</span>' : '<span class="hc-no">Not available</span>'}</td></tr>`).join('')}</tbody></table></div><p class="muted">The System Admin can switch individual pages on or off for each user. The System Admin always has every page.</p>`;
}
function roleGuidesView() {
  const roles = helpRoles(), role = roles.find(r => r.id === helpState.role) || roles.find(r => r.id === helpOwnRoleId());
  if (!role) return heading('Role guides', '') + helpPageTabs() + `<div class="hc-empty">${empty('No role guides are available for your account.')}</div>`;
  const own = role.id === helpRole(), mentoring = role.id === 'mentor' && (S.mentorAssignments || []).length;
  const tabs = roles.map(r => button(esc(r.name) + (r.id === helpRole() ? '<small>Your role</small>' : ''), 'helpRoleTab', `data-id="${r.id}" role="tab" aria-selected="${r.id === role.id}"`, r.id === role.id ? 'active' : '')).join('');
  return heading('Role guides', 'What each role can open, what it can do, and how to do it.', button('Print this guide', 'print')) + helpPageTabs() +
    `<div class="hc-roles" role="tablist" aria-label="Roles">${tabs}</div><article class="card hc-article hc-role">${helpCrumbs([['Help & guides', { view: 'help' }], ['Role guides', { view: 'roleguides' }], [role.name]])}<div class="hc-role-head"><div><p class="hc-eyebrow">${own ? 'YOUR ROLE' : 'ROLE GUIDE'}</p><h2>${esc(role.name)}</h2></div>${mentoring ? `<span class="badge">You are mentoring ${mentoring} trainee${mentoring === 1 ? '' : 's'} now</span>` : ''}</div><p class="hc-lead">${helpText(role.who)}</p>` +
    `<div class="hc-role-grid"><section><h3>What this role can open</h3>${helpList(role.access)}</section><section><h3>What this role can do</h3>${helpList(role.can, 'hc-can')}</section><section><h3>Restrictions</h3>${helpList(role.limits, 'hc-cannot')}</section></div>` +
    `<h3 class="hc-section-title">Common workflows</h3><div class="hc-workflows">${role.workflows.map(w => `<section class="hc-workflow" id="${helpAnchor(role.id + '-' + w.title)}"><h4>${esc(w.title)}</h4>${helpSteps(w.steps)}${helpOutcome(w.outcome)}</section>`).join('')}</div>` +
    `<h3 class="hc-section-title">Pages by role</h3>${helpPagesByRole()}<div class="hc-pager"><span></span>${helpGo('Read the full User Guide', { view: 'guide' }, 'primary')}</div></article>`;
}

/* ------------------------------------------------------------------- wiring */
function helpPage(id) { return `<div class="help-center" data-help-page="${id}">${id === 'guide' ? userGuideView() : id === 'roleguides' ? roleGuidesView() : helpCenterView()}</div>`; }
function helpRevealAnchor() {
  const id = helpState.anchor || helpState.open; helpState.anchor = '';
  if (!id) return;
  const target = document.getElementById(id); if (!target) return;
  if (target.tagName === 'DETAILS') target.open = true;
  target.scrollIntoView({ block: 'start' }); target.classList.add('hc-flash');
}
// Typing updates only the results, so the search box keeps its focus.
function bindHelp() {
  if (!isHelpView(view)) return;
  const input = document.getElementById('helpSearch');
  if (input) input.oninput = () => {
    helpState.q = input.value; helpState.open = '';
    document.getElementById('helpBody').innerHTML = helpCenterBody();
    document.querySelector('.hc-search-box [data-action="helpClear"]').hidden = !input.value;
  };
  const jump = document.getElementById('helpJump');
  if (jump) jump.onchange = () => { helpState.chapter = jump.value; render(); window.scrollTo(0, 0); };
  helpRevealAnchor();
}
async function handleHelp(action, b) {
  const d = b.dataset;
  if (action === 'helpClear') { helpState.q = ''; helpState.open = ''; render(); document.getElementById('helpSearch')?.focus(); return; }
  if (action === 'helpCat') { helpState = { ...helpDefaults(), cat: d.id }; render(); return; }
  if (action === 'helpChapter') { helpState = { ...helpDefaults(), chapter: d.id }; render(); window.scrollTo(0, 0); return; }
  if (action === 'helpRoleTab') { helpState = { ...helpDefaults(), role: d.id }; render(); return; }
  if (action === 'helpGo') {
    view = isHelpView(d.view) ? d.view : 'help'; selected = null;
    helpState = { ...helpDefaults(), cat: d.cat || '', open: d.open || '', chapter: d.chapter || '', role: d.role || '', anchor: d.anchor || '' };
    render(); if (!helpState.open && !d.anchor) window.scrollTo(0, 0);
  }
}
