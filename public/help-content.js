/* Help & guide content for the HR Portal.
 *
 * This file holds text only. Screens are drawn by help-center.js.
 *
 * Rules for editing:
 * - Write on-screen names as [[Exact label]]. tests/help-center.test.js fails when a label
 *   in double square brackets is not found in the portal's own code, so the guide cannot
 *   quote a button that does not exist.
 * - `msg` values under `errors` are also checked against the code, word for word.
 * - `for` lists who may see an entry: 'sysadmin', 'hr', 'trainer'. Leave it out for everyone.
 * - `section` is a sidebar page key from access.js. An entry is hidden from a user whose
 *   account does not have that page.
 * - Never describe something the portal does not do.
 */
(function (root) {
  const HR = ['sysadmin', 'hr'];
  const SYS = ['sysadmin'];

  /* ---------------------------------------------------------------- categories */
  const categories = [
    { id: 'start', title: 'Getting started', blurb: 'Signing in, passwords and finding your way around.' },
    { id: 'trainees', title: 'Trainees', blurb: 'Adding, finding and updating trainee records.' },
    { id: 'stages', title: 'Training stages', blurb: 'The ten steps of a department and what unlocks each one.' },
    { id: 'emails', title: 'Emails & acknowledgements', blurb: 'What trainees receive and what to do when an email is missing.' },
    { id: 'modules', title: 'Modules & sharing', blurb: 'Handbooks, uploads, and sharing by email or WhatsApp.' },
    { id: 'scores', title: 'Scores & evaluations', blurb: 'The pass mark, saving a test and retests.' },
    { id: 'mentor', title: 'Practical mentor', blurb: 'Assigning a mentor and confirming practical tasks.' },
    { id: 'handover', title: 'Certificates & handover', blurb: 'Finishing a department and passing the trainee on.' },
    { id: 'closing', title: 'Closing the journey', blurb: 'Final feedback, the final onboarding email and assets.' },
    { id: 'people', title: 'Users & access', blurb: 'Who can sign in and which pages they see.', for: HR, section: 'users' },
    { id: 'tickets', title: 'Tickets', blurb: 'Asking another HR user for help.', for: HR, section: 'tickets' },
    { id: 'reports', title: 'Reports & history', blurb: 'Progress, the activity log and email delivery.' },
  ];

  /* ---------------------------------------------------------------------- FAQs */
  const faqs = [
    // Getting started
    { id: 'signin', cat: 'start', q: 'How do I sign in?', a: ['Open the portal. On the screen [[Sign in to HR Portal]] enter your work email and password.', 'After you sign in, the Dashboard always opens first. You stay signed in for 12 hours.'], keys: 'login log in password email' },
    { id: 'first-password', cat: 'start', q: 'I was given access. How do I get a password?', a: ['You receive an email with the button [[Set your password]]. Open it, check your name, type a password twice and click [[Save password]].', 'The link works once and expires after 7 days. A password must have at least 10 characters.'], keys: 'invitation invite new account set password link' },
    { id: 'forgot-password', cat: 'start', q: 'I forgot my password. What now?', a: ['Ask the System Admin to send you a password link. You get an email with a personal link and choose a new password yourself.', 'Your old password keeps working until you save the new one.'], keys: 'reset forgotten password link' },
    { id: 'locked-out', cat: 'start', q: 'It says “Too many attempts”. Why?', a: ['After 15 wrong passwords from the same network, sign-in is paused for 15 minutes. Wait, then try again with the correct password.'], keys: 'locked lockout attempts wrong password' },
    { id: 'missing-page', cat: 'start', q: 'A page is missing from my menu. Why?', a: ['The System Admin chooses which pages each user can open. A page that is switched off for your account does not appear in your menu.', 'Trainers never see the pages under Management. Ask the System Admin if you need a page.'], keys: 'menu sidebar page not showing access section' },
    { id: 'update-bar', cat: 'start', q: 'What is the dark bar that says the portal has been updated?', a: ['A newer version of the portal is available. Click [[Reload now]]. You stay on the same page and nothing you saved is lost.'], keys: 'reload update new version bar' },
    { id: 'ask-gleuhr', cat: 'start', q: 'What is “Ask Gleuhr”?', a: ['[[Ask Gleuhr]] is a small built-in help guide. It answers from a fixed list of topics, in Hindi and English.', 'It is not an AI assistant and it cannot see your trainees or your account. For full instructions use this Help Center and the User Guide.'], keys: 'chat assistant ai help widget hindi' },

    // Trainees
    { id: 'add-trainee', cat: 'trainees', for: HR, q: 'How do I add a trainee?', a: ['On the Dashboard click [[+ Add new trainee]]. Fill the form [[Add a trainee]] and click [[Add trainee]].', 'The email matters most: every confirmation the trainee must acknowledge is sent to it.'], keys: 'new joiner create trainee add employee', link: ['guide', 'add-trainee'] },
    { id: 'who-adds', cat: 'trainees', for: ['trainer'], q: 'Can I add or edit a trainee?', a: ['No. Only HR / Admin users can add, edit or delete trainees. Ask HR if a trainee’s name, email, phone or designation needs to change.'], keys: 'add edit trainee trainer permission' },
    { id: 'purpose', cat: 'trainees', q: 'What do New Joiner, Reskilling and Revaluation mean?', a: ['[[New Joiner]] starts in Induction & Onboarding and receives a welcome letter.', '[[Reskilling]] is for existing staff learning a department or skill. They start directly in the chosen department, with no welcome letter and no company-introduction topics.', '[[Revaluation]] re-assesses someone. It starts with the theory test, and the learning steps are skipped once that test is passed.'], keys: 'training purpose type reskilling revaluation new joiner' },
    { id: 'not-in-list', cat: 'trainees', for: ['trainer'], q: 'Why can’t I see a trainee in my list?', a: ['You see only the trainees currently assigned to you. When a trainee is handed over to another trainer they leave your list.', 'If a trainee should be yours, ask HR to check the current owner under [[Edit details]].'], keys: 'missing trainee not assigned list' },
    { id: 'same-name', cat: 'trainees', for: HR, q: 'Why can’t I add two trainees with the same name?', a: ['Each trainee name must be different. Add a middle name or initial to tell them apart.'], keys: 'duplicate name already exists' },
    { id: 'change-phase', cat: 'trainees', for: HR, q: 'Can I change a trainee’s training phase in Edit details?', a: ['No. The phase changes only through a handover. [[Edit details]] is for the name, email, phone, clinic, department, designation, joining date, trainer, owner and status.'], keys: 'change phase stage edit details' },
    { id: 'delete-trainee', cat: 'trainees', for: HR, q: 'How do I delete a trainee?', a: ['Open the trainee and click [[Delete trainee]]. Type the trainee’s name to confirm.', 'To delete several, tick them in the Training directory and click [[Delete selected]]. Deleting removes all training records and cannot be undone.'], keys: 'delete remove trainee bulk' },

    // Stages
    { id: 'steps-order', cat: 'stages', q: 'What are the steps of a department?', a: ['Each department has ten steps in the [[Training stages]] bar: Start, Educate, Content, Theory test, Theory ack, Mentor, Practical, Practical test, Practical ack and Handover.', 'A step opens only when the one before it is complete.'], keys: 'steps order stages flow', link: ['guide', 'stages'] },
    { id: 'cant-complete', cat: 'stages', q: 'Why is “Complete stage & notify trainee” disabled?', a: ['Something in the step is still missing. The line next to the button lists exactly what. Finish those items, save, and the button becomes active.', 'On a test step the button also stays disabled while you have unsaved scores.'], keys: 'button disabled grey complete stage' },
    { id: 'locked-step', cat: 'stages', q: 'A completed step is locked. How do I change it?', a: ['Open the step and click [[Request correction]]. Choose what needs correcting, add the details and click [[Send correction request]].', 'HR decides. If HR approves, that step opens again, and so do all later steps of the same department.'], keys: 'locked correction unlock change completed step', link: ['guide', 'corrections'] },
    { id: 'skip-start', cat: 'stages', q: 'Why is there no Start step for this trainee?', a: ['Reskilling and Revaluation trainees have no welcome letter, so the Start step is not shown.'], keys: 'start step missing welcome letter reskilling' },
    { id: 'need-email', cat: 'stages', q: 'Why does the portal refuse to save a step?', a: ['Every step sends the trainee a confirmation, so the trainee must have an email address. Ask HR to add it under [[Edit details]].'], keys: 'cannot save trainee email required' },

    // Emails
    { id: 'no-email', cat: 'emails', q: 'The trainee says an email did not arrive. What do I do?', a: ['First ask them to check Spam or Junk.', 'On an acknowledgement step, click [[Retry email / renew expired link]]. For other emails, look at the status on the step or on the [[Email delivery]] page.'], keys: 'email not received missing spam junk', link: ['guide', 'emails'] },
    { id: 'link-expired', cat: 'emails', q: 'The trainee’s link has expired. What now?', a: ['A link works for 7 days. On the acknowledgement step click [[Retry email / renew expired link]] to send a fresh one. The trainee should always use the newest email.'], keys: 'expired link 7 days renew' },
    { id: 'trainee-login', cat: 'emails', q: 'Does the trainee have a login?', a: ['No. Trainees never sign in. Everything they do happens through the personal links in their emails.'], keys: 'trainee login password account' },
    { id: 'reminders', cat: 'emails', q: 'Does the portal send reminders automatically?', a: ['No. There are no automatic reminder emails. If a trainee has not acknowledged, contact them, or send the email again from the step.'], keys: 'reminder automatic follow up' },
    { id: 'delivery-status', cat: 'emails', section: 'outbox', q: 'What do the statuses on Email delivery mean?', a: ['Queued and Sending mean the email is on its way. Sent means the mail server accepted it; it can still be in the recipient’s Spam folder.', 'Failed means it was not sent. Delivery uncertain means the server did not confirm, so HR must check the sent mailbox before it is sent again.'], keys: 'queued sending sent failed delivery uncertain status' },

    // Modules
    { id: 'share-module', cat: 'modules', section: 'materials', q: 'How do I share a module with a trainee?', a: ['On the Content step click [[Share]]. In [[Share training document]] choose [[Send via]] Email or WhatsApp and click [[Continue]].', 'By email the portal sends the file and confirms the sharing for you. By WhatsApp you send the file yourself, then tick the box and click [[Save sharing status]].'], keys: 'share document handbook module email whatsapp', link: ['guide', 'modules'] },
    { id: 'whatsapp-auto', cat: 'modules', q: 'Does the portal send WhatsApp messages?', a: ['No. The portal only opens WhatsApp or your phone’s share sheet. You send the file, then confirm it in the portal. Opening WhatsApp or downloading the file is not a confirmation.'], keys: 'whatsapp automatic send message' },
    { id: 'upload-module', cat: 'modules', section: 'materials', q: 'How do I add a new module?', a: ['Open [[Modules & handbooks]] and click [[+ Add module]]. Fill [[Module title]], [[Save for designation]] and [[Training phase]], choose the file and click [[Upload module]].', 'The file must be a PDF or Word document of up to 3 MB. It is then available to every trainee with that designation in that phase.'], keys: 'upload add module pdf word file size' },
    { id: 'share-when', cat: 'modules', q: 'Why can’t I share a module right now?', a: ['Sharing, confirming and the [[Completed]] tick work only while the trainee is on the Content step or the Practical step. Complete the earlier steps first.'], keys: 'cannot share locked content step practical' },
    { id: 'remove-module', cat: 'modules', section: 'materials', q: 'What does “Remove” do on a module?', a: ['[[Remove]] takes the module off this one trainee’s list. Other trainees keep it. Use [[Removed modules]] to bring it back.'], keys: 'remove module restore' },

    // Scores
    { id: 'pass-mark', cat: 'scores', q: 'What is the pass mark?', a: ['7.5 out of 10. Every item in the test must be scored from 1 to 10, and the average must be at least 7.5.'], keys: 'pass mark score minimum 75 percent' },
    { id: 'retest', cat: 'scores', q: 'The score is below the pass mark. How do I retest?', a: ['On the test step click [[Retest / Reset ratings]], then [[Start retest]]. Score the items again and save. The earlier attempt stays in the history.'], keys: 'retest fail below reset ratings' },
    { id: 'module-test', cat: 'scores', section: 'academy', q: 'Should I use “Take module test” in the Sales Academy?', a: ['Not for trainees added through the portal. The portal refuses that test for them. Their knowledge is scored on the Theory test step instead.'], keys: 'module test academy quiz' },
    { id: 'live-score', cat: 'scores', q: 'What is the score bar at the top of the page?', a: ['With no trainee open it shows the average score of everyone you can see. With a trainee open it shows that trainee’s latest score and checklist progress.'], keys: 'live score bar workspace average' },

    // Mentor
    { id: 'assign-mentor', cat: 'mentor', q: 'How do I assign a practical mentor?', a: ['On the Mentor step click [[Assign mentor & email]]. Choose the mentor, set [[Guidance starts]], check the [[Practical guidance plan]] and click [[Assign & send email]].', 'Any active portal user can be the mentor.'], keys: 'assign mentor practical guidance', link: ['guide', 'mentor'] },
    { id: 'who-ticks', cat: 'mentor', q: 'Who can mark practical tasks complete?', a: ['Only the assigned mentor. The trainer and HR can see the progress but cannot tick tasks for the mentor.'], keys: 'mentor tasks mark complete who' },
    { id: 'mentor-page', cat: 'mentor', section: 'mentoring', q: 'I am a mentor. Where are my tasks?', a: ['Open [[My mentor tasks]] in the menu. Click [[Mark complete]] after you have seen the trainee do a task.', 'For tasks from the designation’s training plan you are asked to write what you observed, then click [[Save sign-off]].'], keys: 'mentor my tasks where evidence' },
    { id: 'mentor-disabled', cat: 'mentor', section: 'mentoring', q: 'Why are my mentor buttons disabled?', a: ['The trainee has not reached the practical part yet. Ask the current trainer to complete the earlier steps.'], keys: 'mentor disabled cannot mark' },

    // Handover
    { id: 'who-certifies', cat: 'handover', q: 'Who issues the certificate at the end of a department?', a: ['Only HR / Admin. Until the certificate is issued, the [[+ Add handover]] button stays disabled.'], keys: 'certificate issue who handover disabled' },
    { id: 'do-handover', cat: 'handover', q: 'How do I hand a trainee over?', a: ['On the Handover step click [[+ Add handover]]. Choose the [[Next step]], type the [[Next owner name]] and [[Next owner email]], add a note and click [[Save handover]].', 'Type the next owner’s email exactly as they use it to sign in. The portal gives access to the user with that email.'], keys: 'handover next trainer transfer', link: ['guide', 'handover'] },
    { id: 'share-certificate', cat: 'handover', q: 'How does the trainee get the certificate?', a: ['Issuing a certificate sends the trainee a short notice, not the certificate itself. Click [[Email / WhatsApp certificate]] to send it. By email the PDF is attached.'], keys: 'send certificate pdf email' },

    // Closing
    { id: 'final-options', cat: 'closing', q: 'What are the three choices on the final feedback form?', a: ['[[Save feedback & email trainee]] keeps the trainee in this phase and emails them the feedback.', '[[Confirm & continue to final onboarding email]] moves the trainee forward. It needs training marked Complete and a Good or Excellent rating.', '[[Restart incomplete training]] sends the trainee back to a department. It needs training marked Incomplete.'], keys: 'final feedback save confirm restart', link: ['guide', 'closing'] },
    { id: 'to-management', cat: 'closing', for: HR, q: 'How does management get the final feedback?', a: ['After feedback is saved, HR is notified. Open the trainee and click [[Send feedback to management]].', 'Do this before you confirm and continue: the button is shown only while the trainee is in the final feedback phase.'], keys: 'management feedback forward send' },
    { id: 'not-completed', cat: 'closing', q: 'Assets are recorded but the trainee is not completed. Why?', a: ['The trainee must confirm each asset from their email. Until then the last step shows “Waiting for trainee”.', 'When the last asset is confirmed, onboarding completes by itself. If an email is missing, click [[Resend receipt email]].'], keys: 'asset not completed waiting trainee receipt' },
    { id: 'completion-certificate', cat: 'closing', q: 'When is the completion certificate sent?', a: ['Automatically, when onboarding completes. It is emailed to the trainee as a PDF. HR can use [[Download certificate (PDF)]] or [[Email certificate again]] on the Asset Allotment step.'], keys: 'completion certificate onboarding pdf' },

    // People
    { id: 'add-user', cat: 'people', for: SYS, section: 'users', q: 'How do I add a user?', a: ['Open [[Users & trainers]] and click [[+ Add user]]. Fill the name and email, leave [[Password (optional)]] empty, choose the access and click [[Create user]].', 'The person is emailed a personal link and chooses their own password.'], keys: 'add user invite trainer hr account', link: ['roles', 'sysadmin'] },
    { id: 'who-manages-users', cat: 'people', for: ['hr'], section: 'users', q: 'Why can’t I add or edit users?', a: ['Only the System Admin can add users, change access or send password links. Other HR users can see the list on [[Users & trainers]].'], keys: 'cannot add user edit access' },
    { id: 'disable-user', cat: 'people', for: SYS, section: 'users', q: 'How do I stop someone from signing in?', a: ['Click [[Edit access]] on their row, untick [[Account active]] and save.', 'An account that still owns active trainees cannot be disabled. Hand those trainees over first.'], keys: 'disable user remove access deactivate' },
    { id: 'section-access', cat: 'people', for: SYS, section: 'users', q: 'How do I choose which pages a user sees?', a: ['In [[Edit access]], use [[Section access]]. Each tick is one page in the menu. Pages marked admin can never be given to a trainer.'], keys: 'section access pages menu permission' },

    // Tickets
    { id: 'raise-ticket', cat: 'tickets', for: HR, section: 'tickets', q: 'How do I raise a ticket?', a: ['Open [[Tickets]] and click [[+ Raise ticket]]. Add a title, choose who to assign it to, describe the problem and click [[Raise ticket]]. The assigned person is emailed.'], keys: 'raise ticket help assign', link: ['guide', 'tickets'] },
    { id: 'close-ticket', cat: 'tickets', for: HR, section: 'tickets', q: 'Who can close a ticket?', a: ['Only the person who raised it. The assigned person marks it [[Resolved — request confirmation]]; the person who raised it then chooses [[Confirm solved & close]] or [[Not solved — reopen]].'], keys: 'close ticket confirm reopen' },
    { id: 'ticket-escalation', cat: 'tickets', for: HR, section: 'tickets', q: 'What happens if a ticket is not closed?', a: ['A ticket that is still not closed two hours after it was raised is emailed to the System Admin.'], keys: 'ticket overdue escalation two hours' },

    // Reports
    { id: 'csv', cat: 'reports', section: 'reports', q: 'How do I export a report?', a: ['Open [[Progress & insights]] and click [[Download CSV]]. The file has one row per trainee you can see. [[Print report]] prints the page.'], keys: 'export csv download print report' },
    { id: 'activity', cat: 'reports', section: 'audit', q: 'Where can I see who did what?', a: ['Open [[Activity log]]. Filter by trainee and dates and click [[Apply filters]]. Entries are listed newest first.'], keys: 'history audit activity log who' },
    { id: 'period-filter', cat: 'reports', q: 'What does the Period filter on the Dashboard do?', a: ['It keeps a trainee in the list if they were added, or had any activity, in that period. It does not filter by joining date.'], keys: 'period filter dashboard date' },
  ];

  /* ---------------------------------------------------------------- user guide */
  const guide = [
    { id: 'intro', title: 'Welcome to the HR Portal', summary: 'What the portal is for and who uses it.', blocks: [
      { p: ['The Gleuhr HR Portal takes a person through their training and onboarding, one department at a time. It records what was taught, what was shared, how the trainee scored, and who is responsible next.', 'Three kinds of people work in it. HR / Admin users see every trainee and give the approvals. Trainers see the trainees assigned to them and run the training. A practical mentor confirms hands-on tasks. Trainees do not sign in; they receive emails and confirm from there.'] },
      { h: 'Signing in', steps: ['Open the portal. The screen reads [[Sign in to HR Portal]].', 'Enter your work email and password.', 'The Dashboard opens. You stay signed in for 12 hours.'], note: 'New users receive an email with the button [[Set your password]]. The link works once and expires after 7 days. Passwords need at least 10 characters.' },
      { h: 'If you cannot sign in', p: ['Check the spelling of your email and your password. After 15 wrong attempts sign-in pauses for 15 minutes. Ask the System Admin to email you a password link if you have forgotten it.'] },
    ] },

    { id: 'navigation', title: 'Finding your way around', summary: 'The menu, the header and the tools on every page.', blocks: [
      { h: 'The left menu', p: ['The menu lists the pages your account can open. Workspace pages are for daily work. Management pages are for HR only. Help & guides is always available.'] },
      { h: 'The header', steps: ['[[← Back]] returns to the page you were on.', '[[Notifications]] shows correction requests and training updates. Click [[Mark updates read & close]] when you have read them.', '[[Sign out]] ends your session.'] },
      { h: 'The score bar', p: ['Most pages show a score bar at the top. With no trainee open it reads [[Workspace average]]. With a trainee open it shows that trainee’s score out of 10 and checklist progress. The target is 7.5.'] },
      { h: 'Help while you work', p: ['[[Ask Gleuhr]], at the bottom right, is a short built-in guide in Hindi and English. Hovering over a step in the [[Training stages]] bar shows a short explanation of that step.'] },
      { h: 'When the portal is updated', p: ['A dark bar appears at the top of the page. Click [[Reload now]] to load the new version. You stay on the same page.'] },
    ] },

    { id: 'dashboard', title: 'Dashboard and Trainees', section: 'dashboard', summary: 'Your overview of every trainee you can see.', blocks: [
      { h: 'What the Dashboard shows', p: ['Four cards count your trainees: all trainees, those in training, those completed, and the average days to close. Below them, [[Training insights]] shows average progress, average score, pending checklist topics and drafts waiting for approval.'] },
      { h: 'Filter the list', steps: ['Set [[Period]], [[Clinic]], [[Department]] and [[Type]].', 'Click [[Apply]]. The cards and the table follow your filters.', 'Click [[Reset]] to clear them.'], note: 'Period keeps a trainee if they were added or had any activity in that period. It does not use the joining date.' },
      { h: 'The Training directory', p: ['Each row shows the trainee, the training purpose, the current phase and trainer, checklist progress, the live score, training days and status. Use [[Search name, clinic or designation]] to find someone, then click the name to open their page.'] },
      { h: 'Dashboard or Trainees?', p: ['The Trainees page shows the same directory without the insights card. Use whichever you prefer.'] },
    ] },

    { id: 'add-trainee', title: 'Adding and managing trainees', for: HR, summary: 'Create a trainee, correct details, or delete a record.', blocks: [
      { h: 'Add a new joiner', steps: ['On the Dashboard click [[+ Add new trainee]]. The form [[Add a trainee]] opens.', 'Fill [[Full name]] and [[Email for confirmations]].', 'Add the WhatsApp number: 10 digits for India, or with the country code.', 'Choose [[Clinic name]] and [[Department name]], and set [[Joining date]].', 'Choose the [[Designation]]. If it is missing, click [[+ Add designation]], name it, choose which checklist it should use and click [[Save designation]].', 'Under [[Assigned trainer and name]] choose the trainer.', 'Leave [[Training purpose]] on [[New Joiner]] and click [[Add trainee]].'], outcome: 'The trainee’s page opens on Training stages, in Induction & Onboarding, with a code such as TR-001.' },
      { h: 'Add someone for reskilling or revaluation', steps: ['Fill the form as above.', 'Set [[Training purpose]] to [[Reskilling]] or [[Revaluation]].', 'Choose the department under [[Department / skill to train or reassess]].', 'Click [[Add trainee]].'], outcome: 'The trainee starts directly in the chosen department. There is no welcome letter.' },
      { h: 'Correct a trainee’s details', steps: ['Open the trainee and click [[Edit details]].', 'Change the name, email, phone, clinic, department, designation, joining date, trainer, owner or status.', 'Save.'], note: 'The training phase cannot be changed here. It changes only through a handover.' },
      { h: 'Delete a trainee', steps: ['Open the trainee and click [[Delete trainee]].', 'Type the trainee’s name to confirm.'], note: 'Deleting removes the trainee and all of their training records. It cannot be undone. To delete several at once, tick them in the directory and click [[Delete selected]].' },
    ] },

    { id: 'trainee-page', title: 'The trainee page', section: 'trainees', summary: 'How to read a trainee’s record.', blocks: [
      { h: 'The header', p: ['The top shows the name, code, designation and clinic. [[← All trainees]] returns to the list. [[Trainee feedback]] opens the ratings and answers the trainee has submitted.'] },
      { h: 'The training plan', p: ['For Counsellor, Branch Manager and Regional Head a card offers [[View training plan]] and [[Download plan]]: the day-wise topics, practical tasks and assessment questions for that role.'] },
      { h: 'The roadmap', p: ['The roadmap shows the phases. A completed phase is green with a tick. The current phase is highlighted. New joiners go through Induction & Onboarding, the department phases, then Final Feedback & Confirmation, Onboard Final Email and Asset Allotment.'] },
      { h: 'The step bar', p: ['Under the roadmap, [[Training stages]] shows the ten steps of the current department. Work from left to right. The footer of each step lists what is still missing.'] },
      { h: 'Feedback history', p: ['At the bottom, [[Feedback & connect history]] lists every review and every response the trainee has submitted.'] },
    ] },

    { id: 'stages', title: 'The ten training steps', section: 'trainees', summary: 'What happens in each step of a department.', blocks: [
      { p: ['Every department uses the same ten steps. A step unlocks when the one before it is complete. When you click [[Complete stage & notify trainee]] and then [[Complete & notify]], the step locks and the trainee is emailed.'] },
      { h: '1. Start', p: ['New joiners only. The welcome letter is prepared, approved by HR and sent. See the chapter on the welcome letter.'] },
      { h: '2. Educate', steps: ['Tick each theory topic as you cover it.', 'Click [[Save checklist & notify trainee]].', 'When every topic is ticked and saved, complete the stage.'], outcome: 'Each save emails the trainee a link to review and acknowledge the checklist.' },
      { h: '3. Content', p: ['Share at least one document for this phase and confirm that it was sent. See the chapter on modules.'] },
      { h: '4. Theory test', steps: ['Give each item a [[Score / 10]].', 'Click [[Save evaluation & notify trainee]].', 'Complete the stage.'], note: 'To pass, every item must be scored and the average must be at least 7.5.' },
      { h: '5. Theory ack', p: ['This step belongs to the trainee. They open the email, review their scores and confirm. The page checks by itself; you can also click [[Refresh confirmation]].'] },
      { h: '6. Mentor', p: ['Assign the practical mentor. The mentor confirms each practical task. See the chapter on the practical mentor.'] },
      { h: '7. Practical', p: ['Share and confirm the documents for the practical work, as in the Content step.'] },
      { h: '8. Practical test', p: ['Score each practical criterion from 1 to 10 and save, as in the theory test. The same pass mark applies.'] },
      { h: '9. Practical ack', p: ['The trainee acknowledges the practical result by email.'] },
      { h: '10. Handover', p: ['HR issues the certificate. The trainer or HR then hands the trainee over to the next phase. See the chapter on certificates and handover.'] },
      { h: 'Reskilling and Revaluation', p: ['Reskilling has no Start step. Revaluation begins with the theory test and its acknowledgement; Educate and Content are skipped once the theory test is passed.'] },
    ] },

    { id: 'welcome', title: 'The welcome letter', section: 'trainees', summary: 'Prepare, approve and send a new joiner’s welcome letter.', blocks: [
      { p: ['The welcome letter belongs to the Start step of a new joiner. It is never sent automatically.'] },
      { h: 'Prepare the letter', steps: ['Open the Start step. The card [[Welcome letter]] is shown.', 'Click [[Review & Approve]]. The form [[Welcome letter draft]] opens.', 'Check the recipient, the subject and the letter text.', 'Tick the training plan and saved documents you want to attach, or add files.', 'Trainers click [[Save draft]]. HR clicks [[Save & Review]].'], note: 'Attachments: up to four files, 2 MB in total, PDF or Word only. Files you add are kept for the next trainee with the same designation.' },
      { h: 'Approve the letter', for: HR, steps: ['In [[HR review & approval]] read the letter and attachments.', 'Tick [[I have reviewed the content, recipients and attachments]].', 'Click [[Approve]].'], note: 'If anyone edits the letter after approval, it must be approved again.' },
      { h: 'Send the letter', steps: ['Click [[Send Email]] and confirm with [[Send email]].', 'Or click [[WhatsApp]] to share the documents yourself. This needs a saved phone number.', 'Complete the stage.'], outcome: 'The email carries the personalised welcome letter as a PDF plus the documents you chose.' },
      { h: 'Who can do what', p: ['A trainer or HR can prepare the draft. Only HR can approve it. After approval, anyone who can open the trainee can send it.'] },
    ] },

    { id: 'modules', title: 'Modules & handbooks', section: 'materials', summary: 'The library of training documents, and how to share them.', blocks: [
      { h: 'Find a module', p: ['Open [[Modules & handbooks]]. Choose a trainee to see the modules for that trainee’s designation and current phase. The search finds part of a word and forgives small spelling mistakes.'] },
      { h: 'Share by email', steps: ['On the Content step or the Practical step, click [[Share]] on a module.', 'In [[Share training document]] set [[Send via]] to Email and click [[Continue]].', 'Click [[Send email]].'], outcome: 'The trainee receives the file. Sharing is confirmed for you.' },
      { h: 'Share by WhatsApp', steps: ['Click [[Share]], choose WhatsApp and click [[Continue]].', 'In [[Share approved document]] send the file yourself.', 'Tick the box saying you have sent it and click [[Save sharing status]].'], note: 'Nothing is sent automatically. Opening WhatsApp or downloading the file does not count as sharing. If you forgot to confirm, use [[Confirm shared]].' },
      { h: 'Mark a module complete', p: ['Tick [[Completed]] when the trainee has finished a module. The trainee is asked to rate it.'] },
      { h: 'Add a module', steps: ['Click [[+ Add module]].', 'Fill [[Module title]], [[Save for designation]] and [[Training phase]].', 'Choose a PDF or Word file of up to 3 MB and click [[Upload module]].'], outcome: 'Every current and future trainee with that designation finds it in that phase.' },
      { h: 'Remove a module for one trainee', p: ['[[Remove]] takes a module off one trainee’s list only. [[Removed modules]] brings it back.'] },
    ] },

    { id: 'tests', title: 'Tests and scores', section: 'trainees', summary: 'Scoring a trainee, the pass mark and retests.', blocks: [
      { h: 'Score a test', steps: ['Open the Theory test or Practical test step on the trainee’s page.', 'Read each item and its expected answer.', 'Choose a [[Score / 10]] for every item. The average updates as you go.', 'Click [[Save evaluation & notify trainee]].'], outcome: 'The trainee is emailed the scores. After you complete the stage they are asked to acknowledge the result.' },
      { h: 'The pass mark', p: ['The average must be at least 7.5 out of 10, with every item scored.'] },
      { h: 'The Test centre page', section: 'tests', p: ['[[Test centre]] in the menu is a shortcut. Select a trainee there to open the same test screens.'] },
      { h: 'Retest', steps: ['If the saved average is below 7.5, click [[Retest / Reset ratings]].', 'Click [[Start retest]].', 'Score the items again and save.'], note: 'The earlier attempt is kept in the history.' },
    ] },

    { id: 'mentor', title: 'The practical mentor', section: 'trainees', summary: 'Assigning a mentor and confirming practical tasks.', blocks: [
      { h: 'Assign the mentor', steps: ['On the Mentor step click [[Assign mentor & email]].', 'In [[Assign practical mentor]] choose the mentor and set [[Guidance starts]].', 'Check the [[Practical guidance plan]] and click [[Assign & send email]].'], outcome: 'The mentor receives an email with the plan and the button [[Open my practical tasks]].' },
      { h: 'Confirm tasks, as the mentor', section: 'mentoring', steps: ['Open [[My mentor tasks]].', 'After the trainee has done a task under your guidance, click [[Mark complete]].', 'If [[Verify practical competency]] opens, write what you saw under [[Observed evidence / trainer comment]] and click [[Save sign-off]].'], note: 'Only the assigned mentor can confirm tasks. A confirmed task cannot be un-ticked from this page.' },
      { h: 'Finish the step', p: ['When the mentor has confirmed every required task, the trainer completes the Mentor step. Use [[Update mentor]] to change the mentor or the plan, and [[Send mentor email again]] if the email did not arrive.'] },
    ] },

    { id: 'handover', title: 'Certificates and handover', section: 'trainees', summary: 'Finishing a department and passing the trainee on.', blocks: [
      { h: 'Issue the certificate', for: HR, steps: ['Open the Handover step after the practical acknowledgement is in.', 'Click [[Issue completion certificate]].', 'In [[Issue training certificate]] choose [[Next training phase]] and click [[Issue certificate]].'], note: 'The certificate cannot be issued until the mentor has confirmed all practical tasks.' },
      { h: 'Waiting for the certificate', for: ['trainer'], p: ['Only HR can issue the certificate. Until it exists, [[+ Add handover]] is disabled. Tell HR when the practical acknowledgement is in.'] },
      { h: 'Share the certificate', steps: ['Click [[Email / WhatsApp certificate]].', 'In [[Share training certificate]] choose who to share with and how.', 'Click [[Review sharing]] and send.'] },
      { h: 'Hand over', steps: ['Click [[+ Add handover]]. The form [[Handover]] opens.', 'Choose the [[Next step]].', 'Type [[Next owner name]] and [[Next owner email]].', 'Write the [[Additional note for next owner]].', 'Leave the action on [[Send email & hand over]] and click [[Save handover]].'], outcome: 'The trainee moves to the next phase and the next owner. The next owner is emailed the training summary. The trainee is told about the handover and asked to rate the training.', note: 'Type the next owner’s email exactly as they use it to sign in. [[Hand over without email]] moves the trainee without emailing; [[Save draft only]] changes nothing yet.' },
    ] },

    { id: 'corrections', title: 'Correcting a locked step', section: 'trainees', summary: 'How to change something in a completed step.', blocks: [
      { h: 'Request a correction', steps: ['Open the completed step and click [[Request correction]].', 'Choose what needs correcting and write the details.', 'Click [[Send correction request]].'], outcome: 'HR is emailed. The step stays locked until HR decides.' },
      { h: 'Approve or reject', for: HR, steps: ['Open [[Notifications]] or [[Approve corrections]].', 'Click [[Review & approve]] on the request.', 'In [[Review correction request]] choose the decision and click [[Approve & unlock]] or [[Reject request]].'], note: 'Approving re-opens that step and every later step of the same department, including the certificate.' },
    ] },

    { id: 'closing', title: 'Closing the journey', section: 'trainees', summary: 'Final feedback, the final onboarding email and assets.', blocks: [
      { h: 'Final Feedback & Confirmation', steps: ['Fill [[Overall rating]], [[Training completion]], [[Strengths]], [[Training gaps / support needed]] and [[Final feedback]].', 'Choose the [[Next action]].', 'For the second and third choices, pick the [[Person responsible for the next step]].', 'Save.'], note: '[[Confirm & continue to final onboarding email]] needs training marked Complete and a Good or Excellent rating. [[Restart incomplete training]] needs training marked Incomplete.' },
      { h: 'Send the feedback to management', for: HR, steps: ['After feedback is saved with [[Save feedback & email trainee]], a status block appears above the form.', 'Click [[Send feedback to management]].'], note: 'If no management email is saved yet, the block offers [[Email & HR settings]]. This button is shown only until management emails are saved.' },
      { h: 'Onboard Final Email', steps: ['On the card [[Final onboarding email]] click [[Generate draft]] and save the draft.', 'HR clicks [[Review & approve]] and approves.', 'Click [[Send onboarding email]].'], outcome: 'When the email is sent, the trainee moves to Asset Allotment.' },
      { h: 'Asset Allotment', for: HR, steps: ['Click [[Record assets / no assets]].', 'In [[Asset handover]] fill the asset details and the handover date, or the reason no assets apply.', 'The trainee confirms each asset from their email.'], outcome: 'When the last asset is confirmed, onboarding completes by itself and the completion certificate is emailed to the trainee.', note: 'If a receipt email is missing, click [[Resend receipt email]]. The earlier link stops working.' },
    ] },

    { id: 'academy', title: 'Sales Academy', section: 'academy', summary: 'Sales lessons for trainees in Sales Training.', blocks: [
      { p: ['The Sales Academy shows [[The golden ten]], [[Your weekly rhythm]] and [[Learning modules]]. Modules appear for a trainee who is in the Sales Training phase and whose designation uses the Academy.'] },
      { h: 'Work through a module', steps: ['Select the trainee.', 'Click [[Open module]].', 'Read the lesson with the trainee.', 'Complete the scenario exercise and click [[Save exercise & see feedback]].', 'Click [[Mark module completed]].'] },
      { h: 'Module tests', p: ['Do not use [[Take module test]] for trainees added through the portal. The portal refuses it; knowledge is scored on the Theory test step.'] },
    ] },

    { id: 'resources', title: 'Resources & SOPs', section: 'resources', summary: 'Reference material you can read and share.', blocks: [
      { h: 'Read and share', steps: ['Open [[Resources & SOPs]].', 'Click [[Read material]] or [[Open resource]].', 'To share, click [[Share with trainee]], choose the trainee and how to send, tick the review box and continue.'], note: 'A resource can be shared only while the trainee is on the Content or Practical step.' },
      { h: 'Add a resource', for: HR, p: ['Click [[+ Add resource]]. A resource cannot be edited or deleted afterwards, so check it before saving.'] },
    ] },

    { id: 'reports', title: 'Progress, activity and history', section: 'reports', summary: 'Reports, the activity log and exports.', blocks: [
      { h: 'Progress & insights', p: ['This page shows training time, completion by department, learning activity and [[Coaching priorities]]: trainees with pending topics or scores below 7. Click [[Download CSV]] for a file with one row per trainee, or [[Print report]].'] },
      { h: 'Activity log', section: 'audit', p: ['The [[Activity log]] records who did what and when, newest first. Filter by trainee and dates and click [[Apply filters]]. Trainers see entries about their own trainees.'] },
    ] },

    { id: 'emails', title: 'Emails and Email delivery', section: 'outbox', summary: 'What the portal sends and how to check it.', blocks: [
      { h: 'What is sent', p: ['The portal emails trainees each time a checklist or test is saved, a step is completed, a document is shared, a certificate is issued or a handover happens. It emails trainers and mentors when a trainee is assigned to them. There are no automatic reminders.'] },
      { h: 'Check an email', p: ['Open [[Email delivery]]. Each row shows the subject, the recipient, the status and the date. Sent means the mail server accepted it. HR sees every email; trainers see the emails addressed to them.'] },
      { h: 'Test that sending works', for: HR, steps: ['Click [[Send test email with PDF]].', 'Type a recipient and click [[Send test email]].'] },
      { h: 'Trainee acknowledgement emails', p: ['On an acknowledgement step, [[Retry email / renew expired link]] sends the email again with a fresh link.'] },
    ] },

    { id: 'connect', title: 'HR head connect and Management connect', for: HR, section: 'hrconnect', summary: 'Optional reviews HR and management can give at any time.', blocks: [
      { h: 'HR head connect', steps: ['Open [[HR head connect]] and choose a trainee.', 'Click [[Give feedback]] and answer the five questions.', 'Click [[Save assessment & email trainee]].'], outcome: 'The trainee is emailed the assessment with a link to acknowledge it. The page shows that the feedback was sent and whether it was acknowledged.' },
      { h: 'Management connect', section: 'mgmtconnect', steps: ['Open [[Management connect]] and choose a trainee.', 'Click [[Give feedback]] and answer the five questions.', 'Click [[Save assessment]].'], outcome: 'The review is saved in the trainee’s record. It is not emailed to the trainee.' },
      { h: 'History', p: ['[[Feedback & connect history]] lists every review. Use [[View answers]] to read one, and [[Email assessment to trainee]] to send an HR assessment again.'] },
    ] },

    { id: 'tickets', title: 'Tickets', for: HR, section: 'tickets', summary: 'Ask another HR user for help and track it to the end.', blocks: [
      { h: 'Raise a ticket', steps: ['Open [[Tickets]] and click [[+ Raise ticket]].', 'Add a title, choose who to assign it to and describe the problem.', 'Click [[Raise ticket]].'], outcome: 'The assigned person is emailed.' },
      { h: 'Work on a ticket assigned to you', steps: ['Open the ticket with [[View ticket]].', 'Choose [[Work in progress]], write an update and click [[Save update]].', 'When done, choose [[Resolved — request confirmation]].'] },
      { h: 'Close a ticket you raised', steps: ['Open the ticket.', 'Choose [[Confirm solved & close]], or [[Not solved — reopen]].'], note: 'Only the person who raised a ticket can close it. A ticket still open after two hours is emailed to the System Admin.' },
    ] },

    { id: 'templates', title: 'Training templates', for: HR, section: 'templates', summary: 'The lists that decide what appears in each trainee’s training.', blocks: [
      { p: ['The page [[Templates & lists]] holds four tables: the checklist topics, the practical scoring criteria, the assessment questions, and the lists of stages, designations and rating points.'] },
      { h: 'Change a template', steps: ['Choose the table.', 'Click [[+ Add row]], or Edit on a row, and save.', 'Click [[Sync trainee rows]].'], outcome: 'Sync adds the missing items to existing trainees who have reached that phase. It never removes or resets saved work.', note: 'For Counsellor, Branch Manager and Regional Head the supplied training plan provides the department topics. Check a trainee’s page after editing templates for those roles.' },
    ] },

    { id: 'users', title: 'Users and access', for: HR, section: 'users', summary: 'Who can sign in and which pages they see.', blocks: [
      { h: 'The list', p: ['[[Users & trainers]] lists everyone who can sign in, with their role and whether they have full or custom access.'] },
      { h: 'Add a user', for: SYS, steps: ['Click [[+ Add user]].', 'Fill the name and email. Leave [[Password (optional)]] empty.', 'Choose the access and click [[Create user]].'], outcome: 'The person is emailed a personal link and chooses their own password.' },
      { h: 'Change a user', for: SYS, steps: ['Click [[Edit access]].', 'Change the name, role or [[Section access]], or untick [[Account active]].', 'Save.'], note: 'An account that still owns active trainees cannot be disabled.' },
      { h: 'Password help', for: SYS, p: ['Click [[Email password link]] to send someone a fresh link, or [[Resend invitation]] if they never set a password.'] },
      { h: 'If you are not the System Admin', for: ['hr'], p: ['You can see the list. Only the System Admin can add users, change access or send password links.'] },
    ] },

    { id: 'trainee-side', title: 'What the trainee sees', summary: 'The trainee’s side of the portal, so you can guide them.', blocks: [
      { p: ['A trainee has no login. Gleuhr HR emails them at the address on their record. Most emails have one button, [[Review & acknowledge]], which opens a personal page.'] },
      { h: 'What they do', steps: ['Open the email and click the button.', 'Read what was recorded.', 'Tick the confirmation box and click [[Confirm acknowledgement]].'], note: 'A link is personal, works for 7 days and should not be forwarded. If it has expired, send the email again from the step.' },
      { h: 'Feedback requests', p: ['After a module or a department the trainee is asked to give 1 to 5 stars and answer five short questions. HR reads the answers under [[Trainee feedback]].'] },
      { h: 'Steps that wait for the trainee', p: ['Theory ack, Practical ack and each asset receipt cannot be completed for the trainee. Training waits until they confirm.'] },
    ] },

    { id: 'practice', title: 'Good practice', summary: 'Habits that keep training moving.', blocks: [
      { steps: ['Check the trainee’s email address before you start. Every step depends on it.', 'Save a checklist or a test before you complete the stage.', 'Confirm sharing only after you have really sent the document.', 'Tell HR as soon as the practical acknowledgement is in, so the certificate can be issued.', 'Write a clear handover note. The next trainer reads it first.', 'Type the next owner’s email exactly as they sign in.', 'Do not forward a trainee’s personal link to anyone else.', 'If a step needs changing, request a correction rather than working around it.'] },
    ] },
  ];

  /* --------------------------------------------------------------- role guides */
  const roles = [
    { id: 'sysadmin', name: 'System Admin', for: SYS, who: 'The one HR account that controls who can use the portal. It can do everything an HR / Admin user can do.',
      access: ['Every page, always. Nobody can switch a page off for this account.', 'Every ticket in the portal, not only its own.'],
      can: ['Add users and email them a set-password link.', 'Change a user’s name, role and pages, or disable the account.', 'Send a password link to someone who forgot their password.', 'Add an update to any ticket.', 'Everything in the HR / Admin guide.'],
      limits: ['Cannot disable an account that still owns active trainees.', 'Cannot remove its own admin access or its own access to Users & trainers.', 'On tickets raised and assigned between other people, can only add an update.', 'Cannot mark practical tasks complete unless it is the assigned mentor.'],
      workflows: [
        { title: 'Add a user', steps: ['Open [[Users & trainers]] and click [[+ Add user]].', 'In [[Add user / trainer]] fill the name and email.', 'Leave [[Password (optional)]] empty.', 'Choose the access: trainer, or HR/admin.', 'Click [[Create user]].'], outcome: 'The person is emailed a link, sets their own password and can sign in.' },
        { title: 'Choose a user’s pages', steps: ['Click [[Edit access]] on the user’s row.', 'Under [[Section access]] tick the pages they should see. [[Select all]] and [[Clear all]] help.', 'Save.'], outcome: 'Unticked pages disappear from that user’s menu. Pages marked admin cannot be given to a trainer.' },
        { title: 'Disable a user', steps: ['Click [[Edit access]].', 'Untick [[Account active]] and save.'], outcome: 'The person can no longer sign in. Their history stays.' },
        { title: 'Help someone who forgot their password', steps: ['Click [[Email password link]] on their row.', 'Click [[Send link]].'], outcome: 'They choose a new password. The old one works until then.' },
      ] },

    { id: 'hr', name: 'HR / Admin', for: HR, who: 'A user added with HR/admin access. Sees every trainee and gives the approvals.',
      access: ['All Workspace pages, for every trainee.', 'The Management pages: Users & trainers (view), HR head connect, Management connect, Tickets and Training templates.', 'Only the pages the System Admin has left switched on for your account.'],
      can: ['Add, edit and delete trainees.', 'Do everything a trainer can do, for any trainee.', 'Move any trainee to a different trainer or practical mentor with [[Transfer trainer / mentor]].', 'Approve welcome letters and the final onboarding email.', 'Issue the certificate at the end of a department.', 'Approve or reject correction requests.', 'Send final feedback to management.', 'Record assets.', 'Give HR head connect and Management connect reviews.', 'Raise and work on tickets, edit training templates, add resources and send a test email.'],
      limits: ['Cannot add users, change access or send password links. That is the System Admin.', 'Cannot mark practical tasks complete unless you are the assigned mentor.', 'Sees only tickets you raised or were assigned.'],
      workflows: [
        { title: 'Add a trainee', steps: ['Click [[+ Add new trainee]] on the Dashboard.', 'Fill the form [[Add a trainee]], including the email and the assigned trainer.', 'Click [[Add trainee]].'] },
        { title: 'Approve a welcome letter', steps: ['Open the Start step and click [[Review & Approve]].', 'Check the letter and click [[Save & Review]].', 'Tick the review box and click [[Approve]].', 'Click [[Send Email]].'] },
        { title: 'Issue a certificate', steps: ['Open the Handover step.', 'Click [[Issue completion certificate]], then [[Issue certificate]].'], outcome: 'The trainer can now hand the trainee over.' },
        { title: 'Decide a correction request', steps: ['Open [[Notifications]].', 'Click [[Review & approve]].', 'Click [[Approve & unlock]] or [[Reject request]].'] },
        { title: 'Close a trainee’s onboarding', steps: ['Save the final feedback and click [[Send feedback to management]].', 'Choose [[Confirm & continue to final onboarding email]].', 'Approve and send the final onboarding email.', 'Click [[Record assets / no assets]].'], outcome: 'Onboarding completes by itself when the trainee has confirmed every asset.' },
      ] },

    { id: 'trainer', name: 'Trainer', for: ['sysadmin', 'hr', 'trainer'], who: 'A user added with trainer access. Runs the training of the trainees assigned to them.',
      access: ['The Workspace pages the System Admin has left switched on.', 'Only the trainees currently assigned to you. Reports, the activity log and email delivery are limited to them.'],
      can: ['Take a trainee through the ten steps of a department.', 'Hand a trainee, or the practical mentor’s tasks, to another trainer with [[Transfer trainer / mentor]]; completed work is kept and everyone involved is emailed.', 'After a handover or a transfer you keep a view-only window on the trainee, and the finished department stays listed under Completed departments for you and the new trainer.', 'Prepare a welcome letter draft and send it after HR approves.', 'Share modules and resources and confirm the sharing.', 'Score the theory and practical tests, and retest.', 'Assign the practical mentor.', 'Share an issued certificate and hand the trainee over.', 'Upload a module.', 'Request a correction of a locked step.', 'Submit the trainer review.'],
      limits: ['Cannot add, edit or delete trainees.', 'Cannot approve a welcome letter or the final onboarding email.', 'Cannot issue the certificate, so cannot hand over until HR has issued it.', 'Cannot approve correction requests.', 'Cannot record assets.', 'Cannot open the Management pages.'],
      workflows: [
        { title: 'Teach and record the theory', steps: ['Open the trainee and the Educate step.', 'Tick the topics and click [[Save checklist & notify trainee]].', 'Click [[Complete stage & notify trainee]].'] },
        { title: 'Share a document', steps: ['On the Content step click [[Share]].', 'Choose Email or WhatsApp and click [[Continue]].', 'By WhatsApp, send it yourself and click [[Save sharing status]].'] },
        { title: 'Score a test', steps: ['Give every item a [[Score / 10]].', 'Click [[Save evaluation & notify trainee]].', 'Complete the stage, then wait for the trainee to acknowledge.'] },
        { title: 'Assign the mentor', steps: ['On the Mentor step click [[Assign mentor & email]].', 'Choose the mentor and click [[Assign & send email]].'] },
        { title: 'Hand over', steps: ['Wait for HR to issue the certificate.', 'Click [[+ Add handover]].', 'Fill the next step, the next owner and a note, and click [[Save handover]].'], outcome: 'The trainee leaves your list and belongs to the next owner.' },
        { title: 'Give your review', steps: ['Open [[Feedback & connect history]] at the bottom of the trainee page.', 'Click [[Trainer review]], answer the four questions and click [[Save assessment]].'] },
      ] },

    { id: 'mentor', name: 'Practical mentor', who: 'Any portal user chosen to guide a trainee’s practical tasks in one department. It is an assignment, not a separate login.',
      access: ['The page [[My mentor tasks]], which lists the trainees you currently mentor.', 'The trainee you currently mentor also appears on your [[Trainees]] page, as view-only.', 'Your own account’s other pages stay as they are.'],
      can: ['See the practical tasks and the guidance plan for each trainee you mentor.', 'Pass your mentor tasks to someone else with [[Transfer to another mentor]]; tasks already confirmed stay confirmed.', 'Mark each task complete after you have seen the trainee do it.', 'Record what you observed for tasks from the designation’s training plan.'],
      limits: ['Cannot mark tasks until the trainee has reached the practical part.', 'Cannot un-tick a confirmed task from the mentor page.', 'You can open the trainee you mentor from [[Trainees]] to follow their stage and progress, but the page is view-only: changes are made by the trainer or HR.'],
      workflows: [
        { title: 'Confirm a practical task', steps: ['Open [[My mentor tasks]].', 'Click [[Mark complete]] next to the task.', 'If asked, write the evidence and click [[Save sign-off]].'], outcome: 'The trainee is emailed. When the last task is confirmed, the trainer and HR get a “Mentor tasks completed” notification and email, and the trainer can complete the Mentor step.' },
      ] },

    { id: 'trainee', name: 'Trainee', who: 'The person being trained. A trainee has no login; share this page with them or read it out. Use Print to give them a copy.',
      access: ['No portal pages. Only the personal pages opened from their emails.'],
      can: ['Review and acknowledge checklists, completed steps and shared documents.', 'Review test scores and acknowledge them.', 'Rate a module or a department and answer five short questions.', 'Confirm receipt of each asset.'],
      limits: ['A link works for 7 days and should not be forwarded.', 'The theory and practical acknowledgements, and each asset receipt, must be confirmed by the trainee. Nobody can do it for them.'],
      workflows: [
        { title: 'Acknowledge an email', steps: ['Open the email from Gleuhr HR and click [[Review & acknowledge]].', 'Read the details.', 'Tick the box and click [[Confirm acknowledgement]].'] },
        { title: 'If an email is missing', steps: ['Check Spam or Junk.', 'Ask your trainer to send it again.'] },
      ] },
  ];

  /* ----------------------------------------------------------- troubleshooting */
  const troubleshooting = [
    { id: 'ts-email', problem: 'A trainee did not receive an email', cause: 'It is usually in Spam, was sent to an old address, or the link has expired.', fix: ['Ask the trainee to check Spam or Junk.', 'Check the trainee’s email address on their record. HR can correct it under [[Edit details]].', 'On an acknowledgement step click [[Retry email / renew expired link]].', 'Look at the status on [[Email delivery]].'] },
    { id: 'ts-complete', problem: 'I cannot complete a stage', cause: 'A requirement of the step is missing, or there are unsaved changes.', fix: ['Read the line next to [[Complete stage & notify trainee]]. It lists what is missing.', 'Save the checklist or the test first.', 'On an acknowledgement step, wait for the trainee to confirm.'] },
    { id: 'ts-handover', problem: 'The handover button is disabled', cause: 'The certificate for this department has not been issued yet.', fix: ['Make sure the Practical ack step is complete.', 'Ask HR to issue the certificate.'] },
    { id: 'ts-share', problem: 'I cannot share or confirm a module', cause: 'The trainee is not on the Content or Practical step, or has no valid email.', fix: ['Complete the earlier steps.', 'For email sharing, ask HR to add a valid trainee email.'] },
    { id: 'ts-mentor', problem: 'The mentor cannot mark tasks', cause: 'The trainee has not reached the practical part, or a different user is the assigned mentor.', fix: ['Complete the steps before Mentor.', 'Check who is assigned on the Mentor step. Use [[Update mentor]] to change it.'] },
    { id: 'ts-assets', problem: 'Assets are recorded but onboarding is not completed', cause: 'The trainee has not confirmed every asset.', fix: ['Ask the trainee to open each asset email and confirm.', 'Click [[Resend receipt email]] for any they cannot find.'] },
    { id: 'ts-old', problem: 'A screen looks different from this guide', cause: 'Your browser tab is running an older version of the portal.', fix: ['Click [[Reload now]] on the dark bar at the top, or refresh the page.'] },
    { id: 'ts-signin', problem: 'I cannot sign in', cause: 'A wrong password, a disabled account, or too many attempts.', fix: ['Check your email and password.', 'Wait 15 minutes if you saw a message about too many attempts.', 'Ask the System Admin to email you a password link.'] },
    { id: 'ts-database', problem: 'The portal says the database is temporarily unavailable', cause: 'The portal cannot reach its database at the moment.', fix: ['Wait a minute and try again. Your saved work is not lost.', 'If it continues, tell the System Admin.'] },
    { id: 'ts-user-link', for: SYS, problem: 'A new user did not get their invitation', cause: 'The email is in Spam, or the address was typed incorrectly.', fix: ['Ask them to check Spam or Junk.', 'On [[Users & trainers]] click [[Resend invitation]].'] },
  ];

  /* ------------------------------------------------------------- common errors */
  const errors = [
    { msg: 'Email or password is incorrect', means: 'The email or password does not match, or the account is disabled.', fix: 'Check both and try again. Ask the System Admin for a password link if needed.' },
    { msg: 'Too many attempts. Try again in 15 minutes.', means: 'There were 15 wrong passwords from your network.', fix: 'Wait 15 minutes, then sign in with the correct password.' },
    { msg: 'This trainee is not assigned to you', means: 'The trainee now belongs to another trainer.', fix: 'Ask HR who the current owner is.' },
    { msg: 'Add the trainee email before saving; confirmation email is required.', means: 'The trainee has no email address.', fix: 'Ask HR to add it under Edit details.' },
    { msg: 'Rate every evaluation item from 1 to 10', means: 'One or more test items have no score.', fix: 'Score every item, then save again.' },
    { msg: 'Trainer approval is required for this material', means: 'The document has not been shared with this trainee yet.', fix: 'Use Share on the module first.' },
    { msg: 'Confirm that you have actually sent this document', means: 'The confirmation box was not ticked.', fix: 'Send the document, tick the box, then save.' },
    { msg: 'Only the assigned current-phase mentor can complete these tasks', means: 'You are not the mentor for this trainee’s current department.', fix: 'Ask the trainer who is assigned, or to assign you.' },
    { msg: 'HR/Management must approve this exact draft before sharing or sending', means: 'The letter is not approved, or it was edited after approval.', fix: 'Ask HR to review and approve it again.' },
    { msg: 'Use up to four files, total 2 MB', means: 'The letter has too many or too large attachments.', fix: 'Remove a file or use smaller ones.' },
    { msg: 'Upload a PDF, DOC or DOCX file', means: 'The module file is of another type.', fix: 'Save the document as PDF or Word and upload again.', section: 'materials' },
    { msg: 'Use the current training stage to update these records', means: 'This older screen is not used for trainees added through the portal.', fix: 'Do the work on the trainee’s Training stages instead.' },
    { msg: 'A request is already awaiting admin approval', means: 'A correction request for this step is already open.', fix: 'Wait for HR to decide.' },
    { msg: 'This link has expired. Ask your trainer for a new link.', means: 'The trainee’s link is older than 7 days.', fix: 'Send the email again from the step.' },
    { msg: 'The database is temporarily unavailable. Please retry shortly.', means: 'The portal cannot reach its database right now.', fix: 'Wait a minute and try again. Tell the System Admin if it continues.' },
    { msg: 'A trainee with this name already exists', for: HR, means: 'Trainee names must be different.', fix: 'Add a middle name or an initial.' },
    { msg: 'Wait for email sending to finish', for: HR, means: 'An email for that trainee is still being sent.', fix: 'Try the delete again in a minute.' },
    { msg: 'Ticket changed. Refresh and try again.', for: HR, section: 'tickets', means: 'Someone else updated the ticket while you had it open.', fix: 'Open the ticket again and repeat your update.' },
    { msg: 'Only the System Admin can manage user access', for: HR, section: 'users', means: 'Your account cannot add or change users.', fix: 'Ask the System Admin.' },
    { msg: 'Reassign active trainees before disabling this account', for: SYS, section: 'users', means: 'The user still owns active trainees.', fix: 'Hand those trainees over to someone else, then disable the account.' },
    { msg: 'This link has expired or was already used. Ask HR to send a new one.', for: SYS, section: 'users', means: 'A set-password link was used before or is older than 7 days.', fix: 'Send the person a new link from Users & trainers.' },
  ];

  /* ----------------------------------------------------------- important notes */
  const notices = [
    { title: 'Trainees have no login', body: 'Everything a trainee does happens through personal links in their emails. A link works for 7 days.' },
    { title: 'The trainee’s email is essential', body: 'Every step sends a confirmation. Without a correct email address the portal refuses to save.' },
    { title: 'No automatic reminders', body: 'The portal does not chase anyone. Follow up yourself, or send the email again.' },
    { title: 'WhatsApp is always manual', body: 'The portal opens WhatsApp. You send the file and then confirm it in the portal.' },
    { title: 'The pass mark is 7.5 out of 10', body: 'It applies to the theory test and the practical test of every department.' },
    { title: 'Only HR issues certificates', body: 'A trainer cannot hand over until HR has issued the department certificate.' },
    { title: 'Treat trainee records as private', body: 'They hold names, contact details and assessments. Do not forward a trainee’s personal link.' },
  ];

  root.HELP_CONTENT = { categories, faqs, guide, roles, troubleshooting, errors, notices };
})(globalThis);
