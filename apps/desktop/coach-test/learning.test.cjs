const test = process.getBuiltinModule('node:test');
const assert = process.getBuiltinModule('node:assert/strict');
const load = name => import('../public/coach/' + name + '.mjs');
const options={track:'incident',start:'2026-02-09',time:'10:00',zone:'America/Chicago',
  weekdays:[1,2,3,4,5],minutes:60,length:90,goal:'Explain an alternate hypothesis'};

test('each horizon has a distinct roadmap with dated checkpoints inside the baseline',async()=>{
  const {build,horizons}=await load('plan'), {milestones}=await load('path');
  assert.throws(()=>build({...options,start:'0999-01-01',length:365},{}),/start year/);
  assert.throws(()=>build({...options,start:'9999-12-31'},{}),/start year/);
  const names=new Set();
  for (const length of horizons) {
    const plan=build({...options,length},{});
    const steps=milestones(plan);
    names.add(steps[0].name);
    assert.equal(steps.at(-1).by,plan.tasks.at(-1).id);
    assert.ok(steps.every(s=>s.by>=plan.start && s.by<plan.end));
  }
  assert.equal(names.size,5);
});
test('learner excerpts are bounded plain text and stay out of the default teaching set',async()=>{
  const {readNote}=await load('teach'), {teachingSet}=await load('mentor');
  const note={name:'note.md',size:22,text:async()=>'<b>untrusted excerpt</b>'};
  const text=await readNote(note);
  const state={plan:{order:[{id:'identity'}]},notes:{identity:text}};
  assert.ok(!teachingSet(state,[])[0].text.includes('untrusted'));
  assert.ok(teachingSet(state,['identity'])[0].text.includes(text));
  await assert.rejects(readNote({...note,name:'page.html'}));
  await assert.rejects(readNote({...note,size:8193}));
  await assert.rejects(readNote({...note,text:async()=>'x'.repeat(801)}));
});
test('confident misses advance ahead of recent routine work without starving an old backlog',async()=>{
  const {queue}=await load('practice');
  const state={plan:{start:'2026-02-08',order:[{id:'a',rank:0},{id:'b',rank:2}]},
    drills:[{id:'b',correct:false,probability:95,due:'2026-02-09'}]};
  assert.equal(queue(state,'2026-02-09')[0].id,'b');
  assert.equal(queue(state,'2026-02-15')[0].id,'a');
});
test('12 synthetic weeks across a clock change preserve decisions, review limits and baseline',async()=>{
  const core=await load('core'), plan=await load('plan'), cal=await load('calendar');
  const practice=await load('practice'), weekly=await load('weekly'), {tracks}=await load('bank');
  for (const track of Object.keys(tracks)) {
    const s=core.blank(options.zone);
    s.baseline={answers:{},seed:123};
    s.plan=plan.build({...options,track},{});
    const initial=JSON.stringify(s.plan);
    s.surprises=true;
    for (let i=0;i<84;i++) {
      const day=core.plus(options.start,i), now=Date.parse(day+'T16:00Z');
      const past=cal.ledger(s).find(x=>x.remaining>=5 && x.date<day && x.status!=='Skipped');
      if (past) {
        const offer=cal.propose(s,past.id,now);
        if (offer) cal.decide(s,offer,now,true);
        else cal.reconcile(s,past.id,0,now);
      }
      const task=plan.todayTask(s,day);
      if (!task || i%11===0) continue;
      const advice=core.recommend(s,day,task.minutes,now);
      assert.ok(advice.minutes<=task.minutes && advice.minutes>=5);
      core.begin(s,now,advice.minutes,task.id,task.topic,task.minutes);
      practice.draw(s,now,true);
      if (s.quiz) practice.defer(s,'Later today');
      for(let j=0;j<6;j++) {
        practice.draw(s,now);
        if(!s.quiz) break;
        practice.answer(s,now,i%5===0?1:0,80);
        s.quiz=null;
      }
      assert.ok((s.draws??[]).filter(q=>q.day===day && q.started).length<=5);
      core.finish(s,now+60000*advice.minutes,advice.minutes,[i%7===1?1:4,null,3,5]);
      if(i%7===2) assert.ok(weekly.summary(s,day,now).onTime<=5);
    }
    const rows=cal.ledger(s);
    assert.equal(JSON.stringify(s.plan),initial);
    assert.ok(rows.every(x=>x.remaining>=0 && x.date<s.plan.end));
    assert.equal(new Set(rows.map(x=>x.date)).size,rows.length);
    assert.ok(s.sessions.length>=24 && s.drills.length>=12 && s.moves.length>0);
    assert.ok(s.drills.some(a=>a.repeat) && !s.drills.some(a=>a.independent && a.repeat));
    assert.equal(rows.reduce((a,x)=>a+x.done,0),s.sessions.reduce((a,x)=>a+x.actual,0));
  }
});
