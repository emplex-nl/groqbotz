// When a planned task runs next. Times are wall-clock in Europe/Amsterdam.
const TZ = 'Europe/Amsterdam';
const DAYS = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];

// Wall-clock parts of a moment in Amsterdam.
export function wall(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1 };
}
// The moment at which Amsterdam clocks show y-m-d h:mi (d may overflow, e.g. 32 = the 1st of next month).
function at(y, m, d, h, mi) {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const w = wall(guess);
  return guess - (Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi) - guess);
}
const hm = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); return m && +m[1] < 24 && +m[2] < 60 ? [+m[1], +m[2]] : null; };

// Clean a schedule coming from the model or the browser; throws a readable error.
export function cleanSchedule(s) {
  const kind = String(s?.kind || '');
  if (kind === 'interval') { const minutes = Math.round(Number(s.minutes)); if (!(minutes >= 5 && minutes <= 43200)) throw new Error('Interval moet tussen 5 minuten en 30 dagen liggen'); return { kind, minutes }; }
  const t = hm(s?.at); if (!t) throw new Error('Geef een tijd als HH:MM');
  const time = `${String(t[0]).padStart(2, '0')}:${String(t[1]).padStart(2, '0')}`;
  if (kind === 'daily') return { kind, at: time };
  if (kind === 'weekly') { const weekday = Math.round(Number(s.weekday)); if (!(weekday >= 1 && weekday <= 7)) throw new Error('Weekdag moet 1 (maandag) t/m 7 (zondag) zijn'); return { kind, at: time, weekday }; }
  if (kind === 'once') { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s.date || ''))) throw new Error('Geef een datum als JJJJ-MM-DD'); return { kind, at: time, date: s.date }; }
  throw new Error('Onbekend soort planning');
}

// Next run strictly after `after` (ms), or null when a one-off moment has passed.
export function nextRun(s, after) {
  if (s.kind === 'interval') return after + s.minutes * 60000;
  const [h, mi] = hm(s.at);
  if (s.kind === 'once') { const [y, m, d] = s.date.split('-').map(Number); const t = at(y, m, d, h, mi); return t > after ? t : null; }
  const w = wall(after);
  for (let i = 0; i < 9; i++) {
    const t = at(w.y, w.m, w.d + i, h, mi);
    if (t > after && (s.kind === 'daily' || wall(t).wd === s.weekday)) return t;
  }
  return null;
}

export const describeSchedule = (s) => (s.kind === 'interval' ? (s.minutes % 1440 === 0 ? `elke ${s.minutes / 1440} dag(en)` : s.minutes % 60 === 0 ? `elke ${s.minutes / 60} uur` : `elke ${s.minutes} minuten`)
  : s.kind === 'daily' ? `elke dag om ${s.at}` : s.kind === 'weekly' ? `elke ${DAYS[s.weekday - 1]} om ${s.at}` : `eenmalig op ${s.date} om ${s.at}`);
export const nowText = (ms) => { const w = wall(ms); return `${DAYS[w.wd - 1]} ${w.y}-${String(w.m).padStart(2, '0')}-${String(w.d).padStart(2, '0')} ${String(w.h).padStart(2, '0')}:${String(w.mi).padStart(2, '0')} (Europe/Amsterdam)`; };
