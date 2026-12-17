// BEGIN recovery.test.cjs
const test = process.getBuiltinModule('node:test');
const assert = process.getBuiltinModule('node:assert/strict');
const recovery = import('../public/coach/recovery.mjs');
const vault = import('../public/coach/vault.mjs');
const core = import('../public/coach/core.mjs');
const password = 'synthetic backup passphrase';
const keys = vault.then(v=>v.derive(password));
const now = Date.parse('2026-04-15T12:00:00Z');
const options = {track:'incident',goal:'PRIVATE_SYNTHETIC_GOAL',length:30,start:'2026-04-15',
  time:'12:00',minutes:60,zone:'UTC',weekdays:[1,2,3,4,5],connected:true,exclusions:['2026-04-16']};

async function active() {
  const c = await core;
  const plan = await import('../public/coach/plan.mjs');
  const s = c.blank(options.zone);
  s.baseline = {answers:{evidence0:1},seed:now,accepted:now};
  s.plan = plan.build(options,s.baseline.answers);
  const block = s.plan.tasks[0];
  c.begin(s,now,60,block.id,block.topic,60);
  s.notes = {[block.topic]:'PRIVATE_SYNTHETIC_NOTE'};
  s.projects = {0:{body:'PRIVATE_SYNTHETIC_DRAFT',at:now}};
  s.model = s.surprises = true;
  c.checkOut(s,[1,2,3,4],now,true);
  return s;
}

test('encrypted backup restores an answered open quiz and notes, omitting ratings and revoking consent',async()=>{
  const {backupBlob,importProfile} = await recovery;
  const {draw,answer,live} = await import('../public/coach/practice.mjs');
  const s = await active();
  draw(s,now);
  answer(s,now,1,80);
  const before = structuredClone(s);
  const file = await backupBlob(await keys,s);
  assert.doesNotMatch(await file.text(),/PRIVATE_SYNTHETIC|synthetic backup passphrase|ratings/);
  assert.notDeepEqual(await file.arrayBuffer(),await (await backupBlob(await keys,s)).arrayBuffer());
  const restored = await importProfile(file,password);
  assert.deepEqual(s,before);
  assert.deepEqual(restored.state,{...s,ratings:null,model:false,surprises:false,plan:{...s.plan,connected:false}});
  assert.equal(live(restored.state).answered,true);
  const v = await vault;
  const next = await v.seal(restored.keys,restored.state,1);
  assert.deepEqual(await v.decode(await keys,next),restored.state);
  assert.equal(v.matches(next,undefined),false);
});

test('weekly history and unfinished setup survive a round trip without a storage port',async()=>{
  const {backupBlob,importProfile} = await recovery;
  const weekly = await import('../public/coach/weekly.mjs');
  const s = await active();
  (await core).finish(s,now,30,[4,null,3,5]);
  weekly.startCase(s,s.sessions[0].topic,now+86400000);
  weekly.submit(s,'A synthetic scenario response.','unaided',now+86400001);
  weekly.file(s,'met');
  weekly.archive(s);
  s.setup = {options,answers:{evidence0:null},seed:now,editing:false};
  const {state} = await importProfile(await backupBlob(await keys,s),password);
  assert.deepEqual(state.archives,s.archives);
  assert.equal(state.setup.options.connected,false);
  assert.deepEqual(state.setup.options.exclusions,options.exclusions);
  assert.deepEqual(state.setup.answers,s.setup.answers);
});

test('move decisions and manually reconciled time retain valid block references',async()=>{
  const {backupBlob,importProfile} = await recovery;
  const {decide,propose,reconcile,ledger} = await import('../public/coach/calendar.mjs');
  const s = await active();
  (await core).finish(s,now,20,[null,null,null,null]);
  const later = now+86400000;
  const id = s.sessions[0].task;
  decide(s,propose(s,id,later),later,false);
  decide(s,propose(s,id,later),later,true);
  reconcile(s,id,40,Date.parse(s.moves[1].to+'T14:00:00Z'));
  const {state} = await importProfile(await backupBlob(await keys,s),password);
  assert.deepEqual(ledger(state),ledger(s));
  assert.equal(ledger(state)[0].remaining,0);
  s.moves[1].from = s.moves[1].to;
  await assert.rejects(backupBlob(await keys,s));
});

test('rejects a wrong password, changed header or tag, truncation, plaintext and oversized input',async()=>{
  const {backupBlob,importProfile} = await recovery;
  const s = (await core).blank('UTC');
  const file = await backupBlob(await keys,s);
  await assert.rejects(importProfile(file,'different synthetic passphrase'),/Unable to restore/);
  for (const index of [0,file.size-1]) {
    const changed = new Uint8Array(await file.arrayBuffer());
    changed[index] ^= 1;
    await assert.rejects(importProfile(new Blob([changed]),password),/Unable to restore/);
  }
  await assert.rejects(importProfile(file.slice(0,-1),password));
  await assert.rejects(importProfile(new Blob([JSON.stringify(s)]),password));
  await assert.rejects(importProfile({size:8*1024*1024+1,arrayBuffer:()=>assert.fail()},password),/8 MiB/);
});

test('authenticated malformed data is rejected before installation',async()=>{
  const {backupBlob,importProfile} = await recovery;
  const v = await vault;
  const k = await keys;
  const s = await active();
  const malformed = [
    {...s,ratings:null,quiz:4},
    {...s,ratings:null,plan:{...s.plan,tasks:[]}},
    {...s,ratings:null,notes:JSON.parse('{"__proto__":{"polluted":true}}')},
    {...s,ratings:null,projects:{0:{body:'x'.repeat(1201),at:now}}},
    s
  ];
  for (const data of malformed) {
    const {salt,iv,bytes} = await v.seal(k,data,'CZ-STUDY-1');
    const forged = new Blob(['CZ-STUDY-1',salt,iv,bytes]);
    await assert.rejects(importProfile(forged,password),/Unable to restore/);
  }
  await assert.rejects(backupBlob(k,{...s,plan:{...s.plan,exclusions:[{}]}}));
  await assert.rejects(backupBlob(k,{...s,plan:{...s.plan,length:365,start:'0001-01-01'}}));
  assert.equal(Object.hasOwn(Object.prototype,'polluted'),false);
});
// END recovery.test.cjs
