import { h, p, field, title, section, btn } from './ui.mjs';
import { topic, shuffle } from './bank.mjs';

// Reuse already revealed placement material. Never expose unseen practice items.
export function teachBack(lesson,seed) {
  const order=shuffle([0,1,2],seed);
  let index=0;
  const surface=h('div',{'aria-live':'polite'});
  function next(focus=false) {
    const item=lesson.items[order[index]];
    const answer=h('textarea',{maxlength:600});
    const result=h('div',{'aria-live':'polite'});
    const misconception=item[2+index%2];
    const reveal=()=>{
      if (!answer.value.trim()) {
        result.replaceChildren(p('Try a correction before comparing.'));
        return;
      }
      result.replaceChildren(p('Compare with the lesson · '+item[1]+'. '+item[4]),
        p('Student asks · What would you have to change to make my first answer reasonable?'),
        p('Source · Placement practice / '+lesson.id+' / '+(order[index]+1)),
        btn(index===2?'Try the first case again':'Swap roles again',()=>{index=(index+1)%3;next(true);}));
    };
    surface.replaceChildren(h('small',{},'YOU TEACH  /  '+(index+1)+' OF 3'),p(item[0]),
      p('Student’s mistaken answer · '+misconception),field('Explain what the student missed',answer),
      btn('Compare my correction',reveal),result);
    if (focus) answer.focus();
  }
  next();
  return h('details',{},h('summary',{},'Teach the student'),surface);
}
export function rehearsal(s) {
  const output=h('div',{'aria-live':'polite'});
  const start=btn('Start rehearsal',run);
  function run() {
    const prompts=shuffle(s.plan.order,Date.now()).map(({id},i)=>{
      const item=topic(id).items[(i+new Date().getUTCDate())%3];
      const response=h('textarea',{maxlength:500});
      return {item,response,view:field(item[0],response)};
    });
    const note=p('Answer each from memory. These are previously revealed placement items. No grades or saved scores.');
    const feedback=h('div',{'aria-live':'polite'});
    output.replaceChildren(note,...prompts.map(x=>x.view),btn('Reveal explanations',()=>{
      if (!prompts.every(x=>x.response.value.trim())) {
        feedback.replaceChildren(p('Try each item or write “unsure” before comparing.'));
        return;
      }
      output.replaceChildren(...prompts.map(({item,response})=>section(title(item[0]),
        p('Your answer · '+response.value),p(item[1]+'. '+item[4]))),btn('Clear rehearsal',()=>{output.replaceChildren();start.focus();}));
      const heading=output.querySelector('h2');
      heading.tabIndex=-1;
      heading.focus();
    }),feedback);
    prompts[0].response.focus();
  }
  return h('details',{},h('summary',{},'Practice exam · four short answers'),start,output);
}
export async function readNote(file) {
  if (!file || !/\.(txt|md)$/i.test(file.name) || file.size>8192) throw Error('Choose a text or Markdown file up to 8 KB.');
  const text=(await file.text()).trim();
  if (!text || text.length>800 || /[\p{Cc}]/u.test(text.replace(/[\n\t\r]/g,'')))
    throw Error('Use 1–800 characters of plain text. Keep only a short excerpt.');
  return text;
}
export function previewNote(target) {
  const file=h('input',{type:'file',accept:'.txt,.md'});
  const status=h('div',{'aria-live':'polite'});
  const preview=h('div',{});
  return h('details',{},h('summary',{},'Import a text excerpt'),field('Local text or Markdown · 800 characters max',file),
    btn('Preview excerpt',async()=>{
      preview.replaceChildren();
      status.replaceChildren();
      try {
        const text=await readNote(file.files?.[0]);
        preview.replaceChildren(p('Unverified excerpt'),p(text),
          btn('Use in note',()=>{target.value=text;preview.replaceChildren();target.focus();status.replaceChildren(p('Review and save this note to keep it.'));}));
      } catch (error) { status.replaceChildren(p(error.message)); }
    }),status,preview);
}
