import {$, DAYS, DAY_NAMES, today, monday, shift, showDate, showMinutes, weekNumber, minutesOf} from '../core/utils.js';
import {state as s} from '../core/state.js';
import {sessionRow, openSession} from './sessions.js';

export function renderWeek() {
  const end = shift(s.week, 6), week = s.sessions.filter(x => x.date >= s.week && x.date <= end);
  const total = week.reduce((n, x) => n + minutesOf(x), 0);
  $('weekLabel').textContent = `Week ${weekNumber(s.week)}`;
  $('weekRange').textContent = `${showDate(s.week, {day: 'numeric', month: 'short'})} t/m ${showDate(end, {day: 'numeric', month: 'short', year: 'numeric'})}`;
  $('currentWeek').hidden = s.week === monday(today());
  $('trainingStatus').textContent = !s.user ? 'Log in om je trainingen te zien.'
    : week.length ? `${week.filter(x => x.done).length} van ${week.length} trainingen afgerond, ${showMinutes(total)} gepland.`
    : 'Nog niets gepland deze week.';
  $('weekGrid').innerHTML = DAYS.map((name, i) => {
    const date = shift(s.week, i), list = week.filter(x => x.date === date);
    return `<section class="day${date === today() ? ' today' : ''}${date < today() ? ' past' : ''}" aria-label="${DAY_NAMES[i]}">
      <h3 class="dayhead"><span>${name}</span> <b>${Number(date.slice(8))}</b></h3>
      <div class="daylist">${list.map(sessionRow).join('') || '<p class="rest">Vrij</p>'}</div>
      <button type="button" class="add-day" data-add="${date}" aria-label="Training toevoegen op ${DAY_NAMES[i].toLowerCase()}">+</button>
    </section>`;
  }).join('');
}

export function initPlanner() {
  const go = week => { s.week = week; s.loadSince(week); renderWeek(); };
  $('prevWeek').onclick = () => go(shift(s.week, -7));
  $('nextWeek').onclick = () => go(shift(s.week, 7));
  $('currentWeek').onclick = () => go(monday(today()));
  $('weekGrid').addEventListener('click', e => {
    const button = e.target.closest('[data-add]');
    if (button) openSession(null, button.dataset.add);
  });
}
