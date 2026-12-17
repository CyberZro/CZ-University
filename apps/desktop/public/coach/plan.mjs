import { ledger } from './calendar.mjs';
import { plus, civil } from './core.mjs';
import { tracks, shuffle } from './bank.mjs';

export const horizons = [30,60,90,180,365];
export const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
export function endpoint(start,n) {
  if (!horizons.includes(n)) throw Error('Choose a listed duration.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || start<'1000-01-01' || start>'9998-12-31')
    throw Error('Choose a four-digit start year from 1000 through 9998.');
  plus(start,0);
  if (n !== 365) return plus(start,n);
  const anniversary = (Number(start.slice(0,4))+1) + start.slice(4);
  return start.endsWith('-02-29') ? anniversary.slice(0,8)+'28' : anniversary;
}
export function diagnostic(track,seed) {
  return shuffle(tracks[track].topics.flatMap(t=>[0,1,2].map(i=>[t.id,i])),seed);
}
export function placement(track,answers) {
  return tracks[track].topics.map(({id})=>{
    const a = [0,1,2].map(i=>answers[id+i]);
    const known = a.filter(x=>[0,1,2].includes(x)).length;
    const unsure = a.filter(x=>x===-1).length;
    const correct = a.filter(x=>x===0).length;
    const rank = known < 2 ? 0 : correct < 2 ? 1 : correct === 2 ? 2 : 3;
    return { id, correct, known, unsure, missing:3-known-unsure, rank,
      move:['Try a worked example','Build the foundation','Repair one gap','Try a challenge'][rank] };
  }).sort((a,b)=>a.rank-b.rank);
}
export function build(options,answers) {
  const { start, length, weekdays, minutes, time, zone, goal, track } = options;
  const end = endpoint(start,length);
  if (!goal.trim() || goal.length > 180 || !Number.isInteger(minutes) || minutes<5 || minutes>180 ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || time<'06:00' ||
      Number(time.slice(0,2))*60+Number(time.slice(3))+minutes > 22*60)
    throw Error('Set an outcome and a 5–180 minute block between 06:00 and 22:00.');
  civil(0,zone);
  const order = placement(track,answers);
  const dates = [];
  for (let day=start;day<end;day=plus(day,1)) {
    if (!options.exclusions?.includes(day) && weekdays.includes(new Date(day+'T12:00Z').getUTCDay())) dates.push(day);
  }
  if (!dates.length) throw Error('No available days. Check weekdays, conflicts and time.');
  const reserve = [], tasks = [];
  // Reserve whole windows to leave room for consent-based recovery.
  for (const [i,day] of dates.entries()) {
    if (i%5===4) reserve.push(day);
    else tasks.push({ id:day, minutes, topic:order[tasks.length%order.length].id });
  }
  const capacity = tasks.length * minutes;
  return { ...options, version:1, end, tasks, reserve, order, capacity, shortfall:Math.max(0,480*60-capacity) };
}
export function todayTask(s,day) {
  const x = ledger(s).find(t=>t.date===day && t.status!=='Skipped' && t.remaining>0);
  return x ? {...x,minutes:x.remaining} : null;
}
