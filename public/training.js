const trainingKinds = {
  crossfit: { label: 'CrossFit', verb: 'körde CrossFit' },
  gym: { label: 'Gym', verb: 'tränade på gym' },
  walking: { label: 'Promenad', verb: 'gick', cardio: true },
  running: { label: 'Löpning', verb: 'sprang', cardio: true },
  cycling: { label: 'Cykel', verb: 'cyklade', cardio: true },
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
    '<fieldset class="form-pair training-cardio" hidden disabled>' + field('km', 'Distans i km (valfritt)') +
    '<label>Minuter (valfritt)<input type="number" name="minutes" min="1" max="1440" step="1" inputmode="numeric"></label></fieldset>' +
    '<p class="muted">Syns för gruppen</p>', 'Spara passet'));
  dialog.querySelector('form').dataset.sessionId = randomId();
}

function syncTrainingFields(form) {
  const cardio = form.querySelector('.training-cardio');
  const enabled = !!trainingKinds[form.elements.kind.value]?.cardio;
  cardio.hidden = !enabled;
  cardio.disabled = !enabled;
}

async function saveTraining(form, values) {
  const challengeId = group.challenge.id;
  const cardio = trainingKinds[values.get('kind')]?.cardio;
  const minutes = cardio ? values.get('minutes') : '';
  await api.training('save', {
    challenge_id: challengeId, id: form.dataset.sessionId, date: values.get('date'), kind: values.get('kind'),
    km: cardio ? decimal(values, 'km', 0.1, 1000) : null, minutes: minutes ? Number(minutes) : null,
  });
  if (group?.challenge.id !== challengeId) return;
  if (form.isConnected && dialog.open) dialog.close();
  if (view === 'group') trainingExpanded = false;
  await refreshTraining(true);
  toast('Ditt träningspass är sparat.');
}

function trainingDetails(pass) {
  return [pass.km !== null ? svDistance.format(pass.km) + ' km' : '',
    pass.minutes !== null ? number(pass.minutes) + ' min' : ''].filter(Boolean).join(' · ');
}

const svDistance = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 1 });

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
  const pending = api.training('read', { challenge_id: id });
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
    if (trainingLoad === pending) trainingLoad = null;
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
