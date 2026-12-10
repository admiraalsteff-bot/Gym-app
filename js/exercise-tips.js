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
  'incline-bench': { muscles: 'Bovenkant borst, voorkant schouders, triceps', how: [
    'Zet de bank op 30–45 graden.',
    'Laat de stang zakken naar je bovenste borst, onder je sleutelbeen.',
    'Schouderbladen naar achteren, billen op de bank.',
  ] },
  'incline-db': { muscles: 'Bovenkant borst, voorkant schouders, triceps', how: [
    'Bank op 30–45 graden, dumbbells vanaf je knieën omhoog brengen.',
    'Laat ze zakken tot naast je bovenste borst.',
    'Duw omhoog en iets naar elkaar toe, zonder ze tegen elkaar te tikken.',
  ] },
  'decline-bench': { muscles: 'Onderkant borst, triceps', how: [
    'Haak je benen goed vast onder de steunen.',
    'Laat de stang zakken naar je onderste borst.',
    'Gebruik een spotter: uitstappen is lastiger dan bij gewoon bankdrukken.',
  ] },
  'smith-bench': { muscles: 'Borst, triceps, voorkant schouders', how: [
    'Leg de bank zo dat de stang boven je onderste borst zakt.',
    'Zet de veiligheidsstops net boven je borst.',
    'Draai de stang los en vast door je polsen te draaien.',
  ] },
  'incline-machine': { muscles: 'Bovenkant borst, voorkant schouders, triceps', how: [
    'Stel de stoel zo in dat de handvatten op hoogte van je bovenste borst zitten.',
    'Rug tegen het kussen, schouders omlaag.',
    'Duw uit en laat rustig terugkomen.',
  ] },
  'pec-deck': { muscles: 'Borst', how: [
    'Stel de stoel zo in dat je armen op schouderhoogte zitten.',
    'Breng de handvatten in een boog naar elkaar toe, ellebogen licht gebogen.',
    'Knijp even samen en laat langzaam terugkomen tot je een rek voelt.',
  ] },
  'cable-fly': { muscles: 'Borst', how: [
    'Stap iets naar voren, één voet voor, lichte buiging in je ellebogen.',
    'Breng je handen in een boog voor je borst samen.',
    'Houd de buiging in je armen gelijk',
    'het is geen drukbeweging.',
  ] },
  'db-fly': { muscles: 'Borst', how: [
    'Lig op de bank, dumbbells boven je borst, handpalmen naar elkaar.',
    'Open je armen in een boog met licht gebogen ellebogen tot je een rek voelt.',
    'Niet te diep en niet te zwaar: dit is voor gevoel, niet voor kracht.',
  ] },
  'pullover': { muscles: 'Borst, brede rugspier, triceps', how: [
    'Lig dwars of in de lengte op de bank, één dumbbell met beide handen boven je borst.',
    'Laat hem met licht gebogen armen achter je hoofd zakken.',
    'Breng hem in een boog terug boven je borst.',
  ] },
  'knee-pushup': { muscles: 'Borst, triceps, schouders', how: [
    'Knieën op de grond, lichaam recht van knie tot hoofd.',
    'Handen iets breder dan je schouders.',
    'Zak met je borst tot vlak boven de grond. Haal je 15 goede? Probeer gewone push-ups.',
  ] },
  'db-row': { muscles: 'Brede rugspier, midden rug, biceps', how: [
    'Eén hand en knie op een bank, rug plat.',
    'Trek de dumbbell naar je heup, elleboog langs je lichaam.',
    'Draai je romp niet open',
    'laat rustig zakken.',
  ] },
  'tbar-row': { muscles: 'Midden rug, brede rugspier, biceps', how: [
    'Benen licht gebogen, buig voorover met een rechte rug.',
    'Trek het handvat naar je borst/buik.',
    'Knijp je schouderbladen samen bovenaan.',
  ] },
  'machine-row': { muscles: 'Midden rug, brede rugspier, biceps', how: [
    'Borst tegen het kussen, stoel zo dat de handvatten op schouder- of borsthoogte zijn.',
    'Trek je ellebogen naar achteren en knijp je schouderbladen samen.',
    'Laat langzaam terugkomen tot je armen gestrekt zijn.',
  ] },
  'close-lat': { muscles: 'Brede rugspier, biceps', how: [
    'Gebruik het smalle (V-)handvat.',
    'Leun iets naar achteren en trek het handvat naar je bovenste borst.',
    'Schouders omlaag houden, niet met je rug zwaaien.',
  ] },
  'straight-arm': { muscles: 'Brede rugspier', how: [
    'Sta voor de kabel, armen bijna gestrekt, handen op schouderhoogte.',
    'Duw de stang in een boog naar je bovenbenen.',
    'Houd je armen gestrekt en je romp stil.',
  ] },
  'chinup': { muscles: 'Biceps, brede rugspier', how: [
    'Handpalmen naar je toe, op schouderbreedte.',
    'Trek je op tot je kin boven de stang is.',
    'Laat gecontroleerd zakken tot je armen gestrekt zijn. Lukt het nog niet? Gebruik een elastiek.',
  ] },
  'inverted-row': { muscles: 'Midden rug, biceps', how: [
    'Hang onder een stang (op heuphoogte) met je hielen op de grond.',
    'Lichaam recht als een plank, trek je borst naar de stang.',
    'Hoe schuiner je staat, hoe makkelijker.',
  ] },
  'back-ext': { muscles: 'Onderrug, billen, hamstrings', how: [
    'Stel het kussen in net onder je heupen.',
    'Buig voorover met een rechte rug en kom omhoog tot je lichaam een rechte lijn is.',
    'Niet doorhangen naar achteren bovenaan.',
  ] },
  'rack-pull': { muscles: 'Rug, trapezius, billen', how: [
    'Zet de stang op kniehoogte in het rek of op blokken.',
    'Rechte rug, schouderbladen strak, duw je heupen naar voren.',
    'Goede oefening om je grip en bovenrug sterker te maken.',
  ] },
  'trap-bar': { muscles: 'Benen, billen, rug', how: [
    'Ga midden in de zeskantige stang staan.',
    'Rechte rug, borst vooruit, duw de grond weg met je benen.',
    'Makkelijker voor je onderrug dan een gewone deadlift.',
  ] },
  'shrug': { muscles: 'Trapezius (bovenkant rug/nek)', how: [
    'Sta rechtop met een dumbbell in elke hand.',
    'Trek je schouders recht omhoog richting je oren.',
    'Even vasthouden en langzaam zakken',
    'niet rollen met je schouders.',
  ] },
  'front-squat': { muscles: 'Bovenbenen, billen, core', how: [
    'De stang rust op de voorkant van je schouders, ellebogen hoog.',
    'Romp blijft rechter dan bij een gewone squat.',
    'Zak zo diep als je kunt met ellebogen omhoog.',
  ] },
  'goblet': { muscles: 'Bovenbenen, billen, core', how: [
    'Houd een dumbbell verticaal tegen je borst.',
    'Zak tussen je knieën door, borst omhoog.',
    'Ideale oefening om squat-techniek te leren.',
  ] },
  'hack': { muscles: 'Bovenbenen, billen', how: [
    'Rug en schouders tegen de kussens, voeten op schouderbreedte.',
    'Zak tot je bovenbenen minstens horizontaal zijn.',
    'Duw omhoog zonder je knieën op slot te zetten.',
  ] },
  'smith-squat': { muscles: 'Bovenbenen, billen', how: [
    'Zet je voeten iets voor de stang.',
    'Zet de veiligheidsstops op de juiste hoogte.',
    'Zak gecontroleerd en duw omhoog door je hele voet.',
  ] },
  'bw-squat': { muscles: 'Bovenbenen, billen', how: [
    'Voeten schouderbreed, armen naar voren voor balans.',
    'Zak alsof je op een stoel gaat zitten, hielen op de grond.',
    'Te makkelijk? Pak een dumbbell (goblet squat).',
  ] },
  'bulgarian': { muscles: 'Bovenbenen, billen', how: [
    'Achterste voet op een bank, voorste voet een grote stap ervoor.',
    'Zak recht naar beneden tot je achterste knie bijna de grond raakt.',
    'Doe beide benen',
    'noteer het totaalgewicht van beide dumbbells.',
  ] },
  'step-up': { muscles: 'Bovenbenen, billen', how: [
    'Zet je hele voet op een bank of kist op kniehoogte.',
    'Duw je omhoog met het voorste been, niet afzetten met het achterste.',
    'Rustig weer naar beneden stappen.',
  ] },
  'legext': { muscles: 'Voorkant bovenbenen (quadriceps)', how: [
    'Stel het kussen in net boven je enkels, knie in lijn met het draaipunt.',
    'Strek je benen tot ze bijna recht zijn en knijp even.',
    'Laat langzaam zakken.',
  ] },
  'seated-legcurl': { muscles: 'Achterkant bovenbenen (hamstrings)', how: [
    'Kussen boven je knieën vast, het andere kussen net boven je hielen.',
    'Buig je knieën zo ver mogelijk.',
    'Laat langzaam terugkomen.',
  ] },
  'db-rdl': { muscles: 'Hamstrings, billen, onderrug', how: [
    'Dumbbells voor je bovenbenen, knieën licht gebogen.',
    'Duw je billen naar achteren, rug recht, dumbbells langs je benen.',
    'Zak tot je een flinke rek in je hamstrings voelt en kom terug.',
  ] },
  'sumo-dl': { muscles: 'Benen, billen, binnenkant dijen, rug', how: [
    'Brede stand, tenen naar buiten, handen binnen je knieën.',
    'Knieën naar buiten duwen, rug recht, borst vooruit.',
    'Duw de grond weg en kom rechtop.',
  ] },
  'good-morning': { muscles: 'Hamstrings, billen, onderrug', how: [
    'Stang op je bovenrug zoals bij een squat, knieën licht gebogen.',
    'Buig voorover vanuit je heupen met een rechte rug.',
    'Begin licht: deze oefening is zwaarder dan hij lijkt.',
  ] },
  'hipthrust': { muscles: 'Billen, hamstrings', how: [
    'Bovenrug tegen een bank, stang (met kussen) op je heupen.',
    'Duw je heupen omhoog tot je lichaam van knie tot schouder recht is.',
    'Knijp bovenaan je billen samen, kin naar je borst.',
  ] },
  'glute-bridge': { muscles: 'Billen, hamstrings', how: [
    'Lig op je rug, knieën gebogen, voeten plat.',
    'Duw je heupen omhoog en knijp je billen samen.',
    'Moeilijker maken: op één been of met een gewicht op je heupen.',
  ] },
  'abductor': { muscles: 'Zijkant billen', how: [
    'Ga rechtop zitten, kussens aan de buitenkant van je knieën.',
    'Duw je benen naar buiten en houd even vast.',
    'Laat langzaam terugkomen.',
  ] },
  'adductor': { muscles: 'Binnenkant dijen', how: [
    'Kussens aan de binnenkant van je knieën.',
    'Knijp je benen naar elkaar toe.',
    'Langzaam terug',
    'niet verder openen dan prettig voelt.',
  ] },
  'calf': { muscles: 'Kuiten', how: [
    'Bal van je voet op een verhoging, hielen eraf.',
    'Kom zo hoog mogelijk op je tenen en houd 1 tel vast.',
    'Zak tot een rek in je kuiten',
    'rustig, niet veren.',
  ] },
  'seated-calf': { muscles: 'Kuiten (vooral de diepe kuitspier)', how: [
    'Kussen op je bovenbenen, bal van je voet op het plateau.',
    'Duw je hielen omhoog zo ver als je kunt.',
    'Laat ver zakken voor een goede rek.',
  ] },
  'kb-swing': { muscles: 'Billen, hamstrings, onderrug, core', how: [
    'Kettlebell tussen je benen, duw je billen naar achteren (geen squat).',
    'Stuw je heupen krachtig naar voren',
    'je armen slingeren alleen mee.',
    'Kettlebell gaat tot borsthoogte, rug blijft recht.',
  ] },
  'machine-shoulder': { muscles: 'Schouders, triceps', how: [
    'Stoel zo dat de handvatten op schouderhoogte zitten.',
    'Rug tegen het kussen, duw omhoog.',
    'Laat rustig zakken tot je handen op schouderhoogte zijn.',
  ] },
  'arnold': { muscles: 'Schouders (voor- en zijkant), triceps', how: [
    'Begin met de dumbbells voor je schouders, handpalmen naar je toe.',
    'Draai je handen naar buiten terwijl je omhoog drukt.',
    'Draai terug op de weg naar beneden.',
  ] },
  'landmine': { muscles: 'Schouders, bovenkant borst, triceps', how: [
    'Eén kant van de stang in een hoek of houder, het andere eind bij je schouder.',
    'Duw schuin omhoog en naar voren.',
    'Vriendelijk voor je schouders',
    'doe beide kanten.',
  ] },
  'pike-pushup': { muscles: 'Schouders, triceps', how: [
    'Begin in push-uppositie en duw je billen omhoog (omgekeerde V).',
    'Laat je hoofd tussen je handen naar de grond zakken.',
    'Duw jezelf weer omhoog.',
  ] },
  'cable-lateral': { muscles: 'Zijkant schouders', how: [
    'Sta zijwaarts naast de kabel, pak het handvat met de verste hand.',
    'Til je arm zijwaarts tot schouderhoogte.',
    'Langzaam terug',
    'de kabel houdt de spanning constant.',
  ] },
  'front-raise': { muscles: 'Voorkant schouders', how: [
    'Dumbbells voor je bovenbenen.',
    'Til ze met licht gebogen armen naar voren tot schouderhoogte.',
    'Niet zwaaien met je rug.',
  ] },
  'rear-delt': { muscles: 'Achterkant schouders, bovenrug', how: [
    'Buig voorover met een rechte rug, dumbbells onder je borst.',
    'Til je armen zijwaarts in een boog, ellebogen licht gebogen.',
    'Licht gewicht, langzaam en gecontroleerd.',
  ] },
  'reverse-pec': { muscles: 'Achterkant schouders, bovenrug', how: [
    'Ga met je borst naar het kussen zitten.',
    'Duw de handvatten met bijna gestrekte armen naar achteren.',
    'Knijp even en laat rustig terugkomen.',
  ] },
  'face-pull': { muscles: 'Achterkant schouders, bovenrug', how: [
    'Kabel op ooghoogte met het touw.',
    'Trek het touw naar je gezicht en trek de uiteinden uit elkaar.',
    'Ellebogen hoog',
    'goed voor gezonde schouders en houding.',
  ] },
  'upright-row': { muscles: 'Zijkant schouders, trapezius', how: [
    'Smalle tot schouderbrede greep, stang voor je bovenbenen.',
    'Trek de stang langs je lichaam omhoog tot borsthoogte, ellebogen voorop.',
    'Niet hoger dan borst als je schouders gaan knellen.',
  ] },
  'hammer': { muscles: 'Biceps, onderarmen', how: [
    'Handpalmen naar elkaar (zoals een hamer).',
    'Ellebogen langs je lichaam, krul de dumbbell omhoog.',
    'Langzaam zakken, niet zwaaien.',
  ] },
  'ez-curl': { muscles: 'Biceps', how: [
    'De gebogen stang is prettiger voor je polsen.',
    'Ellebogen langs je zij, krul omhoog.',
    'Laat helemaal zakken tot je armen gestrekt zijn.',
  ] },
  'preacher': { muscles: 'Biceps', how: [
    'Bovenarmen plat op het kussen.',
    'Krul omhoog en knijp bovenaan.',
    'Laat langzaam zakken, maar niet helemaal op slot.',
  ] },
  'cable-curl': { muscles: 'Biceps', how: [
    'Kabel laag, stang of handvat in je handen.',
    'Ellebogen stil langs je lichaam, krul omhoog.',
    'De kabel houdt spanning over de hele beweging.',
  ] },
  'incline-curl': { muscles: 'Biceps (lange kop)', how: [
    'Lig op een bank op ±45 graden, armen hangen recht naar beneden.',
    'Krul omhoog zonder je ellebogen naar voren te brengen.',
    'Licht gewicht',
    'je voelt een goede rek onderaan.',
  ] },
  'concentration': { muscles: 'Biceps', how: [
    'Zit op een bank, elleboog tegen de binnenkant van je bovenbeen.',
    'Krul de dumbbell rustig omhoog.',
    'Volledig strekken onderaan.',
  ] },
  'rope-pushdown': { muscles: 'Triceps', how: [
    'Ellebogen langs je lichaam.',
    'Duw het touw naar beneden en trek de uiteinden onderaan uit elkaar.',
    'Alleen je onderarmen bewegen.',
  ] },
  'overhead-ext': { muscles: 'Triceps (lange kop)', how: [
    'Draai je rug naar de kabel, touw achter je hoofd.',
    'Strek je armen naar voren/boven.',
    'Ellebogen blijven op dezelfde plek.',
  ] },
  'db-overhead': { muscles: 'Triceps (lange kop)', how: [
    'Houd één dumbbell met beide handen boven je hoofd.',
    'Laat hem achter je hoofd zakken door je ellebogen te buigen.',
    'Ellebogen naar voren gericht, niet wijd.',
  ] },
  'skullcrusher': { muscles: 'Triceps', how: [
    'Lig op de bank, stang boven je borst.',
    'Buig alleen je ellebogen en laat de stang naar je voorhoofd zakken.',
    'Strek weer uit',
    'bovenarmen blijven stil.',
  ] },
  'close-bench': { muscles: 'Triceps, borst', how: [
    'Handen op schouderbreedte (niet smaller).',
    'Ellebogen dicht langs je lichaam bij het zakken.',
    'Duw uit vanaf je onderste borst.',
  ] },
  'kickback': { muscles: 'Triceps', how: [
    'Voorover met een rechte rug, bovenarm langs je lichaam.',
    'Strek je arm naar achteren en knijp even.',
    'Bovenarm blijft stil',
    'licht gewicht.',
  ] },
  'bench-dips': { muscles: 'Triceps', how: [
    'Handen op een bank achter je, benen naar voren.',
    'Zak tot je ellebogen ongeveer 90 graden zijn.',
    'Knieën buigen maakt het makkelijker.',
  ] },
  'wrist-curl': { muscles: 'Onderarmen', how: [
    'Onderarmen op je bovenbenen of een bank, polsen over de rand.',
    'Krul alleen je polsen omhoog.',
    'Rustig en met licht gewicht.',
  ] },
  'crunch': { muscles: 'Buikspieren', how: [
    'Lig op je rug, knieën gebogen, handen bij je slapen.',
    'Rol je schouders van de grond door je buik aan te spannen.',
    'Niet aan je nek trekken',
    'klein bewegen is genoeg.',
  ] },
  'situp': { muscles: 'Buikspieren, heupbuigers', how: [
    'Voeten vast of plat op de grond.',
    'Kom helemaal omhoog tot je rechtop zit.',
    'Langzaam terug naar beneden rollen.',
  ] },
  'decline-situp': { muscles: 'Buikspieren', how: [
    'Haak je voeten vast op een schuine bank.',
    'Rol omhoog en weer gecontroleerd terug.',
    'Zwaarder maken: houd een schijf tegen je borst.',
  ] },
  'knee-raise': { muscles: 'Onderste buikspieren', how: [
    'Onderarmen op de steunen, rug tegen het kussen.',
    'Trek je knieën naar je borst.',
    'Langzaam zakken en niet slingeren.',
  ] },
  'ab-wheel': { muscles: 'Buikspieren, core', how: [
    'Begin op je knieën met het wiel onder je schouders.',
    'Rol naar voren zo ver als je met een rechte rug kunt.',
    'Trek jezelf terug met je buik',
    'billen niet eerst omhoog.',
  ] },
  'ab-machine': { muscles: 'Buikspieren', how: [
    'Stel de stoel en het gewicht in.',
    'Rol je romp naar voren door je buik aan te spannen.',
    'Rustig terug, niet met je armen trekken.',
  ] },
  'russian-twist': { muscles: 'Schuine buikspieren', how: [
    'Zit met je knieën gebogen, leun iets achterover.',
    'Draai je romp van links naar rechts met het gewicht.',
    'Eén keer naar beide kanten = 1 herhaling.',
  ] },
  'woodchop': { muscles: 'Schuine buikspieren, core', how: [
    'Kabel hoog, pak het handvat met beide handen.',
    'Trek het diagonaal naar je tegenovergestelde heup, draai vanuit je romp.',
    'Armen blijven bijna gestrekt',
    'doe beide kanten.',
  ] },
  'pallof': { muscles: 'Core (tegen draaien in)', how: [
    'Sta zijwaarts naast de kabel op borsthoogte.',
    'Duw het handvat recht voor je uit en houd 2 tellen vast.',
    'Laat je romp niet meedraaien',
    'doe beide kanten.',
  ] },
  'side-bend': { muscles: 'Schuine buikspieren', how: [
    'Dumbbell in één hand, andere hand op je heup.',
    'Buig zijwaarts naar het gewicht toe en kom terug.',
    'Doe beide kanten',
    'niet voor- of achterover leunen.',
  ] },
};
