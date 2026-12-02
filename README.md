# Endurance Coach - update trainingsplanning en vormgeving

## Bestanden uploaden
Upload `index.html`, `app.js` en `exercise-1.png` t/m `exercise-5.png` naar de hoofdmap van je bestaande GitHub Pages repository. **Laat je bestaande `firebase-config.js` ongewijzigd staan.** Upload `firestore.rules` niet blind als je een gedeeld Firebase-project hebt: voeg de regel voor `archives` toe aan je bestaande regels.

## Firebase Rules: belangrijk
De vervangfunctie archiveert oude trainingen in `athletes/{uid}/archives/{archiveId}`. Dit vereist dat de ingelogde gebruiker daar mag schrijven. Als je de meegeleverde `firestore.rules` gebruikt, werkt dat. In een gedeelde Firestore-database moet je de nieuwe `archives`-toegang toevoegen zonder bestaande regels voor andere applicaties te verwijderen.

## Nieuwe werking
- De generator kijkt naar het toekomstige **A-hoofddoel**, anders naar het eerstvolgende B-doel. Er is geen limiet van 24 weken meer. B- en C-wedstrijden vóór het hoofddoel worden als tussendoel in het voorstel opgenomen.
- Kies **Vervangen** om niet-afgeronde trainingen binnen de nieuwe planningsperiode te archiveren en daarna te vervangen. Afgeronde trainingen blijven behouden. Of kies **Toevoegen**.
- Vervangen gebeurt pas na bevestiging. De bestaande gegevens in Firebase worden niet automatisch bij het uploaden van de website gewijzigd.
- Het archief is een veiligheidskopie in Firestore. Herstellen vanuit het archief is nog niet als knop beschikbaar.
- De app toont meer kleuraccenten en vijf oefenafbeeldingen in Profiel.

## Beperkingen
- De generator is een **basisvoorstel**, geen volledige coach: vakantieblokken, blessures en combinatiebelasting moeten nog handmatig worden gecontroleerd. Ook de progressie naar verschillende B-wedstrijden is voorlopig eenvoudig, geen volwaardige wedstrijdspecifieke periodisering.
- Bij een uitzonderlijk lang plan of een netwerkstoring kan een vervanging in meerdere Firestore-batches plaatsvinden; maak voor belangrijke schema's vooraf een extra export of back-up.
- Bestaande `firebase-config.js` en Firebase-gebruikers blijven behouden.
