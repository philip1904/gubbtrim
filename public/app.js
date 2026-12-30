const app = document.querySelector('#app');
const dialog = document.querySelector('#modal');
const notice = document.querySelector('#notice');

const colors = ['#63e5c0', '#78bbff', '#c7a7ff', '#ff9b86', '#f4b8db', '#b3df78', '#ffd462', '#62d9fb'];
const dashStyles = ['', '8 3', '3 3', '12 4 3 4'];
const metrics = {
  weight: { label: 'Vikt', unit: 'kg' },
  fat: { label: 'Fettprocent', unit: '%' },
  muscle: { label: 'Muskelmassa', unit: 'kg' },
};

const workoutGuides = {
  leg_raises: ['Sitt med benen framför dig och ett lågt föremål på golvet. Lyft båda benen tillsammans över föremålet och sänk dem på andra sidan. Varje passage räknas som en repetition.', 'e7AbGb_LBO4'],
  situps: ['Ligg på rygg med böjda knän och fötterna i golvet. Lyft överkroppen tills du sitter upp och sänk dig kontrollerat tillbaka.', 'uify6fA1hfw'],
  v_ups: ['Ligg på rygg med raka ben och armarna över huvudet. Lyft överkroppen och benen samtidigt, sträck händerna mot fötterna och sänk dig tillbaka.', 'Mk4zCq9b6hU'],
  air_squats: ['Stå ungefär axelbrett. Böj höfter och knän som om du ska sätta dig på en stol. Håll hälarna i golvet och res dig upp igen.', 'rMvwVtlqjTE'],
  lunges: ['Ta ett steg framåt, böj båda knäna och sänk det bakre knät mot golvet. Tryck dig tillbaka till stående och byt ben. Gör 15 per ben.', 'N_53uQxukcc'],
  complex: ['Gör ett utfall framåt med höger ben, ett med vänster och sedan en air squat. De tre rörelserna tillsammans räknas som en repetition.', 'cNDt-5H8tnc'],
  pushups: ['Sätt händerna lite bredare än axlarna. Håll kroppen rak, sänk bröstet mot golvet och pressa dig upp igen.', '_l3ySVKYVJ8'],
  dips: ['Sätt händerna på kanten av en stadig bänk, med fötterna i golvet och rumpan precis framför kanten. Böj armbågarna så att kroppen sjunker och pressa dig upp igen.', '7TPMgerGbXI'],
  pike_pushups: ['Sätt händer och fötter i golvet och lyft höften så kroppen bildar ett uppochnervänt V. Böj armbågarna och sänk huvudet mot golvet strax framför händerna. Pressa upp igen.', '89-8waE2XKI'],
  burpees: ['Sätt händerna i golvet, för bak fötterna och sänk bröstet mot golvet. För fram fötterna igen, res dig och avsluta med ett litet hopp.', 'SxDmxON_pZk'],
  wall_sit: ['Luta ryggen mot en vägg och glid ner som om du sitter på en stol. Håll fötterna i golvet och stanna i positionen i en minut.', '6Li55TURhVg'],
  split_squats: ['Lägg upp ena foten bakom dig på en stadig bänk. Böj det främre benet och sänk det bakre knät mot golvet. Pressa dig upp med främre benet. Gör 15 per ben.', '4bdeeaX78bs'],
  plank: ['Stöd dig på underarmarna och tårna, med armbågarna under axlarna. Håll kroppen rak från axlar till hälar i två minuter.', '3QZlgJ40LfU'],
};
const sv0 = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 });
const sv1 = new Intl.NumberFormat('sv-SE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const shortDate = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'short', timeZone: 'Europe/Stockholm' });
const monthDay = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long', timeZone: 'Europe/Stockholm' });
const weekdayDate = new Intl.DateTimeFormat('sv-SE', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Stockholm',
});
const longDate = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Stockholm' });
const chatTime = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Stockholm' });
const formatDay = (day, long = false) => (long ? longDate : shortDate).format(new Date(day + 'T12:00:00Z'));
const formatStartDay = day => weekdayDate.format(new Date(day + 'T12:00:00Z'));
const number = (value, decimals = 0) => (decimals ? sv1 : sv0).format(value);
const signed = (value, decimals = 1) => (value > 0 ? '+' : '') + number(value, decimals);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const tone = index => colors[Math.max(0, Number(index) || 0) % colors.length];
const initials = name => [...String(name || '?').trim()][0]?.toLocaleUpperCase('sv-SE') || '?';
const brandAsset = name => window.GUBBTRIM_ASSETS?.[name] || './assets/' + name;
const groupIdKey = 'gubbtrim-selected-challenge';
let home = { today: todayInSweden(), profile: null, challenges: [] };
let group = null;
let view = 'group';
let unit = 'kg';
let groupWeightUnit = 'percent';
let ownMetric = 'weight';
let highlight = '';
let playbackDate = null;
let playbackTimer = null;
let installPrompt = null;
let toastTimer;
let chat = [];
let chatSignature = '';
const pendingChatReactions = new Set();
let fistbumpHold = null;
let ignoreFistbumpRelease = false;
let replyTo = null;
let attachment = null;
let attachmentUrl = null;
let busyMessage = false;
let refreshing = false;
let groupFocusDate = null;
let ownPlaybackDate = null;
let workoutState = null;
let workoutRequest = 0;
let workoutBusy = false;

const icons = {
  group: '<circle cx="9" cy="8" r="3"/><path d="M3 19v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-14a3 3 0 0 1 0 6m5 8v-2a4 4 0 0 0-3-4"/>',
  chat: '<path d="M20 11a7 7 0 0 1-7 7H8l-4 3v-6a7 7 0 0 1 6-11h3a7 7 0 0 1 7 7Z"/><path d="M8 11h.01m4 0h.01m4 0h.01"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
  log: '<path d="M12 5v14M5 12h14"/>',
  calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/>',
  settings: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="17" r="2" fill="currentColor"/>',
  share: '<path d="M12 15V3m-4 4 4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 17 4-4 3 3 4-5 5 5"/>',
  play: '<path d="m8 5 12 7-12 7V5Z" fill="currentColor"/>',
  pause: '<path d="M9 5v14m6-14v14" stroke-width="3"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
};
const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
const action = (name, label, style = '', iconName = '') => '<button class="btn ' + style + '" type="button" data-action="' + name + '">' +
  (iconName ? icon(iconName) : '') + esc(label) + '</button>';
const iconAction = (name, label, iconName) => '<button class="icon-btn quiet" type="button" data-action="' + name +
  '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(iconName) + '</button>';
const avatar = (name, color) => '<span class="avatar" aria-hidden="true" style="--tone:' + tone(color) + '">' + esc(initials(name)) + '</span>';
const groupOver = () => group && home.today > group.challenge.ends_on;
const preferredChartWidth = () => matchMedia('(max-width: 720px)').matches ? 340 : 570;

function toast(message, bad = false) {
  notice.textContent = message;
  notice.className = 'visible' + (bad ? ' bad' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { notice.className = ''; }, 4300);
}

function showDialog(title, body) {
  delete dialog.dataset.requiredGuide;
  clearPrivatePhotoPreview();
  dialog.innerHTML = '<div class="dialog-head"><h2 id="modal-title">' + esc(title) + '</h2>' +
    iconAction('close', 'Stäng', 'close') + '</div>' + body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function brand(extra = '') {
  const melt = meltOfDay();
  return '<div class="brand ' + extra + '"><button class="link-button melt-button" type="button" data-action="melt" ' +
    'aria-label="Visa dagens Melt Reynolds" title="Visa dagens Melt Reynolds"><img alt="" data-melt-day="' +
    esc(melt.day) + '" src="' + esc(melt.image) + '"></button>' +
    '<button class="link-button brand-name" type="button" data-action="group"><strong>GUBBTRIM</strong></button></div>';
}

function nav() {
  const keys = [['group', 'Gruppen'], ['chat', 'Chatt'], ['profile', 'Min sida'], ['log', 'Logga']];
  return keys.map(([key, label]) => '<button type="button" class="nav-button ' + (key === 'log' ? 'log-nav' : '') +
    '" data-action="' + key + '"' + (view === key ? ' aria-current="page"' : '') + '>' + icon(key) + esc(label) + '</button>').join('');
}

function pageHeading(label, description, right = '') {
  return '<header class="page-head"><div><h1>' + esc(label) + '</h1><p>' + esc(description) + '</p></div>' + right + '</header>';
}

function renderWelcome() {
  const name = home.profile?.name;
  app.innerHTML = '<main class="welcome"><div class="welcome-frame"><img class="welcome-logo" src="' + brandAsset('brand.webp') +
    '" alt="Gubbtrim, smörklicken med pannband"><div class="welcome-copy">' +
    (api.demo ? '<span class="demo-pill" style="justify-self:start">Demoläge – sparas på den här enheten</span>' : '') +
    '<h1>' + (name ? 'Hej ' + esc(name) + '!' : 'Gubbtrim') + '</h1><p>Välj ditt eget mål och följ gänget hela vägen.</p>' +
    '<div class="welcome-actions">' + action('join', 'Gå med', 'primary', 'group') +
    action('create', 'Skapa utmaning', '', 'log') + (!name ? action('restore', 'Återställ profil', 'quiet') : '') + '</div>' +
    (api.demo ? '<div>' + action('demo', 'Öppna exempelgruppen', 'quiet') + '</div>' : '') +
    '<div>' + action('install', 'Installera appen', 'quiet', 'download') + '</div>' +
    (name ? '<div>' + action('menu', 'Profil och inställningar', 'quiet', 'settings') + '</div>' : '') +
    '</div></div></main>';
}

function render() {
  stopMeltGroupPourObservation();
  if (!group || !home.profile) {
    renderWelcome();
    return;
  }
  const ownMember = group.members.find(member => member.id === home.profile.id);
  const sidebar = '<aside class="sidebar">' + brand() + '<nav class="desktop-nav" aria-label="Appmeny">' + nav() +
    '</nav><div class="side-footer">' + action('install', 'Installera appen', 'quiet', 'download') +
    '<div class="profile-line">' + avatar(home.profile.name, ownMember?.color) + '<div><strong>' +
    esc(home.profile.name) + '</strong><small>Din profil</small></div></div></div></aside>';
  const top = '<div class="topbar">' + brand('mobile-brand') +
    '<div class="top-actions">' + (api.demo ? '<span class="demo-pill" title="Demodata på den här enheten">Demo</span>' : '') +
    iconAction('menu', 'Utmaningar och inställningar', 'settings') + '</div></div>';
  const content = view === 'chat' ? chatView() : view === 'profile' ? profileView() : groupView();
  app.innerHTML = '<div class="app-shell">' + sidebar + '<main class="main"><div class="content">' + top + content +
    '</div></main><nav class="mobile-nav" aria-label="Appmeny">' + nav() + '</nav></div>';
  renderWorkout();
  if (view === 'group') {
    renderPushupBonus();
    updateGroupCharts();
    renderTrainingFeed();
  }
  if (view === 'profile') {
    renderTrainingCounter();
    updateOwnChart();
    renderPersonal();
    if (!personalState && !personalError) void refreshPersonal();
  }
  if (view === 'chat') {
    refreshChat({ force: true, scroll: true });
    renderAttachment();
  }
}

function metricTabs(attribute, current) {
  return '<div class="tabs" role="tablist" aria-label="Mätvärde">' + Object.entries(metrics).map(([key, info]) =>
    '<button type="button" role="tab" data-' + attribute + '="' + key + '" aria-selected="' + (key === current) + '">' +
    esc(info.label) + '</button>').join('') + '</div>';
}

function weightSwitch() {
  return '<div class="switch" aria-label="Enhet för kompisarnas viktgraf"><button type="button" data-weight-unit="kg" aria-pressed="' +
    (groupWeightUnit === 'kg') + '">kg</button><button type="button" data-weight-unit="percent" aria-pressed="' +
    (groupWeightUnit === 'percent') + '">% kvar</button></div>';
}

function friendSummary(person) {
  if (person.start_pending) return '<small>Inväntar startvikt</small>';
  const point = person.series.weight_kg.findLast(item => !playbackDate || item.date <= playbackDate);
  if (!point) return '<small>Ansluter ' + esc(formatDay(person.joined_on)) + '</small>';
  const percent = weightRemaining(point.value, person.start_kg, person.target_kg);
  const change = oneDecimal(point.value - person.start_kg);
  return '<small class="friend-current">' + esc(number(point.value, 1) + ' kg · ' +
    (percent ? number(percent) + ' % kvar' : 'Mål nått')) + '</small><small>' +
    esc('Start ' + number(person.start_kg, 1) + ' · Mål ' + number(person.target_kg, 1) + ' kg') +
    '</small><small>' + esc(signed(change) + ' kg sedan start') + '</small>';
}

function startWeighinCard() {
  if (!group.own.start_pending || groupOver()) return '';
  const date = formatStartDay(group.challenge.started_on);
  const waiting = home.today < group.challenge.started_on;
  return '<section class="card group-card"><div class="section-head"><div><h2>Startinvägning</h2>' +
    '<p class="muted">' + (waiting ? 'På ' + esc(date) + ' väger du dig och registrerar din officiella startvikt här.' :
      'Registrera vikten du hade ' + esc(date) + '. Den blir startpunkten för din utmaning.') + '</p></div>' +
    (waiting ? '' : action('log-weight', 'Registrera startvikt', 'primary', 'log')) + '</div></section>';
}

function groupView() {
  const finish = groupOver();
  const endDate = monthDay.format(new Date(group.challenge.ends_on + 'T12:00:00Z'));
  const description = finish ? 'Utmaningen är avslutad.' : group.challenge.require_start_weighin
    ? 'Gemensam start ' + formatStartDay(group.challenge.started_on) + ' · slut ' + endDate + '.'
    : 'Följ gänget fram till ' + endDate + '.';
  const datePill = '<span class="date-pill">' + icon('calendar') + esc(finish ? 'Avslutad' : 'Slut ' + endDate) + '</span>';
  const first = pageHeading(group.challenge.title, description, datePill + action('invite', 'Bjud in', 'quiet', 'share'));
  const hero = '<section class="card group-card" aria-labelledby="team-caption"><div class="group-top"><div>' +
    '<div class="eyebrow">' + (finish ? 'Slutresultat' : 'Gruppens viktresa') + '</div><h2 id="team-caption">Vårt gemensamma mål</h2></div>' +
    '<div class="switch" aria-label="Grafenhet"><button data-unit="kg" aria-pressed="' + (unit === 'kg') +
    '">kg</button><button data-unit="percent" aria-pressed="' + (unit === 'percent') + '">%</button></div></div>' +
    '<div class="hero-body"><div id="team-stats"></div><div class="graph-wrap" id="team-chart"></div></div>' +
    '<div class="milestone" id="milestone" hidden></div></section>';
  const friends = '<section class="card people" aria-labelledby="people-title"><div class="section-head"><div><h2 id="people-title">Kompisarna</h2>' +
    '<p class="muted">' + group.members.length + ' i utmaningen</p></div></div><div class="people-list">' +
    group.members.map(person => {
      const self = person.id === home.profile.id;
      const bump = self ? '' : '<button type="button" class="icon-btn bump-btn" data-bump="' + esc(person.id) +
        '" title="' + (person.bumped ? 'Skickad idag' : 'Ge fistbump') + '" aria-label="' + esc(person.bumped
          ? 'Fistbump skickad till ' + person.name : 'Ge ' + person.name + ' en fistbump') + '"' +
        (person.bumped ? ' disabled' : '') + '>👊</button>';
      return '<div class="person"><button type="button" data-person="' + esc(person.id) + '" class="person-main" style="--tone:' +
        tone(person.color) + '" aria-pressed="' + (highlight === person.id) + '">' + avatar(person.name, person.color) +
        '<div><strong>' + esc(person.name) + (self ? ' (du)' : '') + '</strong><div data-person-summary="' +
        esc(person.id) + '">' + friendSummary(person) + '</div></div></button>' + bump + '</div>';
    }).join('') + '</div>' + (group.received.length ? '<p class="bump-news">👊 Från ' + esc(group.received.join(', ')) + ' idag</p>' : '') +
    '</section>';
  const charts = '<section class="card" aria-labelledby="friends-caption"><div class="section-head"><div><h2 id="friends-caption">Allas resor</h2>' +
    '<p class="muted" id="friends-description"></p></div></div>' +
    '<div class="series-toolbar"><div class="legend" id="legend"></div><div id="weight-switch"></div></div>' +
    '<div class="graph-wrap" id="friends-chart"></div><div class="chart-note" id="friends-tip"></div>' +
    '<div class="play-controls" id="group-controls"></div></section>';
  return first + startWeighinCard() + '<div class="workout-slot" id="pushup-bonus"></div><div class="workout-slot" id="workout-card"></div>' +
    hero + meltGroupCard() + '<div id="training-feed"></div><div class="graph-grid">' + charts + friends +
    '</div><div class="workout-slot" id="workout-standings"></div>';
}

function renderWorkout() {
  const card = document.querySelector('#workout-card');
  const stars = document.querySelector('#workout-stars');
  const workout = workoutState;
  const standings = document.querySelector('#workout-standings');
  if (standings) standings.innerHTML = workout?.standings?.length
    ? '<section class="card"><h2>Gruppens guldstjärnor</h2><ul class="stars-list">' + workout.standings.map(person =>
      '<li>' + avatar(person.name, person.color) + '<div><strong>' + esc(person.name) + '</strong>' +
      (person.status ? '<small>' + (person.status === 'complete' ? 'Klart idag' : 'Med i dagens pass') + '</small>' : '') +
      '</div><span class="star-total" aria-label="' + person.stars + ' guldstjärnor"><span aria-hidden="true">★</span> ' +
      number(person.stars) + '</span></li>').join('') + '</ul></section>'
    : '';
  if (stars) stars.innerHTML = workout?.enabled
    ? '<section class="card workout-stars"><span class="workout-star" aria-hidden="true">★</span><div>' +
      '<h2>Guldstjärnor</h2><p>' + number(workout.stars) +
      (workout.stars === 1 ? ' avklarat pass' : ' avklarade pass') + '</p></div></section>'
    : '';
  if (!card) return;
  if (!workout?.enabled || workout.status === 'closed') {
    card.replaceChildren();
    return;
  }
  const heading = '<div class="section-head"><div><h2 id="workout-title">Dagens challenge</h2>' +
    '<p class="muted">' + esc(formatStartDay(workout.date)) + '</p></div></div>';
  let contents;
  if (workout.status === 'prompt') {
    contents = '<p>Vill du vara med på dagens challenge?</p><div class="form-actions workout-actions">' +
      action('workout-accept', 'Ja, jag är med', 'primary') + action('workout-decline', 'Nej, jag hoppar över', 'quiet') +
      '</div>';
  } else if (workout.status === 'declined') {
    contents = '<p class="muted">Du har hoppat över dagens pass.</p><div class="workout-actions">' +
      action('workout-accept', 'Var med ändå', 'quiet') + '</div>';
  } else {
    const completed = workout.status === 'complete';
    const done = movement => (workout.checked & (1 << (movement.id - 1))) !== 0;
    const movements = workout.movements ?? [];
    contents = completed
      ? '<p class="workout-result"><span aria-hidden="true">★</span> Klart! Du fick en guldstjärna.</p>'
      : '<p class="muted">' + movements.filter(done).length + ' av 5 klara</p>';
    const openGuides = new Set([...card.querySelectorAll('details[open]')].map(guide => guide.dataset.guide));
    contents += '<div class="workout-movements">' + movements.map(movement => {
      const guide = workoutGuides[movement.exercise];
      return '<div class="workout-item"><label class="workout-movement"><input type="checkbox" data-workout-movement="' +
        esc(movement.id) + '"' + (done(movement) ? ' checked' : '') + (completed ? ' disabled' : '') + '><span><strong>' +
        esc(movement.title) + '</strong></span><span class="workout-dose">' + esc(movement.amount) + '</span></label>' +
        (guide ? '<details class="movement-guide" data-guide="' + esc(movement.exercise) + '"' +
          (openGuides.has(movement.exercise) ? ' open' : '') + '><summary>Så gör du</summary><p>' + esc(guide[0]) +
          '</p><a href="https://www.youtube.com/watch?v=' + esc(guide[1]) +
          '" target="_blank" rel="noopener noreferrer">Visa video på YouTube ↗</a></details>' : '') + '</div>';
    }).join('') + '</div>';
  }
  card.innerHTML = '<section class="card workout-panel" aria-labelledby="workout-title">' + heading + contents + '</section>';
}

async function refreshWorkout() {
  const id = group?.challenge.id;
  if (!id || api.demo || workoutBusy) return;
  const request = ++workoutRequest;
  try {
    const result = await api.workout(id);
    if (request === workoutRequest && group?.challenge.id === id &&
      JSON.stringify(result) !== JSON.stringify(workoutState)) {
      workoutState = result;
      renderWorkout();
    }
  } catch {
    // Keep the weight challenge usable when its optional workout feature is unavailable.
  }
}

async function changeWorkout(actionName, movement = null, checked = null) {
  const id = group?.challenge.id;
  if (!id || !workoutState?.date || workoutBusy) return;
  workoutBusy = true;
  const request = ++workoutRequest;
  const prior = workoutState;
  const controls = document.querySelectorAll('#workout-card button, #workout-card input');
  for (const control of controls) control.disabled = true;
  try {
    const result = await api.workout(id, actionName, prior.date, movement, checked);
    if (request === workoutRequest && group?.challenge.id === id) {
      workoutState = result;
      if (result.stars > prior.stars) {
        toast('Dagens guldstjärna är sparad!');
        void refreshTraining(true);
      }
    }
  } catch (error) {
    toast(error.message || 'Dagens challenge kunde inte sparas.', true);
  } finally {
    workoutBusy = false;
    renderWorkout();
  }
}

function latestOwn(key) {
  const row = group.own.entries.findLast(entry => entry[key] !== null);
  if (row) return { value: row[key], date: row.date };
  return key === 'weight' ? { value: group.own.start_kg, date: group.own.start_on ?? group.own.joined_on } : null;
}

function profileChart(startPending) {
  return '<section class="card"><div class="section-head"><div><h2>Din utveckling</h2>' +
    '<p class="muted">Dina exakta mätvärden</p></div>' + (startPending ? '' : metricTabs('own-metric', ownMetric)) + '</div>' +
    '<label id="training-toggle" class="check-label"><input type="checkbox" data-show-training' +
    (trainingVisible() ? ' checked' : '') + '>Visa träningsdagar</label>' +
    '<div class="graph-wrap" id="own-chart"></div><div class="chart-note" id="own-tip"></div>' +
    '<div id="training-day-detail" aria-live="polite"></div>' +
    (startPending ? '' : '<div class="play-controls" id="own-controls"></div>') + '</section>';
}

function profileView() {
  const own = group.own;
  const workoutStars = '<div class="workout-slot" id="workout-stars"></div>';
  const personal = '<div id="personal-section"></div>';
  if (own.start_pending) return pageHeading('Min sida', 'Här följer du ditt eget mål.') +
    (groupOver() ? '<section class="card"><p>Utmaningen är avslutad.</p></section>' : startWeighinCard()) + workoutStars +
    profileChart(true) + trainingChartCard() + personal;
  const current = latestOwn('weight');
  const percent = weightRemaining(current.value, own.start_kg, own.target_kg);
  const latestFat = latestOwn('fat');
  const latestMuscle = latestOwn('muscle');
  const completed = groupOver();
  const caption = completed ? 'Ditt slutkort' : 'Dina mätvärden';
  const subtitle = completed ? 'Senaste vikt ' + formatDay(current.date, true) : 'Startvikt och målvikt är låsta för utmaningen.';
  const metricsHtml = [
    ['Startvikt', number(own.start_kg, 1) + ' kg'],
    ['Målvikt', number(own.target_kg, 1) + ' kg'],
    ['Senaste vikt', number(current.value, 1) + ' kg', formatDay(current.date)],
    ['Förändring sedan start', signed(current.value - own.start_kg) + ' kg'],
    ['Kvar till viktmålet', current.value <= own.target_kg ? 'Mål nått' : number(Math.max(1, percent)) + ' %'],
    ...(latestFat ? [['Fettprocent · Bara du', number(latestFat.value, 1) + ' %', formatDay(latestFat.date)]] : []),
    ...(latestMuscle ? [['Muskelmassa · Bara du', number(latestMuscle.value, 1) + ' kg', formatDay(latestMuscle.date)]] : []),
  ].map(([label, value, note]) => '<div class="metric"><small>' + esc(label) + '</small><strong>' + esc(value) +
    '</strong>' + (note ? '<small>' + esc(note) + '</small>' : '') + '</div>').join('');
  const history = own.entries.slice().reverse().map(entry => '<div class="history-row"><div><strong>' + formatDay(entry.date, true) +
    '</strong><span class="muted">' + [
      entry.weight !== null ? number(entry.weight, 1) + ' kg' : '',
      entry.fat !== null ? number(entry.fat, 1) + ' % fett' : '',
      entry.muscle !== null ? number(entry.muscle, 1) + ' kg muskler' : '',
    ].filter(Boolean).map(esc).join(' · ') + '</span></div>' + (completed ? '' :
      '<button class="btn quiet" type="button" data-edit="' + esc(entry.date) + '">Rätta</button>') + '</div>').join('');
  return pageHeading('Min sida', 'Hej ' + home.profile.name + '. Här följer du ditt eget mål.',
    completed ? '' : action('log', 'Logga', 'primary', 'log')) + meltWeightCard(own) + workoutStars +
    '<section class="card ' + (completed ? 'final-card' : '') + '"><div class="section-head"><div><h2>' + caption +
    '</h2><p class="muted">' + esc(subtitle) + '</p></div></div><div class="metric-grid">' + metricsHtml +
    '</div></section>' + profileChart(false) + trainingChartCard() + personal +
    '<section class="card"><h2>Historik</h2><div class="history">' + (history || '<p class="muted">Dina registreringar visas här.</p>') + '</div></section>';
}

function chatView() {
  return pageHeading('Chatten', group.challenge.title) + '<section class="card chat"><div class="chat-head"><h2>Gruppchatten</h2>' +
    '<span class="muted">' + group.members.length + ' deltagare</span></div><div class="messages" id="messages" aria-label="Meddelanden">' +
    '<p class="muted">Hämtar chatten …</p></div><form class="composer" id="composer"><div id="reply-note" class="reply-note" hidden></div>' +
    '<div id="attachment" class="attachment" hidden></div><label class="hidden" for="chat-text">Ditt meddelande</label>' +
    '<textarea id="chat-text" name="text" rows="2" maxlength="1500" placeholder="Skriv till gänget …" aria-label="Ditt meddelande"></textarea>' +
    '<input type="file" id="chat-photo" accept="image/*" hidden><div class="composer-actions">' +
    action('pick-photo', 'Lägg till foto', 'quiet', 'photo') + '<button class="btn primary" type="submit">Skicka</button></div>' +
    '<div class="form-error" id="chat-error" role="alert"></div></form></section>';
}

function graphScale(low, high, keepZero = false, wholeTicks = false) {
  const padding = (high - low || 1) * .1;
  const floor = keepZero ? low : low - padding;
  const ceiling = high + (keepZero && high !== low ? 0 : padding);
  const guess = (ceiling - floor) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(guess));
  const niceStep = [1, 2, 2.5, 5, 10].find(factor => factor * magnitude >= guess) * magnitude;
  const step = wholeTicks ? Math.ceil(niceStep) : Math.max(.1, niceStep);
  const min = Math.floor(floor / step) * step;
  const max = Math.ceil(ceiling / step) * step;
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 },
    (_, index) => Number((min + step * index).toFixed(4)));
  return { max, min, ticks };
}

function graph(target, spec) {
  if (!target) return;
  const { base, end, focusDate, selected = '', yLabel, empty, pick, cutoff } = spec;
  const all = spec.series.flatMap(series => series.points);
  const dateMarks = (spec.dateMarks ?? []).filter(mark => !cutoff || mark.date <= cutoff);
  if (!all.length && !dateMarks.length) {
    target.innerHTML = '<div class="chart-empty">' + esc(empty) + '</div>';
    return;
  }
  const width = preferredChartWidth();
  const trackHeight = dateMarks.length ? 23 : 0;
  const height = (spec.compact ? (width === 340 ? 150 : 190) : (width === 340 ? 208 : 240)) + trackHeight;
  const left = 43, right = width - 18, top = 14, bottom = height - 31 - trackHeight;
  const xStart = dateNumber(base), lastDay = dateNumber(end), xEnd = Math.max(xStart + 1, lastDay);
  const values = all.map(point => point.value);
  const high = Math.max(spec.max ?? -Infinity, ...values);
  const low = Math.min(spec.min ?? Infinity, ...values);
  const { max, min, ticks: gridValues } = all.length ?
    graphScale(low, high, spec.forceRange, spec.wholeTicks) : { max: 1, min: 0, ticks: [] };
  const dx = day => left + (dateNumber(day) - xStart) / (xEnd - xStart) * (right - left);
  const dy = value => top + (max - value) / (max - min) * (bottom - top);
  if (all.length && spec.goal !== undefined && spec.goal >= min && spec.goal <= max &&
    gridValues.every(value => Math.abs(value - spec.goal) > (max - min) * .034)) gridValues.push(spec.goal);
  const grids = gridValues.map(value => '<line class="grid ' + (value === spec.goal ? 'goal' : '') + '" x1="' + left +
    '" y1="' + dy(value) + '" x2="' + right + '" y2="' + dy(value) + '"/><text class="axis-label" text-anchor="end" x="' +
    (left - 7) + '" y="' + (dy(value) + 4) + '">' + esc(yLabel(value)) + '</text>').join('');
  const xTicks = [...new Set([xStart, Math.round((xStart + lastDay) / 2), lastDay])].map((day, i, days) => '<text class="axis-label" x="' +
    dx(dateAt(day)) + '" y="' + (height - 5) + '" text-anchor="' + (i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle') + '">' +
    esc(formatDay(dateAt(day))) + '</text>').join('');
  const pointDetails = [];
  const paths = spec.series.slice().sort((a, b) => Number(a.id === selected) - Number(b.id === selected)).map(series => {
    const points = series.points.filter(point => !cutoff || point.date <= cutoff);
    if (!points.length) return '';
    const opacity = selected && selected !== series.id ? .24 : 1;
    const visible = points.map((point, index) => {
      const x = dx(point.date);
      const corner = series.step ? x + ',' + dy(points[index - 1]?.value ?? 0) + ' ' : '';
      return corner + x + ',' + dy(point.value);
    }).join(' ');
    return '<g opacity="' + opacity + '"><polyline class="curve" points="' + visible + '" stroke="' + series.color +
      '" stroke-width="' + (series.id === selected ? 4 : 2.8) + '"' +
      (series.dash ? ' stroke-dasharray="' + series.dash + '"' : '') + '/>' +
      points.map((point, index) => {
        pointDetails.push({ ...point, series, x: dx(point.date), y: dy(point.value) });
        const hit = pointDetails.length - 1;
        return '<circle cx="' + dx(point.date) + '" cy="' + dy(point.value) + '" r="' + (index === points.length - 1 ? 4.1 : 2.2) +
          '" fill="' + series.color + '"/><circle class="hit-point" data-hit="' + hit + '" tabindex="0" role="button" aria-label="' +
          esc(series.name + ', ' + formatDay(point.date) + ', ' + spec.pointLabel(point)) + '" cx="' + dx(point.date) + '" cy="' +
          dy(point.value) + '" r="10"/>';
      }).join('') + '</g>';
  }).join('');
  const trainingTrack = dateMarks.length ? '<line class="training-track" x1="' + left + '" x2="' + right +
    '" y1="' + (bottom + 14) + '" y2="' + (bottom + 14) + '"/>' + dateMarks.map(mark =>
      '<circle class="training-mark" cx="' + dx(mark.date) + '" cy="' + (bottom + 14) + '" r="4"' +
      ' tabindex="0" role="button" aria-pressed="' + (mark.date === spec.activeDateMark) +
      '" data-training-day="' + esc(mark.date) + '" aria-label="' +
      esc('Träning ' + formatDay(mark.date, true) + ', ' + mark.count + ' pass') + '"/>'
    ).join('') : '';
  const markerX = focusDate ? dx(focusDate) : 0;
  target.innerHTML = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="group" aria-label="' + esc(spec.label) + '">' +
    grids + xTicks + '<line class="marker" x1="' + markerX + '" x2="' + markerX + '" y1="' + top + '" y2="' + bottom +
    '" style="visibility:' + (focusDate ? 'visible' : 'hidden') + '"/>' + paths + trainingTrack + '</svg>' +
    (!all.length ? '<p class="chart-note">' + esc(empty) + '</p>' : '');
  const svg = target.querySelector('svg');
  const marker = svg.querySelector('.marker');
  const select = point => {
    if (!point) return;
    marker.setAttribute('x1', point.x);
    marker.setAttribute('x2', point.x);
    marker.style.visibility = 'visible';
    pick(point);
  };
  svg.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const day = event.target.dataset.trainingDay;
    if (day) {
      event.preventDefault();
      spec.pickDateMark(day);
      return;
    }
    const index = event.target.dataset.hit;
    if (index === undefined) return;
    event.preventDefault();
    select(pointDetails[Number(index)]);
  });
  svg.addEventListener('focusin', event => {
    if (event.target.dataset.hit !== undefined) select(pointDetails[Number(event.target.dataset.hit)]);
  });
  const pointFromPointer = event => {
    const rect = svg.getBoundingClientRect();
    const x = (event.clientX - rect.left) * width / rect.width;
    const y = (event.clientY - rect.top) * height / rect.height;
    if (dateMarks.length && y > bottom + 3 && y < bottom + 25) {
      if (event.type === 'pointerdown') {
        const nearest = dateMarks.reduce((best, mark) =>
          Math.abs(dx(mark.date) - x) < Math.abs(dx(best.date) - x) ? mark : best);
        if (Math.abs(dx(nearest.date) - x) <= 16) spec.pickDateMark(nearest.date);
      }
      return;
    }
    if (!pointDetails.length || x < left - 12 || x > right + 12 || y > bottom + 12) return;
    const pool = spec.snapToSelected && selected ? pointDetails.filter(point => point.series.id === selected) : pointDetails;
    const distance = point => Math.abs(point.x - x) * 2 + Math.abs(point.y - y) * .25;
    const nearest = pool.reduce((best, point) => !best || distance(point) < distance(best) ? point : best, null);
    select(nearest);
  };
  svg.addEventListener('pointerdown', pointFromPointer);
  svg.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' || event.buttons) pointFromPointer(event);
  });
}

function updateTeamStats(snapshot) {
  updateMeltGroupCard(snapshot);
  const target = document.querySelector('#team-stats');
  const milestone = document.querySelector('#milestone');
  if (!target || !milestone) return;
  if (!snapshot) {
    target.innerHTML = '<p class="hero-meta">Gruppens totalsiffror visas när minst tre kompisar har sparat sin startvikt.</p>';
    milestone.hidden = true;
    return;
  }
  const isPercent = unit === 'percent';
  target.innerHTML = '<div class="hero-value">' + number(isPercent ? snapshot.percent : snapshot.remaining) +
    '<span> ' + (isPercent ? '%' : 'kg') + '</span></div><div class="hero-meta">kvar till målet · ' + formatDay(snapshot.date) +
    '</div><div class="hero-stats"><div class="hero-stat"><strong>' + number(Math.abs(snapshot.lost)) + ' kg</strong><small>' +
    (snapshot.lost < 0 ? 'upp tillsammans' : 'ner tillsammans') + '</small></div><div class="hero-stat"><strong>' +
    number(isPercent ? snapshot.remaining : snapshot.percent) + (isPercent ? ' kg' : ' %') +
    '</strong><small>kvar</small></div><div class="hero-stat"><strong>' + number(snapshot.goal) +
    ' kg</strong><small>gemensamt mål</small></div></div>';
  const comparison = kiloComparisons[snapshot.lost - 1];
  milestone.hidden = !comparison;
  if (comparison) milestone.innerHTML = '<span aria-hidden="true">👊</span><span>Ungefär lika mycket som <strong>' +
    esc(comparison) + '</strong>.</span>';
}

function chartRange() {
  const base = group.challenge.started_on;
  const end = groupOver() ? group.challenge.ends_on : home.today;
  return { base, end: end < base ? base : end };
}

function controls(target, playback, type, range) {
  if (!target) return;
  const current = playback ?? range.end;
  const active = playbackTimer?.type === type;
  const label = active ? 'Pausa' : type === 'group' ? 'Spela upp allas resor' : 'Spela upp min resa';
  if (!target.querySelector('input')) {
    target.innerHTML = '<button type="button" class="btn quiet"></button>' +
      '<input type="range" data-seek="' + type + '" aria-label="Välj datum för uppspelning"><time></time>';
  }
  const button = target.querySelector('button');
  const nextAction = active ? 'pause' : 'play-' + type;
  if (button.dataset.action !== nextAction) {
    button.dataset.action = nextAction;
    button.innerHTML = icon(active ? 'pause' : 'play') + esc(label);
  }
  const slider = target.querySelector('input');
  slider.min = dateNumber(range.base);
  slider.max = dateNumber(range.end);
  slider.value = dateNumber(current);
  slider.setAttribute('aria-valuetext', formatDay(current, true));
  const time = target.querySelector('time');
  time.dateTime = current;
  time.textContent = formatDay(current);
}

function updateGroupCharts() {
  if (view !== 'group' || !group) return;
  const range = chartRange();
  const latestSnapshot = group.snapshots.findLast(snapshot => !(playbackDate || groupFocusDate) || snapshot.date <= (groupFocusDate || playbackDate));
  updateTeamStats(latestSnapshot);
  const groupSeries = group.snapshots.map(snapshot => ({ date: snapshot.date, value: unit === 'kg' ? snapshot.remaining : snapshot.percent, snapshot }));
  graph(document.querySelector('#team-chart'), {
    ...range, focusDate: groupFocusDate || playbackDate, cutoff: playbackDate, compact: true, goal: 0, min: 0,
    max: unit === 'percent' ? 100 : 5, forceRange: true,
    label: 'Vårt gemensamma mål i ' + (unit === 'kg' ? 'kilogram' : 'procent'),
    series: [{ id: 'group', name: 'Gruppen', color: colors[0], points: groupSeries }],
    empty: 'Inväntar gruppens startvikter.',
    pointLabel: point => number(point.value) + (unit === 'kg' ? ' kg kvar' : ' % kvar'),
    yLabel: value => number(value) + (unit === 'percent' ? ' %' : ''),
    pick: point => { groupFocusDate = point.date; updateTeamStats(point.snapshot); },
  });

  const absoluteWeight = groupWeightUnit === 'kg';
  const seriesKey = absoluteWeight ? 'weight_kg' : 'weight';
  const changePicker = document.querySelector('#weight-switch');
  if (changePicker) {
    if (!changePicker.querySelector('button')) changePicker.innerHTML = weightSwitch();
    else for (const toggle of changePicker.querySelectorAll('button'))
      toggle.setAttribute('aria-pressed', String(toggle.dataset.weightUnit === groupWeightUnit));
  }
  const description = document.querySelector('#friends-description');
  if (description) description.textContent = absoluteWeight ? 'Alla registrerade vikter i kg' : 'Kvar till varje persons eget mål';
  for (const person of group.members) {
    const summary = [...app.querySelectorAll('[data-person-summary]')].find(item => item.dataset.personSummary === person.id);
    if (summary) summary.innerHTML = friendSummary(person);
  }
  const series = group.members.filter(person => person.series[seriesKey].length).map(person => ({
    id: person.id, name: person.name, color: tone(person.color),
    dash: dashStyles[Math.floor(person.color / colors.length) % dashStyles.length], points: person.series[seriesKey],
  }));
  const legend = document.querySelector('#legend');
  if (legend) legend.innerHTML = series.map(line => '<button type="button" data-person="' + esc(line.id) + '" style="--tone:' +
    line.color + '" aria-pressed="' + (highlight === line.id) + '" class="' + (highlight && highlight !== line.id ? 'faded' : '') +
    '"><span class="dot"></span>' + esc(line.name) + '</button>').join('');
  const tip = document.querySelector('#friends-tip');
  const selectedGoal = absoluteWeight ? group.members.find(person => person.id === highlight)?.target_kg : 0;
  if (tip) tip.textContent = !absoluteWeight ? '0 % kvar betyder att målet är nått.' :
    selectedGoal === undefined ? 'Tryck på en kompis för att visa personens mållinje.' :
      'Gul linje visar målet vid ' + number(selectedGoal, 1) + ' kg.';
  const pointLabel = point => absoluteWeight ? number(point.value, 1) + ' kg' : number(point.value) + ' % kvar';
  graph(document.querySelector('#friends-chart'), {
    ...range, cutoff: playbackDate, focusDate: playbackDate, selected: highlight, min: selectedGoal, max: absoluteWeight ? undefined : 100,
    forceRange: !absoluteWeight, goal: selectedGoal, series, label: 'Vikt för kompisarna', pointLabel,
    empty: group.challenge.require_start_weighin ? 'Kurvorna visas när kompisarna har bekräftat sin startvikt.' :
      'Här visas linjerna när någon har loggat vikt.',
    yLabel: value => absoluteWeight ? number(value, Math.abs(value % 1) > .001 ? 1 : 0) : number(value) + '%',
    pick: point => {
      if (tip) tip.innerHTML = '<span class="point-tip" style="--tone:' + point.series.color + '"><span class="dot"></span><strong>' +
        esc(point.series.name) + '</strong> ' + esc(pointLabel(point)) + ' · ' + esc(formatDay(point.date)) + '</span>';
    },
  });
  const playbackControls = document.querySelector('#group-controls');
  if (playbackControls) {
    playbackControls.hidden = home.today < group.challenge.started_on || series.length === 0;
    if (!playbackControls.hidden) controls(playbackControls, playbackDate, 'group', range);
  }
}

function ownChartRange() {
  const { own } = group;
  const range = { ...chartRange(), base: own.start_on ?? own.joined_on };
  const training = trainingState?.own;
  if (training?.length) {
    if (training[0].date < range.base) range.base = training[0].date;
    if (training.at(-1).date > range.end) range.end = training.at(-1).date;
  }
  return range;
}

function updateOwnChart() {
  const target = document.querySelector('#own-chart');
  if (view !== 'profile' || !target) return;
  const { start_pending: pending, start_kg: startWeight, entries } = group.own;
  const weight = pending || ownMetric === 'weight';
  const measure = weight ? metrics.weight : metrics[ownMetric];
  const path = entries.filter(entry => entry[ownMetric] !== null)
    .map(entry => ({ date: entry.date, value: entry[ownMetric] }));
  const ownStart = group.own.start_on ?? group.own.joined_on;
  if (weight && !pending) path.unshift({ date: ownStart, value: startWeight });
  const dateCounts = new Map();
  if (weight && trainingVisible()) {
    for (const pass of trainingState?.own ?? []) dateCounts.set(pass.date, (dateCounts.get(pass.date) ?? 0) + 1);
  }
  const dateMarks = Array.from(dateCounts, ([date, count]) => ({ date, count }));
  const range = ownChartRange();
  document.querySelector('#training-toggle').hidden = !weight;
  const tip = document.querySelector('#own-tip');
  const goal = weight && !pending ? group.own.target_kg : undefined;
  tip.textContent = weight && trainingVisible() && !trainingState ? (trainingError ? 'Träningsdagarna kunde inte hämtas.' :
    'Hämtar träningsdagar …') : goal !== undefined ? 'Mållinjen visar din låsta målvikt.' : '';
  const pointLabel = point => number(point.value, 1) + ' ' + measure.unit;
  graph(target, {
    ...range, cutoff: ownPlaybackDate, focusDate: ownPlaybackDate, goal, min: goal, label: 'Din utveckling',
    series: [{ id: 'own', name: home.profile.name, color: colors[0], points: path }],
    empty: pending ? 'Viktkurvan visas efter din startinvägning.' : 'Logga ett värde för att börja din kurva.',
    pointLabel, yLabel: value => number(value, 1),
    pick: point => { tip.textContent = pointLabel(point) + ' · ' + formatDay(point.date, true); },
    dateMarks, activeDateMark: trainingFocusDay, pickDateMark: showTrainingDay,
  });
  const visibleDay = trainingFocusDay && dateCounts.has(trainingFocusDay) && (!ownPlaybackDate || trainingFocusDay <= ownPlaybackDate);
  if (visibleDay) showTrainingDay(trainingFocusDay);
  else document.querySelector('#training-day-detail').replaceChildren();
  controls(document.querySelector('#own-controls'), ownPlaybackDate, 'own', range);
  renderTrainingCurve(range);
}

function showPlayback(type, value) {
  if (type === 'group') {
    playbackDate = value;
    groupFocusDate = null;
    updateGroupCharts();
  } else {
    ownPlaybackDate = value;
    updateOwnChart();
  }
}

function stopPlayback() {
  if (!playbackTimer) return;
  clearInterval(playbackTimer.interval);
  playbackTimer = null;
}

function play(type) {
  stopPlayback();
  const range = type === 'own' ? ownChartRange() : chartRange();
  const min = dateNumber(range.base), end = dateNumber(range.end);
  const cursor = type === 'group' ? playbackDate : ownPlaybackDate;
  let day = cursor && cursor < range.end ? dateNumber(cursor) : min;
  if (end <= min) {
    showPlayback(type, range.base);
    toast('Resan börjar idag.');
    return;
  }
  const ticks = Math.min(115, end - min);
  const step = Math.max(1, Math.ceil((end - min) / ticks));
  playbackTimer = { type, interval: setInterval(() => {
    day = Math.min(day + step, end);
    if (day >= end) stopPlayback();
    showPlayback(type, dateAt(day));
  }, Math.max(55, 8200 / ticks)) };
  showPlayback(type, dateAt(day));
}

function formattedValue(value) { return value === null || value === undefined || value === '' ? '' : number(value, 1); }

function field(name, label, value = '', required = false, hint = '') {
  return '<label>' + esc(label) + '<input name="' + name + '" inputmode="decimal" maxlength="6" placeholder="0,0" value="' +
    esc(formattedValue(value)) + '"' + (required ? ' required' : '') + '>' + (hint ? '<small>' + esc(hint) + '</small>' : '') + '</label>';
}

function formMarkup(name, body, text) {
  return '<form class="form-grid" data-form="' + name + '">' + body +
    '<p class="form-error" role="alert" hidden></p><div class="form-actions"><button type="submit" class="btn primary">' +
    esc(text) + '</button>' + action('close', 'Stäng', 'quiet') + '</div></form>';
}

function inviteGroupId(value) {
  const id = String(value ?? '').trim();
  if (api.demo) return id || null;
  return /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ? id.toLowerCase() : null;
}

async function syncInviteSchedule(form) {
  const challengeId = inviteGroupId(form.elements.challenge_id?.value);
  const code = compactCode(form.elements.invite_code.value);
  const inviteCode = api.demo || /^[a-f0-9]{16}$/.test(code) ? code || null : null;
  const schedule = (challengeId && !code) || inviteCode
    ? await api.inviteSchedule(challengeId, inviteCode).catch(() => null) : null;
  if (!form.isConnected || compactCode(form.elements.invite_code.value) !== code) return null;
  const note = form.querySelector('[data-invite-schedule]');
  const fieldset = form.querySelector('[data-invite-fields]');
  const submit = form.querySelector('[type=submit]');
  const beforeStart = schedule?.start_on && schedule.today < schedule.start_on;
  form.elements.start_measured_on.value = schedule?.start_on ?? '';
  const status = schedule?.start_on ? (beforeStart
    ? 'Gå med nu och peppa gruppen. Startinvägningen öppnar ' + formatStartDay(schedule.start_on) + '.'
    : 'Ange din vikt från ' + formatStartDay(schedule.start_on) + ' som startvikt.') : '';
  note.hidden = !status && !schedule?.title;
  note.textContent = [schedule?.title, status].filter(Boolean).join(' · ');
  fieldset.hidden = !schedule || !!beforeStart;
  fieldset.disabled = fieldset.hidden;
  submit.textContent = beforeStart ? 'Gå med' : home.profile && schedule ? 'Gå med och lås mitt mål' :
    home.profile ? 'Gå med' : 'Skapa profil';
  void suggestStartWeight(form, fieldset.hidden ? null : schedule.start_on);
  return schedule;
}

function syncChallengeDates(form) {
  const start = form.elements.started_on.value;
  form.elements.ends_on.min = start || home.today;
  const future = start > home.today;
  const weights = form.querySelector('[data-create-weights]');
  if (weights) {
    weights.hidden = future;
    weights.disabled = future;
    form.querySelector('[type=submit]').textContent = future ? 'Skapa utmaning' : 'Skapa och lås mitt mål';
    void suggestStartWeight(form, future ? null : start);
  }
  form.querySelector('[data-start-note]').hidden = !future;
}

function showLogin(kind, draft = {}) {
  home.today = todayInSweden();
  if (kind === 'restore') {
    showDialog('Återställ din profil', formMarkup('restore',
      '<p class="muted">Använd koden du fick när du anmälde dig eller skapade en ny kod under din profil.</p>' +
      '<label>Din återställningskod<input name="code" maxlength="80" autocomplete="off" spellcheck="false" required></label>', 'Återställ'));
    return;
  }
  const inviteId = inviteGroupId(draft.challenge_id ?? new URL(location.href).searchParams.get('join'));
  const current = home.profile;
  const name = current ? '<p class="muted">Du är inloggad som ' + esc(current.name) + '.</p>' :
    '<label>Ditt namn<input name="name" maxlength="32" autocomplete="nickname" required></label>';
  const weights = current ? '<div class="form-pair">' + field('start_kg', 'Startvikt i kg', '', true, 'Syns för gruppen') +
    field('target_kg', 'Målvikt i kg', '', true, 'Syns för gruppen') + '</div>' + startWeightSuggestion + weighTip +
    '<label class="check-label"><input type="checkbox" required>Jag har kontrollerat att startvikten och målvikten stämmer. De låses när jag bekräftar.</label>' : '';
  if (kind === 'join') {
    const challengeFields = '<label>Inbjudningslösenord<input name="invite_code" maxlength="40" autocapitalize="characters" spellcheck="false" value="' +
      esc(draft.invite_code) + '" required></label>' + (inviteId ? '<input type="hidden" name="challenge_id" value="' + esc(inviteId) + '">' : '') +
      '<input type="hidden" name="start_measured_on"><p class="muted" data-invite-schedule hidden></p>';
    showDialog(current ? 'Gå med i utmaningen' : 'Skapa din profil',
      formMarkup(kind, name + challengeFields + '<fieldset data-invite-fields class="form-grid" hidden disabled>' + weights + '</fieldset>',
        current ? 'Gå med' : 'Skapa profil'));
    if (inviteId || draft.invite_code) void syncInviteSchedule(dialog.querySelector('form'));
    return;
  }
  const start = draft.started_on || home.today;
  const end = draft.ends_on || defaultEnd(start);
  showDialog(current ? 'Skapa en utmaning' : 'Skapa din profil', formMarkup(kind, name +
    '<label>Utmaningens namn<input name="title" maxlength="48" value="' + esc(draft.title || 'Gubbtrim') + '" required></label>' +
    '<label>Startdatum<input type="date" name="started_on" min="' + esc(home.today) + '" value="' + esc(start) + '" required></label>' +
    '<label>Slutdatum<input type="date" name="ends_on" min="' + esc(start) + '" value="' + esc(end) + '" required></label>' +
    '<p class="muted" data-start-note hidden>Du kan bjuda in direkt. Startinvägningen öppnar på startdatumet.</p>' +
    (current ? '<fieldset data-create-weights class="form-grid">' + weights + '</fieldset>' : ''),
    current ? 'Skapa utmaning' : 'Skapa profil'));
  syncChallengeDates(dialog.querySelector('form'));
}

const weighTip = '<details class="weigh-tip"><summary>Tips för invägning</summary><p>Väg dig gärna på morgonen, efter att du vaknat och helst efter toalettbesöket. Försök väga dig vid ungefär samma tid och under liknande förutsättningar varje gång. Ställ vågen direkt på ett hårt, plant golv. En matta kan påverka vad vågen visar.</p></details>';
const startWeightSuggestion = '<div class="weighin-suggestion" data-start-weight-suggestion hidden></div>';

async function suggestStartWeight(form, date) {
  const slot = form.querySelector('[data-start-weight-suggestion]');
  const input = form.elements.start_kg;
  if (!slot || slot.dataset.date === (date ?? '')) return;
  slot.dataset.date = date ?? '';
  slot.hidden = true;
  slot.replaceChildren();
  if (!date || !home.challenges.length) return;
  const result = await api.call('start_weight_suggestion', { date }).catch(() => null);
  if (!form.isConnected || slot.dataset.date !== date || result?.weight == null) return;
  const label = document.createElement('span');
  label.textContent = 'Din sparade vikt från ' + formatDay(date, true);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn quiet';
  button.textContent = 'Använd ' + formattedValue(result.weight) + ' kg';
  button.addEventListener('click', () => {
    input.value = formattedValue(result.weight);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  });
  slot.append(label, button);
  slot.hidden = false;
}

async function showWeighinGroups(form, origin) {
  if (home.challenges.length < 2) return;
  const picker = form.querySelector('[data-weighin-groups]');
  const date = form.elements.date;
  const weight = form.elements.weight;
  const groups = await api.call('weighin_groups').catch(() => null);
  if (!form.isConnected) return;
  if (!groups) {
    form.querySelector('[data-weighin-groups-error]').hidden = false;
    return;
  }
  const updateVisibility = () => {
    picker.hidden = !picker.querySelector('input') || !weight.value.trim();
    picker.disabled = picker.hidden;
  };
  const updateGroups = () => {
    const eligible = groups.filter(item => date.value >= item.entry_from);
    const labels = eligible.length > 1 ? eligible.map(item =>
      '<label class="check-label"><input type="checkbox" name="weight_group" value="' + esc(item.id) +
      '"' + (item.id === origin ? ' checked' : '') + '>' + esc(item.title) + '</label>').join('') : '';
    picker.innerHTML = '<legend>Spara vikten i</legend>' + labels;
    updateVisibility();
  };
  date.addEventListener('input', updateGroups);
  weight.addEventListener('input', updateVisibility);
  updateGroups();
}

function showLog(date) {
  if (!group || !home.profile) return showLogin('join');
  home.today = todayInSweden();
  if (groupOver()) {
    toast('Utmaningen är avslutad. Du hittar dina resultat på Min sida.');
    return;
  }
  if (group.own.start_pending) {
    const startDay = formatStartDay(group.challenge.started_on);
    if (home.today < group.challenge.started_on) {
      toast('Startinvägningen öppnar ' + startDay + '.');
      return;
    }
    const goal = group.own.target_kg;
    const goalField = goal === null ? field('target_kg', 'Målvikt i kg', '', true, 'Syns för gruppen') :
      '<p class="muted" data-current-target>Din målvikt är ' + esc(number(goal, 1)) + ' kg.</p>' +
      '<div data-new-target hidden>' + field('target_kg', 'Ny målvikt i kg', '', false,
        'Din tidigare målvikt ligger vid eller över startvikten. Välj en lägre målvikt.') + '</div>';
    showDialog('Registrera startvikten', formMarkup('start_weighin',
      '<p class="muted">Ange vad du vägde ' + esc(startDay) + '. Din startvikt syns för gruppen och låses när du sparar.</p>' +
      field('start_kg', 'Vikt från startdagen i kg', '', true) + goalField +
      startWeightSuggestion + weighTip + '<label class="check-label"><input type="checkbox" required>Det här är min vikt från startdagen.</label>',
      goal === null ? 'Spara och lås startvikt och målvikt' : 'Spara och lås startvikten'));
    void suggestStartWeight(dialog.querySelector('form'), group.challenge.started_on);
    return;
  }
  const lastDay = home.today < group.challenge.ends_on ? home.today : group.challenge.ends_on;
  const day = date ?? lastDay;
  const entry = group.own.entries.find(item => item.date === day);
  showDialog(entry ? 'Rätta invägning' : 'Logga en invägning', formMarkup('entry',
    '<p class="muted">Gruppen ser vikten du sparar där. Dina andra mätvärden sparas privat i den här utmaningen.</p>' +
    '<label>Mätdatum<input name="date" type="date" value="' + day + '" min="' + group.own.joined_on +
    '" max="' + lastDay + '" required></label>' +
    field('weight', 'Vikt i kg', entry?.weight) +
    '<fieldset class="form-grid weighin-groups" data-weighin-groups hidden disabled></fieldset>' +
    '<p class="muted" data-weighin-groups-error hidden>Övriga utmaningar kunde inte hämtas. Du kan spara vikten här.</p>' + weighTip +
    '<div class="form-pair">' + field('fat', 'Fettprocent', entry?.fat, false, 'Bara du') + field('muscle', 'Muskelmassa i kg', entry?.muscle, false, 'Bara du') + '</div>',
    entry ? 'Spara ändringar' : 'Spara invägning'));
  void showWeighinGroups(dialog.querySelector('form'), group.challenge.id);
}

function inviteLink() {
  const url = new URL(location.href);
  url.hash = '';
  url.search = '';
  url.searchParams.set('join', group.challenge.id);
  return url.href;
}

function inviteText() {
  const challenge = group.challenge;
  return 'Häng med i ' + challenge.title + ' på Gubbtrim! 👊\n' +
    'Gå med här ' + inviteLink() + '\n' +
    'Inbjudningslösenord ' + challenge.invite_code + '\n' +
    (challenge.require_start_weighin && todayInSweden() < challenge.started_on ? 'Ni kan gå med och chatta redan nu.\n' : '') +
    (challenge.require_start_weighin ? 'Startinvägning ' + formatStartDay(challenge.started_on) + '. Ange vikten från den dagen.\n' : '') +
    'Vi kör till och med ' + formatDay(challenge.ends_on, true) + '.';
}

function showInvite() {
  if (!group) return;
  const share = 'https://wa.me/?text=' + encodeURIComponent(inviteText());
  showDialog('Bjud in en kompis', '<div class="form-grid"><p class="muted">' +
    (api.demo ? 'Det här är ett exempel. En gemensam länk fungerar när appen är publicerad och ansluten till databasen.' :
      'WhatsApp öppnas med länken och lösenordet ifyllda. Välj vem du vill bjuda in.') +
    '</p><div><small>Inbjudningslösenord</small><code class="code-block">' + esc(group.challenge.invite_code) +
    '</code></div><div class="form-actions"><a class="btn primary" href="' + esc(share) +
    '" target="_blank" rel="noopener noreferrer">' + icon('share') + 'Dela via WhatsApp</a>' +
    action('copy-invite', 'Kopiera inbjudan', 'quiet') + '</div></div>');
}

function showRecovery(code) {
  const shown = code.match(/.{1,4}/g).join('-');
  showDialog('Din personliga återställningskod', '<div class="form-grid"><p>Spara koden på ett säkert ställe. Du behöver den om du byter telefon eller loggar ut.</p>' +
    '<code class="code-block" id="recovery-code">' + esc(shown) + '</code><div class="form-actions">' +
    action('copy-recovery', 'Kopiera koden', 'primary') + action('close', 'Klart', 'quiet') + '</div></div>');
}

function showMenu() {
  const owner = home.profile && group && group.challenge.owner_id === home.profile.id;
  const options = home.challenges.map(challenge =>
    '<button type="button" class="btn quiet" data-challenge="' + esc(challenge.id) + '">' + esc(challenge.title) +
    (challenge.ends_on < home.today ? ' · Avslutad' : '') + '</button>').join('');
  showDialog('Utmaningar och inställningar', '<div class="form-grid">' +
    (options ? '<div><small>Dina utmaningar</small><div class="form-actions">' + options + '</div></div>' : '') +
    '<div class="form-actions">' + action('create', 'Skapa utmaning', '', 'log') + action('join', 'Gå med', 'quiet', 'group') +
    (owner && !groupOver() ? action('end-date', 'Ändra slutdatum', 'quiet', 'calendar') : '') + '</div>' +
    (group ? chatNotificationSettings(group.challenge) : '') +
    '<div class="form-actions">' + action('install', 'Installera appen', 'quiet', 'download') +
    action('guide', 'Så funkar ' + (group?.challenge.title ?? 'Gubbtrim'), 'quiet') + (home.profile ? action('recovery', 'Ny återställningskod', 'quiet') + action('signout', 'Logga ut', 'quiet') : '') +
    '</div></div>');
  if (group) void setupChatNotifications(dialog.querySelector('.notification-setting'), group.challenge);
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast('Kopierat.');
  } catch {
    const field = document.createElement('textarea');
    field.value = value;
    (dialog.open ? dialog : document.body).append(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (copied) toast('Kopierat.');
    else if (dialog.dataset.requiredGuide) {
      const code = dialog.querySelector('#recovery-code');
      if (code) {
        const range = document.createRange();
        range.selectNodeContents(code);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      }
    } else showDialog('Kopiera texten', '<textarea readonly rows="6">' + esc(value) + '</textarea>');
  }
}

function install() {
  if (installPrompt) {
    installPrompt.prompt();
    installPrompt = null;
    return;
  }
  showDialog('Installera Gubbtrim', '<div class="form-grid">' + installSteps +
    (location.protocol === 'file:' ? '<p class="muted">Installationen görs från den publicerade applänken.</p>' : '') + '</div>');
}

function photoMarkup(message) {
  return message.photo ? '<button type="button" class="photo-btn" data-photo="' + esc(message.id) +
    '" aria-label="Öppna foto"><img alt="Foto från ' + esc(message.name) + '" data-photo-src="' + esc(message.photo) + '"></button>' : '';
}

const reactionKind = reaction => reaction.kind ?? 'fist';

function messageReactionCounts(message) {
  const counts = new Map();
  for (const reaction of message.reactions) {
    const kind = reactionKind(reaction);
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return Object.entries(chatReactionKinds).map(([kind, [emoji, label]]) => {
    const count = counts.get(kind);
    if (!count) return '';
    return '<button type="button" class="btn quiet" data-who="' + esc(message.id) + '" data-who-kind="' + kind +
      '" aria-label="' + (kind === 'fist' ? 'Visa vilka som gett fistbumps' : 'Visa vilka som reagerat med ' + label) +
      '">' + (kind === 'fist' ? '' : emoji + ' ') + count + '</button>';
  }).join('');
}

function messageMarkup(message, comments = [], nested = false) {
  const ownMessage = message.profile_id === home.profile.id;
  const mine = message.reactions.some(reaction => reaction.id === home.profile.id && reactionKind(reaction) === 'fist');
  return '<article class="message" style="--tone:' + tone(message.color) + '"><header class="message-head">' +
    avatar(message.name, message.color) + '<strong>' + esc(message.name) + '</strong><time datetime="' +
    esc(message.created_at) + '">' + esc(chatTime.format(new Date(message.created_at))) + '</time>' +
    (ownMessage ? '<button type="button" class="btn quiet message-edit" data-edit-message="' + esc(message.id) +
      '" aria-label="Redigera meddelande" title="Redigera meddelande">⋯</button>' : '') + '</header>' +
    (message.text ? '<p>' + esc(message.text) + '</p>' : '') + photoMarkup(message) +
    (message.edited_at ? '<small class="message-edited">Redigerat</small>' : '') +
    '<div class="message-actions"><button type="button" class="btn quiet" data-react="' + esc(message.id) +
    '" aria-pressed="' + mine + '" aria-label="' + (mine ? 'Ta bort fistbump' : 'Ge fistbump') + '">👊</button>' +
    '<button type="button" class="btn quiet" data-reaction-picker="' + esc(message.id) +
    '" aria-label="Fler reaktioner" title="Fler reaktioner">☺+</button>' + messageReactionCounts(message) +
    (nested ? '' : '<button type="button" class="btn quiet" data-reply="' + esc(message.id) + '">Kommentera</button>') +
    '</div>' + (comments.length ? '<div class="comments">' + comments.map(comment => messageMarkup(comment, [], true)).join('') +
      '</div>' : '') + '</article>';
}

function showMessageEditor(id) {
  const message = chat.find(item => item.id === id && item.profile_id === home.profile.id);
  if (!message) return;
  showDialog('Redigera meddelande', formMarkup('edit_message',
    '<input type="hidden" name="message_id" value="' + esc(id) + '">' +
    '<input type="hidden" name="edited_at" value="' + esc(message.edited_at) + '">' +
    '<label>' + (message.photo ? 'Bildtext' : 'Meddelande') + '<textarea name="text" rows="4" maxlength="1500"' +
    (message.photo ? '' : ' required') + '>' + esc(message.text) + '</textarea></label>', 'Spara ändringar'));
  dialog.querySelector('textarea').focus();
}

function showReactionPicker(id) {
  const message = chat.find(item => item.id === id);
  if (!message || pendingChatReactions.has(id)) return;
  const mine = message.reactions.find(reaction => reaction.id === home.profile.id);
  const selected = mine && reactionKind(mine);
  showDialog('Reagera', '<div class="chat-reaction-picker">' +
    Object.entries(chatReactionKinds).map(([kind, [emoji, label]]) =>
      '<button type="button" class="btn quiet" data-choose-reaction="' + esc(id) + '" data-reaction-kind="' + kind +
      '" aria-pressed="' + (selected === kind) + '" aria-label="' + label + '" title="' + label + '">' +
      emoji + '</button>').join('') + '</div><p class="form-error" data-reaction-error role="alert" hidden></p>');
}

async function changeMessageReaction(button, id, kind) {
  const message = chat.find(item => item.id === id);
  if (!message || pendingChatReactions.has(id)) return;
  const active = !message.reactions.some(reaction => reaction.id === home.profile.id && reactionKind(reaction) === kind);
  const inPicker = Boolean(button.dataset.chooseReaction);
  const errorBox = inPicker ? dialog.querySelector('[data-reaction-error]') : null;
  if (errorBox) errorBox.hidden = true;
  pendingChatReactions.add(id);
  button.disabled = true;
  try {
    await api.call('reaction', { challenge_id: group.challenge.id, message_id: id, kind, active });
    if (inPicker && button.isConnected && dialog.open) dialog.close();
    await refreshChat({ force: true });
  } catch (error) {
    if (!errorBox?.isConnected || !dialog.open) throw error;
    errorBox.textContent = error.message || 'Reaktionen kunde inte sparas.';
    errorBox.hidden = false;
  } finally {
    pendingChatReactions.delete(id);
    button.disabled = false;
  }
}

function cancelFistbumpHold() {
  clearTimeout(fistbumpHold?.timer);
  fistbumpHold = null;
}

document.addEventListener('pointerdown', event => {
  const button = event.target.closest('[data-react]');
  ignoreFistbumpRelease = false;
  cancelFistbumpHold();
  if (!button || button.disabled || !event.isPrimary || event.button !== 0) return;
  fistbumpHold = {
    id: event.pointerId, x: event.clientX, y: event.clientY,
    timer: setTimeout(() => {
      if (!button.isConnected || dialog.open || pendingChatReactions.has(button.dataset.react)) return;
      // Releasing a long press can produce a click inside the newly opened dialog.
      ignoreFistbumpRelease = true;
      showReactionPicker(button.dataset.react);
    }, 500),
  };
});
document.addEventListener('pointermove', event => {
  if (fistbumpHold?.id === event.pointerId &&
      Math.hypot(event.clientX - fistbumpHold.x, event.clientY - fistbumpHold.y) > 10) cancelFistbumpHold();
}, { passive: true });
for (const type of ['pointerup', 'pointercancel']) {
  document.addEventListener(type, event => {
    if (fistbumpHold?.id === event.pointerId) cancelFistbumpHold();
  });
}
app.addEventListener('contextmenu', event => {
  if (event.target.closest('[data-react]')) event.preventDefault();
});

function renderMessages(scroll = false) {
  const target = document.querySelector('#messages');
  if (!target) return;
  const nearEnd = scroll || target.scrollHeight - target.scrollTop - target.clientHeight < 85;
  const comments = new Map();
  for (const message of chat) {
    if (!message.parent_id) continue;
    if (!comments.has(message.parent_id)) comments.set(message.parent_id, []);
    comments.get(message.parent_id).push(message);
  }
  const oldScroll = target.scrollTop;
  target.innerHTML = chat.filter(message => !message.parent_id).map(message => messageMarkup(message, comments.get(message.id) ?? [])).join('') ||
    '<p class="muted">Säg hej till gänget eller lägg in den första bilden.</p>';
  target.scrollTop = nearEnd ? target.scrollHeight : oldScroll;
  for (const img of target.querySelectorAll('[data-photo-src]')) {
    api.photo(img.dataset.photoSrc).then(url => {
      if (url) img.src = url;
      if (nearEnd) img.addEventListener('load', () => { target.scrollTop = target.scrollHeight; }, { once: true });
    }).catch(() => { img.alt = 'Bilden kunde inte hämtas'; });
  }
}

async function refreshChat({ force = false, scroll = false } = {}) {
  const id = group?.challenge.id;
  if (!id || view !== 'chat') return;
  try {
    const messages = await api.call('chat', { challenge_id: id, reaction_catalog: 2 });
    if (view !== 'chat' || group?.challenge.id !== id) return;
    const signature = JSON.stringify(messages);
    if (force || signature !== chatSignature) {
      chat = messages;
      chatSignature = signature;
      renderMessages(scroll);
    }
  } catch (error) {
    if (force) {
      const area = document.querySelector('#messages');
      if (area) area.textContent = error.message || 'Chatten kunde inte laddas.';
    }
  }
}

function renderAttachment() {
  const element = document.querySelector('#attachment');
  const replyNote = document.querySelector('#reply-note');
  if (!element || !replyNote) return;
  const message = chat.find(item => item.id === replyTo);
  replyNote.hidden = !message;
  replyNote.innerHTML = message ? '<span>Kommentar till ' + esc(message.name) + '</span>' +
    iconAction('cancel-reply', 'Avbryt kommentar', 'close') : '';
  element.hidden = !attachment;
  element.innerHTML = attachment ? '<img alt="Bifogad bild" src="' + esc(attachmentUrl) + '"><span>Bild bifogad</span>' +
    iconAction('remove-photo', 'Ta bort bifogad bild', 'close') : '';
}

async function makeJpeg(file) {
  if (!file.type.startsWith('image/') || file.size > 24 * 1024 * 1024) throw new Error('Välj en bild som är mindre än 24 MB.');
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    const ratio = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.79));
    if (!blob || blob.size > 2 * 1024 * 1024) throw new Error('Bilden är för stor för chatten.');
    return blob;
  } catch {
    throw new Error('Bilden kunde inte öppnas. Prova en bild i JPG, PNG eller WebP.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function clearAttachment() {
  attachment = null;
  if (attachmentUrl) URL.revokeObjectURL(attachmentUrl);
  attachmentUrl = null;
  const input = document.querySelector('#chat-photo');
  if (input) input.value = '';
  renderAttachment();
}

async function postChat(form) {
  if (busyMessage || !group) return;
  const text = new FormData(form).get('text').trim();
  if (!text && !attachment) return toast('Skriv något eller lägg till en bild.');
  const submit = form.querySelector('[type=submit]');
  const challenge = group.challenge.id;
  const messageId = randomId();
  let photo;
  busyMessage = true;
  submit.disabled = true;
  try {
    if (attachment) photo = await api.uploadPhoto(challenge, home.profile.id, attachment);
    await api.call('message', { challenge_id: challenge, message_id: messageId, text, photo: photo ?? null, parent_id: replyTo });
    form.reset();
    replyTo = null;
    clearAttachment();
    document.querySelector('#chat-error')?.replaceChildren();
    await refreshChat({ force: true, scroll: true });
  } catch (error) {
    if (photo && error.status && error.status < 500) await api.discardPhoto(photo);
    const errorBox = document.querySelector('#chat-error');
    if (errorBox) errorBox.textContent = error.message || 'Meddelandet kunde inte skickas.';
  } finally {
    busyMessage = false;
    submit.disabled = false;
  }
}

function clearInvite() {
  const url = new URL(location.href);
  if (!url.searchParams.has('join')) return;
  url.searchParams.delete('join');
  if (location.protocol !== 'file:') history.replaceState(null, '', url.href);
}

async function loadGroup(id, initial = false) {
  stopPlayback();
  const newGroup = group?.challenge.id !== id;
  group = await api.call('group', { challenge_id: id });
  if (newGroup) {
    resetTraining();
    resetPushupBonus();
    ownMetric = 'weight';
    workoutState = null;
    ++workoutRequest;
  }
  if (initial) {
    view = 'group';
    highlight = '';
    playbackDate = null;
    ownPlaybackDate = null;
    groupFocusDate = null;
    replyTo = null;
    clearAttachment();
    chat = [];
    chatSignature = '';
  }
  writeJson(groupIdKey, id);
  render();
  refreshWorkout();
  void refreshTraining();
  void refreshPushupBonus();
}

async function bootstrap(wanted, recoveryCode = null) {
  const previous = home.profile?.id;
  home = await api.call('home');
  if (home.profile?.id !== previous) {
    resetPersonal();
    resetTraining();
    resetPushupBonus();
    meltPouredGroups.clear();
  }
  const launch = new URL(location.href);
  const inviteParam = launch.searchParams.get('join');
  const invite = inviteGroupId(inviteParam);
  const chatId = inviteGroupId(launch.searchParams.get('chat'));
  const bonusId = inviteGroupId(launch.searchParams.get('bonus'));
  const choices = home.challenges.map(item => item.id);
  const stored = savedJson(groupIdKey, null);
  const chosen = [wanted, invite, chatId, bonusId, stored, choices[0]].find(candidate => choices.includes(candidate));
  const openBonus = !wanted && !invite && !chatId && bonusId && bonusId === chosen;
  if (chosen) {
    await loadGroup(chosen, true);
    if (!wanted && !invite && chatId === chosen) {
      launch.searchParams.delete('chat');
      history.replaceState(null, '', launch.href);
      navigate('chat');
    }
    if (openBonus) {
      launch.searchParams.delete('bonus');
      if (location.protocol !== 'file:') history.replaceState(null, '', launch.href);
    }
  }
  else {
    group = null;
    workoutState = null;
    ++workoutRequest;
    render();
  }
  const next = inviteParam && !choices.includes(invite) && !wanted ? () => showLogin('join') :
    openBonus ? async () => {
      await refreshPushupBonus();
      if (view === 'group' && group?.challenge.id === bonusId && !dialog.open) showPushupBonusInfo();
    } : null;
  if (home.profile && !home.profile.guide_seen) showWelcomeGuide({ required: true, next, recoveryCode });
  else if (recoveryCode) showRecovery(recoveryCode);
  else next?.();
}

function decimal(form, name, min, max) {
  const raw = String(form.get(name) ?? '').trim();
  if (raw === '') return null;
  const value = Number(raw.replace(',', '.'));
  if (!/^\d+([.,]\d)?$/.test(raw) || !Number.isFinite(value) || value < min || value > max) {
    throw new Error('Skriv ett värde mellan ' + min + ' och ' + max + ', med högst en decimal.');
  }
  return value;
}

async function handleForm(form) {
  const kind = form.dataset.form;
  if (kind === 'recovery') {
    const result = await api.call('recovery');
    showRecovery(result.recovery_code);
    return;
  }
  if (kind === 'logout') {
    await api.signOut();
    resetPersonal();
    dialog.close();
    await bootstrap();
    return;
  }
  const values = new FormData(form);
  if (kind === 'pushup_bonus') {
    await savePushupBonus('log', { date: values.get('date'), reps: Number(values.get('reps')) });
    if (form.isConnected && dialog.open) dialog.close();
    toast('Armhävningarna är sparade.');
    return;
  }
  if (kind === 'edit_message') {
    try {
      await api.call('edit_message', { challenge_id: group.challenge.id, message_id: values.get('message_id'),
        edited_at: values.get('edited_at') || null, text: values.get('text').trim() });
    } catch (error) {
      void refreshChat();
      throw error;
    }
    if (form.isConnected && dialog.open) dialog.close();
    await refreshChat({ force: true });
    return;
  }
  if (kind === 'training') return saveTraining(form, values);
  if (kind === 'guide_seen') {
    await api.personal('guide_seen');
    home.profile.guide_seen = true;
    const next = guideNext;
    guideNext = null;
    dialog.close();
    next?.();
    return;
  }
  if (kind === 'measure' || kind === 'edit_measure') {
    const payload = { date: values.get('date') };
    for (const key of Object.keys(measurementLabels)) {
      const unchanged = kind === 'edit_measure' && values.get(key).trim() === form.elements[key].defaultValue;
      payload[key] = unchanged ? null : decimal(values, key, 10, 300);
    }
    const first = Object.keys(measurementLabels).find(key => payload[key] !== null);
    if (!first) throw new Error(kind === 'edit_measure' ? 'Ändra minst ett mått.' : 'Fyll i minst ett mått.');
    await api.personal('measure', payload);
    bodyMetric = first;
    dialog.close();
    await refreshPersonal();
    toast('Dina mått är sparade.');
    return;
  }
  if (kind === 'photo_unlock') return unlockPhotos(values);
  if (kind === 'save_private_photo') return savePrivatePhoto(values);
  if (kind === 'delete_private_photo') {
    await api.personal('delete_photo', { id: values.get('id') });
    dialog.close();
    await refreshPersonal();
    toast('Bilden är borttagen.');
    return;
  }
  if (kind === 'create' || kind === 'join') {
    const payload = {
      name: String(values.get('name') ?? '').trim(),
      title: String(values.get('title') ?? '').trim(),
      started_on: values.get('started_on'),
      ends_on: values.get('ends_on'),
      invite_code: compactCode(values.get('invite_code')),
      challenge_id: inviteGroupId(values.get('challenge_id')),
    };
    const futureCreate = kind === 'create' && payload.started_on > home.today;
    if (kind === 'create' && (!payload.title || !payload.started_on || !payload.ends_on ||
      payload.started_on < home.today || payload.ends_on < payload.started_on)) {
      throw new Error('Ange ett namn och välj ett slutdatum på eller efter starten.');
    }
    const schedule = kind === 'join' ? await syncInviteSchedule(form) :
      { title: payload.title, started_on: payload.started_on, start_on: payload.started_on, ends_on: payload.ends_on };
    if (kind === 'join' && (!payload.invite_code || !schedule)) throw new Error('Kontrollera inbjudningslösenordet.');
    const earlyJoin = kind === 'join' && schedule.start_on && schedule.today < schedule.start_on;
    if (schedule?.ends_on && schedule.ends_on < (schedule.today ?? home.today)) throw new Error('Utmaningen har avslutats.');
    if (!home.profile && !earlyJoin) {
      const result = await api.call('register', { name: payload.name });
      home = await api.call('home');
      render();
      showWelcomeGuide({ required: true, firstWeighin: !futureCreate, schedule,
        recoveryCode: result.recovery_code, next: () => showLogin(kind, payload) });
      return;
    }
    if (!futureCreate && !earlyJoin) {
      const weights = new FormData(form);
      payload.start_measured_on = schedule.start_on ?? null;
      payload.start_kg = decimal(weights, 'start_kg', 20, 500);
      payload.target_kg = decimal(weights, 'target_kg', 20, 500);
      if (!payload.start_kg || !payload.target_kg || payload.target_kg >= payload.start_kg)
        throw new Error('Fyll i startvikt och en lägre målvikt.');
      const confirmed = form.querySelector('input[type="checkbox"][required]');
      if (confirmed && !confirmed.checked) throw new Error('Bekräfta att startvikten och målvikten stämmer.');
    }
    const result = await api.call(kind, payload);
    dialog.close();
    clearInvite();
    try {
      await bootstrap(result.challenge_id, result.recovery_code);
    } catch (error) {
      if (result.recovery_code) showRecovery(result.recovery_code);
      throw error;
    }
    return;
  }
  if (kind === 'restore') {
    await api.call('restore', { code: values.get('code') });
    dialog.close();
    await bootstrap();
    if (!dialog.open) toast('Din profil är återställd.');
    return;
  }
  if (kind === 'end_date') {
    await api.call('end_date', { challenge_id: group.challenge.id, ends_on: values.get('ends_on') });
    dialog.close();
    await bootstrap(group.challenge.id);
    toast('Slutdatum sparat.');
    return;
  }
  if (kind === 'start_weighin') {
    const id = group.challenge.id;
    await api.call(kind, { challenge_id: id, start_kg: decimal(values, 'start_kg', 20, 500),
      target_kg: values.get('target_kg') ? decimal(values, 'target_kg', 20, 500) : null });
    dialog.close();
    view = 'profile';
    ownMetric = 'weight';
    ownPlaybackDate = null;
    await loadGroup(id);
    toast('Din startvikt är sparad och låst.');
    return;
  }
  if (kind === 'entry') {
    const entry = { challenge_id: group.challenge.id, date: values.get('date'),
      weight: decimal(values, 'weight', 20, 500), fat: decimal(values, 'fat', 0, 100), muscle: decimal(values, 'muscle', 0, 500) };
    if ([entry.weight, entry.fat, entry.muscle].every(value => value === null)) throw new Error('Fyll i minst ett mätvärde.');
    if (entry.weight !== null && !form.querySelector('[data-weighin-groups]').disabled) {
      entry.challenge_ids = values.getAll('weight_group');
      if (!entry.challenge_ids.length) throw new Error('Välj minst en utmaning att spara vikten i.');
    }
    await api.call('entry', entry);
    dialog.close();
    view = 'profile';
    ownMetric = entry.weight !== null ? 'weight' : entry.fat !== null ? 'fat' : 'muscle';
    ownPlaybackDate = null;
    const chosen = entry.challenge_ids ?? [entry.challenge_id];
    await loadGroup(chosen.includes(entry.challenge_id) ? entry.challenge_id : chosen[0]);
    toast(chosen.length > 1 ? 'Vikten är sparad i ' + chosen.length + ' utmaningar.' : 'Din invägning är sparad.');
  }
}

function navigate(key) {
  if (!group) return;
  if (key === view) return;
  stopPlayback();
  view = key;
  render();
  if (key !== 'chat') void refreshTraining();
  if (key === 'group') void refreshPushupBonus();
}

const actions = {
  group: () => navigate('group'),
  chat: () => navigate('chat'),
  profile: () => navigate('profile'),
  log: showLogChoices,
  'log-weight': () => showLog(),
  'log-training': showTrainingForm,
  'more-training': () => {
    trainingExpanded = !trainingExpanded;
    renderTrainingFeed();
    document.querySelector('#training-feed [data-action="more-training"]')?.focus();
  },
  'retry-training': () => refreshTraining(true),
  'workout-accept': () => changeWorkout('accept'),
  'workout-decline': () => changeWorkout('decline'),
  'pushup-info': showPushupBonusInfo,
  'pushup-log': showPushupBonusLog,
  'pushup-join': async () => {
    await savePushupBonus('join');
    if (dialog.open) dialog.close();
    toast('Du är med i januaribonusen!');
  },
  'pushup-dismiss': () => {
    writeJson(bonusDismissalKey(), true);
    renderPushupBonus();
  },
  install,
  invite: showInvite,
  menu: showMenu,
  guide: () => showWelcomeGuide(),
  melt: showMelt,
  measure: showMeasure,
  'edit-measurement': () => showMeasureEditor(),
  'reload-personal': refreshPersonal,
  'unlock-photos': showPhotoUnlock,
  'add-private-photo': openProfilePhotoForm,
  'retry-photo-key': async () => { await openProfilePhotoKey(); renderPersonal(); },
  'take-private-photo': openPrivateCamera,
  'open-photo-archive': () => showPrivatePhotoArchive(),
  'compare-private-photos': showPhotoComparison,
  'play-private-photos': showPhotoPlayback,
  'choose-private-photo': () => document.querySelector('#private-file')?.click(),
  create: () => showLogin('create'),
  join: () => showLogin('join'),
  restore: () => showLogin('restore'),
  demo: async () => { if (api.demo) { writeJson(demoSessionKey, 'demo-alex'); clearInvite(); await bootstrap('demo-challenge'); } },
  close: () => { if (!dialog.dataset.requiredGuide) dialog.close(); },
  'copy-invite': () => copyText(inviteText()),
  'copy-recovery': () => copyText(document.querySelector('#recovery-code')?.textContent ?? ''),
  'end-date': () => showDialog('Ändra slutdatum', formMarkup('end_date', '<label>Slutdatum<input type="date" name="ends_on" min="' +
    (home.today < group.challenge.started_on ? group.challenge.started_on : home.today) +
    '" value="' + group.challenge.ends_on + '" required></label><p class="muted">Hela slutdagen räknas för alla deltagare.</p>', 'Spara slutdatum')),
  recovery: () => showDialog('Skapa en ny kod', formMarkup('recovery',
    '<p>Den nya koden ersätter din tidigare återställningskod. Spara den nya koden på ett säkert ställe.</p>', 'Skapa kod')),
  signout: () => showDialog('Logga ut', formMarkup('logout',
    '<p>Din personliga återställningskod behövs för att öppna samma profil igen.</p>', 'Logga ut')),
  'play-group': () => play('group'),
  'play-own': () => play('own'),
  pause: () => {
    const type = playbackTimer?.type;
    stopPlayback();
    if (type === 'group') updateGroupCharts();
    if (type === 'own') updateOwnChart();
  },
  'pick-photo': () => document.querySelector('#chat-photo')?.click(),
  'remove-photo': clearAttachment,
  'cancel-reply': () => { replyTo = null; renderAttachment(); },
  retry: () => start(),
};

async function handleClick(button) {
  const data = button.dataset;
  if (data.action) {
    await actions[data.action]?.();
  } else if (data.person) {
    highlight = highlight === data.person ? '' : data.person;
    for (const person of app.querySelectorAll('.person-main')) person.setAttribute('aria-pressed', String(person.dataset.person === highlight));
    updateGroupCharts();
  } else if (data.unit) {
    unit = data.unit;
    for (const toggle of app.querySelectorAll('[data-unit]')) toggle.setAttribute('aria-pressed', String(toggle.dataset.unit === unit));
    updateGroupCharts();
  } else if (data.weightUnit) {
    groupWeightUnit = data.weightUnit;
    updateGroupCharts();
  } else if (data.bodyMetric) {
    bodyMetric = data.bodyMetric;
    renderPersonal();
    document.querySelector('[data-body-metric="' + bodyMetric + '"]')?.focus();
  } else if (data.editMeasure) {
    showMeasureEditor(data.editMeasure);
  } else if (data.trainingWho) {
    showTrainingBumps(data.trainingWho);
  } else if (data.privatePhoto) {
    await showPrivatePhoto(data.privatePhoto);
  } else if (data.removePrivatePhoto) {
    showDialog('Ta bort privat bild', formMarkup('delete_private_photo',
      '<p>Bilden tas bort permanent.</p><input type="hidden" name="id" value="' + esc(data.removePrivatePhoto) + '">', 'Ta bort bilden'));
  } else if (data.ownMetric) {
    ownMetric = data.ownMetric;
    for (const tab of app.querySelectorAll('[data-own-metric]')) tab.setAttribute('aria-selected', String(tab.dataset.ownMetric === ownMetric));
    updateOwnChart();
  } else if (data.edit) {
    showLog(data.edit);
  } else if (data.challenge) {
    dialog.close();
    await loadGroup(data.challenge, true);
  } else if (data.trainingBump) {
    await toggleTrainingBump(button);
  } else if (data.bump) {
    button.disabled = true;
    button.classList.add('pulse');
    try {
      await api.call('bump', { challenge_id: group.challenge.id, profile_id: data.bump });
      button.title = 'Skickad idag';
      const friend = group.members.find(person => person.id === data.bump);
      if (friend) {
        friend.bumped = true;
        button.setAttribute('aria-label', 'Fistbump skickad till ' + friend.name);
        toast('Fistbump till ' + friend.name + ' 👊');
      }
    } catch (error) {
      button.disabled = false;
      throw error;
    }
  } else if (data.editMessage) {
    showMessageEditor(data.editMessage);
  } else if (data.reactionPicker) {
    showReactionPicker(data.reactionPicker);
  } else if (data.react || data.chooseReaction) {
    await changeMessageReaction(button, data.react || data.chooseReaction, data.reactionKind ?? 'fist');
  } else if (data.who) {
    const kind = data.whoKind;
    const names = chat.find(item => item.id === data.who)?.reactions
      .filter(reaction => reactionKind(reaction) === kind).map(reaction => reaction.name);
    showDialog(kind === 'fist' ? 'Fistbumps 👊' : 'Reaktioner ' + chatReactionKinds[kind][0],
      '<p>' + esc(names?.join(', ') || '') + '</p>');
  } else if (data.reply) {
    replyTo = data.reply;
    renderAttachment();
    document.querySelector('#chat-text')?.focus();
  } else if (data.photo) {
    const message = chat.find(item => item.id === data.photo);
    if (message?.photo) {
      const url = await api.photo(message.photo);
      if (url) showDialog('Foto från ' + message.name, '<img class="expanded-photo" src="' + esc(url) + '" alt="Foto från ' + esc(message.name) + '">');
    }
  }
}

dialog.addEventListener('cancel', event => { if (dialog.dataset.requiredGuide) event.preventDefault(); });
dialog.addEventListener('close', () => { if (!dialog.open) clearPrivatePhotoPreview(); });
document.addEventListener('click', event => {
  if (ignoreFistbumpRelease && event.detail !== 0) {
    ignoreFistbumpRelease = false;
    return;
  }
  const button = event.target.closest('button');
  if (button && !button.disabled) handleClick(button).catch(error => toast(error.message || 'Något gick fel.', true));
});
document.addEventListener('submit', event => {
  if (event.target.id === 'composer') {
    event.preventDefault();
    postChat(event.target);
    return;
  }
  if (!event.target.dataset.form) return;
  event.preventDefault();
  const form = event.target;
  const submit = form.querySelector('[type=submit]');
  const message = form.querySelector('.form-error');
  if (submit.disabled) return;
  submit.disabled = true;
  form.dataset.submitting = 'true';
  message.hidden = true;
  handleForm(form).catch(error => {
    if (form.isConnected) {
      message.hidden = false;
      message.textContent = error.message || 'Något gick fel.';
    } else toast(error.message || 'Något gick fel.', true);
  }).finally(() => {
    delete form.dataset.submitting;
    submit.disabled = false;
  });
});
document.addEventListener('input', event => {
  const form = event.target.form;
  if (event.target.name === 'started_on' && form?.dataset.form === 'create') {
    syncChallengeDates(form);
    return;
  }
  if (event.target.name === 'start_kg' && form?.dataset.form === 'start_weighin' && group.own.target_kg !== null) {
    let weighin;
    try { weighin = decimal(new FormData(form), 'start_kg', 20, 500); } catch { weighin = null; }
    const needsNewTarget = weighin !== null && weighin <= group.own.target_kg;
    form.querySelector('[data-new-target]').hidden = !needsNewTarget;
    form.querySelector('[data-current-target]').hidden = needsNewTarget;
    form.elements.target_kg.disabled = !needsNewTarget;
    form.elements.target_kg.required = needsNewTarget;
  }
  const type = event.target.dataset.seek;
  if (type) {
    stopPlayback();
    const value = dateAt(Number(event.target.value));
    event.target.setAttribute('aria-valuetext', formatDay(value, true));
    showPlayback(type, value);
  }
});
document.addEventListener('change', async event => {
  if (event.target.hasAttribute('data-show-training-curve')) {
    writeJson(trainingCurvePreference(), event.target.checked);
    renderTrainingCurve(ownChartRange());
    return;
  }
  if (event.target.hasAttribute('data-show-training')) {
    writeJson(trainingPreference(), event.target.checked);
    ownPlaybackDate = null;
    stopPlayback();
    updateOwnChart();
    if (event.target.checked) void refreshTraining();
    return;
  }
  if (event.target.name === 'kind' && event.target.form?.dataset.form === 'training') {
    syncTrainingFields(event.target.form);
    return;
  }
  if (event.target.dataset.workoutMovement) {
    await changeWorkout('check', Number(event.target.dataset.workoutMovement), event.target.checked);
    return;
  }
  if (event.target.name === 'invite_code' && event.target.form?.dataset.form === 'join') {
    syncInviteSchedule(event.target.form);
  }
  if (['private-camera', 'private-file'].includes(event.target.id) && event.target.files[0] && privatePhotoDraft) {
    closePhotoActivity();
    selectPrivatePhotoFile(event.target.files[0]);
    return;
  }
  if (event.target.id === 'chat-photo' && event.target.files[0]) {
    const form = event.target.closest('form');
    const error = form.querySelector('.form-error');
    try {
      const blob = await makeJpeg(event.target.files[0]);
      clearAttachment();
      attachment = blob;
      attachmentUrl = URL.createObjectURL(blob);
      error.textContent = '';
      renderAttachment();
    } catch (problem) { error.textContent = problem.message; }
  }
  if (event.target.name === 'date' && event.target.closest('[data-form="entry"]')) {
    const form = event.target.form;
    const entry = group.own.entries.find(item => item.date === event.target.value);
    for (const key of ['weight', 'fat', 'muscle']) form.elements[key].value = formattedValue(entry?.[key]);
    form.elements.weight.dispatchEvent(new Event('input'));
    form.querySelector('[type=submit]').textContent = entry ? 'Spara ändringar' : 'Spara invägning';
  }
});
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
});

async function tick(event) {
  if (!document.hidden) refreshMelt();
  if (refreshing || document.hidden || !group || !home.profile || dialog.open || playbackTimer) return;
  refreshing = true;
  try {
    if (view === 'chat') {
      await refreshChat();
    } else if (view === 'profile') {
      const now = todayInSweden();
      if (now !== home.today) {
        home.today = now;
        updateOwnChart();
      }
    } else if (view === 'group' && !playbackDate && !groupFocusDate) {
      const now = todayInSweden();
      const dateChanged = now !== home.today;
      home.today = now;
      const updated = await api.call('group', { challenge_id: group.challenge.id });
      if (view === 'group' && !dialog.open && updated.challenge.id === group.challenge.id &&
        (dateChanged || JSON.stringify(updated) !== JSON.stringify(group))) {
        group = updated;
        render();
      }
    }
    if (view !== 'chat') void refreshTraining();
    if (view === 'group') void refreshPushupBonus();
    if (view === 'group' || (view === 'profile' &&
      (event?.type === 'visibilitychange' || workoutState?.date !== todayInSweden()))) {
      await refreshWorkout();
    }
  } catch {
    // Keep the latest loaded view available during brief connection interruptions.
  } finally {
    refreshing = false;
  }
}

async function start() {
  try {
    await bootstrap();
  } catch (error) {
    app.innerHTML = '<main class="welcome"><div class="card form-grid"><h1>Gubbtrim</h1><p>' + esc(error.message || 'Appen kunde inte öppnas.') +
      '</p>' + action('retry', 'Försök igen', 'primary') + '</div></main>';
  }
}

start();
setInterval(tick, 12000);
document.addEventListener('visibilitychange', tick);
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !window.GUBBTRIM_STANDALONE) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js?startup=25', { updateViaCache: 'none' }).catch(() => {}));
}
