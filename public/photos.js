let photoActivity = null;

function closePhotoActivity() {
  const activity = photoActivity;
  if (!activity) return;
  photoActivity = null;
  clearTimeout(activity.timer);
  activity.events?.abort();
  activity.stream?.getTracks().forEach(track => track.stop());
  activity.cameraPanel?.replaceChildren();
  for (const { url } of activity.sources.values()) {
    if (url) URL.revokeObjectURL(url);
  }
  activity.sources.clear();
}

function beginPhotoActivity() {
  closePhotoActivity();
  photoActivity = { key: privatePhotoKey, sources: new Map() };
  return photoActivity;
}

function photoActivityOpen(activity) {
  return photoActivity === activity && privatePhotoKey === activity.key && dialog.open;
}

function keepPhotoSources(activity, photos) {
  const ids = new Set(photos.map(photo => photo.id));
  for (const [id, source] of activity.sources) {
    if (ids.has(id)) continue;
    if (source.url) URL.revokeObjectURL(source.url);
    activity.sources.delete(id);
  }
}

function photoSource(activity, photo) {
  const cached = activity.sources.get(photo.id);
  if (cached) return cached.pending;
  const source = {};
  source.pending = decryptPrivatePhoto(photo.id, activity.key).then(blob => {
    if (!photoActivityOpen(activity) || activity.sources.get(photo.id) !== source) return null;
    source.url = URL.createObjectURL(blob);
    return source.url;
  }).catch(() => {
    if (activity.sources.get(photo.id) === source) activity.sources.delete(photo.id);
    return null;
  });
  activity.sources.set(photo.id, source);
  return source.pending;
}

function albumPhotos() {
  // The server returns the newest days and uploads first.
  return (personalState?.photos ?? []).slice().reverse();
}

function photoFilter(photos, minCount = 1, selection) {
  const angles = Object.keys(photoAngles).filter(angle => photos.filter(photo => photo.angle === angle).length >= minCount);
  const initial = selection ?? angles.find(angle => photos.filter(photo => photo.angle === angle).length >= 2) ?? 'all';
  return '<label>Vinkel<select data-photo-angle><option value="all">Alla vinklar</option>' +
    angles.map(angle => '<option value="' + angle + '"' + (angle === initial ? ' selected' : '') + '>' +
      esc(photoAngles[angle]) + '</option>').join('') + '</select></label>';
}

function photosForAngle(photos, angle) {
  return angle === 'all' ? photos : photos.filter(photo => photo.angle === angle);
}

function photoDescription(photo) {
  return photoAngles[photo.angle] + ' · ' + formatDay(photo.date, true);
}

function privatePhotoButton(photo, showDate = true) {
  return '<button type="button" class="btn quiet private-photo-row" data-private-photo="' + esc(photo.id) + '">' +
    icon('photo') + '<span>' + esc(photoAngles[photo.angle]) +
    (showDate ? '<small>' + esc(formatDay(photo.date, true)) + '</small>' : '') + '</span></button>';
}

function showPrivatePhotoArchive({ angle = 'all', page = 0, scrollTop = 0, focusId } = {}) {
  const photos = personalState?.photos ?? [];
  if (!privatePhotoKey || !photos.length) return;
  showDialog('Bildarkiv', '<div class="form-grid photo-archive">' + photoFilter(photos, 1, angle) +
    '<div class="photo-archive-pages" hidden><button type="button" class="btn quiet" data-archive-newer>Nyare</button>' +
    '<span class="muted" role="status"></span><button type="button" class="btn quiet" data-archive-older>Äldre</button></div>' +
    '<p class="form-error" role="alert" hidden></p><div class="photo-archive-days"></div></div>');
  const archive = dialog.querySelector('.photo-archive');
  const filter = archive.querySelector('[data-photo-angle]');
  const pagination = archive.querySelector('.photo-archive-pages');
  const newer = archive.querySelector('[data-archive-newer]');
  const older = archive.querySelector('[data-archive-older]');
  const errorBox = archive.querySelector('[role="alert"]');
  const days = archive.querySelector('.photo-archive-days');
  const pageSize = 12;

  function renderPage() {
    const filtered = photosForAngle(photos, filter.value);
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.min(Math.max(0, page), pageCount - 1);
    const byDate = new Map();
    for (const photo of filtered.slice(page * pageSize, (page + 1) * pageSize)) {
      if (!byDate.has(photo.date)) byDate.set(photo.date, []);
      byDate.get(photo.date).push(photo);
    }
    days.innerHTML = Array.from(byDate, ([date, rows]) => '<section class="photo-archive-day"><h3>' +
      esc(formatDay(date, true)) + '</h3><div class="private-photo-list">' +
      rows.map(photo => privatePhotoButton(photo, false)).join('') + '</div></section>').join('');
    newer.disabled = page === 0;
    older.disabled = page === pageCount - 1;
    pagination.hidden = pageCount === 1;
    pagination.querySelector('[role="status"]').textContent = 'Sida ' + number(page + 1) + ' av ' + number(pageCount);
    errorBox.hidden = true;
  }

  filter.addEventListener('change', () => { page = 0; renderPage(); });
  newer.addEventListener('click', () => { page--; renderPage(); });
  older.addEventListener('click', () => { page++; renderPage(); });
  days.addEventListener('click', async event => {
    const button = event.target.closest('[data-private-photo]');
    if (!button || button.disabled) return;
    event.stopPropagation();
    const id = button.dataset.privatePhoto;
    const previous = { angle: filter.value, page, scrollTop: dialog.scrollTop, focusId: id };
    button.disabled = true;
    errorBox.hidden = true;
    try {
      await showPrivatePhoto(id, { source: button, onBack: () => showPrivatePhotoArchive(previous) });
    } catch (error) {
      if (button.isConnected && dialog.open) {
        errorBox.textContent = error.message || 'Bilden kunde inte öppnas.';
        errorBox.hidden = false;
      }
    } finally {
      button.disabled = false;
    }
  });
  renderPage();
  if (focusId) {
    const last = [...days.querySelectorAll('[data-private-photo]')].find(button => button.dataset.privatePhoto === focusId);
    last?.focus({ preventScroll: true });
    dialog.scrollTop = scrollTop;
  }
}

function showPhotoComparison() {
  const photos = albumPhotos();
  if (!privatePhotoKey || photos.length < 2) return;
  showDialog('Jämför bilder', '<div class="form-grid photo-feature">' + photoFilter(photos, 2) +
    '<div class="switch photo-view-switch" aria-label="Visningsläge">' +
    '<button type="button" aria-pressed="true" data-photo-layout="slider">Reglage</button>' +
    '<button type="button" aria-pressed="false" data-photo-layout="pair">Sida vid sida</button></div>' +
    '<div class="photo-comparison" data-photo-layout="slider" hidden>' +
    '<img class="photo-before" alt=""><img class="photo-after" alt="">' +
    '<span class="photo-divider" aria-hidden="true"><span>‹ ›</span></span>' +
    '<input type="range" min="0" max="100" value="50" aria-label="Dra mellan bilderna"></div>' +
    '<div class="photo-date-pair"><label>Första bilden<select data-photo-before></select></label>' +
    '<label>Andra bilden<select data-photo-after></select></label></div>' +
    '<p class="muted" role="status" data-photo-status></p><div data-photo-reaction></div></div>');
  const activity = beginPhotoActivity();
  const root = dialog.querySelector('.photo-feature');
  const angle = root.querySelector('[data-photo-angle]');
  const before = root.querySelector('[data-photo-before]');
  const after = root.querySelector('[data-photo-after]');
  const comparison = root.querySelector('.photo-comparison');
  const slider = comparison.querySelector('input');
  const status = root.querySelector('[data-photo-status]');
  const reaction = root.querySelector('[data-photo-reaction]');
  let visible;
  let revision = 0;

  async function draw() {
    const request = ++revision;
    const left = visible.find(photo => photo.id === before.value);
    const right = visible.find(photo => photo.id === after.value);
    comparison.hidden = true;
    reaction.replaceChildren();
    if (left === right) {
      status.textContent = 'Välj två olika bilder.';
      return;
    }
    keepPhotoSources(activity, [left, right]);
    status.textContent = 'Öppnar bilderna …';
    const [leftUrl, rightUrl] = await Promise.all([photoSource(activity, left), photoSource(activity, right)]);
    if (!photoActivityOpen(activity) || request !== revision) return;
    if (!leftUrl || !rightUrl) {
      status.textContent = 'Bilderna kunde inte öppnas. Välj ett datum igen för att försöka på nytt.';
      return;
    }
    const [leftImage, rightImage] = comparison.querySelectorAll('img');
    leftImage.src = leftUrl;
    leftImage.alt = photoDescription(left);
    rightImage.src = rightUrl;
    rightImage.alt = photoDescription(right);
    comparison.hidden = false;
    const days = Math.abs(dateNumber(right.date) - dateNumber(left.date));
    const time = days >= 7 && days % 7 === 0 ? (days / 7) + (days === 7 ? ' vecka' : ' veckor') :
      days + (days === 1 ? ' dag' : ' dagar');
    status.textContent = days ? time + ' mellan bilderna' : 'Bilder från samma dag';
    reaction.innerHTML = meltPhotoReaction(meltPhotoLine(photos, left, right, days ? time : ''));
  }

  function filter() {
    visible = photosForAngle(photos, angle.value);
    const options = visible.map(photo => {
      const short = formatDay(photo.date) + ' ' + photo.date.slice(0, 4);
      const label = angle.value === 'all' ? short + ' · ' + photoAngles[photo.angle] : short;
      return '<option value="' + esc(photo.id) + '">' + esc(label) + '</option>';
    }).join('');
    before.innerHTML = after.innerHTML = options;
    after.value = visible.at(-1).id;
    void draw();
  }

  angle.addEventListener('change', filter);
  before.addEventListener('change', draw);
  after.addEventListener('change', draw);
  slider.addEventListener('input', () => comparison.style.setProperty('--photo-split', slider.value + '%'));
  const layouts = root.querySelectorAll('button[data-photo-layout]');
  for (const button of layouts) {
    button.addEventListener('click', () => {
      comparison.dataset.photoLayout = button.dataset.photoLayout;
      for (const option of layouts) option.setAttribute('aria-pressed', String(option === button));
    });
  }
  filter();
}

function showPhotoPlayback() {
  const photos = albumPhotos();
  if (!privatePhotoKey || photos.length < 2) return;
  showDialog('Bildresan', '<div class="form-grid photo-feature">' + photoFilter(photos) +
    '<div class="photo-playback-frame"><img alt=""></div><p class="photo-playback-date" aria-live="polite"></p>' +
    '<input class="photo-time-slider" type="range" min="0" value="0" aria-label="Datum i bildresan">' +
    '<div class="photo-playback-controls">' +
    '<button type="button" class="btn quiet" data-photo-step="-1">Förra</button>' +
    '<button type="button" class="btn primary" data-photo-toggle>Spela upp</button>' +
    '<button type="button" class="btn quiet" data-photo-step="1">Nästa</button></div>' +
    '<div class="photo-filmstrip" aria-label="Närliggande bilder"></div><p class="muted" role="status"></p></div>');
  const activity = beginPhotoActivity();
  const root = dialog.querySelector('.photo-feature');
  const angle = root.querySelector('[data-photo-angle]');
  const frame = root.querySelector('.photo-playback-frame img');
  const date = root.querySelector('.photo-playback-date');
  const time = root.querySelector('input');
  const toggle = root.querySelector('[data-photo-toggle]');
  const [previous, next] = root.querySelectorAll('[data-photo-step]');
  const filmstrip = root.querySelector('.photo-filmstrip');
  const status = root.querySelector('[role="status"]');
  let visible;
  let index = 0;
  let playing = false;
  let revision = 0;

  function pause() {
    playing = false;
    toggle.textContent = 'Spela upp';
    clearTimeout(activity.timer);
  }

  async function show(indexToShow) {
    const request = ++revision;
    index = indexToShow;
    const photo = visible[index];
    const start = Math.max(0, Math.min(index - 1, visible.length - 3));
    const nearby = visible.slice(start, start + 3);
    keepPhotoSources(activity, nearby);
    time.value = index;
    time.setAttribute('aria-valuetext', photoDescription(photo));
    previous.disabled = index === 0;
    next.disabled = index === visible.length - 1;
    filmstrip.innerHTML = nearby.map((item, offset) =>
      '<button class="btn quiet" type="button" data-photo-frame="' + (start + offset) +
      '" aria-pressed="' + String(item === photo) + '" aria-label="' + esc(photoDescription(item)) + '">' +
      '<img alt=""><span>' + esc(formatDay(item.date)) + '</span></button>').join('');
    for (const [offset, button] of Array.from(filmstrip.children).entries()) {
      void photoSource(activity, nearby[offset]).then(url => {
        if (url && photoActivityOpen(activity) && button.isConnected) button.querySelector('img').src = url;
      });
    }
    status.textContent = 'Öppnar bilden …';
    const url = await photoSource(activity, photo);
    if (!photoActivityOpen(activity) || request !== revision) return;
    if (!url) {
      pause();
      frame.removeAttribute('src');
      date.textContent = '';
      status.textContent = 'Bilden kunde inte öppnas.';
      return;
    }
    frame.src = url;
    frame.alt = photoDescription(photo);
    date.textContent = formatDay(photo.date, true);
    status.textContent = '';
    if (!playing) return;
    if (index === visible.length - 1) pause();
    else activity.timer = setTimeout(() => {
      if (document.hidden) pause();
      else void show(index + 1);
    }, 1100);
  }

  function jump(value) {
    pause();
    void show(value);
  }

  function filter() {
    visible = photosForAngle(photos, angle.value);
    time.max = visible.length - 1;
    time.disabled = toggle.disabled = visible.length < 2;
    jump(0);
  }

  angle.addEventListener('change', filter);
  time.addEventListener('input', () => jump(Number(time.value)));
  previous.addEventListener('click', () => jump(index - 1));
  next.addEventListener('click', () => jump(index + 1));
  filmstrip.addEventListener('click', event => {
    const button = event.target.closest('[data-photo-frame]');
    if (button) jump(Number(button.dataset.photoFrame));
  });
  toggle.addEventListener('click', () => {
    if (playing) {
      pause();
      return;
    }
    playing = true;
    toggle.textContent = 'Pausa';
    void show(index === visible.length - 1 ? 0 : index);
  });
  filter();
}

async function openPrivateCamera() {
  const panel = dialog.querySelector('#private-camera-panel');
  if (!panel || !privatePhotoKey || !privatePhotoDraft) return;
  const activity = beginPhotoActivity();
  activity.cameraPanel = panel;
  panel.innerHTML = '<div class="private-camera-controls form-grid"><p class="muted" role="status">Öppnar kameran …</p>' +
    '<div class="private-camera-view" hidden><video muted playsinline></video><img alt=""></div>' +
    '<label class="check-label" hidden><input type="checkbox" checked>Visa förra bilden</label>' +
    '<div class="form-actions"><button type="button" class="btn primary" data-capture-photo hidden>Ta bild</button>' +
    '<button type="button" class="btn quiet" data-native-camera>Mobilens kamera</button>' +
    '<button type="button" class="btn quiet" data-close-camera>Stäng kameran</button></div></div>';
  const form = panel.closest('form');
  const viewfinder = panel.querySelector('.private-camera-view');
  const video = viewfinder.querySelector('video');
  const overlay = viewfinder.querySelector('img');
  const checkbox = panel.querySelector('input');
  const capture = panel.querySelector('[data-capture-photo]');
  const status = panel.querySelector('[role="status"]');
  let revision = 0;
  panel.querySelector('[data-close-camera]').addEventListener('click', closePhotoActivity);
  panel.querySelector('[data-native-camera]').addEventListener('click', () => {
    closePhotoActivity();
    form.querySelector('#private-camera').click();
  });

  async function updateOverlay() {
    const request = ++revision;
    const latest = personalState.photos.find(photo => photo.angle === form.elements.angle.value &&
      photo.date <= form.elements.date.value);
    overlay.hidden = true;
    checkbox.parentElement.hidden = !latest;
    keepPhotoSources(activity, latest && checkbox.checked ? [latest] : []);
    if (!latest || !checkbox.checked) {
      status.textContent = latest ? '' : 'Ingen tidigare bild från den här vinkeln.';
      return;
    }
    status.textContent = 'Öppnar kameramallen …';
    const url = await photoSource(activity, latest);
    if (!photoActivityOpen(activity) || request !== revision) return;
    if (!url) {
      status.textContent = 'Kameramallen kunde inte öppnas.';
      return;
    }
    overlay.src = url;
    overlay.hidden = false;
    status.textContent = 'Mall från ' + formatDay(latest.date, true);
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user' } });
    if (!photoActivityOpen(activity)) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    activity.stream = stream;
    video.srcObject = stream;
    viewfinder.hidden = false;
    await video.play();
    if (!photoActivityOpen(activity)) return;
  } catch {
    if (!photoActivityOpen(activity)) return;
    activity.stream?.getTracks().forEach(track => track.stop());
    viewfinder.hidden = true;
    status.textContent = 'Kameran kunde inte öppnas här. Prova mobilens kamera eller välj en sparad bild.';
    return;
  }
  capture.hidden = false;
  viewfinder.style.aspectRatio = video.videoWidth + ' / ' + video.videoHeight;
  checkbox.addEventListener('change', updateOverlay);
  activity.events = new AbortController();
  form.addEventListener('change', event => {
    if (photoActivityOpen(activity) && ['date', 'angle'].includes(event.target.name)) void updateOverlay();
  }, { signal: activity.events.signal });
  capture.addEventListener('click', () => {
    if (!video.videoWidth || !photoActivityOpen(activity)) return;
    capture.disabled = true;
    const buffer = document.createElement('canvas');
    const ratio = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
    buffer.width = Math.round(video.videoWidth * ratio);
    buffer.height = Math.round(video.videoHeight * ratio);
    buffer.getContext('2d').drawImage(video, 0, 0, buffer.width, buffer.height);
    buffer.toBlob(blob => {
      if (!photoActivityOpen(activity)) return;
      if (!blob) {
        status.textContent = 'Bilden kunde inte tas. Försök igen.';
        capture.disabled = false;
        return;
      }
      selectPrivatePhotoFile(new File([blob], 'Bild tagen med kameran.jpg', { type: blob.type }));
      closePhotoActivity();
      form.querySelector('[type="submit"]').focus();
    }, 'image/jpeg', 0.9);
  });
  void updateOverlay();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && photoActivity?.cameraPanel) closePhotoActivity();
});
