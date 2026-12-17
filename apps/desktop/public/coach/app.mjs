import { blank, begin, checkOut, clean, civil, finish, plus, recommend } from './core.mjs';
import { vault, derive, decode, seal } from './vault.mjs';
import { h, p, section, row, field, input, title, btn, ratings } from './ui.mjs';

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
  return [section(title('Latest check-in'),p(s.ratings ? 'Saved for ' + s.ratings.day : 'No ratings retained.'),
    r.view,btn('Update check-in',()=>save((d,n)=>checkOut(d,r.read(),n,true),'Today')),
    btn('Erase ratings',()=>save(d=>{ d.ratings = null; },'Today'))),
    section(title('Delete this practice profile'),p('Erases this local practice history, notes and calendar. Your official course is separate.'),
      field('Type ERASE to confirm',check),btn('Delete profile',()=>run(async()=>{
        if (check.value !== 'ERASE') throw Error('Type ERASE to delete this profile.');
        await vault(record,null); lock();
      })))];
}
function classroom(s, now, day) {
  const c = s.current;
  if (c) {
    const actual = input('number','',{min:0,max:c.minutes});
    const r = ratings();
    return [section(title('Evidence and inference'),p('A service recorded an accepted sign-in. What does this prove about the person behind it?'),
      p('The record confirms a successful verification event. Identifying the human requires independent evidence.'),
      p('Opened ' + c.day + ' · ' + c.minutes + ' min planned. Reconcile any breaks or restarts yourself.')),
      section(title('Close this session'),field('Minutes actually studied · enter 0 to cancel',actual),r.view,
        btn('Save and finish',()=>save((d,n)=>finish(d,n,actual.valueAsNumber,r.read())),true))];
  }
  const task = { id:day, minutes:60, topic:'evidence' };
  const advice = recommend(s,day,task.minutes,now);
  const minutes = input('number',advice.minutes,{min:5,max:task.minutes});
  const next = recommend(s,plus(day,1),task.minutes,now);
  return [h('section',{class:'rule'},h('small',{},day + '  /  ' + s.zone),title('Evidence and inference'),
    h('p',{class:'stat'},task.minutes + ' planned → ' + advice.minutes + ' min suggested'),
    p(advice.why + ' ' + advice.cue),field('Choose your minutes',minutes),
    btn('Start studying',()=>save((d,n)=>begin(d,n,minutes.valueAsNumber,task.id,task.topic,task.minutes)),true)),
    section(title('Tomorrow'),p(next.minutes + ' min · ' + next.why),
      p('Completed blocks with time recorded · ' + s.sessions.filter(x=>x.actual>0).length))];
}
function go(dest) {
  page = dest;
  const now = Date.now(), day = civil(now,state.zone).day;
  const pages = { Today:classroom, Privacy:privacy };
  const nav = h('nav',{'aria-label':'Personal study'},Object.keys(pages).map(k=>
    h('button',{click:()=>go(k),'aria-current':k===page?'page':null},k)),btn('Lock',lock));
  display(nav,h('h1',{},page),pages[page](state,now,day));
}
run(async()=>{ record = await vault(); unlock(); });
