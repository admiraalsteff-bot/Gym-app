// exercise-tips.js — korte techniekuitleg per oefening, voor beginners.
// muscles = welke spieren je vooral traint · how = de belangrijkste aandachtspunten.

export const GENERAL_TIP = 'Kies een gewicht waarmee je 8–12 herhalingen haalt met goede techniek, en waarbij je er nog 1–2 had kunnen doen.';

export const TIPS = {
  bench: { muscles: 'Borst, triceps, voorkant schouders', how: [
    'Schouderbladen naar achteren en omlaag, voeten plat op de grond.',
    'Laat de stang gecontroleerd zakken naar de onderkant van je borst.',
    'Ellebogen ongeveer 45° van je lichaam, niet wijd uit.',
    'Gebruik een spotter of de veiligheidssteunen als je zwaar gaat.',
  ] },
  'db-bench': { muscles: 'Borst, triceps, voorkant schouders', how: [
    'Ga liggen met de dumbbells op je knieën en breng ze zo naar je borst.',
    'Laat ze zakken tot naast je borst, ellebogen iets onder schouderhoogte.',
    'Duw omhoog tot je armen bijna gestrekt zijn.',
  ] },
  'chest-press': { muscles: 'Borst, triceps, voorkant schouders', how: [
    'Stel de stoel zo in dat de handvatten op borsthoogte zitten.',
    'Houd je rug tegen het kussen.',
    'Duw uit zonder je ellebogen op slot te zetten, en laat langzaam terugkomen.',
  ] },
  pushup: { muscles: 'Borst, triceps, schouders, core', how: [
    'Handen iets breder dan je schouders.',
    'Lichaam in één rechte lijn: billen niet omhoog en niet laten hangen.',
    'Zak tot je borst net boven de grond is.',
    'Te zwaar? Doe ze op je knieën of met je handen op een bank.',
  ] },
  dips: { muscles: 'Borst, triceps', how: [
    'Schouders omlaag, niet naar je oren optrekken.',
    'Zak tot je bovenarmen ongeveer horizontaal zijn.',
    'Te zwaar? Gebruik de dip-machine met tegengewicht.',
  ] },
  deadlift: { muscles: 'Billen, hamstrings, onderrug, rug', how: [
    'Stang boven het midden van je voet, schenen bijna tegen de stang.',
    'Rug recht, borst omhoog, stang dicht langs je benen.',
    'Duw de vloer weg met je benen; heupen en schouders gaan tegelijk omhoog.',
    'Begin licht: techniek gaat voor gewicht.',
  ] },
  row: { muscles: 'Bovenrug, lats, biceps', how: [
    'Licht door de knieën, bovenlichaam ongeveer 45° voorover, rug recht.',
    'Trek de stang naar je navel.',
    'Knijp je schouderbladen samen en laat gecontroleerd zakken.',
  ] },
  lat: { muscles: 'Lats (brede rugspier), biceps', how: [
    'Brede greep, borst omhoog, licht achterover leunen.',
    'Trek de stang naar je bovenborst, niet achter je nek.',
    'Denk: ellebogen naar je zij. Laat langzaam terugkomen.',
  ] },
  'cable-row': { muscles: 'Middenrug, lats, biceps', how: [
    'Zit rechtop met je knieën licht gebogen.',
    'Trek het handvat naar je buik en knijp je schouderbladen samen.',
    'Niet achterover zwaaien om gewicht te verplaatsen.',
  ] },
  pullup: { muscles: 'Lats, biceps, bovenrug', how: [
    'Start hangend met gestrekte armen.',
    'Trek jezelf op tot je kin boven de stang is.',
    'Te zwaar? Gebruik een weerstandsband of de assisted pull-up machine.',
  ] },
  squat: { muscles: 'Bovenbenen, billen, core', how: [
    'Voeten schouderbreed, tenen iets naar buiten.',
    'Zak alsof je op een stoel gaat zitten; knieën in de richting van je tenen.',
    'Rug recht en hielen op de grond.',
    'Zo diep als je met een rechte rug kunt, liefst tot je dijen horizontaal zijn.',
  ] },
  legpress: { muscles: 'Bovenbenen, billen', how: [
    'Voeten schouderbreed midden op het platform.',
    'Zak tot je knieën ongeveer 90° zijn; je onderrug blijft tegen het kussen.',
    'Zet je knieën niet op slot als je uitduwt.',
  ] },
  rdl: { muscles: 'Hamstrings, billen, onderrug', how: [
    'Knieën licht gebogen, en die buiging blijft gelijk.',
    'Duw je heupen naar achteren en laat de stang langs je benen zakken.',
    'Zak tot je rek voelt in je hamstrings (meestal net onder de knie). Rug recht.',
  ] },
  lunge: { muscles: 'Bovenbenen, billen', how: [
    'Grote stap, zak tot beide knieën ongeveer 90° zijn.',
    'Voorste knie boven je enkel, bovenlichaam rechtop.',
    'Duw af via de hiel van je voorste voet.',
  ] },
  legcurl: { muscles: 'Hamstrings', how: [
    'Knieën in lijn met het draaipunt van de machine.',
    'Krul je hielen richting je billen.',
    'Laat langzaam terugkomen.',
  ] },
  ohp: { muscles: 'Schouders, triceps', how: [
    'Stang op sleutelbeenhoogte, ellebogen iets voor de stang.',
    'Billen en buik aanspannen, niet achterover hangen.',
    'Druk recht omhoog en haal je hoofd even naar achteren.',
  ] },
  'db-ohp': { muscles: 'Schouders, triceps', how: [
    'Zittend met rugleuning, dumbbells op oorhoogte.',
    'Druk omhoog tot je armen bijna gestrekt zijn.',
    'Laat gecontroleerd zakken.',
  ] },
  lateral: { muscles: 'Zijkant schouders', how: [
    'Gebruik lichte gewichten.',
    'Til je armen zijwaarts tot schouderhoogte, ellebogen licht gebogen.',
    'Niet zwaaien, en langzaam laten zakken.',
  ] },
  curl: { muscles: 'Biceps', how: [
    'Ellebogen tegen je zij.',
    'Krul omhoog zonder met je rug te zwaaien.',
    'Langzaam naar beneden tot je armen gestrekt zijn.',
  ] },
  'db-curl': { muscles: 'Biceps', how: [
    'Ellebogen tegen je zij.',
    'Draai je handpalmen naar boven terwijl je omhoog krult.',
    'Langzaam naar beneden, niet zwaaien.',
  ] },
  pushdown: { muscles: 'Triceps', how: [
    'Ellebogen vast tegen je zij.',
    'Duw naar beneden tot je armen gestrekt zijn.',
    'Alleen je onderarmen bewegen.',
  ] },
  'cable-crunch': { muscles: 'Buikspieren', how: [
    'Op je knieën, het touw naast je hoofd.',
    'Krul je romp naar beneden: ribben richting heupen.',
    'Je heupen blijven stil.',
  ] },
  'leg-raise': { muscles: 'Buikspieren, heupbuigers', how: [
    'Hang aan de stang zonder te zwaaien.',
    'Til je benen tot heuphoogte (met gebogen knieën is makkelijker).',
    'Laat langzaam zakken.',
  ] },
};
