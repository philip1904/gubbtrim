const meltStart = '2026-12-14';
const meltScenes = [
  ['01-man-kaffe', 'Måndagsstyrka', [
    'Jag styrketränar före frukost. Första setet är att lyfta kaffet utan att spilla.',
    'Hanteln väger tio kilo. Kaffekoppen väger allt jag har kvar att leva för.',
    'Tog en dubbel före passet. Espresson kom upp. Maxlyftet gjorde det inte.',
    'Kaffet är svart, hanteln är tung och jag är fortfarande sur att det blev måndag.',
  ]],
  ['02-tis-ski', 'Skidkung inomhus', [
    'Skidmaskinen sa att jag hade 500 meter kvar. Jag har stått på samma fläck hela jävla tiden.',
    'Jag körde stakning tills armarna domnade. Sen kunde jag äntligen sluta hålla i min egen ångest.',
    'Jag skulle köra lugnt. Två drag senare hade jag utsett tanten bredvid till min ärkefiende.',
    'Ingen snö, ingen nedförsbacke, ingen varm choklad. Vem fan bokade den här skidresan?',
  ]],
  ['03-ons-rodd', 'Ror i sitt eget svett', [
    'Ro, ro till fiskeskär. Två kilometer senare satt jag kvar och luktade som fångsten.',
    'Jag rodde i åtta minuter. Enligt displayen kom jag långt. Enligt min röv satt jag på en planka.',
    '”Rodd är skonsamt”, sa han. Han hade förstås aldrig försökt kliva av roddmaskinen.',
    'Ville bli starkare i ryggen. Nu har jag framför allt tränat på att sitta och ångra mig.',
  ]],
  ['04-tor-marklyft', 'Tungt lyft', [
    'Tränaren sa ”lyft med benen”. Jag lyfte med egot. Ryggen vill ha det skriftligt.',
    'Stången böjde sig. Jag tog det som en komplimang tills knäna gjorde samma sak.',
    'Jag filmade mitt maxlyft. Nu har jag en sju sekunder lång film där jag håller handen på en stång.',
    'Lyfte tungt i dag. Tyngst var att säga ”jag ska bara värma upp” till killen som precis hade plockat av mina vikter.',
  ]],
  ['05-fre-ros', 'Fredagsflirten', [
    'Jag sa att jag hade skydd. Hon hade nog väntat sig något annat än ett par knäskydd.',
    'Jag tog en ros mellan tänderna. Hon sa att det var gulligt. Det var också den första blomman jag fått tandtråd av.',
    'Hon ville ha någon som kunde få hennes hjärta att rusa. Jag föreslog burpees. Hon gick hem.',
    'Jag skickade ”vad har du på dig?”. Hon svarade ”löparskor”. Det förklarade varför jag aldrig såg henne igen.',
  ]],
  ['06-lor-ol', 'Skål och kringla', [
    'Vätskeersättning. Ölen ersatte vattnet och kringlan ersatte omdömet.',
    'Beställde en liten öl. Bartendern pekade på glaset jag redan hade. Jag sa att det var uppvärmningen.',
    'Jag lovade bara en öl. Glömde berätta att det var en per kringla.',
    'Efter en öl blir jag charmig. Efter tre får jag höra exakt hur fel jag hade efter den första.',
  ]],
  ['07-son-pizza', 'Pizzakoma', [
    'Delade pizzan i fyra bitar. Hade aldrig orkat åtta.',
    'Pizzerian frågade om jag ville dela den. Jag sa nej. De menade med kniv.',
    'Jag tog bort kanten för att dra ner lite. Sen åt jag kanten medan jag väntade på nästa bit.',
    'Jag la pizzan på magen så den skulle svalna. Nu är pizzan ljummen och jag har pepperonimärken på naveln.',
  ]],
  ['08-man-vackarklocka', 'Väckarklockan får följa med', [
    'Jag tog med väckarklockan på rundan. Ville att den också skulle få känna hur det är att bli släpad ur sängen.',
    'Pressade snooze sju gånger. Jag räknar det som ett ganska stabilt pass för höger pekfinger.',
    'Började dagen med intervaller. Fem minuter sömn, tio sekunder ilska. Repetera tills jobbet ringer.',
    'Jag sprang ifrån mina problem. Väckarklockan satt fast på ryggen, så den räknas uppenbarligen inte.',
  ]],
  ['09-tis-pullup', 'Sista centimetern', [
    'På pull-ups räknar jag från mustaschen och upp. Det är därför jag aldrig rakar mig före testdag.',
    'Personbästa i pull-ups. Jag hängde kvar så länge att klockan frågade om jag hade somnat.',
    'Coach sa att hakan skulle över stången. Jag böjde huvudet bakåt så långt att jag såg min gamla gymnasiefrisyr.',
    'Jag gjorde en strikt pull-up. Strikt räknat var större delen av den en bön.',
  ]],
  ['10-ons-boxhopp', 'Boxhopp med höjdskräck', [
    'Lådan var så hög att jag hann be om ursäkt till tre ex på vägen ner.',
    'Jag hoppade över lådan. Rent tekniskt gick jag runt den, men känslan var fantastisk.',
    'Tränaren bad om mjuk landning. Lådan och jag var helt överens om vem som misslyckades med det.',
    'Satte personbästa i höjdhopp. Det var när någon fes precis bakom boxen.',
  ]],
  ['11-tor-planka', 'Plankan på övertid', [
    'PT:n sa ”spänn rumpan”. Fyra sekunder senare förstod alla varför.',
    'Plankade i en minut. Golvet var torrt när jag började. Jag hoppas det där är svett.',
    '”Håll kroppen rak”, sa tränaren. Jag är smör. Du hade kunnat sänka temperaturen i lokalen, åtminstone.',
    'Satte rekord i plankan. Ingen tog tiden, men det hann bli helg i mitt huvud.',
  ]],
  ['12-fre-gymflirt', 'Gymflirten', [
    'Jag drog in magen när hon tittade. Röven tog det som sin signal att släppa ut luften.',
    'Hon sa att storleken inte spelar någon roll. Sen räckte hon mig den rosa enkiloshanteln.',
    'Din mamma gav mig sitt nummer på gymmet. Det var vikten hon tyckte jag borde börja med.',
    'Jag frågade om hon ville se något imponerande. Hon pekade på sin egen hantel och sa att hon redan gjorde det.',
  ]],
  ['13-lor-chark', 'Charkbrickans livvakt', [
    'Sommelieren kände toner av svarta vinbär. Jag kände att brickan var slut och att det var hans tur att betala.',
    'Skulle köpa en bit ost och en flaska vin. Nu har jag tre ostar, två flaskor och inga problem med huvudräkning.',
    'Jag tränar på att dela med mig. Någon får gärna lägga tillbaka salamin nu. Övningen är färdig.',
    'Hon sa att jag skulle låta vinet andas. Klart det ska andas. Det är tre minuter kvar tills jag dricker upp det.',
  ]],
  ['14-son-fotboll', 'Ingen VAR från soffan', [
    'Jag tog ett gult kort för protest. Det är hårt dömt när man själv är den enda som sitter i vardagsrummet.',
    '90 minuter i soffan. Pulsklockan trodde jag hade sprungit. Grannen trodde jag hade fått stryk.',
    'Domaren såg ingenting. Det gjorde inte jag heller, men jag hade en fjärrkontroll och väldigt starka åsikter.',
    'Jag höll mig lugn hela första halvlek. Så länge du börjar räkna i paus.',
  ]],
  ['15-man-knaboj', 'Knäböj med stort allvar', [
    'Jag gör knäböj för att bli starkare när jag reser mig från toaletten. Äntligen ett mål som känns mätbart.',
    'Jag gick så djupt att glasögonen gled av. Som tur var landade de på magen.',
    'Tränaren sa ”tänk att du sätter dig på en stol”. Efter tio reps var det fan det enda jag tänkte på.',
  ]],
  ['16-tis-armhavning', 'Armhävning på sista reservkraften', [
    'Tog bröstet till golvet. Armhävningen kändes lättare innan jag fick höra att man ska upp också.',
    'Jag hade bra kontakt i armhävningen. Framför allt mellan mustaschen och golvet.',
    'Din mamma sa att jag kunde göra dem på knäna. Vilken trevlig och stödjande person. Du borde prova det nån gång.',
  ]],
  ['17-ons-burpee', 'Burpee på golvnivå', [
    'Burpee nummer tre. Jag och golvet har bestämt oss för att börja träffas mer seriöst.',
    'Jag hörde ”bröstet i golvet”. Resten av kroppen följde med av gammal vana.',
    'Burpee heter vad det låter som efter att man ätit lunch precis innan passet.',
  ]],
  ['18-tor-lopband', 'Löpbandet tog över', [
    'Jag skulle trycka på stopp. Det var plus. Sen fick både jag och magen plötsligt bråttom.',
    'Jag sprang fem kilometer utan att komma nånstans. Kändes som senaste gången vi försökte välja var vi skulle äta.',
    'Skärmen frågade om jag ville avsluta passet. Jag ville avsluta relationen.',
  ]],
  ['19-fre-middag', 'Romantik med en kettlebell', [
    'Min dejt är en kettlebell. Hon är tyst, svartklädd och väger exakt vad hon säger att hon väger.',
    'Dejten gick bra. Hon kändes lättare efter två glas. Rent tekniskt bar jag henne med båda händerna då.',
    'Servitören frågade om vi ville ha notan ihop. Jag sa att jag inte ens vågade fråga om hon ville dela ett set.',
  ]],
  ['20-lor-grill', 'Grillmästaren', [
    'De ville ha en liten burgare. Det fick de. Jag använde bara ett helt mackpaket som bröd.',
    'En gubbe sa åt mig att låta köttet vila. Jag satte mig direkt, utifall att han menade mig.',
    'Grillade utan termometer. Jag går på känsla. Särskilt känslan av panik när alla frågar om det är klart.',
  ]],
  ['21-son-formel', 'Formelsoffan', [
    'Depåstopp på 2,8 sekunder. Ny pizzaslice, rena kalsonger och tillbaka i soffan.',
    'Jag körde fortast i sista sektorn. Då hade jag kommit på att jag glömt sätta på kaffet.',
    'Jag skyllde på däcken. Tofflorna hade egentligen bästa möjliga grepp i chipsmulor.',
  ]],
];

function meltOfDay(day = todayInSweden()) {
  const offset = dateNumber(day) - dateNumber(meltStart);
  const position = ((offset % meltScenes.length) + meltScenes.length) % meltScenes.length;
  const [asset, title, jokes] = meltScenes[position];
  const round = Math.floor(offset / meltScenes.length);
  const joke = round < 0 ? 'Mustaschen värmer upp. Resten av kroppen väntar på kaffe.' : jokes[round % jokes.length];
  return { day, title, joke, image: brandAsset('melt/' + asset + '.webp') };
}

function refreshMelt() {
  const mark = document.querySelector('[data-melt-day]');
  if (!mark || mark.dataset.meltDay === todayInSweden()) return;
  const melt = meltOfDay();
  for (const image of document.querySelectorAll('[data-melt-day]')) {
    image.dataset.meltDay = melt.day;
    image.src = melt.image;
  }
}

function showMelt() {
  const melt = meltOfDay();
  showDialog('Melt Reynolds', '<figure class="melt-picture"><img src="' + esc(melt.image) +
    '" alt="' + esc(melt.title) + '"><figcaption>' + esc(melt.joke) + '</figcaption></figure>');
}

const meltWeightLines = {
  improving: [
    'Kurvan ner, självförtroendet upp. Snart är du lika odräglig som jag, din snygge jävel.',
    'Fortsätter du så här får Arnold börja säga att han är på din nivå.',
    'Du sa att du skulle fixa det. Jag trodde du snackade skit. Snyggt jobbat, din jävel.',
    'Vågen gav dig ett bra besked. Jag var tvungen att sätta mig. Avundsjuka tar på krafterna.',
    'Snygg trend. Du får gärna flexa, som den Hulk du är. Sänk bara armen när du går genom dörren.',
    'Fan vad du levererar. Jag hade tagit åt mig äran om inte kurvan varit så jävla tydlig.',
    'Du får det här att se enkelt ut. Lite dålig stil mot oss som gör ett helt nummer av att ta på oss träningsskorna.',
    'Vågen backar och du är lika kaxig som vanligt. Äntligen lite ordning här, din snygge jävel.',
    'Jag tänkte ge dig en fistbump. Sen kom jag på att min näve är gjord av smör. Du får en muntlig.',
    'Du har hittat flytet. Jag hittade också nåt i dag. Det var fjärrkontrollen. Vi har alla våra segrar.',
    'Den där kurvan ser ut att ha fått körkort i nedförsbacke. Snyggt rattat, din jävel.',
    'Nu börjar det likna nåt. Filmrättigheterna är mina. Du får spela dig själv om du kan hålla dig för skratt.',
    'Bordet bredvid frågade om jag känner dig. Jag sa att jag är din coach. Låt mig få ha den här.',
    'Snyggt. Ska vi kalla det Arnold-nivå eller väntar vi tills du börjar prata med österrikisk brytning?',
    'Så där ja. Fortsätt i din egen takt, din snygge jävel. Jag behöver hinna vänja mig vid att du har rätt.',
  ],
  steady: [
    'Kurvan har stått still så länge att den snart får boendeparkering. Kom igen nu, din parkerade jävel.',
    'Du och vågen kör armbrytning. Ingen har vunnit, men båda ser jävligt envisa ut.',
    'Hulken hade slitit av sig tröjan vid det här laget. Du får gärna börja med att slita dig från soffan.',
    'Kurvan står still. Den kör jägarvila. Respekt ändå.',
    'Vågen sa samma sak igen. Jag kollade om den fått hicka. Den bad mig sköta mitt.',
    'Kurvan har fastnat i en rondell. Blinka när du hittar avfarten, din envisa jävel.',
    'Det här är så jämnt att kommentatorn har börjat läsa upp parkeringsreglerna.',
    'Vågen bad om en timeout. Jag gav den två minuter och en utskällning. Den stod kvar på sitt.',
    'Välkommen till platån. Utsikten är fin. Hoppas du tog med kaffe, din trogne jävel.',
    'Kurvan kör planka. Jag hade också gjort det om nån hade lovat att hjälpa mig upp.',
    'Vågen kör repris. Nästa avsnitt får gärna ha lite mer handling, din envisa jävel.',
    'Ingen dramatik här. Jag hade köpt popcorn i onödan om jag inte redan hade ätit upp dem.',
    'Kurvan har lagt i friläge. Ingen panik. Jag har försökt knuffa den och det gick sådär.',
    'De sa att tålamod är en dygd. Jag frågade om det fanns en expressversion. Det gjorde det tydligen inte.',
    'Stillastående. Till och med min gamla Volvo brukar rulla när man glömmer handbromsen.',
  ],
  slipping: [
    'Jaha, kurvan tog en avstickare. Du missar väl aldrig en chans att ta den natursköna vägen, din vilsna jävel.',
    'Det där var en jävligt kreativ tolkning av ”åt rätt håll”. På’t igen.',
    'Jag skrev ett peptalk. Det började med ”vad fan”. Sen kom jag på att det är du som ska få läsa det. Resten blev förvånansvärt kärleksfullt.',
    'Kurvan gick åt fel håll. Jag har vänt kartan två gånger. Det hjälpte fan inte.',
    'Jaha. Vem fan gav vågen kartan? Lämna tillbaka den och kör vidare.',
    'Till och med Hulken har dåliga dagar. När han har det får folk byta möbler. Du behöver bara ta nästa invägning som vanligt.',
    'Kurvan tog en u-sväng. Snyggt utförd, helt fel avfart, din vilsna jävel.',
    'Det där gick sådär. Jag höll ett krismöte med vågen. Den hävdar att jag är jävig eftersom jag är smör.',
    'Vi har stött på en uppförsbacke. Jävligt onödigt i en viktkurva, men här är vi.',
    'Du får en gliring och en fistbump. I den ordningen, din envisa jävel.',
    'Jag hade tänkt vråla ”kom igen”. Frugan sover. Tänk dig en kaxig smörklick som viskar det väldigt argt.',
    'Kurvan har lite väl höga tankar om sig själv. Låt den få sin stund. Vi ses vid nästa invägning.',
    'Jag försökte skylla på motvind. Vågen står tydligen inomhus. Jag jobbar på en bättre bortförklaring.',
    'Det är en svacka, din jävel. Jag vet att linjen går uppåt. Vi hade budget för ett skämt och det här var det.',
    'Jävla skitkurva. Så. Nu har vi sagt det. På det igen, din snygge jävel.',
  ],
  goal: [
    'Du fixade det, din snygge jävel. Ta en skärmdump. Jag tänker förneka att jag var så här trevlig.',
    'Målet är nått. Spänn dig lite, som den Hulk du är. Ja, även om du står ensam i badrummet.',
    'Jag hade förberett ett tal. Det blev två ord. Jävligt snyggt.',
    'Det är nu Arnold ska säga ”I’ll be back”. Han måste hem och träna ikapp.',
    'Målvikt. Jag böjer mig i respekt. Hör du ett knak är det inte golvet.',
    'Du gick i mål. Jag försökte göra en segerdans. Lyckades nästan göra smörsås.',
    'Målet är nått, din snygge jävel. Försök se överraskad ut när någon säger att du är grym.',
    'Jag brukar ta åt mig äran. Den här gången hade det varit rent pinsamt. Det här gjorde du.',
    'Där satt den. Jag tog fram tutan. Den lät som en trött cykelpump. Du förtjänade bättre.',
    'Ta in det en sekund. Du gjorde det du sa att du skulle göra. Stort, din jävla legend.',
  ],
};

function meltWeightLine(own) {
  const weights = [own.start_kg, ...own.entries.filter(entry => entry.weight !== null).map(entry => entry.weight)];
  if (weights.length === 1) return 'Första siffran är inne. Nu har kurvan något att börja med, din snygge jävel.';
  let lines = meltWeightLines.goal;
  if (weights.at(-1) > own.target_kg) {
    const recent = weights.slice(-4).map(kg => Math.round(kg * 10));
    // Work in tenths of a kilo so the flat range includes exactly ±0.2 kg.
    const change = recent.length === 4 ? (recent[2] + recent[3] - recent[0] - recent[1]) / 2 :
      recent.at(-1) - recent[0];
    lines = change < -2 ? meltWeightLines.improving : change > 2 ? meltWeightLines.slipping : meltWeightLines.steady;
  }
  return lines[(weights.length - 2) % lines.length];
}

function meltWeightCard(own) {
  const melt = meltOfDay();
  return '<section class="card melt-reaction" aria-labelledby="melt-reaction-title">' +
    '<h2 id="melt-reaction-title">Melt Reynolds</h2><div class="melt-reaction-body">' +
    '<img src="' + esc(melt.image) + '" data-melt-day="' + esc(melt.day) + '" alt="">' +
    '<p class="melt-reaction-quote">' + esc(meltWeightLine(own)) + '</p></div></section>';
}

const meltPhotoLines = {
  early: [
    ({ count }) => (count === 1 ? 'Första bilden är sparad.' : 'Bilden är sparad.') +
      ' Nästa gång får du gärna använda samma plats. Jag tänker inte åka runt och leta efter din jävla vägg.',
    () => 'Där har vi omslaget. Försök se lika oberörd ut när dokumentärteamet kommer, din snygge jävel.',
    () => 'Jag har bokat en fotograf. Han heter Självutlösaren och jobbar gratis, vilket passar min budget jävligt bra.',
    () => 'Min första tagning slutade med att mobilen föll i tvättkorgen. Det blev en dokumentär om strumpor.',
    () => 'Bilden är sparad. Jag tänkte ropa ”action”, men grannen har redan klagat på att smöret pratar.',
    () => 'Så där ja. Den svåra biten var att börja. Den näst svåraste var att luta mobilen mot en deodorant utan att den åkte i golvet.',
  ],
  angles: [
    ({ angles, angle }) => (angles.has('front') && angles.has('side') && angles.size === 2
      ? 'Framifrån och från sidan.' : angle + ' också.') + ' Polisen brukar nöja sig där.',
    ({ angles, angle }) => (['front', 'side', 'back'].every(value => angles.has(value))
      ? 'Framifrån, från sidan och bakifrån.' : angle + ' också.') + ' Jag har varit på dejter där folk visat mindre intresse.',
    ({ angle }) => angle + '. Skönt med en kamera som kan byta vinkel. Min svåger har haft samma syn på allt sedan 1998.',
    () => 'Ytterligare en vinkel. Jag försökte göra samma sak men är smör. Mina bästa sidor är saltad och osaltad.',
    () => 'Ny vinkel inlagd. Jag tänkte kalla det konst och ta inträde. Sen kom jag ihåg att jag är en jävla smörklick.',
    () => 'Ännu en vinkel. FBI hade satt upp dem på en vägg med rött snöre. Här räcker det att välja datum, din snygge jävel.',
  ],
  progress: [
    ({ count }) => (count === 3 ? 'Tredje bilden redan.' : count + ' bilder redan.') +
      ' Jag har ett gymkort som sett mig färre gånger än så.',
    ({ count }) => (count === 6 ? 'Sex bilder!' : count + ' bilder!') +
      ' Jag hade tagit en kaffepaus vid tre och glömt vad jag höll på med. Snyggt jobbat, din jävel.',
    ({ dates }) => 'Du har bilder från ' + dates + ' olika dagar. Min telefon har mest samma foto på var jag ställde bilen.',
    () => 'En till i arkivet. Jag kallar det disciplin. Min telefon kallar mig och frågar om jag någonsin tänker radera en skärmdump.',
    () => 'Du fortsätter dyka upp, din snygge jävel. Det tog mig fyra säsonger av samma serie att ens hitta knappen ”hoppa över introt”.',
    () => 'Bildresan växer. Jag erbjöd mig att göra trailern. Tydligen får man inte kräva traktamente för att dra i ett reglage.',
  ],
  comparison: [
    ({ time }) => (time ? time[0].toUpperCase() + time.slice(1) + ' mellan bilderna.' : 'Två bilder från samma dag.') +
      ' Dra i reglaget. Det är den enda träningen jag personligen kan garantera att jag hade slutfört.',
    ({ firstAndLast }) => (firstAndLast ? 'Första och sista bilden bredvid varandra.' : 'Två bilder valda för jämförelse.') +
      ' Nu fattas bara en mörk röst som säger ”tidigare i Gubbtrim”.',
    () => 'Två bilder, ett reglage. Jag hade gjort en PowerPoint av det, men jag blev portad efter att ha animerat en korv.',
    () => 'Så här ser en före-och-efter ut. Min egen hade varit en kylskåpsdörr. Före och efter jag tog sista ölen.',
    () => 'Tryck på sida vid sida om du vill. Det var också min taktik när jag försökte smita förbi någon i gymmets smalaste gång.',
    ({ sameAngle }) => (sameAngle ? 'Samma vinkel på båda bilderna.' : 'Två olika vinklar.') +
      ' Jag använde en ölburk som stativ en gång. Den fungerade tills fotografen blev törstig.',
  ],
};

function meltPhotoLine(photos, photo, comparisonPhoto, time = '') {
  const index = photos.findIndex(item => item.id === photo.id);
  const earlier = photos.slice(0, index);
  const angles = new Set(earlier.map(item => item.angle));
  const newAngle = angles.size > 0 && !angles.has(photo.angle);
  angles.add(photo.angle);
  const dates = new Set([...earlier, photo].map(item => item.date)).size;
  const lines = comparisonPhoto ? meltPhotoLines.comparison : newAngle ? meltPhotoLines.angles :
    dates < 3 ? meltPhotoLines.early : meltPhotoLines.progress;
  const ids = comparisonPhoto ? [photo.id, comparisonPhoto.id].sort().join('/') : photo.id;
  let hash = 0;
  for (const char of ids) hash = (Math.imul(31, hash) + char.charCodeAt(0)) >>> 0;
  hash = (hash ^ (hash >>> 16)) >>> 0;
  return lines[hash % lines.length]({
    count: index + 1, dates, angles, angle: photoAngles[photo.angle], time,
    sameAngle: photo.angle === comparisonPhoto?.angle,
    firstAndLast: comparisonPhoto && [photo, comparisonPhoto].includes(photos[0]) &&
      [photo, comparisonPhoto].includes(photos.at(-1)),
  });
}

function meltPhotoReaction(line) {
  const melt = meltOfDay();
  return '<figure class="melt-reaction-body melt-photo-reaction"><img src="' + esc(melt.image) +
    '" data-melt-day="' + esc(melt.day) + '" alt=""><figcaption class="melt-reaction-quote">' +
    '<strong>Melt Reynolds</strong>' + esc(line) + '</figcaption></figure>';
}

const meltGroupLines = [
  [0, 'Glaset är tomt och snacket är på topp. Helt enligt schema, gubbar.'],
  [4, 'Det rör på sig. Försiktigt nu så att ingen råkar anstränga sig.'],
  [8, 'Vi har fått upp farten. En snigel med bråttom hade blivit nervös.'],
  [10, 'Vi har börjat, gubbar. Jag höll nästan på att tro att gruppchatten var själva träningsformen.'],
  [14, 'Så där ja. Nu har vi mer i glaset än jag hade i tanken efter benpasset.'],
  [18, 'Kurvan går ner. Dags att stryka det från listan över saker ni bara snackar om.'],
  [22, 'Glaset fylls. Jag hade tagit åt mig äran om jag kunde visa en enda jävla invägning.'],
  [25, 'En fjärdedel avklarad. Imponerande för ett gäng som brukar behöva paus mitt i uppvärmningen.'],
  [28, 'Det här börjar likna ett lagarbete. Till och med soffan har slutat räkna med er.'],
  [32, 'Det finns mer driv här än vid julbuffén. Och då har jag sett er med en tom tallrik.'],
  [36, 'Jag skojade om er disciplin. Nu får jag tydligen hitta ett nytt skämt.'],
  [40, 'Nu börjar det se ut som ett projekt med budget. Vilken jävla överraskning.'],
  [44, 'Jag tog fram soffkudden som stöd. Mest för att kunna titta utan att bli yr av tempot.'],
  [48, 'Snart halvvägs. Jag värmde upp för att skåla och drog nästan ryggen.'],
  [50, 'Halvfullt glas. Fullt godkänt. Fan vad ni är snygga när ni samarbetar.'],
  [54, 'Över halva. Nu räcker det att göra samma sak igen. Lätt för mig att säga. Jag sitter ner.'],
  [58, 'Jag tänkte dra ett pappaskämt. Ni verkar ha fullt upp med att dra ner gruppsnittet.'],
  [62, 'Det där är bättre grupptaktik än när alla ska dela på en charkbricka.'],
  [66, 'Det börjar bli svårt att vara dryg. Jag har ringt runt och kollat om någon kan täcka mitt pass.'],
  [70, 'Jag hörde ett knak. Det var min sista ursäkt som gick av.'],
  [75, 'Tre fjärdedelar. För första gången i en gruppchatt har folk gjort mer än de lovat.'],
  [80, 'Det börjar se farligt välplanerat ut. Vem av er har smugit in en vuxen?'],
  [85, 'Nu ser jag mållinjen. Jag vinkade. Den sa åt mig att passa glaset.'],
  [92, 'Sista biten. Skruva åt skärpet och låt mig behålla det lilla som är kvar av min attityd.'],
  [100, 'Skål, gubbar. Den här rundan tog vi tillsammans. Snyggt jobbat, era jävlar.'],
];

const meltPouredGroups = new Set();
let meltPourObserver = null;

function stopMeltGroupPourObservation() {
  meltPourObserver?.disconnect();
  meltPourObserver = null;
}

function scheduleMeltGroupPour(glass, challengeId) {
  if (!challengeId || meltPouredGroups.has(challengeId) || meltPourObserver) return;
  const pour = () => {
    meltPouredGroups.add(challengeId);
    glass.classList.remove('melt-glass-pending');
    glass.classList.add('melt-glass-pouring');
  };
  if (!('IntersectionObserver' in window)) {
    pour();
    return;
  }
  glass.classList.add('melt-glass-pending');
  meltPourObserver = new IntersectionObserver(entries => {
    if (!glass.isConnected || !entries.some(entry => entry.intersectionRatio >= 0.3)) return;
    stopMeltGroupPourObservation();
    pour();
  }, { threshold: 0.3 });
  meltPourObserver.observe(glass);
}

function meltGroupCard() {
  const avatar = brandAsset('melt/06-lor-ol.webp');
  const scale = ['100 %', '75 %', '50 %', '25 %', '0 %'].map(mark => '<span>' + mark + '</span>').join('');
  return '<section id="melt-group-card" class="card melt-group-card" aria-labelledby="melt-group-title">' +
    '<div class="melt-glass-view" role="progressbar" aria-label="Andel av gruppmålet uppnådd" aria-valuemin="0" aria-valuemax="100">' +
    '<div class="melt-glass-measure" aria-hidden="true"><div class="melt-glass-vessel">' +
    '<div class="melt-glass-inner"><div class="melt-glass-beer"><span class="melt-glass-foam"></span>' +
    '<i></i><i></i><i></i><i></i><i></i><i></i></div></div><i class="melt-glass-rim"></i>' +
    '<span class="melt-glass-stream"></span><span class="melt-glass-spill"></span><span class="melt-glass-spill"></span></div>' +
    '<div class="melt-glass-scale">' + scale + '</div></div></div>' +
    '<div class="melt-group-content"><h2 id="melt-group-title">Melts ölglas</h2>' +
    '<p class="melt-group-percent" data-melt-group-percent></p><p data-melt-group-total class="muted"></p>' +
    '<p class="melt-group-bonus" data-melt-group-bonus hidden></p></div>' +
    '<figure class="melt-reaction-body melt-photo-reaction"><img src="' + esc(avatar) + '" alt="">' +
    '<figcaption class="melt-reaction-quote" data-melt-group-line></figcaption></figure></section>';
}

function updateMeltGroupCard(snapshot) {
  const card = document.querySelector('#melt-group-card');
  if (!card) return;
  const glass = card.querySelector('.melt-glass-view');
  const percentLabel = card.querySelector('[data-melt-group-percent]');
  const totalLabel = card.querySelector('[data-melt-group-total]');
  const bonusLabel = card.querySelector('[data-melt-group-bonus]');
  const quote = card.querySelector('[data-melt-group-line]');
  const goal = snapshot?.goal;
  if (!Number.isFinite(goal) || goal <= 0 || !Number.isFinite(snapshot.lost)) {
    stopMeltGroupPourObservation();
    glass.classList.remove('melt-glass-pending');
    glass.style.setProperty('--beer-level', '0%');
    glass.dataset.complete = 'false';
    glass.dataset.overflow = 'false';
    glass.removeAttribute('aria-valuenow');
    glass.setAttribute('aria-valuetext', 'Inväntar gruppens startvikter');
    percentLabel.textContent = '';
    totalLabel.textContent = 'Glaset visar gruppens framsteg när minst tre har sparat sin startvikt.';
    bonusLabel.hidden = true;
    quote.textContent = meltGroupLines[0][1];
    return;
  }

  const lost = Math.max(0, snapshot.lost);
  const bonus = Math.max(0, lost - goal);
  const level = Math.min(100, 100 * lost / goal);
  const percent = Math.floor(level);
  const line = meltGroupLines.findLast(([threshold]) => threshold <= percent)[1];
  glass.style.setProperty('--beer-level', level + '%');
  glass.dataset.complete = String(percent === 100);
  glass.dataset.overflow = String(bonus > 0);
  glass.setAttribute('aria-valuenow', String(percent));
  glass.setAttribute('aria-valuetext', number(percent) + ' procent av gruppmålet');
  percentLabel.textContent = number(percent) + ' % av målet';
  totalLabel.textContent = number(lost) + ' av ' + number(goal) + ' kg ner tillsammans';
  bonusLabel.hidden = !bonus;
  bonusLabel.textContent = bonus ? number(bonus) + ' kg mer än målet' : '';
  quote.textContent = line;
  if (level > 0) scheduleMeltGroupPour(glass, group?.challenge.id);
  else {
    stopMeltGroupPourObservation();
    glass.classList.remove('melt-glass-pending');
  }
}
