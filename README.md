# Endurance Coach - modulaire versie

Dit is een **eenmalige overgang** van drie grote bestanden naar losse modules. De bestaande Firebase-configuratie, Firestore-paden (`athletes/{uid}`) en schermen blijven behouden. De app is geschikt voor GitHub Pages zonder buildstap.

## Installatie
1. Maak eerst een back-up van de bestaande GitHub-repository en exporteer belangrijke Firestore-data.
2. Pak de ZIP uit en upload **de hele mapstructuur** naar de root van de GitHub-repository, inclusief `css/` en `js/`. Een ZIP als één bestand uploaden werkt niet: de bestanden moeten uitgepakt in GitHub staan.
3. Laat je bestaande Firebase-configuratie staan als die inmiddels is gewijzigd. De ZIP bevat de door jou aangeleverde configuratie.
4. Controleer Firestore Rules. De meegeleverde regels zijn uitsluitend voor deze app; voeg ze samen met andere regels als je het Firebase-project deelt. Voor vervangen is `archives` nodig.
5. GitHub Pages: Settings > Pages > Deploy from branch > main > /(root).
6. Controleer op de website: aanmelden, profiel, doelen, voorstel, weekplanner, afvinken en synchronisatie op een tweede apparaat.

## Modules en updates
| Onderdeel | Bestand |
| --- | --- |
| Opstarten en navigatie | `js/app.js` |
| Firebase verbinding | `js/core/firebase.js` |
| Gedeelde gegevens | `js/core/state.js` |
| Datums en hulpfuncties | `js/core/utils.js` |
| Profiel en beschikbaarheid | `js/modules/profile.js` |
| Wedstrijddoelen en voorstel | `js/modules/goals.js` |
| Trainingsberekening | `js/modules/generator.js` |
| Veilig vervangen in Firestore | `js/modules/storage.js` |
| Weekplanner en bewerken | `js/modules/planner.js` |
| Dashboard | `js/modules/dashboard.js` |
| Vormgeving | `css/main.css` |

Na deze eenmalige overgang kun je bijvoorbeeld alleen `js/modules/generator.js` vervangen.

## Belangrijke beperkingen
- De generator is nog een eenvoudige regelgebaseerde planning, geen volledig gepersonaliseerde triatlon-/marathoncoach. Vakantieperiodes en de volledige belasting rond meerdere wedstrijden worden nog niet optimaal verwerkt.
- De vervangfunctie gebruikt **één atomaire Firestore-batch** en archiveert de oude niet-afgeronde trainingen. Bij meer dan 450 bewerkingen stopt de functie veilig met een melding en wijzigt niets. Bij zeer veel trainingen moet een toekomstige versie een servergestuurde migratie gebruiken.
- Afgeronde trainingen blijven staan. Het archief heeft nog geen herstelknop.
- Geen live Firebase-test uitgevoerd in deze omgeving. De generator is lokaal afzonderlijk getest.
