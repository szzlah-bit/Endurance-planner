# Endurance Coach v1.0 - GitHub Pages + Firebase

Deze versie is een **nieuwe multi-user applicatie** met vier tabs: Home, Training, Doelen en Profiel. Iedere gebruiker heeft een eigen Firestore-omgeving. De generator maakt een **regelgebaseerd basisvoorstel** voor 10 km, halve marathon, marathon of halve triatlon. Het is nog geen AI-coach, geen volledige medische begeleiding en geen voedingmodule.

## Installatie
1. Pak deze ZIP uit. Upload `index.html`, `app.js` en `firebase-config.js` naar de **hoofdmap** van je GitHub-repository. Upload ook `firestore.rules` en `README.md` voor documentatie (deze twee bestanden worden niet door de webapp geladen).
2. Open [Firebase Console](https://console.firebase.google.com/). Gebruik bij voorkeur een **nieuw Firebase-project** voor de multi-user-app. In een bestaand project kan dit ook, maar behoud dan alle bestaande beveiligingsregels voor andere apps.
3. Registreer een **Web app** via Projectinstellingen. Kopieer de publieke `apiKey`, `authDomain`, `projectId` en `appId` naar `firebase-config.js`. Zet **nooit** een serviceaccount of privé-wachtwoord in GitHub.
4. Ga naar Authentication > Sign-in method en schakel **Email/Password** in. De app kan daarna gebruikers registreren via de knop **Registreren**.
5. Maak in Firestore Database een database aan. Open Rules. Publiceer de regels uit `firestore.rules`. Bij een gedeelde database: **voeg de `athletes`-regels toe aan bestaande regels** in plaats van alles te overschrijven.
6. Publiceer via GitHub > Settings > Pages > Deploy from branch > `main` > `/ (root)`.
7. Open de gepubliceerde URL, registreer een testaccount, vul het profiel in, voeg een doel toe, bekijk het trainingsvoorstel en accepteer het.
8. Log in op een tweede apparaat met hetzelfde account. Wijzig een training en controleer of de wijziging op het andere apparaat verschijnt.
9. Registreer een tweede testaccount en controleer dat de gegevens van het eerste account **niet** zichtbaar zijn.

## Werking en beperkingen
- Een account heeft een profiel op `athletes/{uid}`, doelen op `athletes/{uid}/goals/{goalId}` en trainingen op `athletes/{uid}/sessions/{sessionId}`.
- De app schrijft uitsluitend in de eigen gebruikersruimte. Firestore Security Rules controleren de gebruikers-ID.
- Trainingen kunnen worden toegevoegd, aangepast, verwijderd en afgevinkt. Firestore synchroniseert live.
- De generator houdt rekening met beschikbare dagen, maximale trainingstijd, huidige loopomvang, niveau en doeltype. Hij plant herstelweken en een korte afbouwperiode, maar houdt nog **geen rekening met blessures, specifieke vakantieblokken, gecombineerde A/B-doelen of medische bijzonderheden**.
- De generator maakt een voorstel voor de **eerstvolgende toekomstige A- of B-wedstrijd**, maximaal 24 weken. Meerdere wedstrijden worden opgeslagen, maar de gecombineerde periodisering zoals Sanders oorspronkelijke jaarplan is nog geen onderdeel van v1.
- Het voorstel wordt alleen toegevoegd na expliciete acceptatie; bestaande trainingen worden niet verwijderd. Accepteer hetzelfde voorstel niet meerdere keren, anders ontstaan dubbele trainingen.
- Een training kan worden overgeslagen als deze niet in de beschikbare minuten past. Bekijk de melding in het voorstel en pas de beschikbaarheid aan.
- Bestaande data uit de oude sportplanner (`trainingUsers/{uid}/sessions`) worden **niet automatisch gemigreerd**. De nieuwe app gebruikt `athletes/{uid}`. Maak een back-up van de oude data voordat je de oude site vervangt.
- Voedingsadvies, analyses, AI en koppelingen met sporthorloges zijn voor een volgende versie.
- GitHub Pages is publiek. Je profiel en trainingen staan niet in de HTML maar achter Firebase-authenticatie en Firestore-regels.

## Testlijst
- [ ] Nieuwe gebruiker registreren en opnieuw inloggen
- [ ] Profiel opslaan en terugzien na vernieuwen
- [ ] Twee gebruikers zien uitsluitend eigen gegevens
- [ ] Wedstrijddoel toevoegen en verwijderen
- [ ] Trainingsvoorstel genereren en accepteren
- [ ] Weeknavigatie, toevoegen, bewerken en afvinken
- [ ] Wijziging op laptop verschijnt op telefoon
- [ ] Ingelogd blijven aan/uit
- [ ] Mobiele weergave controleren
