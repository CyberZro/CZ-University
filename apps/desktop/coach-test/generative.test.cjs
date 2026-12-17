// BEGIN generative.test.cjs
const test = process.getBuiltinModule('node:test');
const assert = process.getBuiltinModule('node:assert/strict');
const tutor = import('../public/coach/generative.mjs');
const lesson = {id:'evidence',title:'private title',lesson:'private note',hint:'private answer',score:917};
const allow = {optIn:true};
const explanation = 'The identity of the person remains uncertain.';
const question = 'What do the records show?';
const reply = text => JSON.stringify({text});

function fixture(raw=reply(explanation),status='available') {
  const calls = {checks:0,opens:0,prompts:[],closed:0};
  const session = {
    async prompt(input,options) {
      calls.prompts.push({input,options});
      return raw;
    },
    destroy() { calls.closed++; }
  };
  const model = {
    async availability(options) {
      calls.checks++;
      calls.options=options;
      return status;
    },
    async create(options) {
      calls.opens++;
      calls.created=options;
      return session;
    }
  };
  return {calls,model,session};
}

test('each request requires exact consent, known source, allowed task and a ready model',async()=>{
  const {generate}=await tutor;
  const {calls,model}=fixture();
  for (const optIn of [false,undefined,1,'yes']) {
    assert.equal(await generate(lesson,'teach',{optIn},model),null);
  }
  assert.equal(await generate({id:'private'},'teach',allow,model),null);
  assert.equal(await generate(lesson,'grade',allow,model),null);
  assert.equal(await generate(lesson,'teach',{...allow,signal:AbortSignal.abort()},model),null);
  assert.equal(calls.checks,0);
  assert.equal(await generate(lesson,'teach',allow,null),null);
  for (const status of ['downloadable','downloading','unavailable',true]) {
    const paused=fixture('',status);
    assert.equal(await generate(lesson,'teach',allow,paused.model),null);
    assert.equal(paused.calls.opens,0);
  }
});

test('only public material enters a new session and the app attaches the exact citation',async()=>{
  const {generate}=await tutor;
  for (const [action,text] of [['teach',explanation],['challenge',question]]) {
    const {calls,model}=fixture(reply(text));
    assert.deepEqual(await generate(lesson,action,allow,model),
      {text,source:'Lesson v1 / evidence · Preserve what the records show'});
    assert.equal(calls.opens,1);
    assert.equal(calls.closed,1);
    const [{input,options}]=calls.prompts;
    assert.match(input,/Separate records from conclusions/);
    assert.doesNotMatch(input,/private|917|Five rejected|Which record|mailbox/);
    assert.deepEqual(calls.created,{...calls.options,signal:options.signal});
    assert.equal(options.responseConstraint.additionalProperties,false);
    assert.equal(await generate(lesson,action,{},model),null);
    assert.equal(calls.checks,1);
  }
});

test('discard malformed, off-topic, graded, operational and overlong output',async()=>{
  const {generate}=await tutor;
  for (const raw of ['bad JSON','null','[]',reply(2),reply(question),
    JSON.stringify({text:explanation,source:'forged'}),reply('The median is the middle value.'),
    reply('The records prove you passed.'),reply('The records show a score of 91%.'),
    reply('The records show https://example.org.'),reply('The records show <img>.'),
    reply('The records show, send your notes.'),reply('The records show\nnew text.'),
    reply('The records '+ 'show '.repeat(50)+'it.'),' '.repeat(513)+reply(explanation)]) {
    const {model,calls}=fixture(raw);
    assert.equal(await generate(lesson,'teach',allow,model),null);
    assert.equal(calls.closed,1);
  }
  const {model}=fixture(reply('Connect to the workstation.'));
  assert.equal(await generate({id:'identity'},'teach',allow,model),null);
});

test('runtime failures and cancellation discard results and close the session',async()=>{
  const {generate}=await tutor;
  const broken=fixture();
  broken.session.prompt=async()=>{ throw Error('private runtime details'); };
  assert.equal(await generate(lesson,'teach',allow,broken.model),null);
  assert.equal(broken.calls.closed,1);
  const controller=new AbortController();
  const pending=fixture();
  const started=Promise.withResolvers();
  const delayed=Promise.withResolvers();
  pending.session.prompt=()=>{
    started.resolve(true);
    return delayed.promise;
  };
  const result=generate(lesson,'teach',{...allow,signal:controller.signal},pending.model);
  await started.promise;
  controller.abort();
  assert.equal(await result,null);
  assert.equal(pending.calls.created.signal.aborted,true);
  assert.equal(pending.calls.closed,1);
  delayed.resolve(reply(explanation));
  await delayed.promise;
  assert.equal(pending.calls.closed,1);
});

test('deadline covers session startup, even if creation ignores the signal',async t=>{
  const {generate}=await tutor;
  const {calls,session,model}=fixture();
  const started=Promise.withResolvers();
  const delayed=Promise.withResolvers();
  model.create=({signal})=>{
    started.resolve(signal);
    return delayed.promise;
  };
  const timer=t.mock.method(globalThis,'setTimeout',()=>0);
  const result=generate(lesson,'teach',allow,model);
  const signal=await started.promise;
  const [expire,ms]=timer.mock.calls[0].arguments;
  assert.equal(ms,15000);
  expire();
  assert.equal(await result,null);
  assert.equal(signal.aborted,true);
  delayed.resolve(session);
  await delayed.promise;
  assert.equal(calls.closed,1);
  assert.equal(calls.prompts.length,0);
});
// END generative.test.cjs
