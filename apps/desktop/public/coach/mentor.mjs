import { generativePanel } from './generative.mjs';
import { teachBack, previewNote } from './teach.mjs';
import { topic } from './bank.mjs';
import { h,p,section,title,btn,field,row,select } from './ui.mjs';

const ignore = new Set(('the a an of and or on under from do does for is are i in my what why how if when by can '+
  'did this that at to tell with about have should we could me will would has before into only any as then').split(' '));
function words(text) {
  return (text.toLowerCase().match(/[a-z0-9]+/g)??[]).filter(x=>x.length>1 && !ignore.has(x));
}
// Human-edited search vocabulary. These are topical terms, never item text or answers.
const terms={
  evidence:'logs log record observation inference event sign-in attribution evidence conclusions facts timestamp',
  identity:'ownership operator account session employee person kiosk shared attribution',
  authority:'authorization authorized allowed permission permissions erase delete deletion consent inspect scope approved mailbox',
  reasoning:'hypotheses alternatives failure distinguish collection telemetry outage sensors traffic',
  rates:'percentage denominator frequency proportions volumes rejection rates comparable',
  center:'average median mean typical outlier outliers skew distribution middle extreme invoice',
  sampling:'sampling exclusion survey poll volunteers workers population represent bias',
  uncertainty:'margin confidence threshold interval estimate uncertainty range',
  aisplit:'validation training reserve evaluation leakage dataset classifier tickets thread',
  aimetrics:'precision recall detector classification false positives negatives overlooked sensitivity duplicates fraud',
  aiground:'claims citation passage unsupported references source support trust grounded',
  aidrift:'drift inputs mix segments performance changes captions discussions populations',
  sysqueue:'queue bottleneck throughput pipeline backlog arrivals capacity delay',
  sysretry:'idempotent retry resubmit retries timeout request repeated duplicate connection retransmit',
  sysbudget:'reliability budget uploads failure failed attempts error objective tolerance',
  sysrestore:'restore restoration rto rpo recovery backup outage archive recover rehearse'
};
const distinctive=new Set(('authorization idempotent resubmit precision throughput rpo rto median outlier outliers '+
  'denominator hypotheses telemetry backlog validation citation sampling drift retries').split(' '));
// On-device multinomial naive Bayes. Each lesson is a class. Only public teaching
// snippets and short, learner-selected excerpts supply features. Do not use item keys.
export function infer(sources,question) {
  const query = [...new Set(words(question.slice(0,400)))];
  const vocabulary = new Set();
  const model = sources.map(({id,text})=>{
    const freq = new Map(), tokens = words(text+' '+(terms[id]??''));
    for (const term of tokens) {
      vocabulary.add(term);
      freq.set(term,(freq.get(term)??0)+1);
    }
    return {id,freq,n:tokens.length};
  });
  const known = query.filter(w=>vocabulary.has(w));
  if (!known.length) return null;
  const scores = model.map(({id,freq,n})=>({id, hits:known.filter(term=>freq.has(term)),
    score:known.reduce((v,term)=>v+Math.log(((freq.get(term)??0)+1)/(n+vocabulary.size)),0)}))
    .filter(x=>x.hits.length).sort((a,b)=>b.score-a.score);
  if (!scores.length || (scores.length>1 && scores[0].score-scores[1].score<0.08)) return null;
  const best=scores[0];
  // A single generic word is poor evidence for a long question. Preserve
  // deliberate one-word lookups, including terms from an opted-in note.
  if (query.length>1 && best.hits.length===1 && !distinctive.has(best.hits[0])) return null;
  return { id:best.id };
}
export function teachingSet(s,selected) {
  return s.plan.order.map(({id})=>{
    const t=topic(id);
    const note=selected.includes(id) ? (s.notes?.[id]??'').slice(0,800) : '';
    return { id, text:t.title+' '+t.lesson+' '+t.hint+' '+note };
  });
}
export function validate(output,allowed) {
  return output && Object.keys(output).length===1 && typeof output.id==='string' &&
    allowed.some(x=>x.id===output.id) ? output.id : null;
}
export function explain(s,chosen,question,selected,runtime=infer) {
  const sources = teachingSet(s,selected);
  if (!sources.some(x=>x.id===chosen)) throw Error('Choose a topic in this plan.');
  let found=null;
  if (s.model && question.trim()) {
    try { found=validate(runtime(sources,question),sources); }
    catch { found=null; }
  }
  const id=found??chosen;
  const t=topic(id);
  const last=(s.drills??[]).filter(a=>a.id===id && !a.disputed).at(-1);
  const repair=last && !last.correct ? t.items[last.variant][4] : null;
  return {id, label:found?'Local topic match · check the fit':s.model?
    'No clear match · showing your chosen example':'Model off · showing your chosen example',
    lesson:t.lesson, hint:t.hint, repair, note:selected.includes(id)?s.notes?.[id]:null,
    source:'Lesson v1 / '+id, repairSource:repair?'Practice v1 / '+id+' / '+last.variant:null };
}
export function tutor(s,now,day,save) {
  if (!s.plan) return p('Accept a study plan to open your lesson library.');
  if (s.quiz || s.challenge) return p('Finish or close your case before opening explanations.');
  const ids=s.plan.order.map(o=>o.id);
  const pick=select(ids.map(id=>[id,topic(id).title]),s.current?.topic??ids[0]);
  const ask=h('textarea',{maxlength:400,placeholder:'Which records can connect a device to a person?'});
  const output=h('div',{'aria-live':'polite'});
  const boxes=ids.filter(id=>s.notes?.[id]).map(id=>({id,box:h('input',{type:'checkbox'})}));
  const noteViews=ids.map(id=>{
    const text=h('textarea',{maxlength:800},s.notes?.[id]??'');
    return h('details',{},h('summary',{},topic(id).title),p(topic(id).lesson),
      field('Personal note · avoid sensitive or client information',text),
      previewNote(text),
      btn('Save this note',()=>save(d=>{
        d.notes??={};
        if (!text.value.trim()) throw Error('Write a note or use the erase action.');
        d.notes[id]=text.value.trim().slice(0,800);
      })),s.notes?.[id] && btn(s.cards?.some(c=>c.id===id)?'Erase note and its cards':'Erase note',()=>save(d=>{
        d.notes=Object.fromEntries(Object.entries(d.notes).filter(([key])=>key!==id));
        if (d.cards) d.cards=d.cards.filter(c=>c.id!==id);
      })));
  });
  function show() {
    const selected=boxes.filter(x=>x.box.checked).map(x=>x.id);
    const r=explain(s,pick.value,ask.value,selected);
    const reply=h('textarea',{maxlength:500});
    const feedback=h('div',{'aria-live':'polite'});
    const check=()=>{
      const overlap=[...new Set(words(reply.value).filter(w=>words(r.lesson).includes(w)))].slice(0,5);
      feedback.replaceChildren(p(overlap.length?'Words you used from the lesson · '+overlap.join(', '):'Try naming one specific fact from the example.'),
        p('Self-check · '+r.hint+' Give a case where your explanation would fail. Word overlap cannot establish correctness.'));
    };
    output.replaceChildren(section(h('small',{},r.label),title(topic(r.id).title),p(r.lesson),
      h('small',{},r.source),r.repair && p('Your last missed distinction · '+r.repair),
      r.repair && h('small',{},r.repairSource),
      r.note && p('Your selected note · unverified\n'+r.note),
      field('Your turn to teach. Explain the distinction without copying.',reply),
      btn('Check my explanation',check),feedback,
      teachBack(topic(r.id),s.baseline.seed),generativePanel(topic(r.id))));
  }
  return [
    section(title('Study with Mentor'),p('This optional statistical model matches your question to one of four local lessons. It cannot generate new facts or change your plan. Queries and teach-backs stay on this screen.'),
      btn(s.model?'Disable local matching':'Enable local matching',()=>save(d=>{d.model=!d.model;}))),
    section(field('Choose a lesson or fallback',pick),
      s.model && field('Ask about a concept',ask),
      boxes.length>0 && h('fieldset',{},h('legend',{},'Include these personal notes for this request only'),
        boxes.map(x=>row(h('label',{class:'row'},x.box,topic(x.id).title)))),
      btn(s.model?'Find an explanation':'Show worked example',show,true),output),
    section(title('Review every lesson'),p('Open a topic to review or edit its note. Save one before leaving the screen.'),noteViews)];
}
