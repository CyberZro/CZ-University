const test = process.getBuiltinModule('node:test');
const assert = process.getBuiltinModule('node:assert/strict');
const schedule = import('../public/coach/schedule.mjs');
const plan = import('../public/coach/plan.mjs');
const base = {track:'incident',goal:'keep this private',start:'2026-03-07',length:30,
  time:'18:00',minutes:60,weekdays:[0,1,2,3,4,5,6],zone:'America/Chicago',connected:true};

test('civil slots across DST, gaps and ambiguous times',async()=>{
  const {instant}=await schedule;
  assert.equal(instant('2026-03-07','18:00',base.zone),Date.parse('2026-03-08T00:00Z'));
  assert.equal(instant('2026-03-08','18:00',base.zone),Date.parse('2026-03-08T23:00Z'));
  assert.throws(()=>instant('2026-03-08','02:30',base.zone),/clock/);
  assert.throws(()=>instant('2026-11-01','01:30',base.zone),/clock/);
  assert.equal(instant('2026-04-15','10:30','Asia/Kathmandu'),Date.parse('2026-04-15T04:45Z'));
});
test('course conflicts exclude dates, honor endpoints and block stale accept, start and move',async()=>{
  const {conflicts,guard,instant}=await schedule;
  const {build}=await plan;
  const hit=instant(base.start,base.time,base.zone);
  const read=async()=>[{start:hit-1,end:hit+1,title:'private'}];
  const exclusions=await conflicts(base,[base.start,'2026-03-08'],read);
  assert.deepEqual(exclusions,[base.start]);
  assert.deepEqual(await conflicts(base,[base.start],async()=>[{start:hit-1,end:hit},
    {start:hit+3600000,end:hit+3610000}]),[]);
  const cleared=build({...base,exclusions},{});
  assert.ok(!cleared.tasks.some(x=>x.id===base.start) && !cleared.reserve.includes(base.start));
  const next={plan:build(base,{})};
  await assert.rejects(guard({},next,read),/conflict/);
  await assert.rejects(guard(next,{...next,current:{day:base.start}},read),/conflict/);
  await assert.rejects(guard(next,{...next,moves:[{accepted:true,to:base.start}]},read),/conflict/);
  await assert.rejects(guard({},next,null),/unavailable/);
  await assert.rejects(conflicts(base,[base.start],async()=>[{}]),/Invalid/);
  await guard({}, {plan:{...next.plan,connected:false}},()=>assert.fail());
});
test('calendar file includes only pending time, no goal or notes and no alerts',async()=>{
  const {calendarText}=await schedule;
  const {build}=await plan;
  const p=build(base,{});
  const rows=p.tasks.slice(0,4).map((x,i)=>({...x,date:x.id,remaining:i===1?0:15,status:i===2?'Skipped':'Partial'}));
  const now=Date.parse('2026-03-08T04:00Z');
  const file=calendarText(p,rows,now);
  assert.equal(file.match(/BEGIN:VEVENT/g).length,1);
  assert.match(file,/DTSTART:20260310T230000Z\r\nDTEND:20260310T231500Z/);
  assert.doesNotMatch(file,/keep this private|VALARM|ATTENDEE|ATTACH|LOCATION/);
  assert.throws(()=>calendarText(p,rows,now+864000000),/No future/);
});
