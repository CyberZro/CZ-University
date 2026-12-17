import { blank, begin, checkOut, clean, civil, finish, recommend } from './core.mjs';
import { vault, derive, decode, seal } from './vault.mjs';
import { h, p, section, row, field, input, title, btn, ratings } from './ui.mjs';

import { setup } from './setup.mjs';
import { todayTask } from './plan.mjs';
import { topic } from './bank.mjs';

import { draw, quizView, queue } from './practice.mjs';
import * as ui from './ui.mjs';
import { calendar, ledger, accountability } from './calendar.mjs';
import { tutor } from './mentor.mjs';
const app = document.getElementById('app');
const error = document.getElementById('error');
let state, record, keys, busy = false, page = 'Today';
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const lock = () => location.reload();

function display(...views) {
  app.replaceChildren(...views.flat().filter(Boolean));
  error.textContent = '';
  app.focus();
}
async function run(fn) {
  if (busy) return;
  busy = true;
  app.inert = true;
  try { await fn(); }
  catch (e) { error.textContent = e.message || 'Unable to complete that action.'; }
  finally { busy = false; app.inert = false; app.focus(); }
}
async function commit(draft) {
  const next = await seal(keys,draft,(record?.rev ?? 0)+1);
  record = await vault(record,next);
  state = draft;
}
function save(change, dest = page) {
  return run(async () => {
    const draft = structuredClone(state);
    clean(draft,Date.now());
    change(draft,Date.now());
    await commit(draft);
    go(dest);
  });
}
function unlock() {
  const pass = input('password','',{autocomplete:'off',maxlength:256});
  const confirm = input('password','',{autocomplete:'off',maxlength:256});
  display(h('div',{class:'eyebrow'},'CZ UNIVERSITY   /   STUDY COACH'),
    h('h1',{},record ? 'Welcome back.' : 'Make tomorrow easier.'),
    section(p('Keep a personal study plan and optional check-ins encrypted in this app on this device. Clearing site data or losing the passphrase loses access. No cloud backup.'),
      field('Private passphrase · 12+ characters',pass),
      !record && field('Repeat passphrase',confirm),
      btn(record ? 'Unlock study coach' : 'Create private profile',()=>run(async()=>{
        if (!record && pass.value !== confirm.value) throw Error('The passphrases differ.');
        keys = await derive(pass.value,record?.salt);
        try { state = record ? await decode(keys,record) : blank(zone()); }
        catch { throw Error('Could not unlock. Check the passphrase and saved data.'); }
        const before = state.ratings;
        clean(state,Date.now());
        if (!record || before !== state.ratings) await commit(state);
        go('Today');
      }),true)));
}
function privacy(s) {
  const r = ratings(s.ratings?.values);
  const check = input('text','',{autocomplete:'off'});
  return [section(title('In-app accountability'),p('Show reminders when opening Today. No notifications leave the app.'),
    btn(s.muted?'Show reminders':'Mute reminders',()=>save(d=>{d.muted=!d.muted;}))),
    section(title('Optional cases'),p('One offer at the start of an opted-in block. Maximum two per day, from 08:00 to 20:00. The clock follows '+s.zone+'.'),
    btn(s.surprises?'Mute surprises':'Allow surprise checks',()=>save(d=>{d.surprises=!d.surprises;})),
    btn(s.protected?'End protected time':'Protect an exam or a break',()=>save(d=>{d.protected=!d.protected;}))),
    section(title('Latest check-in'),p(s.ratings ? 'Saved for ' + s.ratings.day : 'No ratings retained.'),
    r.view,btn('Update check-in',()=>save((d,n)=>checkOut(d,r.read(),n,true),'Today')),
    btn('Erase ratings',()=>save(d=>{ d.ratings = null; },'Today'))),
    section(title('Delete this practice profile'),p('Erases this local practice history, notes and calendar. Your official course is separate.'),
      field('Type ERASE to confirm',check),btn('Delete profile',()=>run(async()=>{
        if (check.value !== 'ERASE') throw Error('Type ERASE to delete this profile.');
        await vault(record,null); lock();
      })))];
}
function classroom(s, now, day) {
  if (!s.plan) return setup(s,now,day,save);
  const c = s.current;
  if (c) {
    if (s.quiz) return quizView(s,now,save,ui);
    const actual = input('number','',{min:0,max:c.minutes});
    const r = ratings();
    return [section(title(topic(c.topic).title),p(topic(c.topic).lesson),p(topic(c.topic).hint),btn('Explain this with Mentor',()=>go('Mentor')),
      p('Opened ' + c.day + ' · ' + c.minutes + ' min planned. Reconcile any breaks or restarts yourself.')),
      quizView(s,now,save,ui),
      section(title('Close this session'),field('Minutes actually studied · enter 0 to cancel',actual),r.view,
        btn('Save and finish',()=>save((d,n)=>finish(d,n,actual.valueAsNumber,r.read())),true))];
  }
  const task = todayTask(s,day);
  const reminder = s.muted ? null : accountability(s,now,go);
  const upcoming = ledger(s).filter(x=>x.date>day && x.remaining && x.status!=='Skipped')
    .sort((a,b)=>a.date.localeCompare(b.date))[0];
  const tomorrow = upcoming ? recommend(s,upcoming.date,upcoming.remaining,now) : null;
  const preview = section(title(upcoming ? 'Next · '+upcoming.date : 'End of plan'),
    p(upcoming ? topic(upcoming.topic).title+' · '+tomorrow.minutes+' min · '+tomorrow.why : 'Review your work before choosing your next goal.'),
    p('Time recorded · '+s.sessions.reduce((a,x)=>a+x.actual,0)+' min'));
  if (!task || task.minutes < 5) return [reminder,section(title(s.plan.goal),p(task ? 'Less than five minutes remain. Leave the balance open.' : 'No block remaining today.')),preview];
  const advice = recommend(s,day,task.minutes,now);
  const minutes = input('number',advice.minutes,{min:5,max:task.minutes});
  return [h('section',{class:'rule'},h('small',{},day + '  /  ' + s.zone),title(topic(task.topic).title),p(s.plan.order.find(o=>o.id===task.topic).move+' · '+s.plan.time),
    h('p',{class:'stat'},task.minutes + ' planned → ' + advice.minutes + ' min suggested'),
    p(advice.why + ' ' + advice.cue),field('Choose your minutes',minutes),
    btn('Start studying',()=>save((d,n)=>{
      if (civil(n,d.zone).day !== day) throw Error('The date changed. Refresh Today.');
      begin(d,n,minutes.valueAsNumber,task.id,task.topic,task.minutes);
      draw(d,n,true);
    }),true)),reminder,preview];
}
function history(s,now,day) {
  if (!s.plan) return p('Set up a plan first.');
  const attempts = s.drills ?? [];
  return [section(title('Recall schedule'),p('Practice checks are separate from course exams. Each review uses three minutes of a 15-minute daily budget.'),
    queue(s,day).map(x=>p(x.due+' · '+topic(x.id).title+' · '+x.reason))),
    section(title('First answers and repeats'),!attempts.length && p('No cases answered yet.'),
    attempts.map((a,i)=>h('details',{},h('summary',{},a.day+' · '+topic(a.id).title+' · '+
      (a.disputed?'On hold':a.correct?'Correct':'Missed')),
      p(topic(a.id).items[a.variant][0]),p(topic(a.id).items[a.variant][4]),
      p((a.probability===null?'Prediction skipped':a.probability+'% predicted')+' · '+(a.hint?'Hint used':a.repeat?'Repeat':'Independent')),
      a.disputed && btn('Restore original result',()=>save(d=>{d.drills[i].disputed=false;})))))];
}
function go(dest) {
  page = dest;
  const now = Date.now(), day = civil(now,state.zone).day;
  const pages = { Today:classroom, Review:history, Calendar:calendar, Mentor:tutor, Privacy:privacy };
  const nav = h('nav',{'aria-label':'Personal study'},Object.keys(pages).map(k=>
    h('button',{click:()=>go(k),'aria-current':k===page?'page':null},k)),btn('Lock',lock));
  display(nav,h('h1',{},!state.plan && page==='Today' ? 'Build your plan' : page),pages[page](state,now,day,save,go));
}
run(async()=>{ record = await vault(); unlock(); });
