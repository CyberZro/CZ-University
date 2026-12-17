import { plus, civil } from './core.mjs';
import { ledger, expired } from './calendar.mjs';
import { projectView, trace } from './path.mjs';
import { challenges } from './library.mjs';
import { topic, tracks } from './bank.mjs';
import { h, p, btn, row, field, title, section, input, select } from './ui.mjs';

const delay = 24*3600000;
const work = s => s.portfolio ?? [];
export function opportunities(s,now) {
  return s.plan.order.flatMap(({id})=>{
    const next=work(s).filter(x=>x.id===id).length;
    if (!challenges[id][next]) return [];
    const block=s.sessions.filter(x=>x.topic===id && x.actual>=5 && !x.external)[next];
    if (!block) return [];
    const last=work(s).filter(x=>x.id===id).at(-1);
    const after=Math.max(block.closed,last?.submitted??0);
    return [{id,next,after,due:after+delay,eligible:now>=after+delay}];
  });
}
export function startCase(s,id,now) {
  const offer=opportunities(s,now).find(x=>x.id===id);
  if (!offer?.eligible || s.quiz || s.current || s.challenge)
    throw Error('Close the current session and wait for a fresh case.');
  s.challenge={...offer,opened:now};
}
export function submit(s,answer,assistance,now) {
  const q=s.challenge;
  if (!q || q.answer || now<q.opened || answer.trim().length<10 || answer.length>1600 ||
    !['unaided','help','invalid'].includes(assistance)) throw Error('Enter a response and specify the help used.');
  s.challenge={...q,answer:answer.trim(),assistance,submitted:now};
}
export function file(s,result) {
  if (!s.challenge?.answer || !['met','revise','invalid'].includes(result)) throw Error('Submit a response first.');
  s.portfolio??=[];
  s.portfolio.push({...s.challenge,result:s.challenge.assistance==='invalid'?'invalid':result});
  s.challenge=null;
}
export function summary(s,day,now) {
  const since = plus(day,-6);
  const inside = date => date>=since && date<=day;
  const week = ledger(s).filter(x=>inside(x.id));
  const attempts = (s.drills??[]).filter(x=>inside(x.day) && !x.disputed && x.independent);
  const predicted = attempts.filter(x=>x.probability!==null);
  const cases=work(s).filter(x=>inside(civil(x.due,s.zone).day));
  const open=opportunities(s,now).filter(x=>x.eligible && inside(civil(x.due,s.zone).day));
  const independent=cases.filter(x=>x.assistance==='unaided' && x.result!=='invalid');
  return {
    since, original:week.length, onTime:week.filter(x=>x.status==='Original day').length,
    recovered:week.filter(x=>x.status==='Recovered').length,
    skipped:week.filter(x=>x.status==='Skipped').length,
    open:week.filter(x=>x.remaining>0 && x.status!=='Skipped' && expired(s,x,now)).length,
    moved:(s.moves??[]).filter(m=>inside(civil(m.at,s.zone).day) && m.accepted).length,
    declined:(s.moves??[]).filter(m=>inside(civil(m.at,s.zone).day) && !m.accepted).length,
    correct:attempts.filter(a=>a.correct).length, n:attempts.length, predicted:predicted.length,
    predictedMean:predicted.length ? Math.round(predicted.reduce((n,a)=>n+a.probability,0)/predicted.length) : null,
    scoredMean:predicted.length ? Math.round(predicted.filter(a=>a.correct).length*100/predicted.length) : null,
    confidentMiss:predicted.filter(a=>a.probability>=80 && !a.correct).length,
    due:cases.length+open.length, waiting:open.length, met:independent.filter(x=>x.result==='met').length,
    revise:independent.filter(x=>x.result==='revise').length,
    invalid:cases.filter(x=>x.result==='invalid').length,
    helped:cases.filter(x=>x.assistance==='help' && x.result!=='invalid').length
  };
}
export function promptView(s,save) {
  const q=s.challenge, [question,rubric]=challenges[q.id][q.next];
  const answer=h('textarea',{maxlength:1600,placeholder:'Write your decision, supporting facts and remaining uncertainty.'});
  const help=select([['','Choose one'],['unaided','No help'],['help','I used help'],['invalid','I already knew this case']],'');
  if (!q.answer) return section(title('Practical check'),p(question),
    field('Use synthetic information only. Submit before leaving this screen.',answer),field('Help used',help),
    btn('Save answer and reveal criteria',()=>save((d,n)=>submit(d,answer.value,help.value,n),'Weekly'),true),
    btn('Set aside as invalid',()=>save((d,n)=>{
      submit(d,'Withdrew before submission.','invalid',n);
      file(d,'invalid');
    },'Weekly')));
  return section(title('Self-review'),p(question),p('Your response · '+q.answer),p('Look for · '+rubric),
    p('This is your own judgment. No official credit is issued.'),
    ['met','revise','invalid'].map((v,i)=>btn(['Meets criteria','Needs revision','Invalid case'][i],()=>save(d=>file(d,v),'Weekly'))));
}
function entries(list) {
  return list.map(x=>h('details',{},h('summary',{},topic(x.id).title+' · '+x.result+' · '+x.assistance),
    p(challenges[x.id][x.next][0]),p(x.answer),p('Criteria · '+challenges[x.id][x.next][1]),
    p(Math.floor((x.opened-x.after)/3600000)+' hours elapsed before opening. Self-assessed.')));
}
export function archive(s) {
  if (!s.plan || s.current || s.quiz || s.challenge) throw Error('Finish open work first.');
  const {archives,...old}=s;
  // Archive accepted practice history, never a personal rating or free-form notes.
  delete old.notes;
  delete old.cards;
  delete old.ratings;
  const history=[...(archives??[]),old];
  // Preserve preferences. Explicitly clear plan-scoped records and drop all consent.
  delete s.setup;
  delete s.baseline;
  delete s.notes;
  delete s.cards;
  delete s.projects;
  delete s.model;
  delete s.surprises;
  Object.assign(s,{archives:history,plan:null,current:null,sessions:[],ratings:null,
    moves:[],skips:[],blocked:[],draws:[],drills:[],quiz:null,challenge:null,portfolio:[]});
}
export function weekly(s,now,day,save) {
  if (s.challenge) return promptView(s,save);
  const past=(s.archives??[]).map(old=>h('details',{},h('summary',{},old.plan.start+' · '+old.plan.goal),
    p(tracks[old.plan.track].name+' · '+old.sessions.reduce((n,x)=>n+x.actual,0)+' min'),
    Object.values(old.projects??{}).map(project=>p(project.body)),
    ledger(old).map(x=>p(x.id+' → '+x.date+' · '+x.status+' · '+x.done+' min')),entries(work(old))));
  if (!s.plan) return [p('Set up your new plan in Today.'),...past];
  const w=summary(s,day,now), items=opportunities(s,now);
  const style=select([['quiet','Quiet'],['supportive','Supportive'],['direct','Direct']],s.style??'supportive');
  const confirmation=input('text','',{autocomplete:'off'});
  return [section(h('small',{},w.since+' — '+day),title('Your last seven days'),
    p('Original dates · '+w.onTime+' on time out of '+w.original+' scheduled, including today. '+w.recovered+' recovered by the revised date. '+w.skipped+' skipped. '+w.open+' overdue.'),
    h('progress',{value:w.onTime,max:Math.max(1,w.original),'aria-label':'Blocks completed on their original day'}),
    p('Recovery choices · '+w.moved+' accepted, '+w.declined+' declined.'),
    p('First unaided recall · '+w.correct+' correct in '+w.n+' attempts. '+w.confidentMiss+' confident misses from '+w.predicted+' predictions.'),
    w.predicted>0 && h('details',{},h('summary',{},'Confidence replay · '+w.predicted+' first attempts'),
      p('Average prediction '+w.predictedMean+'% · observed accuracy '+w.scoredMean+'% on those same answers. A small sample can be misleading.'),
      (s.drills??[]).filter(a=>a.independent && !a.disputed && a.day>=w.since && a.day<=day && a.probability!==null)
        .map(a=>p(a.day+' · '+topic(a.id).title+' · '+a.probability+'% predicted · '+(a.correct?'Correct':'Missed')+' · '+topic(a.id).items[a.variant][4]))),
    s.plan.order.map(o=>{
      const cases=(s.drills??[]).filter(a=>a.id===o.id && a.independent && !a.disputed && a.day>=w.since && a.day<=day);
      const n=cases.filter(a=>a.correct).length;
      return h('div',{},h('small',{},topic(o.id).title+' · '+(cases.length?n+' of '+cases.length+' correct':'No independent attempts')),
        cases.length>0 && h('progress',{value:n,max:cases.length,'aria-label':topic(o.id).title}));
    }),
    p('Practical checks due this week · '+w.due+' cases. Self-rated without help · '+w.met+' met and '+w.revise+' need revision. '+w.helped+' assisted, '+w.invalid+' invalid, '+w.waiting+' pending.'),
    p(w.confidentMiss ? 'Revisit the reasoning behind your highest-confidence error in Review.' :
      w.open ? 'Reconcile one open window before changing the size of your plan.' : 'Try explaining one decision without notes.'),
    row(field('Coaching style',style),btn('Apply style',()=>save(d=>{d.style=style.value;})))),
    trace(s),projectView(s,day,save),
    section(title('Apply it at work'),p('Two cases per topic. Each unlocks at least 24 hours after a separate completed practice block of five minutes or more and the previous case submission. These self-checks cannot certify job readiness.'),
      !items.length && p('Complete a new block in Today to prepare another check.'),
      items.map(x=>p(topic(x.id).title+' · ',x.eligible && !s.current ?
        btn('Open case',()=>save((d,n)=>startCase(d,x.id,n))) :
        x.eligible?'Finish your session first':'Available '+civil(x.due,s.zone).day+' '+civil(x.due,s.zone).time+' '+s.zone))),
    section(title('Evidence portfolio'),p(s.plan.goal),!work(s).length && p('Your submitted practical work will appear here.'),entries(work(s)),past),
    h('details',{},h('summary',{},'Start another subject or plan'),
      p('Archive this plan and its evidence. This removes its personal notes, recall cards and check-in. You can view archived commitments and practical results here.'),
      field('Type ARCHIVE to continue',confirmation),
      btn('Archive and choose again',()=>save(d=>{
        if (confirmation.value!=='ARCHIVE') throw Error('Type ARCHIVE first.');
        archive(d);
      },'Today')))];
}
