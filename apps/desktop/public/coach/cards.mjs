// BEGIN cards.mjs
import { civil, plus } from './core.mjs';
import { topic } from './bank.mjs';
import { h, p, row, section, title, field, btn } from './ui.mjs';

const limit = 40;
const spacing = [1, 3, 7, 14, 30, 60];
const fields = ['id','prompt','answer','due','last','rating','level'];
const plain = (v,max) => typeof v === 'string' && v.length > 0 && v.length <= max &&
  v.trim() === v && !/\p{Cc}/u.test(v.replace(/[\n\r\t]/g,''));
const key = c => c.id + ':' + c.prompt.toLowerCase().replace(/\s+/g,' ');
const date = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  v >= '1000-01-01' && plus(v,0) === v;

// A missing deck is a valid profile from before cards were introduced.
export function validCards(cards,ids) {
  if (cards === undefined) return true;
  if (!Array.isArray(cards) || cards.length > limit || !Array.isArray(ids)) return false;
  const seen = new Set();
  try {
    for (const c of cards) {
      if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).length !== fields.length ||
          !fields.every(f=>Object.hasOwn(c,f)) || !ids.includes(c.id) ||
          !plain(c.prompt,180) || !plain(c.answer,800) || seen.has(key(c)) || !date(c.due) ||
          !Number.isInteger(c.level) || c.level < 0 || c.level >= spacing.length) return false;
      seen.add(key(c));
      if (c.last === null) {
        if (c.rating !== null || c.level !== 0) return false;
      } else if (!date(c.last) || c.due !== plus(c.last,spacing[c.level]) ||
          c.rating !== (c.level === 0 ? 'again' : 'recalled')) return false;
    }
    return true;
  } catch {
    // plus rejects invalid calendar days, including non-leap February 29.
    return false;
  }
}

function sources(s) {
  return s.plan.order.map(o=>o.id).filter(id=>s.notes?.[id]?.trim());
}

function update(s,now,day,original,next) {
  if (s.quiz || s.challenge || !s.plan || civil(now,s.zone).day !== day)
    throw Error('Reopen Review before changing this card.');
  const cards = [...(s.cards ?? [])];
  const index = original ? cards.findIndex(c=>fields.every(k=>c[k] === original[k])) : cards.length;
  if (index < 0) throw Error('This card changed. Reopen Review.');
  if (next) {
    if (!original && cards.length >= limit) throw Error('Remove a card before adding another.');
    if (!plain(next.prompt,180) || !plain(next.answer,800))
      throw Error('Enter a plain text question and answer within the character limits.');
    if (cards.some((c,i)=>i !== index && key(c) === key(next)))
      throw Error('That question already exists for this topic.');
    cards[index] = next;
  } else cards.splice(index,1);
  if (!validCards(cards,sources(s))) throw Error('Check your saved note and reopen Review.');
  s.cards = cards;
}

export function notePractice(s,day,save) {
  if (!s.plan || s.quiz || s.challenge) return null;
  const ids = sources(s);
  const cards = [...(s.cards ?? [])].sort((a,b)=>a.due.localeCompare(b.due));
  const due = cards.filter(c=>c.due <= day).length;

  function edit(panel,trigger,id,original) {
    const prompt = h('textarea',{maxlength:180,autocomplete:'off'},original?.prompt ?? '');
    const answer = h('textarea',{maxlength:800,autocomplete:'off'},original?.answer ?? '');
    const store = () => save((d,n)=>{
      const q = prompt.value.trim(), a = answer.value.trim();
      const unchanged = original && original.prompt === q && original.answer === a;
      const next = unchanged ? original : {id,prompt:q,answer:a,due:day,last:null,rating:null,level:0};
      update(d,n,day,original,next);
    });
    panel.replaceChildren(
      h('h3',{},topic(id).title),p('Your saved note · unverified'),p(s.notes[id]),
      field('Question · up to 180 characters',prompt),
      field('Your answer · up to 800 characters',answer),
      btn('Use the note as my answer',()=>{answer.value=s.notes[id]; answer.focus();}),
      p(original ? 'Changing either side resets this card to due today.' :
        'This saves a separate copy. Later edits to your note will not update this card.'),
      row(btn('Save card',store,true),btn('Cancel',()=>{panel.replaceChildren(); trigger.focus();})));
    prompt.focus();
  }

  function review(c) {
    const panel = h('div',{tabindex:-1});
    const change = btn('Edit card',()=>edit(panel,change,c.id,c));
    const rate = rating => {
      const level = rating === 'again' ? 0 : Math.min(c.level+1,spacing.length-1);
      const next = plus(day,spacing[level]);
      const label = rating === 'again' ? 'Again' : 'Recalled';
      return btn(label+' · '+next,()=>save((d,n)=>{
        update(d,n,day,c,{...c,last:day,due:next,rating,level});
      }));
    };
    const reveal = () => {
      panel.replaceChildren(p('Your answer · unverified'),p(c.answer),
        p('How did you do? Choose your next review date.'),
        row(rate('again'),rate('recalled')));
      panel.focus();
    };
    return h('details',{},
      h('summary',{},(c.due <= day ? 'Due · ' : 'Next · ')+c.due+' · '+c.prompt),
      h('small',{},topic(c.id).title+' · '+(c.last ?
        'Last self-rating · '+c.rating+' on '+c.last : 'New card')),
      c.due <= day && p('Try to answer from memory before checking.'),
      row(c.due <= day && btn('Reveal my answer',reveal,true),change),panel,
      h('details',{},h('summary',{},'Remove this card'),
        btn('Confirm card removal',()=>save((d,n)=>update(d,n,day,c,null)))));
  }

  const editor = h('div',{});
  const create = ids.map(id=>{
    const trigger = btn('Make a card · '+topic(id).title,()=>edit(editor,trigger,id));
    return trigger;
  });
  return section(title('Personal recall cards'),
    p('Optional self-practice from your notes. Only the latest self-rating is kept. Cards never count toward grades or surprise checks.'),
    !ids.length && p('Save a personal note in Mentor to make your first card.'),
    cards.length > 0 && p(due+' due today or earlier · '+cards.length+' of '+limit+' saved'),
    cards.map(review),
    ids.length > 0 && (cards.length < limit ?
      h('details',{},h('summary',{},'Create a card from a saved note'),
        p('Choose a topic and write one question. Avoid sensitive information.'),row(create),editor) :
      p('You have 40 cards. Remove one to make room for a new card.')));
}
// END cards.mjs
