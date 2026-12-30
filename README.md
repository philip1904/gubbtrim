# Gubbtrim

Gubbtrim är en installerbar webbapp för en gemensam viktutmaning. Varje deltagare sätter ett eget viktmål, loggar när det passar och kan följa kompisarnas resor i kg och procent. Appen omfattar även chatt, bildinlägg, kommentarer och fistbumps.

## Öppna demot

Öppna `Gubbtrim_demo.html` i webbläsaren för att prova med exempelgruppen. Loggning och chatt i demot sparas i den webbläsaren. Via **Utmaningar och inställningar** går det att skapa en egen demoutmaning.

Om du har källkoden kan du bygga en separat lokal demo med `node scripts/make-demo.mjs`. Den använder exempeldata och går att öppna direkt i webbläsaren.

## Publicera den gemensamma appen

1. Projektet **Gubbtrim** i Supabase har databasen och den privata bildlagringen installerade. Vid installation på ett annat Supabase-projekt kör du `supabase/setup.sql` en gång i **SQL Editor**.
2. Aktivera **Anonymous Sign-Ins** under **Authentication** i Supabase-projektet. Det gör att deltagarna kan gå med med namn och återställningskod. Gruppens lösenord är separat från personens återställningskod.
3. Lägg källkoden i ett eget GitHub-repo på grenen `main`. `public/config.js` pekar redan på Gubbtrims Supabase-projekt och använder projektets publika klientnyckel. Om du byter projekt kan du sätta `GUBBTRIM_SUPABASE_URL` och `GUBBTRIM_SUPABASE_PUBLISHABLE_KEY` under **Settings → Secrets and variables → Actions → Variables**. Den inloggade identiteten och medlemskapet styr åtkomsten.
4. Välj **GitHub Actions** som publiceringskälla under **Settings → Pages**. Kör sedan **Publicera Gubbtrim** från **Actions**. Publiceringsjobbet visar applänken när det är klart.
5. Prova länken i två separata webbläsarprofiler. Skapa en grupp i den första, gå med via inbjudan i den andra, logga en invägning, öppna chatten och kontrollera att ett foto går att öppna från båda profilerna.

### Chattnotiser

Publicera `supabase/functions/gubbtrim-chat-push` som Supabase Edge Function och kör `supabase/chat_push.sql` efter grundinstallationen. Funktionen autentiserar anrop med engångsbiljetter från databasen. Lägg dess HTTPS-adress i Vault med namnet `gubbtrim_chat_push_url` och kör `select gubbtrim.kick_chat_push();` för att starta den första körningen.

Deltagare slår på chattnotiser och bonusinbjudningar under **Utmaningar och inställningar** för den öppna gruppen och den aktuella enheten.

Januaribonusen för Gubbtrim 2027 installeras med `supabase/pushup_bonus.sql` efter chattnotiserna och efter att Gubbtrim 2027 har skapats. Den befintliga notiskörningen köar bonusinbjudan från klockan 10.00 svensk tid på startdagen.

## Så räknas grafen

- Startvikt och målvikt låses vid anmälan. Invägningar kan fyllas i och rättas fram till slutdagen, med en post per mätdag. Datum och dagliga fistbumps följer svensk tid.
- En utmaning med gemensam start använder vikten från sin startdag. Redan anmälda bekräftar startvikten från startdagen. Nya deltagare kan gå med från startdagen och använda den dagens vikt vid en senare registrering. Tidigare mätningar ingår inte i den utmaningens grafer eller avstämningar.
- Gruppen ser varje medlems låsta startvikt, målvikt, senaste vikt och förändring. Viktgrafen växlar mellan kg och andelen av det egna målet som är kvar. Fett och muskelmassa visas i gruppen som förändring från första registreringen. De exakta värdena för fett och muskler visas under Min sida.
- Gruppkurvan får en punkt per dag från det att minst tre medlemmar har registrerat sin startvikt. Varje punkt använder den senaste vikt som varje medlem hade loggat vid den tidpunkten. Startvikten används tills en uppföljningsvikt finns. Kvarvarande kilo summeras upp till varje persons mål. Gruppens samlade förändring och kvarvarande kilo avrundas till hela kilo och procenten bygger på de avrundade gruppvärdena.
- Appen använder den senaste registrerade vikten till och med slutdatum i deltagarens slutkort. Gruppens sista punkt gäller slutdagen. Chatt och fistbumps fortsätter fungera efter slutdatumet.

## Dagens challenge

Träningspass är tillgängliga måndag, onsdag och fredag i grupper som har funktionen aktiverad. Första gången någon tackar ja på en passdag lottar servern en övning från varje kategori och lägger till två minuters planka. Övningar som dragits mer sällan får större chans i nästa lottning. Deltagarnas checklistor är personliga och sparas löpande. Alla fem avklarade moment ger en guldstjärna på Min sida.
