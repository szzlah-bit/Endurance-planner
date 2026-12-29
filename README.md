# Endurance Coach

Trainingsschema voor lopen en triatlon. Werkt op GitHub Pages zonder buildstap; gegevens staan in Firebase onder `athletes/{uid}`.

## Publiceren
1. GitHub: Settings > Pages > Deploy from a branch > `main` > `/ (root)`.
2. `firebase-config.js` bevat de publieke webconfiguratie van je Firebase-project.
3. Zet de regels uit `firestore.rules` in Firebase (Firestore > Rules). Zonder die regels zijn de gegevens niet beschermd.
4. Wachtwoord vergeten gebruikt de standaardmail van Firebase (Authentication > Templates).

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
| Profiel en oefeningen | `js/modules/profile.js` |
| Vormgeving | `css/main.css` |

## Beperkingen
- Het schema volgt vaste, voorzichtige regels. Het houdt geen rekening met blessures, ziekte of vakantie.
- Tot 450 wijzigingen wordt een schema in een keer opgeslagen. Daarboven gaat het in delen: eerst de nieuwe trainingen erbij, dan de oude weg.

Lettertype: Barlow, SIL Open Font License (`fonts/OFL.txt`).
