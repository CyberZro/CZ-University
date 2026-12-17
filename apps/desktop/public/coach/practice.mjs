import { plus, civil } from './core.mjs';
import { topic, shuffle } from './bank.mjs';
export const spacing = Object.freeze([1,3,7,21,60]);
const log = s => s.drills ?? [];
export function queue(s,day) {
  return s.plan.order.flatMap(o=>{
    const history = log(s).filter(a=>a.id===o.id);
    const last = history.at(-1);
    if (history.some(a=>a.disputed)) return [];
    const due = last?.due ?? s.plan.start;
    const priority = !last ? o.rank : !last.correct && last.probability>=80 ? -2 :
      !last.correct || last.hint ? -1 : 4;
    const reason = !last ? o.move : priority===-2 ? 'Confident miss' :
      priority===-1 ? 'Try a repair' : 'Spaced recall';
    return [{id:o.id,due,priority,reason,ready:due<=day}];
  }).sort((a,b)=>{
    // Repair a confident error first, but let any week-old backlog take precedence.
    const urgent=x=>x.ready && x.due<=plus(day,-7) ? 0 : x.ready && x.priority===-2 ? 1 : 2;
    return urgent(a)-urgent(b)||a.due.localeCompare(b.due)||a.priority-b.priority;
  });
}
export function remainingReviews(s,day) {
  let used=0;
  for (const plan of [s,...(s.archives??[])]) {
    for (const x of plan.draws??[]) if (x.day===day && x.started) used++;
  }
  return Math.max(0,15-3*used);
}
export function budget(s,day) {
  const c = s.current;
  if (!c || c.day!==day) return 0;
  const spent = (s.draws??[]).filter(x=>x.day===day && x.started);
  const room = c.minutes - 5 - 3*spent.filter(x=>x.session===c.id).length;
  return Math.max(0,3*Math.floor(Math.min(remainingReviews(s,day),room)/3));
}
export function allowed(s,now) {
  const {day,time} = civil(now,s.zone);
  const current = s.draws ?? [];
  const all = [...(s.archives??[]).flatMap(a=>a.draws??[]), ...current];
  return !!(s.surprises && !s.protected && !s.quiz && time>='08:00' && time<'20:00' &&
    budget(s,day)>=3 && !current.some(x=>x.session===s.current.id && x.optional) &&
    all.filter(x=>x.day===day && x.optional).length<2 &&
    (!all.length || now-all.at(-1).at>=1200000));
}
export function draw(s,now,optional=false) {
  const {day} = civil(now,s.zone);
  if (s.quiz || budget(s,day)<3 || (optional && !allowed(s,now))) return;
  const due = queue(s,day).filter(x=>x.ready);
  if (!due.length) return;
  const seed = s.baseline.seed + (s.draws?.length ?? 0)*7919;
  const intent = optional ? shuffle(due.filter(x=>x.priority===Math.min(...due.map(v=>v.priority))),seed)[0] : due[0];
  const id = intent.id;
  const seen = [...(s.archives??[]).flatMap(a=>a.draws??[]), ...(s.draws??[])]
    .filter(x=>x.id===id && x.started);
  const order = shuffle(topic(id).items.map((_,i)=>i).slice(3),seed);
  const variant = order.find(i=>!seen.some(x=>x.variant===i)) ?? order.find(i=>i!==seen.at(-1).variant);
  const q = {session:s.current.id, id, variant, seed, optional, day, at:now, reason:intent.reason,
    repeat:seen.some(x=>x.variant===variant), started:!optional, hint:false, version:1};
  s.draws ??= [];
  s.draws.push(q);
  // One-based IDs are stable because this log is append-only within a plan.
  s.quiz = s.draws.length;
}
export function live(s) { return s.quiz ? s.draws[s.quiz-1] : null; }
export function defer(s,mode) {
  const q = live(s);
  if (!q || q.answered) throw Error('Question already closed.');
  q.deferred = mode;
  if (mode==='Mute') s.surprises=false;
  s.quiz=null;
}
export function answer(s,now,choice,probability) {
  const q = live(s);
  if (!q?.started || q.answered || q.session!==s.current?.id ||
    ![0,1,2].includes(choice) || ![null,25,50,80,95].includes(probability))
    throw Error('This attempt cannot be submitted.');
  const {day} = civil(now,s.zone);
  if (day!==q.day) throw Error('New study day. Close this question and reconcile your time.');
  const correct = choice===0;
  const previous = log(s).filter(a=>a.id===q.id).at(-1);
  const level = correct && !q.hint ? Math.min(4,(previous?.level ?? -1)+1) : -1;
  q.answered=true;
  s.drills ??= [];
  s.drills.push({ ...q, choice, probability, level, correct, answeredAt:now,
    independent:!q.hint && !q.repeat, due:plus(day,spacing[Math.max(0,level)]) });
}
export function quizView(s,now,save,ui) {
  const {h,p,section,title,btn,row,field,select} = ui;
  const q = live(s);
  const {day,time} = civil(now,s.zone);
  const due = queue(s,day).filter(x=>x.ready);
  if (!q) return section(title('Recall queue'),p(due.length+' due · '+budget(s,day)+' review minutes left today in this block'),
    due.map(x=>p(topic(x.id).title+' · '+x.due+' · '+x.reason)),
    due.length>0 && budget(s,day)>=3 ? btn('Review next case',()=>save((d,n)=>draw(d,n))) :
      p(due.length ? 'Remaining reviews carry forward to your next available block.' : 'No more reviews due today.'));
  const stop = label => btn(label,()=>save(d=>defer(d,label)));
  if (!q.started) {
    if (q.day!==day || time<'08:00' || time>='20:00' || s.protected || !s.surprises)
      return section(p('Optional check paused.'),stop('Next session'));
    return section(title('One surprise case?'),p(q.reason+' · 3 minutes from your review budget.'),
      btn('Try it',()=>save((d,n)=>{
        const t=civil(n,d.zone);
        if (t.day!==q.day || t.time<'08:00' || t.time>='20:00') throw Error('Outside check hours. Defer this case.');
        live(d).started=true;
      }),true),stop('Later today'),stop('Next session'),stop('Mute'));
  }
  const t=topic(q.id), item=t.items[q.variant];
  if (q.answered) {
    const result=log(s).at(-1);
    return section(title(result.correct ? 'Correct' : 'Review the distinction'),
      p('You chose “'+item[result.choice+1]+'”.'),p('Answer · '+item[1]+'. '+item[4]),
      p((result.independent?'First independent attempt':q.hint?'Assisted practice':'Repeat practice')+
        (result.disputed?' · On hold':' · Next check '+result.due)),
      !result.disputed && btn('Dispute and pause topic',()=>save(d=>{d.drills.at(-1).disputed=true;})),
      btn('Continue',()=>save(d=>{d.quiz=null;}),true));
  }
  const confidence = select([['','Unsure'],[25,'25%'],[50,'50%'],[80,'80%'],[95,'95%']],'');
  return section(h('small',{},q.reason+' · '+(q.repeat?'Repeat':'Fresh case')),h('h2',{'data-step':true},item[0]),
    field('Chance you are correct · optional',confidence),
    shuffle([0,1,2],q.seed).map(i=>h('div',{},btn(item[i+1],()=>save((d,n)=>answer(d,n,i,confidence.value?Number(confidence.value):null))))),
    row(q.hint ? p(t.hint) : btn('Show hint',()=>save(d=>{live(d).hint=true;})),stop('Skip without score')));
}
