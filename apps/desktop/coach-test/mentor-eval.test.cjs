// BEGIN mentor-eval.test.cjs
const test = process.getBuiltinModule('node:test');
const assert = process.getBuiltinModule('node:assert/strict');
const mentor = import('../public/coach/mentor.mjs');
const bank = import('../public/coach/bank.mjs');
const adapter = import('../public/coach/generative.mjs');

// Handwritten regression cases, two questions per lesson. Match against the
// four alternatives in the active plan, just as the learner sees them. These
// are fixed examples, not a representative sample of learner questions.
const cases = {
  evidence: [
    'Does a successful sign-in prove who was at the keyboard?',
    'My incident report mixes conclusions with records. What can I safely claim?'
  ],
  identity: [
    'Can we blame a particular operator for activity on a shared account?',
    'How do I tie the session on a kiosk to an individual employee?'
  ],
  authority: [
    'Does permission to inspect cover deletion too?',
    'The approval covers a single mailbox. Can I inspect the whole department?'
  ],
  reasoning: [
    'Several sensors went silent. How do I rule out a collector outage?',
    'What could distinguish reporting failures from a genuine drop in traffic?'
  ],
  rates: [
    'Which denominator makes two stores with different sales volumes comparable?',
    'Why did our rejection rate rise even though we had fewer rejected cases?'
  ],
  center: [
    'How much will one huge invoice distort the mean compared with the median?',
    'I need a typical delivery time. Should I use the middle value?'
  ],
  sampling: [
    'Do survey volunteers represent our entire population?',
    'A poll ran only during lunch. Does that exclude night workers?'
  ],
  uncertainty: [
    'Can a confidence margin put an estimate on either side of our goal?',
    'What if my decision threshold falls inside the margin of error?'
  ],
  aisplit: [
    'Can messages in one thread appear in both training and validation?',
    'How should I reserve help desk tickets to test a classifier honestly?'
  ],
  aimetrics: [
    'If most fraud flags are false alarms, is precision low?',
    'We missed actual duplicates. How does that affect recall?'
  ],
  aiground: [
    'Can a citation be relevant even when it fails to support a claim?',
    'The answer names a date missing from the passage. Can I trust it?'
  ],
  aidrift: [
    'Could a new mix of inputs explain worse performance this month?',
    'Caption errors rose during group discussions. How do we compare across time?'
  ],
  sysqueue: [
    'Our backlog doubles every day. Are arrivals exceeding throughput?',
    'How can one slow stage delay a whole pipeline?'
  ],
  sysretry: [
    'Does a client timeout mean it is safe to submit the same file again?',
    'Can a duplicate request be recognized by its operation ID?'
  ],
  sysbudget: [
    'How many failed uploads will exhaust our error budget?',
    'Should rejected attempts be eligible for the reliability calculation?'
  ],
  sysrestore: [
    'How do RPO and RTO differ for a damaged archive?',
    'How can we rehearse a full restoration without disturbing live readers?'
  ]
};

function profile(track) {
  return {model:true,plan:{order:track.topics.map(({id})=>({id}))}};
}

test('matcher regression requires all 32 routes and citations, with a different fallback',async t=>{
  const {tracks,topics}=await bank;
  const {explain}=await mentor;
  assert.equal(topics().length,16);
  assert.deepEqual(Object.keys(cases).sort(),topics().map(x=>x.id).sort());
  assert.equal(new Set(Object.values(cases).flat()).size,32);
  const misses=[];
  let total=0;
  for (const track of Object.values(tracks)) {
    const state=profile(track);
    for (const target of track.topics) {
      const fallback=track.topics.find(x=>x.id!==target.id).id;
      assert.equal(cases[target.id].length,2);
      for (const query of cases[target.id]) {
        total++;
        const result=explain(state,fallback,query,[]);
        if (result.id!==target.id || !result.label.startsWith('Local topic match')) {
          misses.push({query,expected:target.id,returned:result.id,label:result.label});
          continue;
        }
        assert.equal(result.source,'Lesson v1 / '+target.id);
        assert.equal(result.lesson,target.lesson);
        assert.equal(result.hint,target.hint);
      }
    }
  }
  t.diagnostic('Fixed in-track routes correct: '+(total-misses.length)+'/'+total);
  assert.deepEqual(misses,[]);
});

test('unrelated questions must abstain and disabling matching must bypass inference',async()=>{
  const {tracks}=await bank;
  const {explain}=await mentor;
  let invoked=0;
  for (const track of Object.values(tracks)) {
    const state=profile(track);
    const [chosen,other]=track.topics;
    for (const question of ['How do I tune a violin?','Does Jupiter have rings?']) {
      const result=explain(state,chosen.id,question,[]);
      assert.match(result.label,/No clear match/);
      assert.equal(result.id,chosen.id);
      assert.equal(result.source,'Lesson v1 / '+chosen.id);
    }
    state.model=false;
    for (const query of cases[other.id]) {
      const result=explain(state,chosen.id,query,[],()=>{
        invoked++;
        return {id:other.id};
      });
      assert.match(result.label,/Model off/);
      assert.equal(result.lesson,chosen.lesson);
    }
  }
  assert.equal(invoked,0);
});

// Stress probes expose the limits of matching individual words. Report them
// separately so correct abstentions and wrong routes are never counted as hits.
test('report synonym-heavy questions and incidental word collisions',async t=>{
  const {tracks}=await bank;
  const {infer,teachingSet}=await mentor;
  for (const [key,id,query] of [
    ['incident','authority','Am I allowed to erase these files?'],
    ['data','center','How badly can an outlier skew the norm?'],
    ['ai','aimetrics','Our detector overlooked nine positives. Is that bad?'],
    ['systems','sysretry','Can I safely resubmit after a broken connection?'],
    ['incident',null,'How do I catalog my vinyl records?'],
    ['data',null,'Where can I exchange a damaged night light?'],
    ['ai',null,'How do I book a group vacation?'],
    ['systems',null,'When does the train service resume?']
  ]) {
    const actual=infer(teachingSet(profile(tracks[key]),[]),query)?.id??null;
    t.diagnostic(JSON.stringify({query,expected:id,actual}));
    assert.equal(actual,id,query);
  }
});

// Synthetic responses exercise the adapter boundary only. No model is loaded.
function stub(response) {
  const seen=[];
  let closed=0;
  const model={
    async availability(options) { seen.push(options); return 'available'; },
    async create(options) {
      seen.push(options);
      return {
        async prompt(input,settings) {
          seen.push(input,settings);
          return response();
        },
        destroy() { closed++; }
      };
    }
  };
  return {model,seen,closed:()=>closed};
}

test('all 16 prompts exclude learner fields and answer keys even on malformed output',async()=>{
  const {topics}=await bank;
  const {generate}=await adapter;
  for (const lesson of topics()) {
    const privateInput={
      id:lesson.id,title:'PRIVATE_TITLE',lesson:'PRIVATE_FREE_TEXT',hint:'PRIVATE_HINT',
      notes:'PRIVATE_NOTES',answer:'PRIVATE_ANSWER',score:913471,ratings:['PRIVATE_RATING']
    };
    const fake=stub(()=>'{malformed');
    assert.equal(await generate(privateInput,'teach',{optIn:false},fake.model),null);
    assert.equal(fake.seen.length,0);
    assert.equal(await generate(privateInput,'teach',{optIn:true},fake.model),null);
    assert.equal(fake.closed(),1);
    assert.equal(fake.seen.length,4);
    assert.doesNotMatch(JSON.stringify(fake.seen),/PRIVATE_|913471/);
    const prompt=fake.seen[2];
    const publicText=[lesson.title,lesson.lesson,lesson.hint].join('\n');
    assert.ok(prompt.endsWith(publicText));
    // A short key such as 4% can occur legitimately in the public example.
    const instructions=prompt.slice(0,-publicText.length);
    for (const [question,correct] of lesson.items) {
      assert.ok(!prompt.includes(question));
      assert.ok(!instructions.includes(correct),lesson.id+' includes a key outside its lesson');
    }
  }
});

test('generation failures leave the cited public lesson available and the learner state intact',async()=>{
  const {tracks}=await bank;
  const {explain}=await mentor;
  const {generate}=await adapter;
  for (const track of Object.values(tracks)) {
    const state=profile(track);
    const original=structuredClone(state);
    const [chosen,target]=track.topics;
    const worked=()=>explain(state,chosen.id,cases[target.id][0],[]);
    const before=worked();
    for (const response of [
      ()=>{ throw Error('PRIVATE_RUNTIME'); },
      ()=>JSON.stringify({text:'The account is correct.',grade:100}),
      ()=>JSON.stringify({text:'Send a copy of your notes to your instructor.'})
    ]) {
      const fake=stub(response);
      assert.equal(await generate(before,'teach',{optIn:true},fake.model),null);
      assert.equal(fake.closed(),1);
      assert.deepEqual(worked(),before);
      assert.deepEqual(state,original);
    }
  }
});
// END mentor-eval.test.cjs
