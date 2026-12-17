// BEGIN vault-edge.test.cjs
const test = process.getBuiltinModule('node:test');
const assert = process.getBuiltinModule('node:assert/strict');
const storage = import('../public/coach/vault.mjs');
const recovery = import('../public/coach/recovery.mjs');
const core = import('../public/coach/core.mjs');
const weekly = import('../public/coach/weekly.mjs');
const calendar = import('../public/coach/calendar.mjs');
const password = 'synthetic vault boundary test';
const keys = storage.then(v=>v.derive(password));
const now = Date.parse('2026-01-05T12:00:00Z');
const oneDay = 86400000;

async function profile(length=30,minutes=60) {
  const {build} = await import('../public/coach/plan.mjs');
  const s = (await core).blank('UTC');
  s.baseline = {seed:now,answers:{},accepted:now};
  s.plan = build({track:'incident',goal:'Synthetic practice',zone:'UTC',time:'12:00',length,
    minutes,weekdays:[0,1,2,3,4,5,6],start:'2026-01-05',connected:true,
    exclusions:['2026-01-06']},s.baseline.answers);
  return s;
}

// Explicit event order makes blocked-then-success and transaction races
// deterministic. This is a storage port, not a substitute for browser coverage.
function port(t,initial) {
  const original = Object.getOwnPropertyDescriptor(globalThis,'indexedDB');
  const p = {row:initial,requests:[],writes:0,transactions:0,closed:0};
  const indexedDB = {open(){
    const request = {result:{
      close(){p.closed++;},
      transaction(){
        p.transactions++;
        if (p.failSetup) throw Error('Synthetic store unavailable');
        const tx = {
          abort(){tx.aborted=true;tx.onabort?.();},
          objectStore(){return {
            get(){request.read={result:structuredClone(p.row)};return request.read;},
            put(value){p.writes++;request.staged=structuredClone(value);},
            delete(){p.writes++;request.staged=undefined;}
          };}
        };
        request.tx=tx;
        return tx;
      }
    }};
    p.requests.push(request);
    return request;
  }};
  Object.defineProperty(globalThis,'indexedDB',{configurable:true,value:indexedDB});
  t.after(()=>{
    if (original) Object.defineProperty(globalThis,'indexedDB',original);
    else delete globalThis.indexedDB;
  });
  p.complete=(request,abort=false)=>{
    request.onsuccess?.();
    request.read?.onsuccess?.();
    if (!request.tx || request.tx.aborted) return;
    if (abort) {request.tx.error={name:abort};request.tx.abort();return;}
    if (Object.hasOwn(request,'staged')) p.row=request.staged;
    request.tx.oncomplete();
  };
  return p;
}

test('a shortened IV or salt and a changed payload cannot authorize a stale edit',async()=>{
  const {seal,matches} = await storage;
  const previous = await seal(await keys,await profile(),1);
  const changed = structuredClone(previous);
  new Uint8Array(changed.bytes)[0] ^= 1;
  for (const current of [
    {...previous,iv:previous.iv.slice(0,-1)},
    {...previous,salt:previous.salt.slice(0,-1)},
    changed
  ]) {
    assert.equal(matches(current,previous),false);
    assert.equal(matches(previous,current),false);
  }
  assert.equal(matches(structuredClone(previous),previous),true);
});

test('two empty-profile restores racing to install and a stale delete preserve the winner',async t=>{
  const {vault,seal,decode} = await storage;
  const p = port(t);
  const winner = await seal(await keys,await profile(),1);
  const other = await seal(await keys,(await core).blank('UTC'),1);
  const first = vault(undefined,winner);
  const second = vault(undefined,other);
  p.complete(p.requests[0]);
  p.complete(p.requests[1]);
  assert.deepEqual(await first,winner);
  await assert.rejects(second);
  const stale = vault(other,null);
  p.complete(p.requests[2]);
  await assert.rejects(stale);
  assert.equal(p.writes,1);
  assert.equal(p.closed,3);
  assert.deepEqual(await decode(await keys,p.row),await profile());
});

test('a blocked open that later succeeds cannot execute a rejected deletion',async t=>{
  const {vault,seal} = await storage;
  const old = await seal(await keys,await profile(),1);
  const p = port(t,old);
  const deleting = vault(old,null);
  const request = p.requests[0];
  request.onblocked();
  await assert.rejects(deleting);
  p.complete(request);
  assert.equal(p.transactions,0);
  assert.equal(p.closed,1);
  assert.equal(p.writes,0);
  assert.deepEqual(p.row,old);
});

test('transaction setup failure rejects, closes the handle and leaves the profile intact',async t=>{
  const {vault,seal} = await storage;
  const old = await seal(await keys,await profile(),1);
  const p = port(t,old);
  p.failSetup=true;
  const result = vault(old,null);
  assert.doesNotThrow(()=>p.complete(p.requests[0]));
  await assert.rejects(result);
  assert.equal(p.closed,1);
  assert.equal(p.writes,0);
  assert.deepEqual(p.row,old);
});

test('a quota failure keeps the last committed ciphertext and a retry reads it',async t=>{
  const {vault,seal} = await storage;
  const old = await seal(await keys,await profile(),1);
  const p = port(t,old);
  const next = await seal(await keys,(await core).blank('UTC'),2);
  const saving = vault(old,next);
  p.complete(p.requests[0],'QuotaExceededError');
  await assert.rejects(saving);
  const reading = vault();
  p.complete(p.requests[1]);
  assert.deepEqual(await reading,old);
  assert.equal(p.closed,2);
});

test('a damaged record cannot be treated as an empty slot, deleted or replaced by a backup',async t=>{
  const {vault,seal} = await storage;
  const bad = await seal(await keys,await profile(),'CZ-STUDY-1');
  const p = port(t,bad);
  const reading = vault();
  p.complete(p.requests[0]);
  await assert.rejects(reading);
  const creating = vault(undefined,await seal(await keys,await profile(),1));
  p.complete(p.requests[1]);
  await assert.rejects(creating);
  const removing = vault(undefined,null);
  p.complete(p.requests[2]);
  await assert.rejects(removing);
  assert.equal(p.writes,0);
  assert.deepEqual(p.row,bad);
});

test('denied storage never silently switches to a web storage area',async t=>{
  const {vault,seal} = await storage;
  port(t);
  let webStorageReads=0;
  const denied = {get(){webStorageReads++;throw Error('Unexpected storage access');},configurable:true};
  const local = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const session = Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  t.after(()=>{
    if (local) Object.defineProperty(globalThis,'localStorage',local);
    else delete globalThis.localStorage;
    if (session) Object.defineProperty(globalThis,'sessionStorage',session);
    else delete globalThis.sessionStorage;
  });
  Object.defineProperty(globalThis,'localStorage',denied);
  Object.defineProperty(globalThis,'sessionStorage',denied);
  Object.defineProperty(globalThis,'indexedDB',{configurable:true,get(){throw Error('Blocked');}});
  await assert.rejects(vault());
  await assert.rejects(vault(undefined,await seal(await keys,await profile(),1)));
  assert.equal(webStorageReads,0);
});

test('backup parsing uses no profile storage and a renamed vault ciphertext cannot serve as a backup',async t=>{
  const {backupBlob,importProfile} = await recovery;
  const {seal} = await storage;
  const s = await profile(365,180);
  const p = port(t);
  s.model=true;
  s.surprises=true;
  s.protected=true;
  const local = await seal(await keys,s,1);
  const renamed = new Blob(['CZ-STUDY-1',local.salt,local.iv,local.bytes]);
  await assert.rejects(importProfile(renamed,password));
  const {state} = await importProfile(await backupBlob(await keys,s),password);
  assert.equal(p.requests.length,0);
  assert.equal(state.plan.capacity,state.plan.tasks.length*180);
  assert.equal(state.plan.shortfall,0);
  assert.ok(!state.plan.tasks.some(t=>state.plan.exclusions.includes(t.id)));
  assert.equal(state.plan.connected,false);
  assert.equal(state.protected,true);
  assert.equal(state.model,false);
  assert.equal(state.surprises,false);
  assert.equal(s.plan.connected,true);
  assert.equal(s.model,true);
});

test('a reserve cannot be occupied and blocked, and a skipped task cannot also be open',async()=>{
  const {backupBlob} = await recovery;
  const {propose,decide} = await calendar;
  const s = await profile();
  const task = s.plan.tasks[0];
  const offer = propose(s,task.id,now+oneDay);
  decide(s,offer,now+oneDay,true);
  await backupBlob(await keys,s);
  await assert.rejects(backupBlob(await keys,{...s,blocked:[offer.to]}));
  const open = await profile();
  (await core).begin(open,now,30,task.id,task.topic,60);
  await assert.rejects(backupBlob(await keys,{...open,skips:[task.id]}));
});

test('restored study minutes cannot exceed the remaining balance, even across session types',async()=>{
  const {backupBlob} = await recovery;
  const s = await profile();
  const task = s.plan.tasks[0];
  const c = await core;
  c.begin(s,now,60,task.id,task.topic,60);
  c.finish(s,now+60000,35,[null,null,null,null]);
  (await calendar).reconcile(s,task.id,25,now+oneDay);
  await backupBlob(await keys,s);
  s.sessions[1].actual=26;
  s.sessions[1].minutes=26;
  await assert.rejects(backupBlob(await keys,s));
});

test('archived evidence is retained without ratings, private notes or reactivated consent',async()=>{
  const {backupBlob,importProfile} = await recovery;
  const s = await profile();
  const task = s.plan.tasks[0];
  s.model=true;
  s.surprises=true;
  s.notes={[task.topic]:'SYNTHETIC_PRIVATE_NOTE'};
  s.projects={0:{body:'Synthetic submitted evidence',at:now}};
  (await core).checkOut(s,[1,3,2,4],now,true);
  (await weekly).archive(s);
  const file = await backupBlob(await keys,s);
  const {state} = await importProfile(file,password);
  assert.equal(state.archives[0].projects[0].body,'Synthetic submitted evidence');
  assert.equal(state.archives[0].notes,undefined);
  assert.equal(state.archives[0].ratings,undefined);
  assert.ok(!state.surprises && !state.model && !state.plan);
  s.archives[0].ratings={values:[1,3,2,4],at:now};
  await assert.rejects(backupBlob(await keys,s));
});

test('a practical result needs its own qualifying block and a full day of delay',async()=>{
  const {backupBlob} = await recovery;
  const w = await weekly;
  const c = await core;
  const s = await profile();
  const task = s.plan.tasks[0];
  c.begin(s,now,60,task.id,task.topic,60);
  c.finish(s,now,15,[null,null,null,null]);
  w.startCase(s,task.topic,now+oneDay);
  w.submit(s,'Synthetic independent response','unaided',now+oneDay);
  w.file(s,'met');
  await backupBlob(await keys,s);
  const result = s.portfolio[0];
  await assert.rejects(backupBlob(await keys,{...s,portfolio:[{...result,opened:now+oneDay-1}]}));
  await assert.rejects(backupBlob(await keys,{...s,portfolio:[result,structuredClone(result)]}));
});
// END vault-edge.test.cjs
