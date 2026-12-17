// Synthetic UI and storage ports. Exercise the real application event handlers,
// serialization and WebCrypto. This is not a browser or WebKit compatibility test.
const test = process.getBuiltinModule('node:test');
const assert = process.getBuiltinModule('node:assert/strict');
class Element {
  constructor(tag) {
    this.tag=tag; this.attrs={}; this.handlers={}; this.children=[];
    this.value=''; this.textContent='';
  }
  append(...args) {
    this.children.push(...args);
    if (this.tag==='select') this.value=(args.find(x=>'selected' in x.attrs)??args[0]).value;
  }
  setAttribute(k,v) {
    this.attrs[k]=v;
    if(k==='value') this.value=v;
    if(k==='checked') this.checked=true;
  }
  get valueAsNumber() { return this.value===''?NaN:Number(this.value); }
  addEventListener(k,action) { this.handlers[k]=action; }
  replaceChildren(...args) { this.children=[]; this.append(...args); }
  focus() { this.focused=true; }
  get text() { return this.children.map(x=>x instanceof Element?x.text:String(x)).join(' '); }
  list(tag) {
    return [...(this.tag===tag?[this]:[]), ...this.children.flatMap(x=>x instanceof Element?x.list(tag):[])];
  }
}
test('synthetic app journey, encrypted relaunch, session repair, second subject and delete',async t=>{
  let disk, reloaded=0;
  const root=new Element('main'), error=new Element('p');
  globalThis.document={getElementById:id=>id==='app'?root:error,createElement:tag=>new Element(tag),addEventListener(event,listener){ this[event]=listener; }};
  globalThis.location={reload(){reloaded++;}};
  const events = new Map();
  globalThis.addEventListener=(event,handler)=>events.set(event,handler);
  globalThis.indexedDB={open(){
    const req={result:{close(){ this.closed=true; },transaction(){
      const tx={objectStore(){return {
        get(){
          const read={result:structuredClone(disk)};
          queueMicrotask(()=>{read.onsuccess(); if(!tx.aborted) tx.oncomplete();});
          return read;
        },
        put(data){disk=structuredClone(data);},
        delete(){disk=undefined;}
      };},abort(){tx.aborted=true;tx.onabort();}};
      return tx;
    }}};
    queueMicrotask(()=>req.onsuccess());
    return req;
  }};
  const stamp=Date.parse('2026-12-17T21:00Z');
  t.mock.method(Date,'now',()=>stamp);
  const settle=async()=>{
    const deadline=performance.now()+5000;
    while (root.inert && performance.now()<deadline) await new Promise(resolve=>setImmediate(resolve));
    assert.ok(!root.inert);
    assert.equal(error.textContent,'');
  };
  const visit=async n=>{
    await import('../public/coach/app.mjs?open='+n);
    await settle();
    for(const i of root.list('input')) if(i.attrs.type==='password') i.value='synthetic test passphrase';
    await click(n===1?'Create private profile':'Unlock study coach');
  };
  async function click(name){
    const button=root.list('button').find(b=>b.text===name);
    assert.ok(button,'Missing button '+name+' on '+root.text.slice(0,230));
    await button.handlers.click();
    await settle();
  }
  await visit(1);
  const inputs=root.list('input');
  inputs[0].value='Demonstrate evidence review';
  inputs[1].value='2026-12-17';inputs[2].value='America/Chicago';
  await click('Preview my starting level');
  await click('I’m unsure');
  await visit(2);
  assert.match(root.text,/2 OF 12/);
  for(let i=1;i<12;i++) await click('Skip');
  root.list('select')[1].value='2';
  await click('Accept my plan');
  assert.match(root.text,/35 min suggested/);
  await click('Start studying');
  await click('Review next case');
  await click('Show hint');
  await click('Skip without score');
  await visit(3);
  assert.match(root.text,/Close this session/);
  root.list('input')[0].value='23';
  root.list('select')[0].value='1';
  await click('Save and finish');
  assert.match(root.text,/10 min/);
  await click('Calendar');assert.match(root.text,/23\/60 min/);
  await click('Mentor');
  await click('Enable local matching');
  root.list('textarea')[0].value='connect a device to a person';
  await click('Find an explanation');assert.match(root.text,/Lesson v1 \/ identity/);
  await click('Weekly');assert.match(root.text,/Your last seven days/);
  root.list('input')[0].value='ARCHIVE';
  await click('Archive and choose again');
  root.list('select')[0].value='data';
  root.list('input')[0].value='Interpret a rate';
  root.list('input')[1].value='2026-12-17';
  root.list('input')[2].value='America/Chicago';
  await click('Preview my starting level');
  assert.match(root.text,/1 OF 12/);
  await click('Privacy');
  root.list('input').at(-1).value='ERASE';
  await click('Delete profile');
  assert.equal(disk,undefined);assert.equal(reloaded,1);
});
