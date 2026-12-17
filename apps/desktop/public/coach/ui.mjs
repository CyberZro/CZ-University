// User and tutor strings enter the DOM as text nodes only.
export function h(tag, attrs, ...children) {
  const el = globalThis.document.createElement(tag);
  for (const [k,v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (typeof v === 'function') el.addEventListener(k,v);
    else el.setAttribute(k,v === true ? '' : String(v));
  }
  el.append(...children.flat(Infinity).filter(x => x != null && x !== false));
  return el;
}
export const p = (...a) => h('p',{},...a);
export const section = (...a) => h('section',{},...a);
export const row = (...a) => h('div',{class:'row'},...a);
export const title = t => h('h2',{},t);
export const field = (label,control) => h('label',{},label,control);
export const input = (type,value,attrs={}) => h('input',{type,value,...attrs});
export const btn = (label,click,primary=false) => h('button',{type:'button',click,class:primary?'primary':''},label);
export const select = (choices,value) => h('select',{},choices.map(([k,v]) =>
  h('option',{value:k, selected:String(k)===String(value)},v)));
export function ratings(old = []) {
  const labels = ['Mental focus','Physical energy','Emotional capacity','Subject confidence'];
  const inputs = labels.map((label,i) => select([['','Skip'],[1,'1 · Very low'],[2,'2 · Low'],[3,'3 · Fair'],[4,'4 · Good'],[5,'5 · High']],old[i] ?? ''));
  return { view:h('fieldset',{},h('legend',{},'Four optional ratings'),
    p('Use these to adjust your next block. Confidence shapes feedback only. Blank means unknown.'),
    h('div',{class:'grid'},inputs.map((el,i)=>field(labels[i],el))),
    h('small',{},'Only the latest check-in is kept. It expires after 48 hours and is cleared on next use.')),
    read:()=>inputs.map(el=>el.value ? Number(el.value) : null) };
}
