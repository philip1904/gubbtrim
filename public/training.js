const trainingKinds = {
  crossfit: { label: 'CrossFit', verb: 'körde CrossFit', fields: 'minutes' },
  gym: { label: 'Gym', verb: 'tränade på gym', fields: 'minutes' },
  walking: { label: 'Promenad', verb: 'gick', fields: 'cardio' },
  running: { label: 'Löpning', verb: 'sprang', fields: 'cardio' },
  cycling: { label: 'Cykel', verb: 'cyklade', fields: 'cardio' },
  rowing: { label: 'Rodd', verb: 'rodde', fields: 'erg' },
  ski: { label: 'Ski', verb: 'körde Ski', fields: 'erg' },
  mikkos: { label: 'Mikkos', verb: 'körde Mikkos', fields: 'mikkos' },
  challenge: { label: 'Dagens challenge', verb: 'klarade dagens challenge' },
};
const trainingPreference = () => 'gubbtrim-training-days:' + home.profile?.id;
const trainingVisible = () => savedJson(trainingPreference(), false);
let trainingState = null;
let trainingLoad = null;
let trainingError = false;
let trainingExpanded = false;
let trainingFocusDay = null;

function resetTraining() {
  trainingState = null;
  trainingLoad = null;
  trainingError = false;
  trainingExpanded = false;
  trainingFocusDay = null;
}

function showLogChoices() {
  if (!group || todayInSweden() > group.challenge.ends_on) return showLog();
  showDialog('Vad vill du logga?', '<div class="form-actions">' +
    action('log-weight', 'Vikt', 'primary') + action('log-training', 'Träning', 'quiet') + '</div>');
}

function integerTrainingField(name, label, min, max, required = false) {
  return '<label>' + label + '<input type="number" name="' + name + '" min="' + min +
    '" max="' + max + '" step="1" inputmode="numeric"' + (required ? ' required' : '') + '></label>';
}

function showTrainingForm() {
  const today = todayInSweden();
  if (today > group.challenge.ends_on) {
    toast('Utmaningen är avslutad.');
    return;
  }
  const options = Object.entries(trainingKinds).filter(([kind]) => kind !== 'challenge')
    .map(([kind, info]) => '<label><input type="radio" name="kind" value="' + kind +
      '" required><span>' + esc(info.label) + '</span></label>').join('');
  showDialog('Logga träning', formMarkup('training',
    '<fieldset class="training-kinds"><legend>Aktivitet</legend><div class="activity-options">' + options +
    '</div></fieldset><label>Datum<input type="date" name="date" value="' + today + '" max="' + today + '"' +
    (trainingState ? ' min="' + esc(trainingState.joined_on) + '"' : '') + ' required></label>' +
    '<fieldset class="training-cardio" data-training-fields="cardio" hidden disabled>' +
    field('km', 'Distans i km (valfritt)') + '</fieldset>' +
    '<fieldset class="training-cardio" data-training-fields="cardio minutes" hidden disabled>' +
    integerTrainingField('minutes', 'Minuter (valfritt)', 1, 1440) + '</fieldset>' +
    '<fieldset class="training-cardio" data-training-fields="erg" hidden disabled>' +
    integerTrainingField('meters', 'Distans i meter (valfritt)', 1, 1000000) + '</fieldset>' +
    '<fieldset class="training-cardio" data-training-fields="mikkos" hidden disabled>' +
    integerTrainingField('calories', 'Kalorier (cal)', 1, 100000, true) + '</fieldset>' +
    '<fieldset class="form-pair training-cardio" data-training-fields="erg mikkos" hidden disabled>' +
    '<legend>Tid</legend>' + integerTrainingField('erg_minutes', 'Minuter', 0, 1440) +
    integerTrainingField('erg_seconds', 'Sekunder', 0, 59) + '</fieldset>' +
    '<p class="muted">Syns för gruppen</p>', 'Spara passet'));
  dialog.querySelector('form').dataset.sessionId = randomId();
}

function syncTrainingFields(form) {
  const fields = trainingKinds[form.elements.kind.value]?.fields;
  for (const section of form.querySelectorAll('[data-training-fields]')) {
    const enabled = section.dataset.trainingFields.split(' ').includes(fields);
    section.hidden = !enabled;
    section.disabled = !enabled;
  }
}

async function saveTraining(form, values) {
  const challengeId = group.challenge.id;
  const kind = values.get('kind');
  const wholeNumber = name => values.get(name) ? Number(values.get(name)) : null;
  const seconds = Number(values.get('erg_minutes')) * 60 + Number(values.get('erg_seconds'));
  if (kind === 'mikkos' && !seconds) throw new Error('Fyll i tiden för Mikkos i minuter och sekunder.');
  if (seconds > 86400) throw new Error('Fyll i en tid på högst 24 timmar.');
  await api.training('save', {
    challenge_id: challengeId, id: form.dataset.sessionId, date: values.get('date'), kind,
    km: decimal(values, 'km', 0.1, 1000), minutes: wholeNumber('minutes'),
    meters: wholeNumber('meters'), seconds: seconds || null, calories: wholeNumber('calories'),
  });
  if (group?.challenge.id !== challengeId) return;
  if (form.isConnected && dialog.open) dialog.close();
  if (view === 'group') trainingExpanded = false;
  await refreshTraining(true);
  toast('Ditt träningspass är sparat.');
}

function trainingDuration(seconds) {
  if (!seconds) return '';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [minutes ? number(minutes) + ' min' : '', rest ? number(rest) + ' sek' : ''].filter(Boolean).join(' ');
}

function trainingDetails(pass) {
  return [
    Number.isFinite(pass.km) ? svDistance.format(pass.km) + ' km' : '',
    Number.isFinite(pass.meters) ? number(pass.meters) + ' m' : '',
    Number.isFinite(pass.calories) ? number(pass.calories) + ' cal' : '',
    Number.isFinite(pass.minutes) ? number(pass.minutes) + ' min' : trainingDuration(pass.seconds),
  ].filter(Boolean).join(' · ');
}

const svDistance = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 1 });

function renderTrainingCounter() {
  const slot = document.querySelector('#training-counter');
  if (!slot) return;
  const passes = trainingState?.own;
  let title = trainingError ? 'Träningspassen kunde inte hämtas.' : 'Hämtar träningspass …';
  let detail = '';
  if (passes) {
    const today = todayInSweden();
    const weekday = new Date(today + 'T00:00:00Z').getUTCDay();
    const monday = addDays(today, -((weekday + 6) % 7));
    const logged = passes.filter(pass => pass.kind !== 'challenge');
    const thisWeek = logged.filter(pass => pass.date >= monday && pass.date <= today).length;
    title = number(logged.length) + ' ' + (logged.length === 1 ? 'loggat träningspass' : 'loggade träningspass');
    detail = '<small>' + number(thisWeek) + ' den här veckan</small>';
  }
  const markup = '<span aria-hidden="true">💪</span><div><strong>' + title + '</strong>' + detail + '</div>';
  if (slot.innerHTML !== markup) slot.innerHTML = markup;
}

function renderTrainingFeed() {
  const slot = document.querySelector('#training-feed');
  if (!slot) return;
  const rows = trainingState?.feed;
  const current = todayInSweden();
  const html = rows?.slice(0, trainingExpanded ? 20 : 5).map(pass => {
    const info = trainingKinds[pass.kind];
    const details = trainingDetails(pass);
    const own = pass.profile_id === home.profile.id;
    const count = pass.bumps;
    const date = pass.date === current ? 'Idag' : formatDay(pass.date);
    const routine = !details && pass.kind === 'walking' ? 'tog en promenad' : info.verb + (details ? ' ' + details : '');
    const bump = own ? (count ? '<span class="training-own-bumps" aria-label="' + count + ' fistbumps">👊 ' + count + '</span>' : '') :
      '<button class="btn quiet training-bump" type="button" data-training-bump="' + esc(pass.id) +
      '" aria-pressed="' + pass.bumped + '" aria-label="' + esc((pass.bumped ? 'Ta tillbaka fistbump till ' : 'Ge fistbump till ') +
      pass.name + ' för ' + info.label) + '">' + (count ? '👊 ' + count : '👊') + '</button>';
    return '<li>' + avatar(pass.name, pass.color) + '<div><strong>' + esc(pass.name) + '</strong> ' + esc(routine) +
      (pass.kind === 'challenge' ? ' <span class="workout-star-inline" aria-hidden="true">★</span>' : '') +
      '<small>' + esc(date) + '</small></div>' + bump + '</li>';
  }).join('');
  const canLog = group && current <= group.challenge.ends_on;
  slot.innerHTML = '<section class="card"><div class="section-head"><h2>Senaste träningen</h2>' +
    (canLog ? action('log-training', 'Logga träning', 'quiet', 'log') : '') + '</div>' +
    (html ? '<ul class="training-list">' + html + '</ul>' :
      '<p class="muted">' + (trainingError ? 'Träningen kunde inte hämtas.' :
        rows ? 'Gruppens träningspass visas här.' : 'Hämtar gruppens träning …') + '</p>') +
    (rows?.length > 5 ? '<div class="form-actions">' + action('more-training', trainingExpanded ? 'Visa färre pass' : 'Visa fler pass', 'quiet') + '</div>' : '') +
    (trainingError ? action('retry-training', 'Hämta träning igen', 'quiet') : '') + '</section>';
}

async function refreshTraining(force = false) {
  const id = group?.challenge.id;
  const profile = home.profile?.id;
  if (!id || !profile || (trainingLoad && !force)) return;
  const pending = api.training('read', { challenge_id: id, catalog: 2 });
  trainingLoad = pending;
  try {
    const next = await pending;
    if (trainingLoad !== pending || group?.challenge.id !== id || home.profile?.id !== profile) return;
    if (!trainingError && JSON.stringify(next) === JSON.stringify(trainingState)) return;
    trainingState = next;
    trainingError = false;
    renderTrainingFeed();
    if (view === 'profile' && trainingVisible()) updateOwnChart();
  } catch {
    if (trainingLoad !== pending) return;
    trainingError = true;
    renderTrainingFeed();
    if (view === 'profile' && trainingVisible()) updateOwnChart();
  } finally {
    if (trainingLoad === pending) {
      trainingLoad = null;
      renderTrainingCounter();
    }
  }
}

async function toggleTrainingBump(button) {
  const id = button.dataset.trainingBump;
  const pass = trainingState?.feed.find(item => item.id === id);
  if (!pass) return;
  const hadFocus = document.activeElement === button;
  button.disabled = true;
  try {
    await api.training('react', { challenge_id: group.challenge.id, id, active: !pass.bumped });
    await refreshTraining(true);
  } finally {
    button.disabled = false;
    if (hadFocus && !button.isConnected && document.activeElement === document.body)
      document.querySelector('[data-training-bump="' + id + '"]')?.focus();
  }
}

function showTrainingDay(day) {
  const output = document.querySelector('#training-day-detail');
  if (!output) return;
  trainingFocusDay = day;
  for (const mark of document.querySelectorAll('#own-chart [data-training-day]')) {
    mark.setAttribute('aria-pressed', String(mark.dataset.trainingDay === day));
  }
  const passes = trainingState?.own.filter(pass => pass.date === day) ?? [];
  if (!passes.length) {
    output.replaceChildren();
    return;
  }
  output.innerHTML = '<strong>' + esc(formatDay(day, true)) + '</strong><ul>' + passes.map(pass => {
    const details = trainingDetails(pass);
    return '<li>' + esc(trainingKinds[pass.kind].label + (details ? ' · ' + details : '')) + '</li>';
  }).join('') + '</ul>';
}
