import { checkOut, civil, plus } from './core.mjs';
import { build, diagnostic, days, horizons } from './plan.mjs';
import { tracks, topic, shuffle } from './bank.mjs';
import { h,p,section,title,btn,row,field,input,select,ratings } from './ui.mjs';

import { milestones } from './path.mjs';
import { conflicts } from './schedule.mjs';

function schedule(s,day,save,readCalendar) {
  const old = s.setup?.options;
  const track = select(Object.entries(tracks).map(([id,t])=>[id,t.name]),old?.track);
  const goal = input('text',old?.goal ?? '',{maxlength:180,placeholder:'Write a decision with supporting facts'});
  const length = select(horizons.map(n=>[n,n===365?'1 year':n+' days']),old?.length ?? 90);
  const start = input('date',old?.start ?? day,{min:day});
  const zone = input('text',old?.zone ?? s.zone);
  const minutes = input('number',old?.minutes ?? 60,{min:5,max:180});
  const time = input('time',old?.time ?? '18:00');
  const boxes = days.map((name,i)=>input('checkbox',i,{checked:(old?.weekdays ?? [1,2,3,4,5]).includes(i)}));
  const connected=input('checkbox','calendar',{checked:!!old?.connected});
  return section(title('What will you be able to demonstrate?'),
    p('Choose your schedule, try 12 short questions, then review your plan. Four optional ratings help set your first day’s pace.'),
    field('Practice subject',track),field('Your outcome',goal),
    h('div',{class:'grid'},field('Length',length),field('Start date',start),field('IANA time zone',zone)),
    h('fieldset',{},h('legend',{},'Available days'),row(boxes.map((b,i)=>h('label',{class:'row'},b,days[i])))),
    row(field('Start time',time),field('Minutes per day',minutes)),
    p('Choose free windows between 06:00 and 22:00. Every fifth window stays open for recovery. Other days stay protected.'),
    readCalendar && h('label',{class:'row'},connected,'Keep course calendar times free · read times only'),
    btn('Preview my starting level',()=>save(async(d,n)=>{
      const options = { track:track.value, goal:goal.value.trim(), length:Number(length.value),
        start:start.value, time:time.value, minutes:minutes.valueAsNumber, zone:zone.value.trim(),
        weekdays:boxes.flatMap((b,i)=>b.checked?[i]:[]) };
      const preview=build(options,{});
      options.connected=!!readCalendar && connected.checked;
      if (options.connected) {
        options.exclusions=await conflicts(options,[...preview.tasks.map(x=>x.id),...preview.reserve],readCalendar);
        build(options,{});
      }
      if (options.start < civil(n,options.zone).day) throw Error('Choose today or a future date in that zone.');
      const keep = d.setup?.options.track === options.track;
      d.zone = options.zone;
      d.setup = { options, seed:keep ? d.setup.seed : n, answers:keep ? d.setup.answers : {}, editing:false };
    }),true));
}
export function setup(s,now,day,save,readCalendar) {
  if (!s.setup || s.setup.editing) return schedule(s,day,save,readCalendar);
  const {options,answers,seed} = s.setup;
  const jobs = diagnostic(options.track,seed);
  const index = jobs.findIndex(([id,i])=>answers[id+i]===undefined);
  const edit = btn('Edit schedule',()=>save(d=>{ d.setup.editing = true; }));
  if (index>=0) {
    const [id,i] = jobs[index], item = topic(id).items[i];
    const choose = v => save(d=>{ d.setup.answers[id+i] = v; });
    return section(h('small',{},'KNOWLEDGE   /   '+(index+1)+' OF 12'),h('progress',{value:index,max:12,'aria-label':'Placement progress'}),
      h('h2',{'data-step':true},item[0]),shuffle([0,1,2],seed+index*7919).map(j=>h('div',{},btn(item[j+1],()=>choose(j)))),
      row(btn('I’m unsure',()=>choose(-1)),btn('Skip',()=>choose(null))),p('Your progress saves with each choice. Four optional check-ins follow.'),edit);
  }
  const plan = build(options,answers), r = ratings();
  const first = plan.tasks[0];
  const style=select([['supportive','Supportive'],['quiet','Quiet'],['direct','Direct']],s.style??'supportive');
  const mute=input('checkbox','mute',{checked:!!s.muted});
  const offers=input('checkbox','optional',{checked:false});
  return [section(title(plan.goal),p(plan.start+' through '+plus(plan.end,-1)+' · '+plan.time+' '+s.zone),
    p(plan.tasks.length+' blocks · '+plan.reserve.length+' held in reserve · '+(plan.capacity/60).toFixed(1)+' hours'),
    options.connected && p(options.exclusions.length+' windows excluded for course commitments. Rechecked before acceptance.'),
    p('This personal track covers four topics. The full 480-hour program would need '+(plan.shortfall/60).toFixed(1)+' additional hours at this availability.'),
    plan.order.map(o=>p(topic(o.id).title+' · '+o.correct+' correct from '+o.known+' attempts · '+o.unsure+' unsure · '+o.missing+' skipped. '+o.move+'.')),
    h('details',{},h('summary',{},milestones(plan)[0].name+' · project checkpoints'),milestones(plan).map(m=>p(m.by+' · '+m.action))),
    title('First five blocks'),plan.tasks.slice(0,5).map(x=>p(x.id+' · '+topic(x.topic).title+' · '+x.minutes+' min')),
    p('First block on '+first.id+'. Later practice will return to gaps. Your original commitments stay visible.'),edit),
    section(r.view,field('Coaching style',style),h('label',{class:'row'},mute,'Mute in-app reminders'),
      h('label',{class:'row'},offers,'Offer surprise checks at block start · up to two a day'),
      btn('Accept my plan',()=>save((d,n)=>{
      if(plan.start < civil(n,d.zone).day) throw Error('The start date passed. Edit the schedule first.');
      d.plan = plan; d.baseline = {answers,seed,accepted:n}; delete d.setup;
      d.style=style.value;
      d.muted=!!mute.checked;
      d.surprises=!!offers.checked;
      checkOut(d,r.read(),n,true);
    }),true))];
}
