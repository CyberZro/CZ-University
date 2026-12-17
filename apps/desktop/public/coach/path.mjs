import { topic } from './bank.mjs';
import { ledger } from './calendar.mjs';
import { queue } from './practice.mjs';
import { h,p,title,section,btn,field } from './ui.mjs';

// Checkpoints derive from accepted blocks, so recovery never rewrites the baseline.
const paths = {
  30:['Essentials','Explain a rule','Solve one unfamiliar case'],
  60:['Foundations','Find the deciding fact','Compare two plausible answers','Write a decision'],
  90:['Role practice','Reconstruct a worked example','Correct a common mistake','Defend a decision','Deliver a handoff'],
  180:['Portfolio','Write a baseline example','Compare two approaches','Explain a failure','Repeat under a new constraint','Build a case study','Revise after feedback'],
  365:['Long-term practice','Define the problem','Teach a principle','Combine two topics','Test a weak assumption','Solve an unfamiliar case','Revisit a past decision','Respond to a critique','Present a capstone']
};
export function milestones(plan) {
  const [name,...goals]=paths[plan.length];
  return goals.map((action,i)=>{
    const index=Math.ceil((i+1)*plan.tasks.length/goals.length)-1;
    return {name,action,by:plan.tasks[index].id,index:i};
  });
}
export function milestone(s,day) {
  const steps=milestones(s.plan);
  return steps.find(m=>day<=m.by)??steps.at(-1);
}
export function dashboard(s,day,go) {
  const cards=s.cards?.filter(c=>c.due<=day).length??0;
  const rows=ledger(s);
  const done=rows.filter(x=>!x.remaining).length;
  const due=queue(s,day).filter(x=>x.ready);
  const stage=milestone(s,day);
  const metric=(label,value)=>h('div',{class:'metric'},h('small',{},label),h('strong',{},value));
  return h('section',{class:'side'},h('small',{class:'badge'},stage.name+'  /  '+(s.plan.length===365?'1 year':s.plan.length+' days')),
    title(s.plan.goal),
    h('progress',{value:done,max:rows.length,'aria-label':'Completed blocks'}),
    h('div',{class:'metrics'},metric('Blocks',done+' / '+rows.length),metric('Due',due.length),metric('Minutes',rows.reduce((n,r)=>n+r.done,0))),
    cards>0 && btn('Review personal cards · '+cards,()=>go('Review')),
    h('small',{},'Checkpoint · '+stage.by),p(stage.action),
    h('details',{},h('summary',{},'Why today?'),
      p('Your starting answers set the topic order. Due dates and missed cases steer recall. Recent check-ins can reduce the suggested time.'),
      due.length ? p('First in line · '+topic(due[0].id).title+' · '+due[0].reason) : p('No recall checks due.')));
}
export function projectView(s,day,save) {
  const current=milestone(s,day);
  return section(title('Project checkpoints'),p(s.plan.goal),
    p('Use a fictional example. Capture what you tried, the evidence, and one remaining doubt. These drafts are self-reported.'),
    h('div',{class:'timeline'},milestones(s.plan).map(m=>{
      const draft=s.projects?.[m.index];
      const note=h('textarea',{maxlength:1200},draft?.body??'');
      return h('details',{open:current.index===m.index},
        h('summary',{},m.by+' · '+m.action+(draft?' · saved':'')),
        field('Project evidence',note),btn('Save evidence',()=>save((d,n)=>{
          const body=note.value.trim();
          if (!body || body.length>1200) throw Error('Write up to 1,200 characters of evidence.');
          d.projects??={};
          d.projects[m.index]={body,at:n};
        })),draft && btn('Remove evidence',()=>save(d=>{d.projects=Object.fromEntries(Object.entries(d.projects).filter(([id])=>Number(id)!==m.index));})));
    })));
}
export function trace(s) {
  return section(title('Where to focus'),s.plan.order.map(({id})=>{
    const all=(s.drills??[]).filter(a=>a.id===id && !a.disputed);
    const misses=all.filter(a=>a.independent && !a.correct);
    const recent=all.at(-1);
    const verdict=!recent?'Awaiting a check':!recent.correct?'Review the mistake':recent.hint?'Try without help':
      recent.repeat?'Repeat practice':'Try a new context';
    return h('details',{},h('summary',{},topic(id).title+' · '+verdict),
      p(misses.length+' first-attempt misses · '+all.filter(a=>a.hint).length+' assisted · '+all.filter(a=>a.repeat).length+' repeats'),
      misses.map(a=>p(a.day+' · '+(a.probability===null?'No prediction':a.probability+'% confidence')+' · '+topic(id).items[a.variant][4])),
      recent && p('Next recall · '+recent.due));
  }));
}
