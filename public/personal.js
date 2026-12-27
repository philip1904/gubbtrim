const measurementLabels = { chest: 'Bröstkorg', waist: 'Midja', hip: 'Höft/rumpa' };
const photoAngles = { front: 'Framifrån', side: 'Från sidan', back: 'Bakifrån', other: 'Annan vinkel' };
const measureTips = '<details class="weigh-tip"><summary>Så mäter du</summary>' +
  '<p>Använd ett mjukt måttband. Stå avslappnat och håll bandet vågrätt och nära kroppen utan att dra åt. ' +
  'Mät gärna ungefär vid samma tid och med liknande kläder varje gång.</p><ul>' +
  '<li><strong>Bröstkorg</strong> · Mät under armarna runt den bredaste delen av bröstet. Sänk armarna när måttbandet ligger på plats.</li>' +
  '<li><strong>Midja</strong> · Mät mitt emellan nedersta revbenet och höftbenets övre kant, efter en vanlig utandning.</li>' +
  '<li><strong>Höft/rumpa</strong> · Stå med fötterna ihop och mät runt den bredaste delen över rumpan.</li></ul></details>';
const photoTips = '<details class="weigh-tip"><summary>Så tar du jämförbara bilder</summary>' +
  '<p>Ställ mobilen stadigt och använd självutlösaren. Stå avslappnat och ta gärna en bild framifrån och en från sidan. ' +
  'Använd ungefär samma ljus, kläder, kamerahöjd och avstånd nästa gång.</p></details>';
const installSteps = '<p><strong>iPhone</strong> · Öppna applänken i Safari. Tryck på Dela och välj Lägg till på hemskärmen.</p>' +
  '<p><strong>Android</strong> · Öppna applänken i Chrome. Öppna menyn och välj Installera app eller Lägg till på startskärmen.</p>';

let guideNext = null;
let personalState = null;
let personalLoad = null;
let personalError = false;
let bodyMetric = 'chest';
let privatePhotoKey = null;
let profilePhotoKeyLoad = null;
let privatePhotoUrl = null;
let privatePhotoDraft = null;
let lastSavedPhoto = null;

function showWelcomeGuide({ required = false, firstWeighin = false, schedule = group?.challenge,
  recoveryCode = null, next = null } = {}) {
  const title = schedule?.title ?? 'Gubbtrim';
  const endDate = schedule?.ends_on;
  const startWeighin = schedule?.start_on ?? (schedule?.require_start_weighin ? schedule.started_on : null);
  const startDate = schedule?.started_on ?? startWeighin;
  const dates = startDate && endDate ? ' från <strong>' + esc(formatDay(startDate, true)) +
    '</strong> till och med <strong>' + esc(formatDay(endDate, true)) + '</strong>' :
    endDate ? ' fram till <strong>' + esc(formatDay(endDate, true)) + '</strong>' : '';
  const showing = '<div class="guide-copy"><p>Vi kör en viktutmaning tillsammans' + dates +
    '. Du sätter ditt eget mål, följer hur det går och kan heja på kompisarna längs vägen.</p>' +
    '<p><strong>I gruppen delar vi viktresan. På Min sida kan du också följa dina mått, din fettprocent och din muskelmassa ' +
    'eller spara egna bilder. Allt det är frivilligt och syns bara för dig.</strong></p>' +
    '<h3>Så börjar du</h3>' +
    (startWeighin && startWeighin > (schedule.today ?? home.today) ?
      '<p>Ni kan börja peppa varandra i chatten redan före start. Startinvägningen öppnar <strong>' +
      esc(formatStartDay(startWeighin)) + '</strong>. Det är den dagens vikt som gäller.</p>' :
      startWeighin ? '<p>Startvikten är den vikt du hade <strong>' + esc(formatStartDay(startWeighin)) +
      '</strong>. Om du väger dig på startdagen kan du lägga in den vikten i efterhand.</p>' : '') +
    '<p>Du anger en startvikt och en målvikt. De låses när du har bekräftat dem. Sedan loggar du vikten när det passar dig, ' +
    'till exempel varje dag, en gång i veckan eller varannan vecka.</p>' +
    '<p>Är du med i flera utmaningar kan du spara en invägning i flera grupper på en gång. ' +
    'Du väljer vilka grupper som får vikten.</p>' +
    '<h3>Det här kan kompisarna se</h3><p>Gruppen kan se din <strong>startvikt, målvikt, dina loggade vikter, ' +
    'hur vikten har förändrats och hur långt du har kvar till målet i kg och procent</strong>. ' +
    'Tryck på en kompis för att se viktkurvan eller spela upp allas viktresor samtidigt. ' +
    'Gruppkurvan och Melts ölglas visar hur långt vi har kommit mot det gemensamma målet. ' +
    'Gruppkurvan får en punkt per dag och räknar varje persons senaste vikt.</p>' +
    '<p>Du kan också logga egen träning. Passen syns för gruppen under <strong>Senaste träningen</strong>, där kompisarna kan ge fistbumps. ' +
    'Du kan lägga till minuter för Gym och CrossFit, meter och tid för Rodd och Ski samt cal och tid för Mikkos. ' +
    'På Min sida kan du visa dina träningsdagar i viktkurvan.</p>' +
    '<p>I chatten kan du skriva, redigera dina egna meddelanden och dela bilder. Håll inne 👊 för att välja fler reaktioner. ' +
    '<strong>Bilder du delar i chatten kan hela gruppen se.</strong></p>' +
    '<h3>Det här är bara ditt</h3><p>På <strong>Min sida</strong> väljer du själv om du vill logga fettprocent, muskelmassa ' +
    'eller mått runt bröstkorg, midja och höft/rumpa. Du kan lägga in ett mått i taget, även en dag då du inte väger dig. ' +
    'Det går lika bra att låta allt vara tomt.</p>' +
    '<p>När du loggar flera gånger får varje mått, fettprocenten och muskelmassan sin egen kurva, precis som vikten. ' +
    'Bara du ser de kurvorna. På Min sida kan du spara privata bilder, jämföra två datum och spela upp din bildresa. ' +
    'När du tar en ny bild kan du använda förra bilden som kameramall. Melt har också en replik när du sparar eller jämför bilder.</p>' +
    '<h3>Vill du köra dagens challenge?</h3><p>När träningspassen är aktiverade i gruppen dyker frågan upp på ' +
    '<strong>måndagar, onsdagar och fredagar</strong>. Svarar du ja får du se dagens övningar med instruktioner och videolänkar. ' +
    'Bocka av övningarna när du är klar. När hela passet är gjort får du en <strong>guldstjärna</strong>.</p>' +
    '<p>I gruppen ser alla vilka som deltar, vilka som är klara och hur många stjärnor var och en har samlat. ' +
    'Du väljer själv från gång till gång.</p>' +
    '<h3>Dagens Melt Reynolds</h3><p>Tryck på loggan för att se dagens bild och vad Melt har att säga.</p>' +
    '<h3>Installera Gubbtrim på hemskärmen</h3><p><strong>Vi rekommenderar att du installerar Gubbtrim som app.</strong> ' +
    'Då öppnar du Gubbtrim direkt från hemskärmen och får bäst upplevelse av funktionerna i appläget.</p>' +
    '<details class="weigh-tip"><summary>Så installerar du på iPhone och Android</summary>' + installSteps + '</details>' +
    (recoveryCode ? '<h3>Spara din återställningskod</h3><p>Du behöver koden om du byter telefon eller loggar ut.</p>' +
      '<code class="code-block" id="recovery-code">' + esc(recoveryCode.match(/.{1,4}/g).join('-')) + '</code>' +
      action('copy-recovery', 'Kopiera koden', 'quiet') : '') + '</div>';
  guideNext = next;
  showDialog('Så funkar ' + title, required
    ? formMarkup('guide_seen', showing, firstWeighin ? 'Fortsätt till invägning' : 'Fortsätt till Gubbtrim')
    : showing + '<div class="form-actions">' + action('close', 'Klart', 'primary') + '</div>');
  if (required) dialog.dataset.requiredGuide = 'true';
}

function clearPrivatePhotoPreview() {
  closePhotoActivity();
  if (privatePhotoUrl) URL.revokeObjectURL(privatePhotoUrl);
  privatePhotoUrl = null;
}

function resetPersonal() {
  personalState = null;
  personalLoad = null;
  personalError = false;
  bodyMetric = 'chest';
  privatePhotoKey = null;
  profilePhotoKeyLoad = null;
  privatePhotoDraft = null;
  lastSavedPhoto = null;
  clearPrivatePhotoPreview();
}

async function refreshPersonal() {
  const profile = home.profile?.id;
  if (!profile || personalLoad) return personalLoad;
  const pending = api.personal('read');
  personalLoad = pending;
  try {
    const result = await pending;
    if (home.profile?.id === profile && personalLoad === pending) {
      personalState = result;
      personalError = false;
      if (photoAccess() === 'profile') await openProfilePhotoKey().catch(() => {});
    }
  } catch {
    if (home.profile?.id === profile && personalLoad === pending) personalError = true;
  } finally {
    if (personalLoad === pending) {
      personalLoad = null;
      renderPersonal();
    }
  }
}

function renderPersonal() {
  const slot = document.querySelector('#personal-section');
  if (!slot) return;
  if (!personalState) {
    slot.innerHTML = '<section class="card"><h2>Privata mått och bilder</h2>' + (personalError
      ? '<p class="muted">Dina privata uppgifter kunde inte hämtas.</p>' + action('reload-personal', 'Försök igen', 'quiet')
      : '<p class="muted">Hämtar dina privata uppgifter …</p>') + '</section>';
    return;
  }
  const paths = Object.entries(measurementLabels).map(([key, label]) => {
    const points = personalState.measurements.filter(row => row[key] !== null)
      .map(row => ({ date: row.date, value: row[key] }));
    return { key, label, points };
  });
  const selected = paths.find(path => path.key === bodyMetric);
  const latest = selected.points.at(-1);
  const legacyLock = photoAccess() === 'legacy';
  const photoTools = personalState.photos.length > 1 ? '<div class="form-actions private-photo-tools">' +
    action('compare-private-photos', 'Jämför bilder', 'quiet', 'photo') +
    action('play-private-photos', 'Bildresan', 'quiet', 'play') + '</div>' : '';
  const photoButtons = personalState.photos.slice(0, 4).map(photo => privatePhotoButton(photo)).join('');
  const photoArchive = personalState.photos.length > 4 ? '<div class="form-actions private-photo-archive-link">' +
    action('open-photo-archive', 'Visa alla bilder (' + number(personalState.photos.length) + ')', 'quiet') + '</div>' : '';
  const savedPhoto = privatePhotoKey && personalState.photos.find(photo => photo.id === lastSavedPhoto);
  slot.innerHTML = '<section class="card"><div class="section-head"><div><h2>Mina mått</h2>' +
    '<p class="muted">Frivilligt · Bara du</p></div><div class="form-actions">' +
    action('measure', 'Lägg in mått', 'quiet', 'log') +
    (personalState.measurements.length ? action('edit-measurement', 'Ändra mått', 'quiet') : '') + '</div></div>' +
    '<div class="tabs measure-tabs" role="tablist" aria-label="Kroppsmått">' + paths.map(path =>
      '<button type="button" role="tab" data-body-metric="' + path.key + '" aria-selected="' +
      (path.key === bodyMetric) + '">' + esc(path.label) + '</button>').join('') + '</div>' +
    (latest ? '<p class="measure-latest"><strong>' + esc(number(latest.value, 1)) + ' cm</strong><span class="muted">' +
      esc(formatDay(latest.date, true)) + '</span></p>' : '') +
    '<div class="graph-wrap" id="measure-chart"></div><div class="chart-note" id="measure-detail"></div>' + measureTips + '</section>' +
    '<section class="card"><div class="section-head"><div><h2>Mina bilder</h2><p class="muted">Frivilligt · Bara du</p></div>' +
    (legacyLock ? action('unlock-photos', 'Flytta bilder till profilen', 'quiet', 'photo') :
      action('add-private-photo', 'Lägg in bild', 'quiet', 'photo')) + '</div>' +
    (legacyLock ? '<p class="muted">Använd ditt tidigare bildlösenord en sista gång för att öppna bilderna med din Gubbtrim-profil.</p>' :
      photoButtons && privatePhotoKey ? (savedPhoto ? meltPhotoReaction(meltPhotoLine(albumPhotos(), savedPhoto)) : '') +
        photoTools + '<div class="private-photo-list">' + photoButtons + '</div>' + photoArchive :
      photoButtons ? '<p class="muted">Bildvalvet kunde inte öppnas.</p>' + action('retry-photo-key', 'Försök igen', 'quiet') :
      '<p class="muted">Dina privata bilder följer med din Gubbtrim-profil.</p>') +
    photoTips + '</section>';
  const labelPoint = point => number(point.value, 1) + ' cm';
  graph(document.querySelector('#measure-chart'), {
    base: selected.points[0]?.date, end: latest?.date, label: selected.label + ' över tid',
    series: [{ id: selected.key, color: colors[0], name: selected.label, points: selected.points }],
    empty: 'Lägg in ett mått för att börja din kurva.', pointLabel: labelPoint, yLabel: value => number(value, 1),
    pick: point => {
      const detail = document.querySelector('#measure-detail');
      const button = detail.querySelector('[data-edit-measure]');
      if (button?.dataset.editMeasure === point.date) return;
      detail.innerHTML = '<span>' + esc(labelPoint(point) + ' · ' + formatDay(point.date, true)) + '</span> ' +
        '<button class="btn quiet" type="button" data-edit-measure="' + esc(point.date) + '">Ändra</button>';
    },
  });
}

function showMeasure() {
  const day = todayInSweden();
  showDialog('Lägg in mått', formMarkup('measure',
    '<p class="muted">Bara du ser måtten. Fyll i ett eller flera värden. Mått du lämnar tomma ändras inte.</p>' +
    '<label>Mätdatum<input name="date" type="date" value="' + day + '" max="' + day + '" required></label>' +
    Object.entries(measurementLabels).map(([key, label]) => field(key, label + ' i cm')).join('') + measureTips, 'Spara mått'));
}

function showMeasureEditor(date) {
  const rows = personalState?.measurements.slice().reverse() ?? [];
  if (!rows.length) return;
  const selected = rows.find(row => row.date === date) ?? rows[0];
  showDialog('Ändra kroppsmått', formMarkup('edit_measure',
    '<label>Mätdatum<select name="date">' + rows.map(row =>
      '<option value="' + esc(row.date) + '"' + (row === selected ? ' selected' : '') + '>' +
      esc(formatDay(row.date, true)) + '</option>').join('') + '</select></label>' +
    Object.entries(measurementLabels).map(([key, label]) => field(key, label + ' i cm')).join(''), 'Spara ändringar'));
  const form = dialog.querySelector('form');
  const dates = form.elements.date;
  const fill = () => {
    const row = rows.find(item => item.date === dates.value);
    for (const key of Object.keys(measurementLabels)) {
      const input = form.elements[key];
      input.defaultValue = formattedValue(row[key]);
      input.value = input.defaultValue;
    }
  };
  dates.addEventListener('change', fill);
  fill();
}

const encodeText = value => new TextEncoder().encode(value);
const randomBytes = size => crypto.getRandomValues(new Uint8Array(size));
const fromBase64 = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
function toBase64(bytes) {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 16384) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 16384));
  }
  return btoa(binary);
}

async function photoWrappingKey(passphrase, salt) {
  const source = await crypto.subtle.importKey('raw', encodeText(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, source,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

function photoCipher(iv, context) {
  return { name: 'AES-GCM', iv, additionalData: encodeText('Gubbtrim bilder v1/' + context) };
}

function photoAccess() {
  return personalState?.photo_access ?? (personalState?.photo_key && personalState.photos.length ? 'legacy' : 'none');
}

async function applyProfilePhotoKey(result, owner) {
  const bytes = fromBase64(result.key);
  try {
    const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
    if (home.profile?.id !== owner || !personalState) return null;
    privatePhotoKey = key;
    personalState.photo_access = 'profile';
    personalState.photo_key = null;
    return key;
  } finally {
    bytes.fill(0);
  }
}

async function openProfilePhotoKey() {
  if (privatePhotoKey) return privatePhotoKey;
  if (profilePhotoKeyLoad) return profilePhotoKeyLoad;
  if (!crypto.subtle) throw new Error('Öppna Gubbtrim via den säkra applänken för att använda bilder.');
  const owner = home.profile?.id;
  const pending = api.personal('photo_profile_key').then(result => {
    if (result.mode !== 'profile') throw new Error('Använd ditt tidigare bildlösenord för att flytta bilderna.');
    return applyProfilePhotoKey(result, owner);
  });
  profilePhotoKeyLoad = pending;
  try {
    return await pending;
  } finally {
    if (profilePhotoKeyLoad === pending) profilePhotoKeyLoad = null;
  }
}

async function openProfilePhotoForm() {
  if (await openProfilePhotoKey() && view === 'profile' && !dialog.open) {
    renderPersonal();
    showPrivatePhotoForm();
  }
}

function showPhotoUnlock() {
  showDialog('Flytta bilder till profilen', formMarkup('photo_unlock',
    '<p>Skriv ditt tidigare bildlösenord en sista gång. Efter flytten öppnas bilderna med din Gubbtrim-profil.</p>' +
    '<label>Tidigare bildlösenord<input name="passphrase" type="password" maxlength="256" autocomplete="current-password" required></label>',
    'Flytta bilderna'));
}

async function unlockPhotos(values) {
  if (!crypto.subtle) throw new Error('Öppna Gubbtrim via den säkra applänken för att använda bilder.');
  const passphrase = String(values.get('passphrase'));
  const box = personalState.photo_key;
  const profile = home.profile.id;
  if (!box) throw new Error('Öppna Mina bilder igen.');
  const key = await photoWrappingKey(passphrase, fromBase64(box.salt));
  let bytes;
  try {
    bytes = new Uint8Array(await crypto.subtle.decrypt(photoCipher(fromBase64(box.iv), profile), key, fromBase64(box.wrapped)));
  } catch {
    throw new Error('Bildlösenordet stämmer inte.');
  }
  try {
    const result = await api.personal('migrate_photo_key', { key: toBase64(bytes) });
    if (await applyProfilePhotoKey(result, profile)) {
      dialog.close();
      renderPersonal();
      toast('Dina bilder är kopplade till din profil.');
    }
  } finally {
    bytes.fill(0);
  }
}

function showPrivatePhotoForm() {
  const today = todayInSweden();
  privatePhotoDraft = { id: randomId(), payload: null, file: null };
  showDialog('Lägg in privat bild', formMarkup('save_private_photo',
    '<p class="muted">Bara du ser bilderna som sparas här.</p>' +
    '<div class="form-pair"><label>Bilddatum<input name="date" type="date" max="' + today +
    '" value="' + today + '" required></label><label>Vinkel<select name="angle">' +
    Object.entries(photoAngles).map(([key, label]) => '<option value="' + key + '">' + esc(label) + '</option>').join('') +
    '</select></label></div><div class="form-actions">' + action('take-private-photo', 'Öppna kameran', 'quiet', 'photo') +
    action('choose-private-photo', 'Välj bild', 'quiet') + '</div>' +
    '<input id="private-camera" name="camera" type="file" accept="image/*" capture="user" hidden>' +
    '<input id="private-file" name="file" type="file" accept="image/*" hidden>' +
    '<div id="private-camera-panel"></div><p class="muted" id="private-file-label">Ingen bild vald.</p>' + photoTips, 'Spara bild'));
}

function selectPrivatePhotoFile(file) {
  privatePhotoDraft = { id: randomId(), payload: null, file };
  dialog.querySelector('#private-file-label').textContent = file.name;
}

async function savePrivatePhoto(values) {
  const draft = privatePhotoDraft;
  const key = privatePhotoKey;
  if (!key || !draft?.file) throw new Error('Ta en bild eller välj en befintlig bild.');
  closePhotoActivity();
  if (!draft.payload) {
    const file = await makeJpeg(draft.file);
    if (file.size > 1048576) throw new Error('Bilden är för stor. Välj en mindre bild.');
    const iv = randomBytes(12);
    const buffer = await crypto.subtle.encrypt(photoCipher(iv, draft.id), key, await file.arrayBuffer());
    draft.payload = { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(buffer)) };
  }
  if (privatePhotoKey !== key || privatePhotoDraft !== draft || !dialog.open) return;
  await api.personal('save_photo', { ...draft.payload, id: draft.id, date: values.get('date'), angle: values.get('angle'), profile_key: true });
  if (privatePhotoKey !== key || privatePhotoDraft !== draft) return;
  lastSavedPhoto = draft.id;
  privatePhotoDraft = null;
  if (dialog.querySelector('form[data-form="save_private_photo"]')) dialog.close();
  await refreshPersonal();
  toast('Din privata bild är sparad.');
}

async function decryptPrivatePhoto(id, key) {
  const result = await api.personal('get_photo', { id });
  const decrypted = await crypto.subtle.decrypt(photoCipher(fromBase64(result.iv), id), key, fromBase64(result.ciphertext));
  return new Blob([decrypted], { type: 'image/jpeg' });
}

async function showPrivatePhoto(id, { source, onBack } = {}) {
  const key = privatePhotoKey;
  const photo = personalState?.photos.find(item => item.id === id);
  const canOpen = () => privatePhotoKey === key && view === 'profile' &&
    (source ? source.isConnected && dialog.open : !dialog.open);
  if (!key || !photo || !canOpen()) return;
  const photoBlob = await decryptPrivatePhoto(id, key);
  if (!canOpen()) return;
  const url = URL.createObjectURL(photoBlob);
  const description = photoDescription(photo);
  showDialog('Min bild', '<div class="form-grid">' + (onBack ?
    '<div class="form-actions"><button type="button" class="btn quiet" data-return-photo-archive>Till bildarkivet</button></div>' : '') +
    '<img class="expanded-photo" src="' + esc(url) + '" alt="' + esc(description) + '"><p class="muted">' + esc(description) + '</p>' +
    meltPhotoReaction(meltPhotoLine(albumPhotos(), photo)) +
    '<button type="button" class="btn quiet" data-remove-private-photo="' + esc(id) + '">Ta bort bilden</button></div>');
  privatePhotoUrl = url;
  if (onBack) {
    const back = dialog.querySelector('[data-return-photo-archive]');
    back.addEventListener('click', onBack);
    back.focus();
  }
}
