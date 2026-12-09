# Gym Log — PWA

Trainingen en voeding bijhouden op je telefoon. Werkt offline, alle data blijft op je toestel.

## Tech stack (en waarom)

| Onderdeel | Keuze | Waarom |
|---|---|---|
| Taal | Gewone HTML, CSS en JavaScript (ES-modules) | Geen build-stap, geen framework om te leren. Bestand opslaan → browser verversen → klaar. |
| Grafieken | [Chart.js 4](https://www.chartjs.org/) (lokaal in `vendor/`) | Heeft radar-, lijn- en staafgrafieken ingebouwd, goede documentatie, werkt met één `<script>`-regel en is touch-vriendelijk. |
| Heatmap | Eigen HTML/CSS-grid | Een kalender is gewoon een raster met gekleurde vakjes, daar is geen bibliotheek voor nodig. |
| Opslag | `localStorage` (één JSON-object) | Het simpelste dat er is. Een paar jaar trainingsdata past er ruim in. Export/import als back-up. |
| PWA | `manifest.webmanifest` + `sw.js` | Het manifest maakt de app installeerbaar, de service worker maakt hem offline bruikbaar. |

## Mappen

```
index.html            de pagina met de 4 tabbladen
css/style.css         opmaak (licht + donker thema)
js/app.js             navigatie tussen tabbladen
js/storage.js         opslaan/laden van data
js/exercises.js       oefeningenlijst + 1RM-berekening
js/log.js             stap 1: sets loggen
js/dashboard.js       stap 2: grafieken, tabellen, heatmap
js/nutrition.js       stap 3: voeding
js/settings.js        lichaamsgewicht, back-up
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

## Hoe de krachtscore (radar chart) werkt

Per set wordt een geschat 1-rep-max berekend (Epley: `gewicht × (1 + herhalingen / 30)`).
Dat wordt gedeeld door een referentiewaarde per oefening (gemiddeld getraind niveau, als veelvoud van je lichaamsgewicht, zie `std` in `js/exercises.js`).
100 = dat niveau. Per spiergroep telt je beste score van de laatste 90 dagen.

## Let op

Je data staat alleen in de browser van je telefoon. Verwijder je de app of wis je de websitegegevens, dan is de data weg. **Maak af en toe een back-up** via *Instellingen → Exporteer back-up*.
