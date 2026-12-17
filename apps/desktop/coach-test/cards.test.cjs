// BEGIN cards.test.cjs
const test = process.getBuiltinModule('node:test');
const assert = process.getBuiltinModule('node:assert/strict');
const cards = import('../public/coach/cards.mjs');
const first = {id:'evidence',prompt:'What is known?',answer:'Only the sequence.',
  due:'2028-02-28',last:null,rating:null,level:0};

test('optional decks reject bad dates, invalid schedules, orphaned topics and unbounded fields',async()=>{
  const {validCards} = await cards;
  const valid = deck=>validCards(deck,['evidence']);
  const rated = {...first,last:first.due,due:'2028-02-29',rating:'again'};
  assert.ok(valid(undefined) && valid([]) && valid([first]) && valid([rated]));
  const full = Array.from({length:40},(_,i)=>({...first,prompt:'Item '+i}));
  assert.ok(valid(full));
  for (const deck of [null,{},[null],[[]],new Array(1),[...full,first],
    [first,{...first,prompt:'WHAT  is known?'}]]) assert.equal(valid(deck),false);
  for (const change of [{id:'unknown'},{extra:true},{prompt:' '},{answer:null},
    {prompt:'a'.repeat(181)},{answer:'b'.repeat(801)},{answer:'a\u0000b'},
    {due:'2027-02-29'},{due:'2028-13-09'},{due:42},{last:'2028-02-28'},
    {level:1},{level:'0'},{rating:'again'}]) assert.equal(valid([{...first,...change}]),false);
  for (const change of [{rating:'recalled'},{rating:'other'},{level:6},{level:-1},
    {level:1.5},{last:'2028-02-30'},{due:'2028-03-01'}])
    assert.equal(valid([{...rated,...change}]),false);
});

// Exercise the same controls and save callback as the Review screen.
class Control {
  constructor(tag) { this.tag=tag; this.children=[]; this.handlers={}; }
  setAttribute(k,v) { this[k]=v; }
  addEventListener(k,fn) { this.handlers[k]=fn; }
  append(...children) {
    this.children.push(...children);
    if (this.tag==='textarea') this.value=this.text;
  }
  replaceChildren(...children) { this.children=children; }
  focus() { this.focused=true; }
  get text() { return this.children.map(c=>c instanceof Control ? c.text : c).join(' '); }
  list(tag) {
    return [...(this.tag===tag ? [this] : []),
      ...this.children.flatMap(c=>c instanceof Control ? c.list(tag) : [])];
  }
  button(prefix) {
    const control=this.list('button').find(b=>b.text.startsWith(prefix));
    assert.ok(control,'Missing button '+prefix);
    return control.handlers.click;
  }
}

async function fixture(t) {
  const {notePractice} = await cards;
  const previous = globalThis.document;
  t.after(()=>{
    if (previous === undefined) delete globalThis.document;
    else globalThis.document=previous;
  });
  globalThis.document={createElement:tag=>new Control(tag)};
  const state = {zone:'UTC',plan:{order:[{id:'evidence'}]},notes:{evidence:'<b>Only the sequence.</b>'},
    drills:[],draws:[],surprises:true,ratings:{values:[3,3,3,3]}};
  const view = (day=first.due,stamp=day+'T12:00Z') =>
    notePractice(state,day,fn=>fn(state,Date.parse(stamp)));
  return {state,view};
}

test('explicit creation, reveal and editing keep personal answers separate from course practice',async t=>{
  const {state,view} = await fixture(t);
  const original=structuredClone(state);
  let ui=view();
  assert.equal(state.cards,undefined);
  assert.doesNotMatch(ui.text,/Only the sequence/);
  ui.button('Make a card')();
  const [question,answer]=ui.list('textarea');
  assert.ok(question.focused);
  assert.throws(ui.button('Save card'),/plain text/);
  question.value='  What is known?  ';
  ui.button('Use the note')();
  assert.equal(answer.value,state.notes.evidence);
  ui.button('Save card')();
  assert.deepEqual(state.cards,[{...first,answer:state.notes.evidence}]);
  ui=view();
  assert.doesNotMatch(ui.text,/Only the sequence/);
  assert.ok(!ui.list('button').some(b=>b.text.startsWith('Again')));
  ui.button('Reveal')();
  assert.equal(ui.list('b').length,0);
  assert.match(ui.text,/<b>Only the sequence/);
  const again=ui.button('Again');
  again();
  assert.equal(state.cards[0].due,'2028-02-29');
  assert.throws(again,/changed/);
  ui=view();
  assert.ok(!ui.list('button').some(b=>b.text.startsWith('Reveal')));
  ui.button('Edit card')();
  ui.list('textarea')[1].value=first.answer;
  ui.button('Save card')();
  assert.deepEqual(state.cards,[first]);
  view().button('Confirm card removal')();
  assert.deepEqual(state,{...original,cards:[]});
});

test('recall intervals grow to a ceiling and reset from the local day of an overdue attempt',async t=>{
  const {state,view}=await fixture(t);
  const {plus}=await import('../public/coach/core.mjs');
  state.cards=[first];
  state.zone='America/Chicago';
  const stale=view(first.due,'2028-02-29T06:00Z');
  stale.button('Reveal')();
  assert.throws(stale.button('Recalled'),/Reopen Review/);
  assert.deepEqual(state.cards,[first]);
  for (const days of [3,7,14,30,60,60,1,3]) {
    const day=plus(state.cards[0].due,2);
    const ui=view(day,plus(day,1)+'T01:00Z');
    ui.button('Reveal')();
    ui.button(days===1?'Again':'Recalled')();
    assert.equal(state.cards[0].last,day);
    assert.equal(state.cards[0].due,plus(day,days));
  }
  state.quiz=1;
  assert.equal(view(),null);
  state.quiz=null;
  state.challenge={id:'evidence'};
  assert.equal(view(),null);
});
// END cards.test.cjs
