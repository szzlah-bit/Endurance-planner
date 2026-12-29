import {$, today, shift, minutesOf, showMinutes, SPORT_NAMES, toast} from '../core/utils.js';
import {state as s} from '../core/state.js';

export function download(name, text, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], {type}));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

const escape = t => String(t || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
// Agendaregels zijn hooguit 75 bytes lang; langere regels lopen door op een regel die met een spatie begint.
function fold(line) {
  const out = [];
  let part = '', size = 0;
  for (const c of line) {
    const n = new TextEncoder().encode(c).length;
    if (size + n > 73) { out.push(part); part = ' '; size = 1; }
    part += c; size += n;
  }
  return [...out, part].join('\r\n');
}

export function makeCalendar(sessions, time = '', stamp = new Date()) {
  const compact = d => d.replace(/-/g, ''), now = stamp.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', [h, m] = time.split(':').map(Number);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Endurance Coach//NL', 'CALSCALE:GREGORIAN'];
  for (const x of sessions) {
    const minutes = minutesOf(x), summary = `${SPORT_NAMES[x.kind] || 'Training'}: ${x.title}${minutes ? ` (${showMinutes(minutes)})` : ''}`;
    lines.push('BEGIN:VEVENT', `UID:${x.id}@endurance-coach`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${compact(x.date)}`, `DTEND;VALUE=DATE:${compact(shift(x.date, 1))}`,
      `SUMMARY:${escape(summary)}`, `DESCRIPTION:${escape(x.details)}`, 'TRANSP:TRANSPARENT');
    if (time) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(summary)}`, `TRIGGER:PT${h}H${m}M`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

export function initCalendar() {
  $('openCalendar').onclick = () => { if (s.requireLogin()) $('calendarDialog').showModal(); };
  $('closeCalendar').onclick = () => $('calendarDialog').close();
  $('calendarForm').onsubmit = e => {
    e.preventDefault();
    const end = shift(today(), Number($('calendarWeeks').value) * 7);
    const list = s.sessions.filter(x => !x.done && x.date >= today() && x.date <= end).sort((a, b) => a.date.localeCompare(b.date));
    $('calendarDialog').close();
    if (!list.length) { toast('Er staan geen trainingen in deze periode.', true); return; }
    download('trainingen.ics', makeCalendar(list, $('calendarTime').value), 'text/calendar');
    toast(`Agendabestand met ${list.length} trainingen gemaakt`);
  };
}
