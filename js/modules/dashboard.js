import {$, safe, today, monday, shift, daysBetween, showDate, showMinutes, minutesOf, doneMinutesOf, weekNumber} from '../core/utils.js';
import {state as s} from '../core/state.js';
import {sessionRow} from './sessions.js';
import {renderReview} from './coach.js';

const sum = list => list.reduce((n, x) => n + minutesOf(x), 0);
const sumDone = list => list.reduce((n, x) => n + doneMinutesOf(x), 0);

// Elke staaf is een trainingsweek op weg naar de wedstrijd: hoogte = geplande tijd, gevuld = afgerond.
function seasonBand(race) {
  const thisWeek = monday(today()), last = monday(race.date);
  const earliest = s.sessions.map(x => x.date).filter(d => d >= shift(thisWeek, -84)).sort()[0] || thisWeek;
  let start = monday(earliest < thisWeek ? earliest : thisWeek);
  const weeks = [];
  for (let w = start; w <= last && weeks.length < 60; w = shift(w, 7)) {
    const list = s.sessions.filter(x => x.date >= w && x.date <= shift(w, 6));
    weeks.push({w, planned: sum(list), done: sumDone(list), race: s.goals.some(g => g.date >= w && g.date <= shift(w, 6))});
  }
  const max = Math.max(...weeks.map(x => x.planned));
  if (!max || weeks.length < 2) return '';
  return `<div class="band" role="group" aria-label="Trainingsweken tot ${safe(race.name)}">${weeks.map(x => {
    const label = `Week ${weekNumber(x.w)}: ${showMinutes(x.planned)} gepland, ${showMinutes(x.done)} afgerond${x.race ? ', wedstrijd' : ''}`;
    return `<button type="button" data-week="${x.w}" class="${x.w === thisWeek ? 'now' : ''}${x.race ? ' race' : ''}" title="${label}" aria-label="${label}">
      <i style="height:${Math.max(4, Math.round(x.planned / max * 100))}%"><u style="height:${x.planned ? Math.min(100, Math.round(x.done / x.planned * 100)) : 0}%"></u></i></button>`;
  }).join('')}</div>
  <div class="band-legend"><span>${showDate(weeks[0].w, {day: 'numeric', month: 'short'})}</span><span>Trainingstijd per week</span><span>${showDate(race.date, {day: 'numeric', month: 'short'})}</span></div>`;
}

// Uitleg voor wie begint; verdwijnt zodra er een schema is.
function renderGuide(race) {
  const planned = s.sessions.some(x => x.date >= today() && x.generated);
  $('guide').hidden = planned || !s.loaded;
  if ($('guide').hidden) return;
  const steps = [
    [!!(s.profile.name && s.profile.availability), 'Vul je profiel in', 'Je niveau en wanneer je kunt trainen.', 'profile', 'Naar profiel'],
    [!!race, 'Kies je wedstrijd', 'Daar werkt het schema naartoe.', 'goals', 'Naar wedstrijden'],
    [(s.profile.favorites || []).length > 0, 'Vink aan wat je prettig vindt', 'Niet verplicht, wel leuker.', 'library', 'Naar oefenen'],
    [false, 'Maak je schema', 'Je ziet eerst een voorstel.', 'goals', 'Schema maken']
  ];
  const next = steps.findIndex(x => !x[0]);
  $('guide').innerHTML = `<h2>Zo begin je</h2><ol class="steps">${steps.map(([done, title, text, tab, label], i) => `<li class="${done ? 'ready' : ''}"><div><b>${title}</b><p>${done ? 'Klaar' : text}</p></div>${done ? '' : `<button type="button" class="${i === next ? 'primary' : ''}" data-go="${tab}">${label}</button>`}</li>`).join('')}</ol>`;
}
function renderMissed(now, proposals) {
  const missed = s.sessions.filter(x => x.generated && !x.done && x.kind !== 'race' && x.date < now && x.date >= shift(now, -10)).length;
  $('missed').hidden = missed < 3 || proposals > 0;
  if (!$('missed').hidden) $('missed').innerHTML = `<p><b>Je miste ${missed} trainingen in de afgelopen tien dagen.</b> Haal ze niet in. Ga verder met vandaag, of laat je schema opnieuw opbouwen vanaf nu. Was je ziek of geblesseerd? Vul dat dan eerst in.</p><button type="button" data-go="goals">Schema aanpassen</button>`;
}

export function renderHome() {
  const now = today();
  const upcoming = s.goals.filter(g => g.date >= now).sort((a, b) => a.date.localeCompare(b.date));
  const race = upcoming.find(g => g.priority === 'A') || upcoming[0];
  const days = race && daysBetween(now, race.date);
  const next = upcoming[0] !== race ? upcoming[0] : null;

  $('hero').innerHTML = race
    ? `<p class="hero-count">${days === 0 ? 'Vandaag' : days === 1 ? 'Morgen' : `Nog ${days} dagen`}</p>
       <h1>${safe(race.name)}</h1>
       <p>${showDate(race.date, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})}${race.target ? `, richttijd ${safe(race.target)}` : ''}</p>
       ${next ? `<p>Eerst: ${safe(next.name)} op ${showDate(next.date)}</p>` : ''}${seasonBand(race)}`
    : s.user
      ? `<h1>Waar train je voor?</h1><p>Voeg een wedstrijd toe en laat je schema maken.</p><button type="button" class="light" data-go="goals">Wedstrijd toevoegen</button>`
      : `<h1>Van vandaag tot de startstreep</h1><p>Kies je wedstrijd en geef aan wanneer je kunt trainen. Je krijgt een weekschema dat daarbij past.</p><button type="button" class="light" data-login>Inloggen of registreren</button>`;

  $('homeBody').hidden = !s.user;
  if (!s.user) return;
  renderGuide(race);
  const proposals = renderReview();
  renderMissed(now, proposals);
  const list = s.sessions.filter(x => x.date === now);
  const coming = s.sessions.filter(x => x.date > now && !x.done).sort((a, b) => a.date.localeCompare(b.date))[0];
  $('todayDate').textContent = showDate(now, {weekday: 'long', day: 'numeric', month: 'long'});
  $('todayList').innerHTML = list.map(sessionRow).join('') || '<p class="rest">Geen training vandaag.</p>';
  $('nextUp').innerHTML = coming ? `<h2>Hierna, ${showDate(coming.date, {weekday: 'long', day: 'numeric', month: 'long'})}</h2>${sessionRow(coming)}`
    : race && !s.sessions.some(x => x.date >= now) ? '<h2>Je hebt nog geen schema</h2><button type="button" class="primary" data-go="goals">Schema maken</button>' : '';
  const start = monday(now), week = s.sessions.filter(x => x.date >= start && x.date <= shift(start, 6)), done = week.filter(x => x.done);
  $('weekSummary').innerHTML = week.length
    ? `<progress max="${week.length}" value="${done.length}" aria-label="Trainingen afgerond deze week"></progress>
       <p>${done.length} van ${week.length} trainingen afgerond, ${showMinutes(sumDone(week))} van ${showMinutes(sum(week))}.</p>`
    : '<p class="rest">Nog niets gepland deze week.</p>';
}

export function initDashboard() {
  $('home').addEventListener('click', e => {
    const week = e.target.closest('[data-week]'), go = e.target.closest('[data-go]');
    if (week) { s.week = week.dataset.week; s.show('training'); }
    if (go) s.show(go.dataset.go);
    if (e.target.closest('[data-login]')) s.requireLogin();
  });
}
