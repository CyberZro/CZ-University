import { civil, plus } from './core.mjs';

// Invert local wall time using observed offsets. Reject gaps and ambiguous times.
export function instant(day,time,zone) {
  plus(day,0);
  const target=Date.parse(day+'T'+time+':00Z');
  const offsets=new Set();
  for (const probe of [target-86400000,target+86400000]) {
    const v=civil(probe,zone);
    offsets.add(Date.parse(v.day+'T'+v.time+':00Z')-probe);
  }
  const hits=[...offsets].map(offset=>target-offset).filter(ms=>{
    const v=civil(ms,zone);
    return v.day===day && v.time===time;
  });
  if (hits.length!==1) throw Error('Choose another time. A window falls on a clock change.');
  return hits[0];
}
export async function conflicts(plan,dates,read) {
  if (!plan.connected || !dates.length) return [];
  if (!read) throw Error('Course calendar unavailable. Disconnect in Privacy or edit your schedule.');
  const slots=dates.map(day=>{
    const start=instant(day,plan.time,plan.zone);
    return {day,start,end:start+plan.minutes*60000};
  });
  let events;
  try { events=await read(Math.min(...slots.map(s=>s.start)),Math.max(...slots.map(s=>s.end))); }
  catch { throw Error('Could not check course calendar. Retry or turn off calendar checks.'); }
  if (!Array.isArray(events) || events.some(e=>!Number.isSafeInteger(e?.start) ||
    !Number.isSafeInteger(e.end) || e.end<=e.start)) throw Error('Invalid course calendar response.');
  return slots.filter(x=>events.some(e=>e.start<x.end && x.start<e.end)).map(x=>x.day);
}
export async function guard(before,after,read) {
  if (!after.plan?.connected) return;
  const plan=after.plan;
  const move=after.moves?.at(-1);
  const dates=!before.plan ? [...plan.tasks.map(x=>x.id),...plan.reserve] :
    !before.current && after.current ? [after.current.day] :
    move?.accepted && after.moves.length>(before.moves?.length??0) ? [move.to] : [];
  const busy=await conflicts(plan,dates,read);
  if (busy.length) throw Error('Course calendar conflict on '+busy[0]+'. Edit the schedule, mark a reserve unavailable or check your course calendar.');
}
const utc=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
export function calendarText(plan,rows,now) {
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CyberZro//Private study//EN'];
  for (const row of rows) {
    if (!row.remaining || row.status==='Skipped') continue;
    const start=instant(row.date,plan.time,plan.zone);
    if (start<now) continue;
    lines.push('BEGIN:VEVENT','UID:cz-'+plan.start+'-'+row.id+'@study.invalid','DTSTAMP:'+utc(now),
      'DTSTART:'+utc(start),'DTEND:'+utc(start+row.remaining*60000),
      'SUMMARY:Study time','CLASS:PRIVATE','END:VEVENT');
  }
  if (lines.length===3) throw Error('No future study blocks to export.');
  return [...lines,'END:VCALENDAR',''].join('\r\n');
}
export function downloadCalendar(plan,rows,now) {
  const content=calendarText(plan,rows,now);
  const url=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));
  const a=globalThis.document.createElement('a');
  a.href=url;
  a.download='study-windows.ics';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
