# Gym Log — PWA

Trainingen en voeding bijhouden op je telefoon. Werkt offline, alle data blijft op je toestel.

## Tech stack (en waarom)

| Onderdeel | Keuze | Waarom |
|---|---|---|
| Taal | Gewone HTML, CSS en JavaScript (ES-modules) | Geen build-stap, geen framework om te leren. Bestand opslaan → browser verversen → klaar. |
| Grafieken | [Chart.js 4](https://www.chartjs.org/) (lokaal in `vendor/`) | Heeft radar-, lijn- en staafgrafieken ingebouwd, goede documentatie, werkt met één `<script>`-regel en is touch-vriendelijk. |
| Barcodes | Ingebouwde `BarcodeDetector` (Android) of [ZXing](https://github.com/zxing-js/library) (iPhone), lokaal in `vendor/` | Safari heeft geen ingebouwde barcodeherkenning; ZXing wordt alleen geladen als je de scanner opent. |
| Voedingsdata | Ingebouwde basislijst + [Open Food Facts](https://world.openfoodfacts.org) | Gratis, geen account of API-sleutel nodig, veel Nederlandse supermarktproducten. |
| Heatmap | Eigen HTML/CSS-grid | Een kalender is gewoon een raster met gekleurde vakjes, daar is geen bibliotheek voor nodig. |
| Opslag | `localStorage` (één JSON-object) | Het simpelste dat er is. Een paar jaar trainingsdata past er ruim in. Export/import als back-up. |
| PWA | `manifest.webmanifest` + `sw.js` | Het manifest maakt de app installeerbaar, de service worker maakt hem offline bruikbaar. |

## Mappen

```
index.html            de pagina met de 4 tabbladen
css/style.css         opmaak (licht + donker thema)
js/app.js             navigatie tussen tabbladen
js/storage.js         opslaan/laden van data
js/exercises.js       oefeningenlijst (97 oefeningen) + 1RM-berekening
js/exercise-tips.js   techniekuitleg per oefening
js/musclemap.js       spierkaart (voor- en achterkant)
js/photos.js          voortgangsfoto's (IndexedDB)
js/log.js             Training: workouts, timer, routines, geschiedenis
js/dashboard.js       stap 2: grafieken, tabellen, heatmap
js/nutrition.js       stap 3: voeding (zoeken, hoeveelheid kiezen, grafieken)
js/food-search.js     zin ontleden + Open Food Facts-koppeling
js/foods-db.js        ingebouwde basisproducten (offline)
js/scanner.js         barcodescanner (camera)
js/settings.js        profiel: doelen, lichaamsgewicht, back-up
js/onboarding.js      welkomstscherm + calorie/eiwit-berekening
js/ui.js              weekstrip, vegen, schuifpaneel, getallen, trillen
sw.js                 service worker (offline)
vendor/chart.umd.min.js  Chart.js
```

## Lokaal draaien op je computer

ES-modules werken niet als je `index.html` dubbelklikt; je hebt een kleine webserver nodig:

```bash
cd gym-app
python3 -m http.server 8000
# of: npx serve
```

Open daarna http://localhost:8000.

## Op je telefoon installeren

Een PWA moet via **HTTPS** geladen worden. Gratis en makkelijk: **GitHub Pages**.

1. Maak een (gratis) GitHub-account en een nieuwe repository, bijvoorbeeld `gym-app`.
2. Upload alle bestanden van deze map (of `git push`).
3. Ga naar *Settings → Pages*, kies *Branch: main* en map `/ (root)`, klik *Save*.
4. Na ±1 minuut staat de app op `https://<jouw-naam>.github.io/gym-app/`.
5. Open die link op je telefoon:
   - **iPhone (Safari):** deel-knop → *Zet op beginscherm*.
   - **Android (Chrome):** menu ⋮ → *App installeren*.

Alternatieven: Netlify of Cloudflare Pages (map erin slepen).

## Iets aanpassen?

Verhoog na een wijziging `VERSION` in `sw.js` (bv. `gym-v4`), anders blijft je telefoon de oude, opgeslagen versie tonen. Nieuwe JS-bestanden voeg je ook toe aan de `FILES`-lijst daar.

## Hoe de koppeling met de voedingsdatabase werkt

Je typt bijvoorbeeld `200 gram kipfilet`. Dan gebeurt dit:

1. **Zin ontleden** (`parseInput` in `js/food-search.js`): de app haalt er hoeveelheid (`200`), eenheid (`gram`) en product (`kipfilet`) uit. Hij snapt ook `2 eieren`, `een banaan`, `1 el pindakaas` (15 g), `300 ml melk`, `2 sneetjes brood` en `kipfilet 150g`.
2. **Direct lokaal zoeken**, zonder internet:
   - *Mijn producten*: alles wat je eerder hebt toegevoegd, met de hoeveelheid van de vorige keer.
   - *Basisproducten*: ruim 120 veelgegeten producten met gemiddelde waarden per 100 g en het gewicht van een stuk (1 ei = 55 g, 1 snee brood = 35 g). Zie `js/foods-db.js`.
3. **Open Food Facts**: als je even stopt met typen (na 0,45 seconde) vraagt de app
   `https://search.openfoodfacts.org/search?q=kipfilet&langs=nl&fields=…` op. Dat is de publieke zoekdienst van Open Food Facts, een gratis database met miljoenen supermarktproducten die door vrijwilligers wordt bijgehouden. Het antwoord is JSON met per product `nutriments` (kcal, eiwit, koolhydraten en vet per 100 g) en vaak een portiegrootte. Resultaten worden onthouden zolang de app openstaat, zodat dezelfde zoekopdracht niet twee keer verstuurd wordt.
4. **Barcode**: de scanner leest de cijfers (EAN-13) en de app vraagt
   `https://world.openfoodfacts.org/api/v2/product/<barcode>.json` op.
5. **Rekenen**: gekozen hoeveelheid in gram / 100 × waarde per 100 g. Bij "stuks" wordt eerst omgerekend met het gewicht per stuk of portie.
6. **Onthouden**: elk product dat je toevoegt komt in *Mijn producten* (in `localStorage`), met hoe vaak je het at. De 8 vaakst gegeten producten staan als snelknoppen onder het zoekveld.

Goed om te weten:
- Er is **geen account en geen API-sleutel** nodig. Er wordt niets van jou naar Open Food Facts gestuurd behalve de zoekterm of barcode.
- Data van Open Food Facts valt onder de Open Database License (ODbL). Daarom staat er een bronvermelding onderaan de voedingspagina.
- Open Food Facts wordt door vrijwilligers gevuld: controleer bij twijfel de waarden op de verpakking. Ontbreekt een product, dan kun je het handmatig invoeren, of zelf toevoegen op openfoodfacts.org.
- **Offline** werken de basislijst en je eigen producten gewoon; zoeken in Open Food Facts en barcodes opzoeken niet.
- De camera werkt alleen via **HTTPS** (dus op GitHub Pages wel, via `http://` op je netwerk niet). De eerste keer vraagt je telefoon om toestemming.
- Waarom niet USDA FoodData Central? Die heeft een API-sleutel nodig (die je in een app op je telefoon niet geheim kunt houden), alleen Engelse namen en weinig Nederlandse merkproducten.

## Hoe workouts werken

1. **Start** een lege workout of een routine (Full body A/B als voorbeeld, of je eigen routines).
2. Tijdens de workout loopt een **timer** (nu − starttijd). De workout wordt na elke wijziging opgeslagen, dus de app sluiten of je telefoon vergrendelen is geen probleem.
3. Per oefening zie je **wat je vorige keer deed**. Lege velden tonen die waarden in het grijs; vink je de set af, dan worden ze overgenomen.
4. **Afronden**: alleen afgevinkte sets worden opgeslagen (in `sets`, met `workoutId`), plus een workout met naam, datum, start, eind en duur (in `workouts`). Alle grafieken en records lezen `sets`, dus de workout staat meteen in Voortgang.
5. Vanuit de samenvatting kun je de workout **bewaren als routine**; vanuit de geschiedenis kun je een workout **herhalen** of **verwijderen**.

Sets die je vóór deze versie hebt gelogd, verschijnen in de geschiedenis als "Training" per dag.

## Slimme suggesties, uitleg en weekdoel

- **Suggestie per oefening** (dubbele progressie): haalde je vorige keer bij je zwaarste sets 12 herhalingen, dan stelt de app voor om het gewicht te verhogen (meestal +2,5 kg, dumbbells +2 kg, leg press +5 kg) en weer bij 8 te beginnen. Anders is het doel: hetzelfde gewicht, 1 herhaling meer per set. De suggestie staat ook alvast grijs in de invulvakjes; tik op het vinkje om hem over te nemen.
- **ⓘ-knop** bij een oefening: welke spieren het traint en de belangrijkste techniekpunten (`js/exercise-tips.js`).
- **Weekdoel**: de ring op het Training-scherm telt je workouts van maandag t/m zondag. Het doel (1–7× per week) stel je in bij Profiel.
- **Lichaamsgewicht**: sla bij Profiel af en toe je gewicht op (één meting per dag). Je ziet een grafiek en de verandering van de afgelopen 30 dagen. Het laatste gewicht wordt gebruikt voor de krachtscore.

## Spierkaart, water en voortgangsfoto's

- **Spierkaart** (Voortgang → Overzicht): anatomisch figuurtje (voor- en achterkant) met 18 spieren. Elke oefening heeft hoofdspieren (1 set) en hulpspieren (½ set), vastgelegd in `js/musclemap.js`. Hoe meer sets deze week (vanaf maandag), hoe feller de spier: 1–3, 4–7 of 8+. Tik op een spier voor het aantal sets.
- **Water** (Voeding): tik op + of op een glas (250 ml). Het doel stel je in bij Voeding → Dagdoelen aanpassen.
- **Voortgangsfoto's** (Profiel): worden verkleind en in IndexedDB (een database in de browser) op je telefoon bewaard, niet in de JSON-back-up. Tik op een foto en kies *Voor & na* om twee foto's naast elkaar te zien.

## Hoe je dagdoelen berekend worden

Bij het welkomstscherm (of Profiel → Doelen berekenen):

1. Ruststofwisseling met de Mifflin-St Jeor-formule: `10 × gewicht + 6,25 × lengte − 5 × leeftijd + 5` (man) of `− 161` (vrouw).
2. × activiteit: weinig 1,375 · gemiddeld 1,55 · veel 1,725.
3. Doel: afvallen −450 kcal · op gewicht ±0 · spieren opbouwen +250 kcal.
4. Eiwit 2,0 g per kg (afvallen, spieren) of 1,8 g per kg (op gewicht). Vet 25% van de calorieën, de rest koolhydraten.

Dit is een schatting: kijk na 2–3 weken of je gewicht de goede kant op gaat en stel bij.

## Hoe de krachtscore (radar chart) werkt

Per set wordt een geschat 1-rep-max berekend (Epley: `gewicht × (1 + herhalingen / 30)`).
Dat wordt gedeeld door een referentiewaarde per oefening (gemiddeld getraind niveau, als veelvoud van je lichaamsgewicht, zie `std` in `js/exercises.js`).
100 = dat niveau. Per spiergroep telt je beste score van de laatste 90 dagen.

## Let op

Je data staat alleen in de browser van je telefoon. Verwijder je de app of wis je de websitegegevens, dan is de data weg. **Maak af en toe een back-up** via *Instellingen → Exporteer back-up*.
