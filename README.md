# Endurance Coach

Trainingsschema voor lopen en triatlon. Werkt op GitHub Pages zonder buildstap; gegevens staan in Firebase onder `athletes/{uid}`.

## Publiceren
1. GitHub: Settings > Pages > Deploy from a branch > `main` > `/ (root)`.
2. `firebase-config.js` bevat de publieke webconfiguratie van je Firebase-project.
3. Zet de regels uit `firestore.rules` in Firebase (Firestore > Rules). Zonder die regels zijn de gegevens niet beschermd.
4. Wachtwoord vergeten gebruikt de standaardmail van Firebase (Authentication > Templates).

## Voordat je anderen uitnodigt
1. Vul `app-config.js` in. Die gegevens staan in `privacy.html`.
2. Laat de privacyverklaring controleren door iemand met kennis van de AVG.
3. Kijk in Firebase welke opslaglocatie je database heeft.

## Testen
`npm test` controleert het schema, de Garmin-import en de agenda. GitHub doet dit ook bij elke pull request.

## Waar staat wat
| Onderdeel | Bestand |
| --- | --- |
| Opstarten, navigatie, inloggen | `js/app.js` |
| Firebase-verbinding | `js/core/firebase.js` |
| Gedeelde gegevens | `js/core/state.js` |
| Datums, namen, meldingen | `js/core/utils.js` |
| Home | `js/modules/dashboard.js` |
| Weekplanner | `js/modules/planner.js` |
| Training tonen en bewerken | `js/modules/sessions.js` |
| Wedstrijden, voorstel, back-ups | `js/modules/goals.js` |
| Regels van het schema | `js/modules/generator.js` |
| Schema opslaan en terugzetten | `js/modules/storage.js` |
| Profiel, account en privacy | `js/modules/profile.js`, `privacy.html`, `app-config.js` |
| Trainingsvarianten en keuze op voorkeur | `js/modules/workouts.js` |
| Tempo's en hartslagzones | `js/modules/paces.js` |
| Oefeningen met tekeningen | `js/modules/exercises.js` |
| Scherm Oefenen | `js/modules/library.js` |
| Garmin inlezen en scherm | `js/modules/garmin-data.js`, `js/modules/garmin.js` |
| Garmin rechtstreeks (optioneel) | `garmin-koppeling/` |
| Terugblik: regels en voorstellen | `js/modules/review.js` |
| Terugblik: scherm en vraag na een training | `js/modules/coach.js` |
| Agendabestand | `js/modules/calendar.js` |
| Zonder internet | `sw.js` |
| Vormgeving | `css/main.css` |

## Beperkingen
- Het schema volgt vaste, voorzichtige regels. Het houdt rekening met pauzes die je invoert, maar vervangt geen trainer of arts.
- Tot 450 wijzigingen wordt een schema in een keer opgeslagen. Daarboven gaat het in delen: eerst de nieuwe trainingen erbij, dan de oude weg.

Lettertype: Barlow, SIL Open Font License (`fonts/OFL.txt`).

Nieuw bestand in `js/modules/`? Zet de naam ook in `sw.js`.
