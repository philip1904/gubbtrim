const januaryBonusStart = '2027-01-01';
let pushupBonus = null;
let pushupBonusRequest = null;

const bonusDismissalKey = () => 'gubbtrim-pushup-invite:' + group.challenge.id + ':' + home.profile.id;

function resetPushupBonus() {
  pushupBonus = null;
  pushupBonusRequest = null;
}

function bonusDays(bonus) {
  return bonus.targets.map((target, index) => {
    const date = addDays(bonus.starts_on, index);
    return { date, target, logged: bonus.entries[date] ?? 0 };
  });
}

function bonusImage() {
  return '<img class="pushup-bonus-image" src="' + esc(brandAsset('pushup-bonus.webp')) +
    '" alt="Melt med väldiga muskler gör en armhävning." width="960" height="640">';
}

function renderPushupBonus() {
  const slot = document.querySelector('#pushup-bonus');
  if (!slot) return;
  const bonus = pushupBonus;
  if (!bonus) {
    slot.replaceChildren();
    return;
  }
  const days = bonusDays(bonus);
  const today = days.find(day => day.date === bonus.today);
  const total = days.reduce((sum, day) => sum + day.logged, 0);
  const info = action('pushup-info', 'Hela schemat', 'quiet', 'calendar');
  const offer = !bonus.joined && bonus.today === bonus.starts_on && !savedJson(bonusDismissalKey(), false);
  if (offer) {
    slot.innerHTML = '<section class="card pushup-bonus-card">' + bonusImage() +
      '<div class="eyebrow">Frivillig januaribonus</div><h2>1 000 armhävningar i januari</h2>' +
      '<p class="muted">31 dagar. Dagens mål är 10. Anmälan är öppen idag.</p>' +
      '<div class="form-actions">' + action('pushup-join', 'Jag är med', 'primary') + info +
      action('pushup-dismiss', 'Hoppa över', 'quiet') + '</div></section>';
    return;
  }
  slot.innerHTML = '<section class="card pushup-bonus-card"><div class="section-head"><div>' +
    '<h2>Januaribonus</h2><p class="muted">' + (bonus.joined ?
      esc(number(total) + ' av 1 000 armhävningar') : '1 000 armhävningar i januari') + '</p></div>' + info + '</div>' +
    (bonus.joined ? '<progress max="1000" value="' + total + '" aria-label="Armhävningar mot januarimålet"></progress>' : '') +
    (bonus.joined && today ? '<div class="pushup-bonus-today"><div><strong>Dagens armhävningar</strong>' +
      '<p class="muted">' + number(today.logged) + ' av ' + number(today.target) +
      (today.logged === today.target ? ' · Klart ✓' : '') + '</p></div>' +
      action('pushup-log', today.logged ? 'Ändra antal' : 'Logga antal', 'primary') + '</div>' : '') + '</section>';
}

async function refreshPushupBonus() {
  const id = group?.challenge.id;
  const profile = home.profile?.id;
  if (!id || !profile || todayInSweden() < januaryBonusStart) return;
  if (pushupBonusRequest) return pushupBonusRequest;
  const pending = api.pushupBonus('read', { challenge_id: id }).then(next => {
    if (group?.challenge.id !== id || home.profile?.id !== profile || pushupBonusRequest !== pending) return;
    if (JSON.stringify(pushupBonus) !== JSON.stringify(next)) {
      pushupBonus = next;
      renderPushupBonus();
    }
  }).catch(() => {
    // Keep the last loaded progress if the connection temporarily drops.
  }).finally(() => {
    if (pushupBonusRequest === pending) pushupBonusRequest = null;
  });
  pushupBonusRequest = pending;
  return pending;
}

async function savePushupBonus(actionName, payload = {}) {
  const id = group.challenge.id;
  const profile = home.profile.id;
  // An older read must not overwrite progress just returned by a save.
  pushupBonusRequest = null;
  const next = await api.pushupBonus(actionName, { ...payload, challenge_id: id });
  if (group?.challenge.id === id && home.profile?.id === profile) {
    pushupBonusRequest = null;
    pushupBonus = next;
    renderPushupBonus();
  }
}

function showPushupBonusInfo() {
  const bonus = pushupBonus;
  if (!bonus) return;
  const schedule = bonusDays(bonus).map(day => '<tr' + (day.date === bonus.today ? ' aria-current="date"' : '') +
    '><td>' + esc(formatDay(day.date)) + '</td><td>' + day.target + '</td>' +
    (bonus.joined ? '<td>' + (day.date <= bonus.today ? number(day.logged) : '–') + '</td>' : '') + '</tr>').join('');
  const guide = workoutGuides.pushups;
  showDialog('1 000 armhävningar i januari', '<div class="form-grid">' + bonusImage() +
    '<p>Frivillig bonus 1–31 januari. Anmälan är öppen den 1 januari. Målet är 1 000 armhävningar på 31 dagar. Ingen utrustning behövs. ' +
    'Dela gärna upp dagens antal i flera set och logga ditt antal i appen.</p>' +
    (bonus.today === bonus.starts_on && !bonus.joined ? '<div class="form-actions">' +
      action('pushup-join', 'Jag är med', 'primary') + '</div>' : '') +
    '<details class="movement-guide"><summary>Så gör du en armhävning</summary><p>' + esc(guide[0]) +
    '</p><a href="https://www.youtube.com/watch?v=' + esc(guide[1]) +
    '" target="_blank" rel="noopener noreferrer">Se video</a></details>' +
    '<table class="pushup-schedule"><caption>Hela januaris schema</caption><thead><tr><th scope="col">Datum</th>' +
    '<th scope="col">Mål</th>' + (bonus.joined ? '<th scope="col">Loggat</th>' : '') +
    '</tr></thead><tbody>' + schedule + '</tbody></table></div>');
}

function showPushupBonusLog() {
  const bonus = pushupBonus;
  if (!bonus?.joined || bonus.today > addDays(bonus.starts_on, 30)) return;
  const days = bonusDays(bonus).filter(day => day.date <= bonus.today).reverse();
  showDialog('Logga armhävningar', formMarkup('pushup_bonus',
    '<label>Datum<select name="date">' + days.map(day => '<option value="' + day.date + '">' +
      esc(formatDay(day.date, true)) + '</option>').join('') + '</select></label>' +
    '<label>Antal hittills den här dagen<input name="reps" type="number" min="0" step="1" inputmode="numeric" required></label>' +
    '<p class="muted" data-pushup-target></p>', 'Spara antal'));
  const form = dialog.querySelector('form');
  function showDay() {
    const day = days.find(item => item.date === form.elements.date.value);
    form.elements.reps.max = day.target;
    form.elements.reps.value = bonus.entries[day.date] ?? day.target;
    form.querySelector('[data-pushup-target]').textContent = 'Dagens mål är ' + day.target + ' armhävningar.';
  }
  form.elements.date.addEventListener('change', showDay);
  showDay();
}
