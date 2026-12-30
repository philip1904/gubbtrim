const kiloComparisons = Object.freeze([
  "ett fullt mjölkpaket",
  "en ananas med kronan kvar",
  "ett riktigt stort surdegsbröd",
  "en småsur huskatt",
  "en rund vattenmelon",
  "en tax som just ätit middag",
  "en tung bowlingkula",
  "en välfylld picknickkylväska",
  "ett stort paket grillbriketter",
  "en full potatissäck från gårdsbutiken",
  "ett rejält svänghjul från en spinningcykel",
  "en vandringsryggsäck redo för fjällen",
  "en bordsgrill i gjutjärn",
  "en kabinväska som blev lite för välpackad",
  "en full verktygslåda",
  "en klassisk kettlebell på gymmet",
  "en rejäl trädgårdskamin",
  "en stor julgran med ordentlig stam",
  "en stor säck hundmat",
  "en olympisk skivstång",
  "en rejäl elgräsklippare",
  "en bänkdiskmaskin",
  "en ordentligt robust border collie",
  "en elcykel redo för pendlingen",
  "en full säck sättsand",
  "en kraftig betongplatta till uteplatsen",
  "en full kompressorkylbox inför campingsemestern",
  "en rejäl mikrovågsugn för restaurangkök",
  "en stor vattendunk på hjul, fylld till brädden",
  "en labrador som gärna äter din frukost också",
  "en gammal tjock-tv",
  "en liten pizzaugn i sten",
  "en stor keramikurna för uteplatsen",
  "en tjock glasskiva till ett matbord",
  "en gjutjärnsfot till ett stort parasoll",
  "en fullastad expeditionspulka",
  "en terrassvärmare med fylld gasolflaska",
  "en arbetsbänk med rejäl träskiva",
  "en tung fåtölj som fastnat i trappan",
  "en liten betongblandare",
  "en hårt pressad höbal",
  "en rejäl serveringsvagn i stål",
  "ett grovmönstrat hjul från en terrängbil",
  "ett olivträd i en rejäl terrakottakruka",
  "en bastant ytterdörr",
  "en tung dubbelsängsmadrass",
  "en smidesgrind till trädgården",
  "en kompakt tvättmaskin för lägenheten",
  "en stor, klassisk träkälke för flera åkare",
  "ett löpband för hemmabruk",
  "ett rejält skrivbord i ek",
  "en liten snöslunga, redo för första snön",
  "ett fotbollsmål med rejäl stålram",
  "en gammal kökssoffa i trä",
  "en sankt bernhardshund som väntar på kvällsmat",
  "en oöppnad möbelkartong med hela garderoben i",
  "en trädgårdsfontän i sten",
  "en kompakt pelletskamin",
  "ett elverk för sommarstugan",
  "ett gjutjärnslock till en gatubrunn",
  "en gammal moped med lite för mycket karaktär",
  "ett matbord för åtta i massiv björk",
  "en rejäl get med egen vilja",
  "en arkadmaskin från en spelhall",
  "en markvibrator som står redo vid markstenen",
  "en stor golvhögtalare som grannen snart lär känna",
  "ett vitrinskåp i massivt trä",
  "en båtmotor som står på land inför vintern",
  "en soffa med plats för tre",
  "en segeljolle redo för sjösättning",
  "en stor stenhäll till uteplatsen",
  "ett rejält pingisbord på hjul",
  "en full komposttunna",
  "en rejäl vedklyv på hjul",
  "en tung boxningssäck",
  "en liten sandlåda fylld med leksand",
  "en tävlingspumpa som knappt går att krama om",
  "en gammal gjutjärnsradiator",
  "en frysbox för den som verkligen gillar storhandling",
  "ett litet kassaskåp med tunga gångjärn",
  "en dubbelsäng med massiv träram",
  "en dryckeskyl med glasdörr",
  "ett digitalpiano i ett stadigt träkabinett",
  "en elektrisk lådcykel redo för storhandlingen",
  "en full städvagn på ett hotell",
  "ett mindre badkar i gjutmarmor",
  "en rejäl gungsoffa i ek",
  "ett litet spabad med hårt skal, tömt på vatten",
  "en bred marmorskiva till köksön",
  "en extra tung keramisk grill",
  "en stenbänk i en park",
  "en gedigen massiv furubyrå",
  "ett stort tomt akvarium med tjockt glas",
  "en rejäl verkstadskompressor på hjul",
  "en liten fyrhjuling som tagit över garaget",
  "en murad trädgårdsskulptur som kräver flytthjälp",
  "en golvstående restaurangugn",
  "en verkstadsborr på gjutjärnsfot",
  "en gammal järnspis från ett torpkök",
  "ett rejält airhockeybord, redo för finalen"
]);

const stockholmDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit',
});
const todayInSweden = () => stockholmDate.format(new Date());
const dateNumber = day => Math.round(Date.parse(day + 'T00:00:00Z') / 86400000);
const dateAt = number => new Date(number * 86400000).toISOString().slice(0, 10);
const addDays = (day, offset) => dateAt(dateNumber(day) + offset);
const oneDecimal = value => Math.round(value * 10) / 10;
const weightRemaining = (weight, start, target) => Math.max(0, Math.round(100 * (weight - target) / (start - target)));
const randomId = () => crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))]
  .map(byte => byte.toString(16).padStart(2, '0')).join('').replace(/^(........)(....)(....)(....)/, '$1-$2-$3-$4-');
const randomHex = count => [...crypto.getRandomValues(new Uint8Array(count))]
  .map(byte => byte.toString(16).padStart(2, '0')).join('');
const compactCode = code => String(code ?? '').replace(/[\s-]/g, '').toLowerCase();
const defaultEnd = today => today <= '2027-02-28' ? '2027-02-28' : addDays(today, 84);

function savedJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

class SupabaseGubbtrim {
  constructor(config) {
    this.base = config.supabaseUrl.replace(/\/+$/, '');
    this.key = config.publishableKey;
    this.storageKey = 'gubbtrim-session:' + this.base;
    this.session = savedJson(this.storageKey, null);
    this.photoUrls = new Map();
    this.demo = false;
  }

  async request(path, { method = 'GET', body, token, blob = false, type = 'application/json', signal } = {}) {
    const headers = { apikey: this.key };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = type;
    const response = await fetch(this.base + path, {
      method, headers, body: body === undefined ? undefined : type === 'application/json' ? JSON.stringify(body) : body,
      cache: 'no-store', signal,
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      const error = new Error(data.message ?? data.msg ?? data.error_description ?? 'Kunde inte nå Gubbtrim.');
      error.status = response.status;
      throw error;
    }
    if (response.status === 204) return null;
    return blob ? response.blob() : response.json();
  }

  remember(session) {
    this.session = session;
    if (session) {
      session.expires_at ??= Math.floor(Date.now() / 1000) + (session.expires_in ?? 3600);
      writeJson(this.storageKey, session);
    } else {
      localStorage.removeItem(this.storageKey);
    }
    return session;
  }

  async ensureSession(create = false) {
    if (this.inFlight) {
      const active = await this.inFlight;
      if (active || !create) return active;
    }
    this.inFlight = this.getSession(create);
    try {
      return await this.inFlight;
    } finally {
      this.inFlight = null;
    }
  }

  async getSession(create) {
    this.session = savedJson(this.storageKey, null);
    if (this.session?.access_token && this.session.expires_at > Date.now() / 1000 + 60) return this.session;
    if (this.session?.refresh_token) {
      const refresh = this.session.refresh_token;
      try {
        return this.remember(await this.request('/auth/v1/token?grant_type=refresh_token', {
          method: 'POST', body: { refresh_token: refresh },
        }));
      } catch (error) {
        const current = savedJson(this.storageKey, null);
        if (current?.refresh_token && current.refresh_token !== refresh) return current;
        if (![400, 401, 403].includes(error.status)) throw error;
        this.remember(null);
      }
    }
    if (!create) return null;
    return this.remember(await this.request('/auth/v1/signup', { method: 'POST', body: { data: {} } }));
  }

  async call(action, payload = {}) {
    const session = await this.ensureSession(['register', 'create', 'join', 'restore'].includes(action));
    if (!session && action === 'home') return { today: todayInSweden(), profile: null, challenges: [] };
    if (!session) throw new Error('Logga in igen.');
    return this.request('/rest/v1/rpc/gubbtrim_api', {
      method: 'POST', token: session.access_token, body: { p_action: action, p_payload: payload },
    });
  }

  async personal(action, payload = {}) {
    const session = await this.ensureSession();
    if (!session) throw new Error('Logga in igen.');
    return this.request('/rest/v1/rpc/gubbtrim_personal', {
      method: 'POST', token: session.access_token, body: { p_action: action, p_payload: payload },
    });
  }

  async training(action, payload) {
    const session = await this.ensureSession();
    if (!session) throw new Error('Logga in igen.');
    return this.request('/rest/v1/rpc/gubbtrim_training', {
      method: 'POST', token: session.access_token, body: { p_action: action, p_payload: payload },
    });
  }

  async inviteSchedule(challengeId, code) {
    return this.request('/rest/v1/rpc/gubbtrim_invite_schedule', {
      method: 'POST', body: { p_challenge_id: challengeId, p_invite_code: code },
    });
  }

  async pushupBonus(action, payload) {
    const session = await this.ensureSession();
    if (!session) throw new Error('Logga in igen.');
    return this.request('/rest/v1/rpc/gubbtrim_pushup_bonus', {
      method: 'POST', token: session.access_token, body: { p_action: action, p_payload: payload },
    });
  }

  async workout(challengeId, action = 'state', date = null, movement = null, checked = null) {
    const session = await this.ensureSession();
    if (!session) throw new Error('Logga in igen.');
    return this.request('/rest/v1/rpc/gubbtrim_workout', {
      method: 'POST', token: session.access_token, body: {
        p_challenge_id: challengeId, p_action: action, p_workout_on: date, p_movement: movement, p_checked: checked,
      },
    });
  }

  async chatPush(action, payload = {}, signal) {
    const session = await this.ensureSession();
    if (!session) throw new Error('Logga in igen.');
    return this.request('/rest/v1/rpc/gubbtrim_chat_push', {
      method: 'POST', token: session.access_token, body: { p_action: action, p_payload: payload }, signal,
    });
  }

  async photo(path) {
    if (this.photoUrls.has(path)) return this.photoUrls.get(path);
    const session = await this.ensureSession();
    if (!session) throw new Error('Logga in igen.');
    const pending = this.request('/storage/v1/object/authenticated/gubbtrim-chat/' + path,
      { token: session.access_token, blob: true }).then(blob => URL.createObjectURL(blob));
    this.photoUrls.set(path, pending);
    try {
      return await pending;
    } catch (error) {
      this.photoUrls.delete(path);
      throw error;
    }
  }

  async uploadPhoto(challengeId, profileId, photo) {
    const session = await this.ensureSession();
    if (!session) throw new Error('Logga in igen.');
    const path = [challengeId, profileId, randomId() + '.jpg'].join('/');
    await this.request('/storage/v1/object/gubbtrim-chat/' + path, {
      method: 'POST', token: session.access_token, body: photo, type: 'image/jpeg',
    });
    return path;
  }

  async discardPhoto(path) {
    const session = await this.ensureSession();
    if (session) await this.request('/storage/v1/object/gubbtrim-chat/' + path,
      { method: 'DELETE', token: session.access_token }).catch(() => {});
  }

  async signOut() {
    const token = this.session?.access_token;
    this.remember(null);
    for (const url of this.photoUrls.values()) url.then(value => URL.revokeObjectURL(value)).catch(() => {});
    this.photoUrls.clear();
    if (token && 'serviceWorker' in navigator) {
      const request = new AbortController();
      const timeout = setTimeout(() => request.abort(), 2500);
      const unsubscribe = navigator.serviceWorker.getRegistration()
        .then(registration => registration?.pushManager?.getSubscription())
        .then(subscription => subscription?.unsubscribe());
      await Promise.race([
        Promise.allSettled([unsubscribe, this.request('/rest/v1/rpc/gubbtrim_chat_push', {
          method: 'POST', token, signal: request.signal, body: { p_action: 'disable_device', p_payload: {} },
        })]),
        new Promise(resolve => request.signal.addEventListener('abort', resolve, { once: true })),
      ]);
      clearTimeout(timeout);
    }
    if (token) await this.request('/auth/v1/logout?scope=local', { method: 'POST', token }).catch(() => {});
  }
}

const chatReactionKinds = Object.freeze({
  fist: ['👊', 'Fistbump'],
  heart: ['❤️', 'Hjärta'],
  laugh: ['😂', 'Skratt'],
  happy: ['😊', 'Glad'],
  sad: ['😢', 'Ledsen'],
  angry: ['😠', 'Arg'],
  strong: ['💪', 'Stark'],
  finger: ['🖕', 'Långfinger'],
  lift: ['🏋🏻‍♂️', 'Tyngdlyftning'],
  eggplant: ['🍆', 'Aubergine'],
  beers: ['🍻', 'Skål'],
  pizza: ['🍕', 'Pizza'],
  bacon: ['🥓', 'Bacon'],
});

const demoDatabaseKey = 'gubbtrim-demo-v1';
const demoSessionKey = 'gubbtrim-demo-active-v1';
const demoReaction = value => typeof value === 'string' ? { id: value, kind: 'fist' } : value;

function seedDemo() {
  const today = todayInSweden();
  const day = offset => addDays(today, offset);
  const challenge = {
    id: 'demo-challenge', owner_id: 'demo-alex', title: 'Kompisutmaningen', invite_code: 'GUBBTRIMDEMO',
    started_on: day(-35), ends_on: defaultEnd(today),
  };
  const entry = (offset, weight, fat = null, muscle = null) =>
    ({ date: day(offset), weight, fat, muscle, changed: day(offset) });
  const members = [
    { id: 'demo-alex', name: 'Alex', color: 0, joined_on: day(-35), start_kg: 92, target_kg: 80,
      entries: [entry(-28, 90.7, 25.8, 39.4), entry(-21, 88.8, 25.5, 39.4),
        entry(-15, 87.6, 25.3, 39.6), entry(-7, 87, 24.9, 39.8), entry(-2, 86.8, 24.9, 39.8)] },
    { id: 'demo-johan', name: 'Johan', color: 1, joined_on: day(-35), start_kg: 105, target_kg: 95,
      entries: [entry(-27, 104.1), entry(-20, 103.5), entry(-12, 101.9), entry(-8, 101.3), entry(-3, 100.6)] },
    { id: 'demo-mikael', name: 'Mikael', color: 2, joined_on: day(-35), start_kg: 86, target_kg: 77,
      entries: [entry(-28, 85.7, 23.8), entry(-19, 84.9, 23.4), entry(-12, 84, 23.5), entry(-8, 83.3, 22.9)] },
    { id: 'demo-daniel', name: 'Daniel', color: 3, joined_on: day(-25), start_kg: 99, target_kg: 90,
      entries: [entry(-22, 98.6, 26.1, 41.6), entry(-15, 97.4, null, 41.7), entry(-7, 96.4, 25.6, 41.8), entry(-3, 96.1, 25.3, 42)] },
  ];
  const profiles = members.map(({ id, name }) => ({ id, name, recovery: randomHex(16) }));
  return {
    profiles,
    groups: [{ ...challenge, members, bumps: [{ from: 'demo-johan', to: 'demo-alex', date: today }],
      messages: [
        { id: 'demo-msg-1', profile_id: 'demo-johan', parent_id: null,
          text: 'Hallå gänget! 👊 Då var vi igång.', photo: null,
          created_at: day(-3) + 'T14:15:00Z', reactions: ['demo-alex', 'demo-daniel'] },
        { id: 'demo-msg-2', profile_id: 'demo-daniel', parent_id: null,
          text: 'Första invägningen klar. Följer med på den här resan!', photo: null,
          created_at: day(-2) + 'T12:23:00Z', reactions: ['demo-johan'] },
        { id: 'demo-msg-3', profile_id: 'demo-mikael', parent_id: 'demo-msg-2',
          text: 'Kul att du är med!', photo: null,
          created_at: day(-2) + 'T16:30:00Z', reactions: [] },
      ] }],
    photos: {},
  };
}

function demoSeries(member, group) {
  if (member.start_kg === null) return { weight: [], weight_kg: [] };
  const start = group.require_start_weighin ? group.started_on : member.joined_on;
  return {
    weight: [{ date: start, value: 100 }, ...member.entries.filter(entry => entry.weight !== null)
      .map(entry => ({ date: entry.date, value: weightRemaining(entry.weight, member.start_kg, member.target_kg) }))],
    weight_kg: [{ date: start, value: member.start_kg }, ...member.entries.filter(entry => entry.weight !== null)
      .map(entry => ({ date: entry.date, value: entry.weight }))],

  };
}

function demoSnapshots(group, today) {
  const end = today < group.ends_on ? today : group.ends_on;
  const snapshots = [];
  for (let date = group.started_on; date <= end; date = addDays(date, 1)) {
    const available = group.members.filter(member =>
      member.start_kg !== null && member.joined_on <= date && (member.start_confirmed_on ?? member.joined_on) <= date);
    if (available.length < 3) continue;
    let goal = 0;
    let lost = 0;
    let remaining = 0;
    for (const member of available) {
      const weight = member.entries.findLast(entry =>
        entry.weight !== null && entry.date <= date && entry.changed <= date)?.weight ?? member.start_kg;
      goal += member.start_kg - member.target_kg;
      lost += member.start_kg - weight;
      remaining += Math.max(0, weight - member.target_kg);
    }
    goal = Math.max(1, Math.round(goal));
    remaining = Math.round(remaining);
    snapshots.push({ date, goal, lost: Math.round(lost), remaining, percent: Math.round(100 * remaining / goal) });
  }
  return snapshots;
}

class DemoGubbtrim {
  demo = true;

  async pushupBonus(action, payload) {
    const store = this.read();
    const profileId = savedJson(demoSessionKey, null);
    const challenge = store.groups.find(item => item.id === payload.challenge_id);
    if (!challenge?.members.some(member => member.id === profileId)) throw new Error('Du behöver vara med i gruppen.');
    const today = todayInSweden();
    if (challenge.id !== 'demo-challenge' || today < januaryBonusStart) return null;
    const targets = [10,12,14,16,18,20,10,20,22,24,26,28,30,15,30,32,34,36,38,40,20,40,43,46,49,52,55,25,60,65,70];
    challenge.pushupBonus ??= {};
    if (action === 'join' && !challenge.pushupBonus[profileId]) {
      if (today !== januaryBonusStart) throw new Error('Anmälan stängde efter startdagen.');
      challenge.pushupBonus[profileId] = {};
    }
    const entries = challenge.pushupBonus[profileId];
    if (action === 'log') {
      if (!entries) throw new Error('Gå med i januaribonusen först.');
      const date = payload.date;
      const target = targets[dateNumber(date) - dateNumber(januaryBonusStart)];
      if (!target || date > today || today > addDays(januaryBonusStart, 30) ||
        !Number.isInteger(payload.reps) || payload.reps < 0 || payload.reps > target) {
        throw new Error('Kontrollera datum och antal armhävningar.');
      }
      entries[date] = payload.reps;
    }
    if (action !== 'read') writeJson(demoDatabaseKey, store);
    return { today, starts_on: januaryBonusStart, targets, joined: Boolean(entries), entries: entries ?? {} };
  }

  read() {
    let store = savedJson(demoDatabaseKey, null);
    if (!store) {
      store = seedDemo();
      writeJson(demoDatabaseKey, store);
      if (new URL(location.href).searchParams.get('join') === null) writeJson(demoSessionKey, 'demo-alex');
    }
    return store;
  }

  async inviteSchedule(challengeId, code) {
    const group = this.read().groups.find(item =>
      (challengeId || code) && (!challengeId || item.id === challengeId) &&
      (!code || compactCode(item.invite_code) === compactCode(code)));
    if (!group) return null;
    return { today: todayInSweden(), title: code ? group.title : null, started_on: group.started_on,
      start_on: group.require_start_weighin ? group.started_on : null, ends_on: group.ends_on };
  }

  async call(action, payload = {}) {
    const store = this.read();
    const today = todayInSweden();
    let profile = store.profiles.find(item => item.id === savedJson(demoSessionKey, null));
    const visible = () => store.groups.filter(group => group.members.some(member => member.id === profile?.id));
    const activeMember = item => item.members.find(member => member.id === profile?.id);
    const entryFrom = (item, member) => member.joined_on > item.started_on ? member.joined_on : item.started_on;
    const canWeigh = (item, member, date) => member && member.start_kg !== null && today <= item.ends_on &&
      date && date <= today && date >= entryFrom(item, member);
    const save = () => writeJson(demoDatabaseKey, store);
    if (action === 'home') return {
      today, profile: profile ? { id: profile.id, name: profile.name, guide_seen: profile.guide_seen } : null,
      challenges: visible().map(({ id, title, ends_on }) => ({ id, title, ends_on })).reverse(),
    };
    if (action === 'register') {
      if (profile) return {};
      profile = { id: randomId(), name: payload.name, recovery: randomHex(16) };
      store.profiles.push(profile);
      save();
      writeJson(demoSessionKey, profile.id);
      return { recovery_code: profile.recovery };
    }
    if (action === 'restore') {
      profile = store.profiles.find(item => item.recovery === compactCode(payload.code));
      if (!profile) throw new Error('Återställningskoden hittades inte i den här demon.');
      writeJson(demoSessionKey, profile.id);
      return { ok: true };
    }
    let group = store.groups.find(item => item.id === payload.challenge_id);
    if (action === 'join' || action === 'create') {
      const starts = payload.started_on ?? today;
      let deferred = action === 'create' && starts > today;
      let newCode;
      if (action === 'join') {
        group = store.groups.find(item => compactCode(item.invite_code) === compactCode(payload.invite_code)
          && (!payload.challenge_id || item.id === payload.challenge_id));
        if (!group || group.ends_on < today) throw new Error('Gruppen hittades inte eller har avslutats.');
        deferred = group.require_start_weighin && today < group.started_on;
        if (group.require_start_weighin && !deferred && payload.start_measured_on !== group.started_on)
          throw new Error('Ange vikten från utmaningens startdag.');
      }
      if (!deferred && !(payload.start_kg > payload.target_kg)) throw new Error('Välj en målvikt som är lägre än startvikten.');
      if (!profile) {
        profile = { id: randomId(), name: payload.name, recovery: randomHex(16) };
        store.profiles.push(profile);
        newCode = profile.recovery;
      }
      if (action === 'create') {
        if (starts < today || payload.ends_on < starts) throw new Error('Välj ett giltigt startdatum och ett slutdatum på eller efter starten.');
        group = { id: randomId(), title: payload.title, owner_id: profile.id, invite_code: randomHex(8).toUpperCase(),
          started_on: starts, require_start_weighin: !!payload.started_on, ends_on: payload.ends_on,
          members: [], messages: [], bumps: [] };
        store.groups.push(group);
      }
      if (!group.members.some(item => item.id === profile.id)) group.members.push({
        id: profile.id, name: profile.name, color: group.members.length, joined_on: today,
        start_kg: deferred ? null : payload.start_kg, target_kg: deferred ? null : payload.target_kg, entries: [],
      });
      save();
      writeJson(demoSessionKey, profile.id);
      return { challenge_id: group.id, recovery_code: newCode };
    }
    if (!profile) throw new Error('Logga in igen.');
    if (action === 'recovery') {
      profile.recovery = randomHex(16);
      save();
      return { recovery_code: profile.recovery };
    }
    if (action === 'weighin_groups') return visible().flatMap(item => {
      const current = activeMember(item);
      return canWeigh(item, current, today) ? [{ id: item.id, title: item.title, entry_from: entryFrom(item, current) }] : [];
    });
    if (action === 'start_weight_suggestion') {
      const { date } = payload;
      if (!date || date > today) return { weight: null };
      const entries = visible().flatMap(item => activeMember(item).entries)
        .filter(entry => entry.date === date && entry.weight != null)
        .sort((a, b) => (b.weighed_at ?? b.changed).localeCompare(a.weighed_at ?? a.changed));
      if (entries.length) return { weight: entries[0].weight };
      const readings = visible().flatMap(item => {
        const current = activeMember(item);
        const baseline = item.require_start_weighin ? item.started_on : current.joined_on;
        return baseline === date ? [current.start_kg] : [];
      });
      const distinct = new Set(readings.filter(value => value != null));
      return { weight: distinct.size === 1 ? distinct.values().next().value : null };
    }
    const member = group?.members.find(item => item.id === profile.id);
    if (!member) throw new Error('Du behöver vara med i gruppen.');
    if (action === 'start_weighin') {
      if (member.start_kg !== null) throw new Error('Din startvikt är redan låst.');
      if (today < group.started_on || today > group.ends_on) throw new Error('Registrera startvikten under utmaningen.');
      if (!(payload.start_kg > payload.target_kg) || payload.target_kg === null)
        throw new Error('Fyll i startvikt och en lägre målvikt.');
      member.start_kg = payload.start_kg;
      member.target_kg = payload.target_kg;
      member.start_confirmed_on = today;
    }
    if (action === 'group') {
      const { id, title, started_on, ends_on, owner_id, invite_code, require_start_weighin, members, bumps } = group;
      return {
        challenge: { id, title, started_on, ends_on, owner_id, invite_code, require_start_weighin },
        snapshots: demoSnapshots(group, today),
        own: { start_kg: member.start_kg, target_kg: member.target_kg, start_pending: member.start_kg === null,
          start_on: require_start_weighin ? started_on : member.joined_on,
          joined_on: member.joined_on < started_on ? started_on : member.joined_on, entries: member.entries },
        members: members.map(current => ({
          id: current.id, name: current.name, color: current.color, joined_on: current.joined_on,
          start_kg: current.start_kg, target_kg: current.target_kg, start_pending: current.start_kg === null,
          bumped: bumps.some(bump => bump.from === profile.id && bump.to === current.id && bump.date === today),
          series: demoSeries(current, group),
        })),
        received: bumps.filter(bump => bump.to === profile.id && bump.date === today)
          .map(bump => members.find(person => person.id === bump.from).name),
      };
    }
    if (action === 'chat') return group.messages.map(message => {
      const author = group.members.find(item => item.id === message.profile_id);
      return { ...message, name: author.name, color: author.color,
        reactions: message.reactions.map(demoReaction)
          .filter(reaction => reaction.kind === 'fist' || Number(payload.reaction_catalog) === 2)
          .map(reaction => ({ ...reaction, name: group.members.find(item => item.id === reaction.id).name })) };
    });
    if (action === 'entry') {
      const { date, weight = null, fat = null, muscle = null, challenge_ids: ids } = payload;
      if (ids !== undefined && (!Array.isArray(ids) || !ids.length || weight === null))
        throw new Error('Välj vilka utmaningar vikten ska sparas i.');
      const weightGroups = new Set(ids ?? [group.id]);
      const updates = new Set(weightGroups);
      if (fat !== null || muscle !== null) updates.add(group.id);
      const entries = Array.from(updates, id => {
        const item = store.groups.find(target => target.id === id);
        const current = item && activeMember(item);
        if (!current) throw new Error('Du behöver vara med i alla valda utmaningar.');
        if (!canWeigh(item, current, date)) throw new Error('Välj en dag under utmaningen fram till idag.');
        const prior = current.entries.find(entry => entry.date === date);
        const nextWeight = weightGroups.has(id) ? weight : prior?.weight ?? null;
        const weighedAt = prior?.weight === nextWeight ? prior.weighed_at ?? prior.changed : new Date().toISOString();
        return { current, entry: { date, changed: today, weighed_at: weighedAt, weight: nextWeight,
          fat: id === group.id ? fat : prior?.fat ?? null, muscle: id === group.id ? muscle : prior?.muscle ?? null } };
      });
      for (const { current, entry } of entries)
        current.entries = current.entries.filter(item => item.date !== date).concat(entry).sort((a, b) => a.date.localeCompare(b.date));
    }
    if (action === 'end_date') {
      if (profile.id !== group.owner_id || group.ends_on < today ||
        payload.ends_on < today || payload.ends_on < group.started_on)
        throw new Error('Välj dagens datum eller ett framtida slutdatum.');
      group.ends_on = payload.ends_on;
    }
    if (action === 'bump' && payload.profile_id !== profile.id && group.members.some(item => item.id === payload.profile_id)
      && !group.bumps.some(bump => bump.from === profile.id && bump.to === payload.profile_id && bump.date === today))
      group.bumps.push({ from: profile.id, to: payload.profile_id, date: today });
    if (action === 'message') group.messages.push({
      id: payload.message_id, profile_id: profile.id, parent_id: payload.parent_id,
      text: payload.text, photo: payload.photo, created_at: new Date().toISOString(), reactions: [],
    });
    if (action === 'edit_message') {
      const message = group.messages.find(item => item.id === payload.message_id && item.profile_id === profile.id);
      if (!message) throw new Error('Du kan bara redigera dina egna meddelanden.');
      const text = (payload.text ?? '').trim();
      if (text.length > 1500 || (!text && !message.photo)) throw new Error('Skriv ett meddelande på upp till 1 500 tecken.');
      if (message.text === text) return { ok: true };
      if ((message.edited_at ?? null) !== (payload.edited_at ?? null))
        throw new Error('Meddelandet har ändrats. Stäng rutan och öppna det igen.');
      message.text = text;
      message.edited_at = new Date().toISOString();
    }
    if (action === 'reaction') {
      const message = group.messages.find(item => item.id === payload.message_id);
      if (!message) throw new Error('Inlägget finns inte i gruppen.');
      const kind = payload.kind ?? 'fist';
      if (!Object.hasOwn(chatReactionKinds, kind)) throw new Error('Reaktionen kunde inte sparas.');
      message.reactions = message.reactions.map(demoReaction).filter(reaction =>
        reaction.id !== profile.id || (!payload.active && reaction.kind !== kind));
      if (payload.active) message.reactions.push({ id: profile.id, kind });
    }
    save();
    return { ok: true };
  }

  async training(action, payload) {
    const store = this.read();
    const profileId = savedJson(demoSessionKey, null);
    const group = store.groups.find(item => item.id === payload.challenge_id);
    const member = group?.members.find(item => item.id === profileId);
    if (!member) throw new Error('Du behöver vara med i gruppen.');
    const sessions = group.training ??= [];
    if (action === 'read') {
      const feed = sessions.slice().sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));
      return { joined_on: member.joined_on, feed: feed.slice(0, 20).map(({ reactions, ...item }) => {
        const profile = group.members.find(peer => peer.id === item.profile_id);
        return { ...item, name: profile.name, color: profile.color, bumps: reactions.length, bumped: reactions.includes(profileId),
          bump_names: item.profile_id === profileId ?
            group.members.filter(peer => reactions.includes(peer.id)).map(peer => peer.name).sort() : [] };
      }), own: feed.filter(item => item.profile_id === profileId).reverse()
        .map(({ date, kind, km, minutes, meters, seconds, calories }) => ({ date, kind, km, minutes, meters, seconds, calories })) };
    }
    if (action === 'save' && !sessions.some(item => item.id === payload.id)) {
      const today = todayInSweden();
      if (today > group.ends_on || payload.date < member.joined_on || payload.date > today)
        throw new Error('Välj en dag under utmaningen fram till idag.');
      const { id, date, kind, km, minutes, meters, seconds, calories } = payload;
      sessions.push({ id, date, kind, km, minutes, meters, seconds, calories,
        profile_id: profileId, reactions: [], created_at: new Date().toISOString() });
    }
    if (action === 'react') {
      const pass = sessions.find(item => item.id === payload.id && item.profile_id !== profileId);
      if (!pass) throw new Error('Välj ett träningspass från en kompis i gruppen.');
      pass.reactions = pass.reactions.filter(id => id !== profileId);
      if (payload.active) pass.reactions.push(profileId);
    }
    writeJson(demoDatabaseKey, store);
    return { ok: true };
  }

  async personal(action, payload = {}) {
    const store = this.read();
    const profile = store.profiles.find(item => item.id === savedJson(demoSessionKey, null));
    if (!profile) throw new Error('Logga in igen.');
    profile.measurements ??= [];
    profile.privatePhotos ??= [];
    if (action === 'read') return {
      measurements: profile.measurements, photo_key: profile.photoProfileKey ? null : profile.photoKey ?? null,
      photo_access: profile.photoProfileKey ? 'profile' : profile.privatePhotos.length ? 'legacy' : 'none',
      photos: profile.privatePhotos.slice().reverse().map(({ id, date, angle }) => ({ id, date, angle }))
        .sort((a, b) => b.date.localeCompare(a.date)),
    };
    if (action === 'guide_seen') profile.guide_seen = true;
    if (action === 'measure') {
      let row = profile.measurements.find(item => item.date === payload.date);
      if (!row) {
        row = { date: payload.date, chest: null, waist: null, hip: null };
        profile.measurements.push(row);
        profile.measurements.sort((a, b) => a.date.localeCompare(b.date));
      }
      for (const name of ['chest', 'waist', 'hip']) if (payload[name] !== null) row[name] = payload[name];
    }
    if (action === 'set_photo_key') profile.photoKey = payload;
    if (action === 'photo_profile_key' || action === 'migrate_photo_key') {
      if (!profile.photoProfileKey) {
        if (profile.privatePhotos.length && action !== 'migrate_photo_key') return { mode: 'legacy' };
        profile.photoProfileKey = profile.privatePhotos.length ? payload.key :
          btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
        writeJson(demoDatabaseKey, store);
      }
      return { mode: 'profile', key: profile.photoProfileKey };
    }
    if (action === 'save_photo') profile.privatePhotos.push(payload);
    if (action === 'get_photo') return profile.privatePhotos.find(photo => photo.id === payload.id);
    if (action === 'delete_photo') profile.privatePhotos = profile.privatePhotos.filter(photo => photo.id !== payload.id);
    writeJson(demoDatabaseKey, store);
    return { ok: true };
  }

  async photo(path) { return this.read().photos[path]; }

  async uploadPhoto(challengeId, profileId, blob) {
    const store = this.read();
    const path = [challengeId, profileId, randomId() + '.jpg'].join('/');
    store.photos[path] = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    writeJson(demoDatabaseKey, store);
    return path;
  }

  async discardPhoto(path) {
    const store = this.read();
    delete store.photos[path];
    writeJson(demoDatabaseKey, store);
  }

  async signOut() { writeJson(demoSessionKey, null); }
}

const settings = window.GUBBTRIM_CONFIG || {};
const api = settings.supabaseUrl && settings.publishableKey ? new SupabaseGubbtrim(settings) : new DemoGubbtrim();
