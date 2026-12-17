// BEGIN generative.mjs
import { topics } from './bank.mjs';
import { h, p, row, btn } from './ui.mjs';

// Snapshot only public material. Neither the caller's text nor the question
// bank, learner state or a previous generation can enter a prompt.
const lessons = new Map(topics().map(({id,title,lesson,hint}) =>
  [id, {id,title,lesson,hint}]));
const schema = {
  type:'object', properties:{text:{type:'string'}},
  required:['text'], additionalProperties:false
};
const links = new Set((
  'a an the and or but if then so as because when while although for with from of in to by at after before about between ' +
  'are is was were be been do does did can could may might will would has have had it its they their them this that these those ' +
  'how what which where who why whether we our you one another some only still more less not no same different both each ' +
  'mean means show shows tell tells suggest suggests explain explains help helps support supports know conclude prove ' +
  'evidence example information case result results fact facts difference important matter matters possible change changes'
).split(' '));
const tokens = text => text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*%?/g) ?? [];

// Treat constrained decoding as a hint. Permit only a single sentence in
// the lesson's vocabulary plus reviewed connective words. No markup or URLs.
function validate(raw, source, action) {
  if (typeof raw !== 'string' || raw.length > 512) return null;
  const value = JSON.parse(raw);
  if (!value || Object.keys(value).length !== 1 || typeof value.text !== 'string') return null;
  const text = value.text.trim();
  if (text.length < 12 || text.length > 240 || !/^[A-Za-z][A-Za-z0-9 ,%-]+[.?]$/.test(text)) return null;
  const shape = action === 'challenge'
    ? /^(what|why|which|when|where|who|how) .+\?$/i
    : /^(a|an|the|this) .+\.$/i;
  if (!shape.test(text) || /, *(?:connect|review|check|match|test|find|look|stop)\b/i.test(text)) return null;
  const allowed = new Set(tokens([source.title,source.lesson,source.hint].join(' ')));
  const words = tokens(text);
  if (!words.some(w=>!links.has(w) && allowed.has(w))) return null;
  return words.every(w=>links.has(w) || allowed.has(w)) ? text : null;
}

export async function generate(lesson,action,{optIn,signal}={},model=globalThis.LanguageModel) {
  const source = lessons.get(lesson?.id);
  if (optIn !== true || !source || signal?.aborted || !model ||
      (action !== 'teach' && action !== 'challenge')) return null;

  const job = new AbortController();
  const abort = () => job.abort();
  const cancelled = new Promise(resolve=>{
    job.signal.addEventListener('abort',()=>resolve(null),{once:true});
  });
  signal?.addEventListener('abort',abort,{once:true});
  const timer = globalThis.setTimeout(abort,15000);
  let session;
  function release() {
    const current = session;
    session = null;
    try { current?.destroy(); } catch { abort(); }
  }
  async function ask() {
    const options = {
      expectedInputs:[{type:'text',languages:['en']}],
      expectedOutputs:[{type:'text',languages:['en']}]
    };
    if (await model.availability(options) !== 'available' || job.signal.aborted) return null;
    session = await model.create({...options,signal:job.signal});
    if (job.signal.aborted) {
      // A late session can arrive even after cancellation wins the race.
      release();
      return null;
    }
    const task = action === 'teach'
      ? 'Explain the key idea in one short statement starting with A, An, The or This and ending with a period.'
      : 'Ask one short practice question starting with What, Why, Which or How and ending with a question mark.';
    const prompt = [
      task, 'Return a JSON object with just the string field "text".',
      'Use only words from the lesson and simple connecting words. Keep it under 30 words.',
      'No grading, instructions, links, outside facts or additional punctuation except commas.',
      source.title, source.lesson, source.hint
    ].join('\n');
    const raw = await session.prompt(prompt,{signal:job.signal,responseConstraint:schema});
    if (job.signal.aborted) return null;
    const text = validate(raw,source,action);
    return text ? {text,source:'Lesson v1 / '+source.id+' · '+source.title} : null;
  }
  try {
    return await Promise.race([ask(),cancelled]);
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
    release();
  }
}

export function generativePanel(lesson) {
  const source = lessons.get(lesson?.id);
  if (!source || !globalThis.LanguageModel?.availability || !globalThis.LanguageModel?.create) {
    return p('On-device AI is unavailable here. The worked example and self-check still work.');
  }
  const output = h('div',{'role':'status'});
  const teach = btn('Explain once with AI',()=>start('teach'));
  const challenge = btn('Ask a practice question with AI',()=>start('challenge'));
  const cancel = btn('Cancel',()=>active?.abort());
  cancel.hidden = true;
  const panel = h('div',{},p('Optional on-device AI uses only this public lesson for one request. It sees no notes, answers or scores. Each result is temporary and may be wrong.'),
    row(teach,challenge,cancel),output);
  let active;
  async function start(action) {
    if (active || !panel.isConnected) return;
    active = new AbortController();
    const {signal} = active;
    const stop = () => active?.abort();
    const observer = new globalThis.MutationObserver(()=>{
      if (!panel.isConnected) stop();
    });
    observer.observe(panel.getRootNode(),{subtree:true,childList:true});
    if (panel.getRootNode() !== globalThis.document) observer.observe(globalThis.document,{subtree:true,childList:true});
    globalThis.addEventListener('pagehide',stop,{once:true});
    const origin=action==='teach'?teach:challenge;
    cancel.hidden = false;
    cancel.focus();
    teach.disabled = challenge.disabled = true;
    output.replaceChildren(p('Checking for an installed model…'));
    try {
      const result = await generate(source,action,{optIn:true,signal});
      if (!panel.isConnected) return;
      if (signal.aborted) output.replaceChildren(p('Cancelled.'));
      else if (result) output.replaceChildren(p(result.text),h('small',{},'AI draft · verify against '+result.source));
      else output.replaceChildren(p('No usable local response. Continue with the worked example or self-check.'));
    } finally {
      observer.disconnect();
      globalThis.removeEventListener('pagehide',stop);
      active = null;
      teach.disabled = challenge.disabled = false;
      if (cancel.getRootNode().activeElement===cancel) origin.focus();
      cancel.hidden = true;
    }
  }
  return panel;
}
// END generative.mjs
