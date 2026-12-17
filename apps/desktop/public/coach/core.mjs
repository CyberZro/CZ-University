// All dates are civil dates in the chosen zone. UTC here is a calendar calculator.
export function civil(ms, zone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(ms);
  const v = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return { day: v.year + '-' + v.month + '-' + v.day, time: v.hour + ':' + v.minute };
}
export function plus(day, n) {
  const d = new Date(day + 'T12:00:00Z');
  if (d.toISOString().slice(0,10) !== day) throw Error('Choose a calendar date.');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0,10);
}
export function blank(zone) {
  return { schema: 1, zone, ratings: null, sessions: [], current: null, plan: null };
}
export function checkOut(state, values, now, initial = false) {
  if (values.length !== 4 || values.some(v => v !== null && ![1,2,3,4,5].includes(v))) {
    throw Error('Choose a rating from 1 to 5 or leave it blank.');
  }
  state.ratings = values.every(v => v === null) ? null :
    { at: now, day: civil(now,state.zone).day, values: [...values], initial };
}
export function clean(state, now) {
  if (state.ratings && now - state.ratings.at > 48 * 3600000) state.ratings = null;
}
export function recommend(s, day, minutes, now) {
  const r = s.ratings;
  const known = r && now >= r.at && now - r.at <= 48 * 3600000 &&
    ((r.day < day && day <= plus(r.day,2)) || (r.initial && r.day === day));
  const values = known ? r.values : [];
  const capacity = Math.min(...values.slice(0,3).filter(x => x !== null));
  const limit = capacity === 1 ? 10 : capacity === 2 ? 35 : minutes;
  const why = !Number.isFinite(capacity) ? 'No recent capacity rating. Set your own pace.' :
    'Your ' + r.day + ' check-in suggests ' + (capacity === 1 ? 'rest or a short review.' :
      capacity === 2 ? 'a lighter block.' : 'the scheduled pace.');
  return { minutes: Math.min(minutes, limit), why,
    cue: values[3] && values[3] <= 2 ? 'Try a short check before the next example.' : 'Explain the key distinction in your own words.' };
}
export function begin(s, now, minutes, task, topic, limit) {
  if (s.current || !Number.isInteger(minutes) || minutes < 5 || minutes > limit || minutes > 180)
    throw Error('Choose 5 minutes up to the time available.');
  s.current = { id: s.sessions.length + 1, day: civil(now,s.zone).day, task, topic, minutes, opened: now };
}
export function finish(s, now, actual, values) {
  const c = s.current;
  if (!c || !Number.isInteger(actual) || actual < 0 || actual > c.minutes)
    throw Error('Confirm how many minutes you actually studied.');
  // An abandoned block provides no new evidence about today's capacity.
  if (actual>0) checkOut(s, values, now);
  s.sessions.push({ ...c, actual, closed: now, completedOn: civil(now,s.zone).day });
  s.current = null;
}
