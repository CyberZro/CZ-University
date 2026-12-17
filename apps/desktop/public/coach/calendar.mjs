import { plus, civil } from './core.mjs';
import { downloadCalendar } from './schedule.mjs';
import { topic } from './bank.mjs';
import { h,p,section,title,btn,row,field,input } from './ui.mjs';

export function endTime(plan) {
  const [hour,minute]=plan.time.split(':').map(Number);
  const total=hour*60+minute+plan.minutes;
  return String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');
}
export function scheduled(s,id) {
  return (s.moves??[]).filter(x=>x.id===id && x.accepted).at(-1)?.to ?? id;
}
export function ledger(s) {
  const totals=new Map();
  for (const x of s.sessions) {
    const info=totals.get(x.task)??{ done:0, last:null };
    info.done+=x.actual;
    if (x.actual>0 && x.completedOn>=(info.last??'')) info.last=x.completedOn;
    totals.set(x.task,info);
  }
  return s.plan.tasks.map(task=>{
    const date=scheduled(s,task.id);
    const {done,last}=totals.get(task.id)??{done:0,last:null};
    const remaining=task.minutes-done;
    const status=remaining===0 ? last<=task.id?'Original day':last<=date?'Recovered':'Late' :
      s.skips?.includes(task.id)?'Skipped':done>0?'Partial':'Unconfirmed';
    return {...task,date,done,last,remaining,status};
  });
}
export function expired(s,task,now) {
  const t=civil(now,s.zone);
  return task.date<t.day || (task.date===t.day && t.time>=endTime(s.plan));
}
export function propose(s,id,now) {
  const tasks=ledger(s), x=tasks.find(y=>y.id===id);
  if (!x || s.current || !expired(s,x,now) || x.remaining<5 || x.status==='Skipped') return null;
  const clock=civil(now,s.zone);
  const to=s.plan.reserve.find(day=>day>x.date && (day>clock.day ||
    day===clock.day && clock.time<s.plan.time) && !s.blocked?.includes(day) && !tasks.some(y=>y.date===day));
  if (!to) return null;
  return { id, from:x.date, to, minutes:x.remaining, version:s.moves?.length??0 };
}
export function decide(s,offer,now,accepted) {
  if (!offer || JSON.stringify(propose(s,offer.id,now))!==JSON.stringify(offer))
    throw Error('That window changed. Reopen the calendar for a new proposal.');
  s.moves??=[];
  s.moves.push({...offer,accepted,at:now});
}
export function reconcile(s,id,actual,now) {
  const x=ledger(s).find(y=>y.id===id);
  if (!x || !expired(s,x,now) || s.current || x.remaining<=0 || x.status==='Skipped' ||
    !Number.isInteger(actual) || actual<0 || actual>x.remaining) throw Error('Check the remaining minutes or finish the open session first.');
  if (actual===0) { s.skips??=[]; s.skips.push(id); return; }
  s.sessions.push({id:s.sessions.length+1, task:id, topic:x.topic, actual, day:x.date,
    completedOn:x.date, minutes:x.remaining, closed:now, external:true });
}
export function accountability(s,now,go) {
  const clock=civil(now,s.zone), rows=ledger(s);
  const late=rows.filter(x=>x.remaining>0 && x.status!=='Skipped' && expired(s,x,now));
  const today=rows.find(x=>x.date===clock.day && x.remaining>0 && x.status!=='Skipped');
  const approaching=today && clock.time>=s.plan.time && clock.time<endTime(s.plan);
  if (!late.length && !approaching) return null;
  return section(title(approaching?'Your study window is open':'Check your calendar'),
    approaching && p(s.plan.time+'–'+endTime(s.plan)+' · '+s.zone),
    late.length>0 && p(late.length+' past blocks need confirmation. If you studied elsewhere, record those minutes.'),
    btn('Review calendar',()=>go('Calendar')));
}
let offset;
export function calendar(s,now,day,save,go) {
  if (!s.plan) return p('Accept your study plan first.');
  const base=s.plan, rows=ledger(s);
  const first=base.start, end=base.end;
  const desired=day<first?first:day>=end?plus(end,-1):day;
  offset=offset && offset>=first && offset<end ? offset : desired;
  const jump = date=>{offset=date;go('Calendar');};
  const due=rows.filter(x=>x.remaining && x.status!=='Skipped' && expired(s,x,now));
  function recover(x) {
    const offer=propose(s,x.id,now);
    const minutes=input('number','',{min:1,max:x.remaining});
    const receipt=(s.moves??[]).filter(m=>m.id===x.id).at(-1);
    return h('details',{},h('summary',{},x.date+' · '+topic(x.topic).title+' · '+x.remaining+' min open'),
      p('Original '+x.id+' · current '+x.date+' · '+x.done+' min recorded.'),
      s.current ? p('Reconcile the open study session first.') :
        [field('Minutes studied elsewhere on '+x.date,minutes),
        btn('Record those minutes',()=>save((d,n)=>{
          if (!(minutes.valueAsNumber>0)) throw Error('Enter the time you studied.');
          reconcile(d,x.id,minutes.valueAsNumber,n);
        })),
        btn('Skip remaining time',()=>save((d,n)=>reconcile(d,x.id,0,n))),
        receipt && !receipt.accepted && p('Last recovery suggestion declined. Your dates are unchanged.'),
        offer ? section(title('Move only unfinished work?'),p(offer.from+' → '+offer.to+' at '+base.time+' · '+offer.minutes+' min. This uses a reserve window.'),
          row(btn('Accept move',()=>save((d,n)=>decide(d,offer,n,true)),true),
            btn('Keep dates',()=>save((d,n)=>decide(d,offer,n,false))))) :
          p('No free reserve fits the '+x.remaining+' min remaining. Release a future reserve if available or leave this balance unresolved.')]);
  }
  const week=[];
  for (let i=0;i<7 && plus(offset,i)<end;i++) {
    const date=plus(offset,i), task=rows.find(x=>x.date===date);
    const blocked=s.blocked?.includes(date);
    const reserve=base.reserve.includes(date);
    const original=rows.find(x=>x.id===date);
    week.push(section(h('small',{},date+(date===day?' · TODAY':'')),
      task ? [title(topic(task.topic).title),
        p('Original '+task.id+' · '+base.time+' · '+task.done+'/'+task.minutes+' min · '+task.status),
        task.status==='Skipped' && btn('Reopen balance',()=>save(d=>{d.skips=d.skips.filter(id=>id!==task.id);}))]
        : original ? p('Originally '+topic(original.topic).title+' · moved to '+original.date) :
          reserve ? [p(blocked?'Unavailable':'Recovery reserve · '+base.time),date>=day && btn(blocked?'Release reserve':'Mark unavailable',()=>save(d=>{
            d.blocked=blocked ? d.blocked.filter(v=>v!==date) : [...(d.blocked??[]),date];
          }))] : p(base.exclusions?.includes(date)?'Course conflict':'Protected rest')));
  }
  return [section(title(base.goal),p(first+' through '+plus(end,-1)+' · '+base.time+'–'+endTime(base)+' '+base.zone),
    p(rows.filter(x=>x.remaining===0).length+' of '+rows.length+' original blocks complete · '+due.length+' need confirmation.'),
    p(base.connected?'Course calendar conflicts are checked before starting or moving a block.':'Mark conflicts with other commitments here.'),
    h('details',{},h('summary',{},'Export future study windows'),
      p('This file contains your upcoming times only. Importing it into another calendar may share your schedule. Changes will not sync.'),
      btn('Download calendar file',event=>{
        try { downloadCalendar(base,rows,Date.now()); }
        catch (e) { event.currentTarget.getRootNode().getElementById('error').textContent=e.message; }
      })),

    row(offset>first && btn('Previous 7 days',()=>jump(plus(offset,-7)<first?first:plus(offset,-7))),
      btn('Current window',()=>jump(desired)),plus(offset,7)<end && btn('Next 7 days',()=>jump(plus(offset,7))))),
    due.length>0 && section(title('Reconcile a past window'),due.map(recover)),
    h('div',{class:'grid'},week),
    section(title('Decision history'),(s.moves??[]).map(m=>p(m.from+' → '+m.to+' · '+m.minutes+' min · '+(m.accepted?'Accepted':'Declined'))),
      !s.moves?.length && p('No moves proposed and decided yet.'))];
}
