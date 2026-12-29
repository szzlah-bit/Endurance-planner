# Garmin-koppeling

Hiermee haalt de app je eigen Garmin-activiteiten op voor een gekozen periode en sport. Je hebt dit niet nodig als je liever een CSV-bestand inleest.

**Alleen voor jezelf.** De persoonlijke sleutel van Garmin is bedoeld voor je eigen gegevens. Andere gebruikers van de app lezen een CSV-bestand in.

## Wat je nodig hebt
- Een gratis account bij Cloudflare.
- Een bevestigd e-mailadres in Endurance Coach. Staat onder Profiel dat je adres nog niet is bevestigd, doe dat dan eerst.

## Stappen
1. **Maak een Garmin-sleutel.** Open https://connect.garmin.com/app/settings/personalApiToken, kies Create Key en kopieer de sleutel. Je ziet hem maar een keer. Behandel hem als een wachtwoord en zet hem nooit in GitHub, in de app of in een chat.
2. **Maak de worker.** Ga in Cloudflare naar Workers, maak een nieuwe worker met de naam `garmin-koppeling` en vervang de code door de inhoud van `worker.js`.
3. **Vul de instellingen in** bij de worker, onder variabelen en geheimen:

   | Naam | Soort | Waarde |
   | --- | --- | --- |
   | `GARMIN_API_KEY` | geheim | je Garmin-sleutel |
   | `OWNER_EMAIL` | tekst | het adres waarmee jij in de app inlogt |
   | `FIREBASE_PROJECT_ID` | tekst | `endurance-planner-53c6e` |
   | `ALLOWED_ORIGIN` | tekst | `https://szzlah-bit.github.io` |

4. **Koppel de app.** Kopieer het adres van de worker (eindigt op `workers.dev`). Ga in de app naar Training > Garmin-activiteiten ophalen > Rechtstreeks ophalen en plak het adres.

## Goed om te weten
- De sleutel verloopt op de termijn die jij kiest. Maak daarna een nieuwe en vervang `GARMIN_API_KEY`.
- De worker laat alleen jou binnen en geeft geen locaties door.
- Niet getest met een echt Garmin-account; wel met een nagebootste server volgens de documentatie van Garmin.
