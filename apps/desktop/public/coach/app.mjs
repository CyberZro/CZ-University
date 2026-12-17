import { blank, begin, checkOut, clean, civil, finish, recommend } from './core.mjs';
import { vault, derive, decode, seal } from './vault.mjs';
import { h, p, section, field, input, title, btn, ratings } from './ui.mjs';

import { profileTools, replacementKey } from './profile.mjs';
import { importProfile } from './recovery.mjs';
import { conflicts, guard } from './schedule.mjs';
import { setup } from './setup.mjs';
import { dashboard, milestone } from './path.mjs';
import { todayTask } from './plan.mjs';
import { topic } from './bank.mjs';

import { draw, quizView, queue } from './practice.mjs';
import * as ui from './ui.mjs';
import { calendar, ledger, accountability } from './calendar.mjs';
import { tutor } from './mentor.mjs';
import { weekly } from './weekly.mjs';
import { notePractice } from './cards.mjs';
import { rehearsal } from './teach.mjs';
import { focus, blockGuide, entry } from './focus.mjs';
export function mountCoach(root, readCalendar=null) {
const app = root.getElementById('app');
const error = root.getElementById('error');
const lifetime = new AbortController();
const listener = {signal:lifetime.signal};
let state, record, keys, busy = false, page = 'Today';
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
let leaving = false;
let refresh;
let expiry;
let channel;
let invalidate;
if (globalThis.document.defaultView && globalThis.BroadcastChannel) {
  try {
    channel=new globalThis.BroadcastChannel('cz-study-vault');
    channel.onmessage=event=>{
      if (!leaving && (event.data==='deleted' || event.data==='rekeyed')) lock();
    };
  } catch { /* Transaction checks still protect writes when messaging is unavailable. */ }
}
lifetime.signal.addEventListener('abort',()=>{
  channel?.close();
  globalThis.clearTimeout(expiry);
},{once:true});
function stopRefresh() { globalThis.clearTimeout(refresh); }
lifetime.signal.addEventListener('abort',stopRefresh,{once:true});
function conceal() {
  leaving = true;
  lifetime.abort();
  state = keys = record = undefined;
  app.replaceChildren();
  error.textContent = '';
}
function lock() { conceal(); globalThis.location.reload(); }
globalThis.addEventListener('pagehide',event=>{
  if (event.persisted) {
    stopRefresh();
    app.replaceChildren();
    state=keys=record=undefined;
    leaving=true;
  } else conceal();
},listener);
globalThis.addEventListener('pageshow',event=>{ if (event.persisted) lock(); },listener);
function scheduleExpiry() {
  globalThis.clearTimeout(expiry);
  if (!globalThis.document.defaultView || !state?.ratings || leaving) return;
  const delay=state.ratings.at+48*3600000+1-Date.now();
  expiry=globalThis.setTimeout(expireRatings,Math.min(48*3600000,Math.max(1000,delay)));
}
function expireRatings() {
  if (leaving || !state?.ratings) return;
  if (busy || Date.now()-state.ratings.at<=48*3600000) { scheduleExpiry(); return; }
  // Expiry must not reconstruct an open editor, practice case or session.
  const active=state;
  active.ratings=null;
  invalidate?.();
  run(async()=>{
    await commit(active);
    if (!leaving && page==='Today' && active.plan && !active.current && !active.challenge) go(page);
  });
}
globalThis.document.addEventListener('visibilitychange',()=>{
  if (!globalThis.document.hidden) expireRatings();
},listener);
function focusPage() {
  const heading=app.querySelector?.('[data-step]')??app.querySelector?.('h1');
  if (heading) { heading.tabIndex=-1; heading.focus(); }
  else app.focus();
}

function display(...views) {
  if (leaving) return;
  app.replaceChildren(...views.flat().filter(Boolean));
  error.textContent = '';
  if (!busy) focusPage();
}
async function run(fn) {
  if (busy || leaving) return;
  busy = true;
  const previous=root.activeElement;
  app.inert = true;
  error.textContent='';
  try { await fn(); }
  catch (e) { if (!leaving) error.textContent = e.message || 'Unable to complete that action.'; }
  finally {
    busy=false;
    app.inert=false;
    if (!leaving) {
      if (previous?.isConnected && app.contains?.(previous)) previous.focus();
      else focusPage();
    }
  }
}
async function commit(draft,writeKeys=keys) {
  const previous=record;
  const next = await seal(writeKeys,draft,(previous?.rev ?? 0)+1);
  if (leaving) return;
  const written = await vault(previous,next);
  if (leaving) return;
  record=written;
  keys=writeKeys;
  state=draft;
  scheduleExpiry();
}
function save(change, dest = page) {
  return run(async () => {
    const draft = structuredClone(state);
    const now=Date.now();
    if (change !== clean) clean(draft,now);
    await change(draft,now);
    await guard(state,draft,readCalendar);
    if (leaving) return;
    await commit(draft);
    go(dest);
  });
}
function unlock() {
  const pass = input('password','',{autocomplete:'off',maxlength:256});
  const confirm = input('password','',{autocomplete:'off',maxlength:256});
  const file=h('input',{type:'file',accept:'.czstudy'});
  const password=input('password','',{autocomplete:'off',maxlength:256});
  const reviewed=input('checkbox','reviewed');
  display(h('div',{class:'eyebrow'},'CZ UNIVERSITY   /   STUDY COACH'),
    h('h1',{},record ? 'Welcome back.' : 'Start your study plan.'),
    section(p('Your study plan and check-ins stay encrypted on this device. Keep your passphrase safe. You’ll need it to open your plan or restore a backup.'),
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
        scheduleExpiry();
        go('Today');
      }),true)),
    !record && h('details',{},h('summary',{},'Restore private study'),
      p('Use only your own trusted backup. It can bring back material deleted after export. A new local profile will be created.'),
      field('Encrypted practice backup',file),field('Backup passphrase',password),
      h('label',{class:'row'},reviewed,'I reviewed the backup date and want to restore those records.'),
      btn('Restore my backup',()=>run(async()=>{
        if (!reviewed.checked || !file.files?.[0]) throw Error('Choose a file and confirm the restore first.');
        const restored=await importProfile(file.files[0],password.value);
        if (leaving) return;
        const draft=restored.state;
        draft.model=false;
        draft.surprises=false;
        draft.muted=true;
        draft.ratings=null;
        if (draft.plan) draft.plan.connected=false;
        if (draft.setup) draft.setup.editing=true;
        keys=restored.keys;
        await commit(draft);
        go('Today');
      }))));
}
function privacy(s) {
  const r = ratings(s.ratings?.values);
  const saved=p(s.ratings ? 'Saved for ' + s.ratings.day : 'No ratings retained.');
  invalidate=()=>{
    saved.textContent='Check-in expired. Enter new ratings if you wish.';
    for (const control of r.view.querySelectorAll('select')) {
      if (control.selectedOptions[0]?.defaultSelected) control.value='';
      for (const option of control.options) option.removeAttribute('selected');
    }
  };
  const check = input('text','',{autocomplete:'off'});
  return [section(title('In-app accountability'),p('Show reminders while Today is open. No notifications leave the app.'),
    btn(s.muted?'Show reminders':'Mute reminders',()=>save(d=>{d.muted=!d.muted;}))),
    s.plan && (readCalendar || s.plan.connected) && section(title('Course calendar'),
      p('Check scheduled windows against the course calendar before starting or moving work. Changing this choice leaves committed dates unchanged.'),
      s.plan.connected ? btn('Disconnect calendar checks',()=>save(d=>{ d.plan.connected=false; })) :
        btn('Connect calendar checks',()=>save(async(d,n)=>{
          d.plan.connected=true;
          d.plan.exclusions??=[];
          const today=civil(n,d.zone).day;
          const future=ledger(d).filter(x=>x.date>=today && x.remaining && x.status!=='Skipped');
          if (!future.length) throw Error('No upcoming windows remain.');
          const busyDays=await conflicts(d.plan,future.map(x=>x.date),readCalendar);
          if (busyDays.length) throw Error('Existing course conflict on '+busyDays[0]+'. Your dates are unchanged.');
        }))),
    section(title('Optional cases'),p('One offer at the start of an opted-in block. Maximum two per day, from 08:00 to 20:00. The clock follows '+s.zone+'.'),
    btn(s.surprises?'Mute surprises':'Allow surprise checks',()=>save(d=>{d.surprises=!d.surprises;})),
    btn(s.protected?'End protected time':'Protect an exam or a break',()=>save(d=>{d.protected=!d.protected;}))),
    section(title('Latest check-in'),saved,
    r.view,btn('Update check-in',()=>save((d,n)=>checkOut(d,r.read(),n,true),'Today')),
    btn('Erase ratings',()=>save(d=>{ d.ratings = null; },'Today'))),
    ...profileTools(s,run,()=>keys,async(current,next,repeat)=>{
      const fresh=await replacementKey(record,current,next,repeat);
      if (leaving) return;
      await commit(s,fresh);
      if (!leaving) channel?.postMessage('rekeyed');
    }),
    section(title('Delete this practice profile'),p('Erases this local practice history, notes and calendar. Your official course is separate.'),
      field('Type ERASE to confirm',check),btn('Delete profile',()=>run(async()=>{
        if (check.value !== 'ERASE') throw Error('Type ERASE to delete this profile.');
        await vault(record,null);
        if (!leaving) { channel?.postMessage('deleted'); lock(); }
      })))];
}
function classroom(s, now, day) {
  if (!s.plan) return setup(s,now,day,save,readCalendar);
  const c = s.current;
  if (c) {
    if (s.quiz) return quizView(s,now,save,ui);
    const actual = input('number','',{min:0,max:c.minutes});
    const r = ratings();
    return [section(h('small',{},milestone(s,c.day).action),title(topic(c.topic).title),btn('Explain this with Mentor',()=>go('Mentor')),
      p('Opened ' + c.day + ' · ' + c.minutes + ' min planned. Reconcile any breaks or restarts yourself.')),
      blockGuide(s,save),
      quizView(s,now,save,ui),
      section(title('Close this session'),field('Minutes actually studied · enter 0 to cancel',actual),r.view,
        btn('Save and finish',()=>save((d,n)=>finish(d,n,actual.valueAsNumber,r.read())),true))];
  }
  const task = todayTask(s,day);
  const reminder = h('div',{'aria-live':'polite'});
  if (!s.muted) {
    const update=()=>{
      if (leaving || s!==state || page!=='Today') return;
      if (!globalThis.document.hidden) {
        const stamp=Date.now();
        const item=civil(stamp,s.zone).day===day ? accountability(s,stamp,go) :
          section(title('New study day'),btn('Refresh today',()=>go('Today')));
        if (!reminder.matches?.(':focus-within') && reminder.textContent!==(item?.textContent??'')) reminder.replaceChildren(...(item?[item]:[]));
      }
      if (globalThis.document.defaultView) refresh=globalThis.setTimeout(update,60000);
    };
    update();
  }
  const upcoming = ledger(s).filter(x=>x.date>day && x.remaining && x.status!=='Skipped')
    .sort((a,b)=>a.date.localeCompare(b.date))[0];
  const tomorrow = upcoming ? recommend(s,upcoming.date,upcoming.remaining,now) : null;
  const preview = section(title(upcoming ? 'Next · '+upcoming.date : 'End of plan'),
    p(upcoming ? topic(upcoming.topic).title+' · '+tomorrow.minutes+' min · '+tomorrow.why : 'Review your work before choosing your next goal.'),
    btn('Open calendar',()=>go('Calendar')));
  const stats=dashboard(s,day,go);
  if (!task || task.minutes < 5) return [reminder,h('div',{class:'dashboard'},
    h('section',{class:'hero'},h('small',{},day),title(task?'A short balance remains':'No block remaining today'),
      p(task?'Record any remaining minutes in Calendar after the window closes.':'Take a break or review what you learned.'),
      btn('See weekly progress',()=>go('Weekly'))),stats),preview];
  const advice = recommend(s,day,task.minutes,now);
  const f=focus(s,day,task,advice.minutes);
  const minutes = input('number',advice.minutes,{min:5,max:task.minutes});
  return [h('div',{class:'dashboard'},h('section',{class:'hero rule'},h('small',{},day + '  /  ' + s.zone),title(topic(task.topic).title),p(f.move+' · '+s.plan.time),
    h('p',{class:'stat'},task.minutes + ' planned → ' + advice.minutes + ' min suggested'),
    p(f.lesson+' min for the lesson'+(f.review?' and 3 min for '+(f.first.id===task.topic?'a recall check.':'reviewing '+topic(f.first.id).title+'.'):'.')),
    p(s.style==='quiet' ? advice.why : advice.why+' '+(s.style==='direct'?'Start with the first due case. ': 'Choose a pace you can sustain. ')+advice.cue),h('div',{class:'actions'},field('Choose your minutes',minutes),
    btn('Start studying',()=>save((d,n)=>{
      if (civil(n,d.zone).day !== day) throw Error('The date changed. Refresh Today.');
      begin(d,n,minutes.valueAsNumber,task.id,task.topic,task.minutes);
      draw(d,n,true);
    }),true))),stats),reminder,preview];
}
function history(s,now,day) {
  if (!s.plan) return p('Set up a plan first.');
  const attempts = s.drills ?? [];
  return [entry(s),rehearsal(s),notePractice(s,day,save),section(title('Recall schedule'),p('Practice checks are separate from course exams. Each review uses three minutes of a 15-minute daily budget.'),
    queue(s,day).map(x=>p(x.due+' · '+topic(x.id).title+' · '+x.reason))),
    section(title('First answers and repeats'),!attempts.length && p('No cases answered yet.'),
    attempts.map((a,i)=>h('details',{},h('summary',{},a.day+' · '+topic(a.id).title+' · '+
      (a.disputed?'On hold':a.correct?'Correct':'Missed')),
      p(topic(a.id).items[a.variant][0]),p(topic(a.id).items[a.variant][4]),
      p((a.probability===null?'Prediction skipped':a.probability+'% predicted')+' · '+(a.hint?'Hint used':a.repeat?'Repeat':'Independent')),
      a.disputed && btn('Restore original result',()=>save(d=>{d.drills[i].disputed=false;})))))];
}
function go(dest) {
  if (leaving) return;
  stopRefresh();
  invalidate=undefined;
  page = dest;
  const now = Date.now(), day = civil(now,state.zone).day;
  if (state.ratings && now-state.ratings.at>48*3600000 && !busy) {
    save(clean,dest);
    return;
  }
  const pages = state.challenge ? { Weekly:weekly } :
    state.quiz ? { Today:classroom, Privacy:privacy } :
      { Today:classroom, Review:history, Calendar:calendar, Mentor:tutor, Weekly:weekly, Privacy:privacy };
  if (!Object.hasOwn(pages,page)) page=Object.keys(pages)[0];
  const nav = h('nav',{'aria-label':'Personal study'},Object.keys(pages).map(k=>
    h('button',{click:()=>go(k),'aria-current':k===page?'page':null},k)),btn('Lock',lock));
  display(nav,h('h1',{},!state.plan && page==='Today' ? 'Build your plan' : page),pages[page](state,now,day,save,go));
}
function openVault() {
  return run(async()=>{
    try { record=await vault(); }
    catch {
      display(h('h1',{},'Private storage unavailable'),
        section(p('Check free space and close other study windows. Your profile has not been replaced.'),
          btn('Retry private storage',openVault,true)));
      return;
    }
    if (!leaving) unlock();
  });
}
openVault();
return conceal;
}
if (globalThis.document.getElementById('app')) mountCoach(globalThis.document);
