import { topic } from './bank.mjs';
import { queue, remainingReviews } from './practice.mjs';
import { h,p,title,btn,field,section } from './ui.mjs';

// The accepted commitment is stable. Reserve part of the block for a repair
// without moving its original topic or inferring ability from today's check-in.
export function focus(s,day,task,minutes) {
  const history = (s.drills??[]).filter(x=>!x.disputed);
  const overdue=queue(s,day).filter(x=>x.ready);
  const first=overdue[0];
  const last=history.filter(a=>a.id===task.topic).at(-1);
  const stage=s.plan.order.find(x=>x.id===task.topic);
  const wrongAtEntry=[0,1,2].find(i=>[1,2].includes(s.baseline.answers?.[task.topic+i]));
  const cues = [
    'Walk through the worked example, then say what information you still need.',
    'Write down the rule and one situation where it applies.',
    'Correct the missed distinction and test it on a different example.',
    'Before reading, invent a counterexample and try to defend it.'
  ];
  const move = !last ? stage.move : !last.correct ? 'Repair a missed case' : last.hint ?
    'Retry without the hint' : last.probability!==null && last.probability<50 ?
      'Verify your reasoning' : 'Teach the idea back';
  const cue = !last ? cues[stage.rank] : !last.correct ? topic(task.topic).items[last.variant][4] :
    'Explain which fact decides the case. Change it and predict how your answer changes.';
  const review = first && minutes>=8 && remainingReviews(s,day)>=3 ? 3 : 0;
  const repair = !last && wrongAtEntry!==undefined ? topic(task.topic).items[wrongAtEntry][4] : null;
  return {move,cue,repair,review,lesson:minutes-review,first};
}
export function blockGuide(s,save) {
  const c=s.current;
  const f=focus(s,c.day,c,c.minutes);
  const reflection=h('textarea',{maxlength:800},s.notes?.[c.topic]??'');
  return section(title(f.move),p(f.cue),f.repair && p('From placement · '+f.repair),
    h('details',{},h('summary',{},'Worked example'),p(topic(c.topic).lesson),p(topic(c.topic).hint)),
    field('Teach it back in your topic note. Save before leaving.',reflection),
    btn('Save topic note',()=>save(d=>{
      if (!reflection.value.trim()) throw Error('Write a note or erase it and its cards in Mentor.');
      d.notes??={};
      d.notes[c.topic]=reflection.value.trim().slice(0,800);
    })));
}
export function entry(s) {
  if (!s.baseline?.answers) return null;
  return h('details',{},h('summary',{},'Review my 12 placement answers'),
    s.plan.order.map(o=>section(title(topic(o.id).title),
      [0,1,2].map(i=>{
        const item=topic(o.id).items[i], choice=s.baseline.answers[o.id+i];
        const label=choice==null?'Skipped':choice===-1?'Unsure':item[choice+1];
        return h('details',{},h('summary',{},item[0]),p('Your response · '+label),
          p('Answer · '+item[1]),p(item[4]));
      }))));
}
