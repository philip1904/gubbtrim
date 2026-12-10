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
