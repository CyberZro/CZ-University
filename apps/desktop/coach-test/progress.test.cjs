const test=process.getBuiltinModule('node:test');
const assert=process.getBuiltinModule('node:assert/strict');
const learning=name=>import('../public/coach/'+name+'.mjs');
const options={track:'ai',goal:'Explain drift',length:365,start:'2026-01-01',
  weekdays:[0,1,2,3,4,5,6],minutes:45,zone:'UTC',time:'09:00'};
async function profile() {
  const c=await learning('core'), p=await learning('plan');
  return {...c.blank('UTC'),baseline:{seed:1,answers:{},accepted:1},plan:p.build(options,{})};
}

test('confidence replay uses the identical denominator for predictions and accuracy',async()=>{
  const s=await profile(), {summary}=await learning('weekly');
  const day='2026-01-03',now=Date.parse(day+'T08:00Z');
  const prediction={id:s.plan.order[0].id,day,probability:80,correct:false,independent:true};
  assert.equal(summary(s,day,now).predictedMean,null);
  s.drills=[prediction,{...prediction,probability:50,correct:true},{...prediction,probability:null},
    {...prediction,independent:false},{...prediction,disputed:true},{...prediction,day:'2025-09-12'}];
  const w=summary(s,day,now);
  assert.equal(w.n,3);
  assert.equal(w.predicted,2);
  assert.equal(w.predictedMean,65);
  assert.equal(w.scoredMean,50);
  assert.equal(w.confidentMiss,1);
});

test('a short or exhausted day never advertises unavailable recall minutes',async()=>{
  const s=await profile(),{focus}=await learning('focus');
  const task=s.plan.tasks[0];
  assert.equal(focus(s,task.id,task,7).review,0);
  assert.equal(focus(s,task.id,task,8).review,3);
  s.archives=[{draws:Array.from({length:5},()=>({day:task.id,started:true}))}];
  const f=focus(s,task.id,task,45);
  assert.equal(f.lesson,45);
  assert.equal(f.review,0);
});

test('rotation validates the old passphrase and a rejected change leaves the vault decryptable',async()=>{
  const {derive,seal,decode}=await learning('vault'), {replacementKey}=await learning('profile');
  const s=await profile();
  const old='original synthetic key', next='replacement synthetic key';
  const keys=await derive(old);
  const r=await seal(keys,s,1);
  await assert.rejects(replacementKey(r,'unrelated synthetic key',next,next));
  await assert.rejects(replacementKey(r,old,next,'mismatch'));
  await assert.rejects(replacementKey(r,old,old,old));
  const changed=await replacementKey(r,old,next,next);
  const rotated=await seal(changed,s,2);
  assert.notDeepEqual(rotated.salt,r.salt);
  await assert.rejects(decode(keys,rotated));
  await assert.rejects(decode(keys,{...r,salt:rotated.salt}));
  assert.deepEqual(await decode(keys,r),s);
  assert.deepEqual(await decode(changed,rotated),s);
});

test('card backup needs a source note and archive drops both',async()=>{
  const {backupBlob,importProfile}=await learning('recovery'), {archive}=await learning('weekly');
  const v=await learning('vault'),s=await profile();
  const password='synthetic card secret', keys=await v.derive(password);
  const id=s.plan.order[0].id;
  s.cards=[{id,prompt:'Why did this change?',answer:'A synthetic note',due:options.start,last:null,rating:null,level:0}];
  await assert.rejects(backupBlob(keys,s));
  s.notes={[id]:'A synthetic note'};
  const {state}=await importProfile(await backupBlob(keys,s),password);
  assert.deepEqual(state.cards,s.cards);
  archive(state);
  assert.equal(state.cards,undefined);
  assert.equal(state.archives[0].notes,undefined);
  assert.equal(state.archives[0].cards,undefined);
  assert.ok(!JSON.stringify(state).includes('A synthetic note'));
});

test('restoring a fabricated practice interval cannot change the queue',async()=>{
  const s=await profile(), c=await learning('core'), {draw,answer}=await learning('practice');
  const v=await learning('vault'),{backupBlob}=await learning('recovery');
  const now=Date.parse(options.start+'T09:00Z'),k=await v.derive('practice vault fixture');
  const task=s.plan.tasks[0];
  c.begin(s,now,45,task.id,task.topic,45);
  draw(s,now);
  answer(s,now,0,95);
  await backupBlob(k,s);
  s.drills[0].due='2027-01-01';
  await assert.rejects(backupBlob(k,s));
});
