begin;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists gubbtrim;
revoke all on schema gubbtrim from public, anon, authenticated;

create table gubbtrim.profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 32),
  recovery_hash bytea not null unique,
  guide_seen boolean not null default false
);
create table gubbtrim.devices (
  auth_id uuid primary key references auth.users(id) on delete cascade,
  profile_id uuid not null references gubbtrim.profiles(id) on delete cascade
);
create table gubbtrim.challenges (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references gubbtrim.profiles(id),
  title text not null check (char_length(title) between 1 and 48),
  invite_code text not null unique default upper(encode(extensions.gen_random_bytes(8), 'hex')),
  started_on date not null,
  ends_on date not null check (ends_on >= started_on),
  require_start_weighin boolean not null default false
);
create table gubbtrim.members (
  challenge_id uuid not null references gubbtrim.challenges(id) on delete cascade,
  profile_id uuid not null references gubbtrim.profiles(id),
  joined_on date not null,
  start_kg numeric(5,1) check (start_kg between 20 and 500),
  target_kg numeric(5,1) check (target_kg between 20 and 500 and target_kg < start_kg),
  color integer not null check (color >= 0),
  start_confirmed_on date,
  previous_start_kg numeric(5,1),
  previous_target_kg numeric(5,1),
  constraint members_baseline_check check (
    num_nonnulls(start_kg, target_kg) = 2 or
    (start_kg is null and target_kg is null and start_confirmed_on is null)
  ),
  primary key (challenge_id, profile_id)
);
create index members_by_profile on gubbtrim.members(profile_id);
create table gubbtrim.entries (
  challenge_id uuid not null,
  profile_id uuid not null,
  measured_on date not null,
  weight numeric(5,1) check (weight between 20 and 500),
  fat numeric(4,1) check (fat between 0 and 100),
  muscle numeric(5,1) check (muscle between 0 and 500),
  updated_at timestamptz not null default now(),
  primary key (challenge_id, profile_id, measured_on),
  foreign key (challenge_id, profile_id) references gubbtrim.members,
  check (num_nonnulls(weight, fat, muscle) > 0)
);
create table gubbtrim.weight_events (
  id bigint generated always as identity primary key,
  challenge_id uuid not null,
  profile_id uuid not null,
  measured_on date not null,
  weight numeric(5,1) check (weight between 20 and 500),
  changed_at timestamptz not null default now(),
  foreign key (challenge_id, profile_id) references gubbtrim.members
);
create index weight_events_by_member
  on gubbtrim.weight_events(challenge_id, profile_id, measured_on desc, changed_at desc, id desc);
create table gubbtrim.snapshots (
  challenge_id uuid not null references gubbtrim.challenges(id) on delete cascade,
  as_of date not null,
  goal_kg integer not null,
  lost_kg integer not null,
  remaining_kg integer not null,
  primary key (challenge_id, as_of)
);
create table gubbtrim.messages (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null,
  profile_id uuid not null,
  parent_id uuid references gubbtrim.messages(id),
  body text not null default '' check (char_length(body) <= 1500),
  photo text unique,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  foreign key (challenge_id, profile_id) references gubbtrim.members,
  check (length(body) > 0 or photo is not null)
);
create index messages_by_challenge on gubbtrim.messages(challenge_id, created_at);
create table gubbtrim.reactions (
  message_id uuid not null references gubbtrim.messages on delete cascade,
  profile_id uuid not null references gubbtrim.profiles,
  kind text not null default 'fist' constraint reactions_kind_check check (kind in (
    'fist', 'heart', 'laugh', 'happy', 'sad', 'angry', 'strong', 'finger', 'lift', 'eggplant', 'beers', 'pizza', 'bacon'
  )),
  primary key (message_id, profile_id)
);
create table gubbtrim.bumps (
  challenge_id uuid not null,
  from_id uuid not null,
  to_id uuid not null,
  sent_on date not null,
  primary key (challenge_id, from_id, to_id, sent_on),
  foreign key (challenge_id, from_id) references gubbtrim.members,
  foreign key (challenge_id, to_id) references gubbtrim.members,
  check (from_id <> to_id)
);

create function gubbtrim.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Stockholm')::date
$$;

create function gubbtrim.current_profile() returns uuid
language sql stable set search_path = '' as $$
  select profile_id from gubbtrim.devices where auth_id = (select auth.uid())
$$;

create function gubbtrim.make_snapshot(p_challenge uuid) returns void
language plpgsql set search_path = '' as $$
declare
  challenge gubbtrim.challenges%rowtype;
  cutoff date;
  first_day date;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_challenge::text, 0));
  select * into strict challenge from gubbtrim.challenges where id = p_challenge;
  cutoff := least(gubbtrim.today(), challenge.ends_on);
  if cutoff < challenge.started_on then
    return;
  end if;

  -- Refresh the last recorded day and fill any days since then, even if nobody weighed in.
  select coalesce(max(as_of), challenge.started_on) into first_day
  from gubbtrim.snapshots where challenge_id = p_challenge and as_of between challenge.started_on and cutoff;

  insert into gubbtrim.snapshots as saved (challenge_id, as_of, goal_kg, lost_kg, remaining_kg)
  select p_challenge, day.as_of,
    greatest(1, round(sum(m.start_kg - m.target_kg)))::integer,
    round(sum(m.start_kg - coalesce(e.weight, m.start_kg)))::integer,
    round(sum(greatest(0, coalesce(e.weight, m.start_kg) - m.target_kg)))::integer
  from (
    select first_day + offset_days as as_of
    from generate_series(0, cutoff - first_day) as offsets(offset_days)
  ) day
  join gubbtrim.members m on m.challenge_id = p_challenge and m.joined_on <= day.as_of
    and m.start_kg is not null and m.target_kg is not null
    and (not challenge.require_start_weighin or m.start_confirmed_on <= day.as_of)
  left join lateral (
    select revisions.weight from (
      select distinct on (e.measured_on) e.weight, e.measured_on from gubbtrim.weight_events e
      where e.challenge_id = m.challenge_id and e.profile_id = m.profile_id
        and e.measured_on between challenge.started_on and day.as_of
        and e.changed_at < ((day.as_of + 1)::timestamp at time zone 'Europe/Stockholm')
      order by e.measured_on desc, e.changed_at desc, e.id desc
    ) revisions where revisions.weight is not null order by revisions.measured_on desc limit 1
  ) e on true
  group by day.as_of
  having count(*) >= 3
  on conflict (challenge_id, as_of) do update
  set goal_kg = excluded.goal_kg, lost_kg = excluded.lost_kg, remaining_kg = excluded.remaining_kg
  where (saved.goal_kg, saved.lost_kg, saved.remaining_kg)
    is distinct from (excluded.goal_kg, excluded.lost_kg, excluded.remaining_kg);
end
$$;

create function gubbtrim.group_payload(p_challenge uuid, p_profile uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'challenge', jsonb_build_object(
      'id', c.id, 'title', c.title, 'owner_id', c.owner_id, 'invite_code', c.invite_code,
      'started_on', c.started_on, 'ends_on', c.ends_on, 'require_start_weighin', c.require_start_weighin
    ),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.profile_id, 'name', p.name, 'color', m.color,
        'joined_on', m.joined_on, 'start_pending', not baseline.ready,
        'start_kg', case when baseline.ready then m.start_kg end, 'target_kg', m.target_kg,
        'bumped', exists(select 1 from gubbtrim.bumps b where b.challenge_id = c.id
          and b.from_id = p_profile and b.to_id = m.profile_id and b.sent_on = gubbtrim.today()),
        'series', jsonb_build_object(
          'weight', (case when baseline.ready then jsonb_build_array(jsonb_build_object('date', baseline.start_on, 'value', 100))
                         else '[]'::jsonb end) || coalesce((
            select jsonb_agg(jsonb_build_object('date', e.measured_on,
              'value', greatest(0, round(100 * (e.weight - m.target_kg) / (m.start_kg - m.target_kg)))) order by e.measured_on)
            from gubbtrim.entries e
            where baseline.ready and e.challenge_id = m.challenge_id and e.profile_id = m.profile_id
              and e.measured_on >= baseline.start_on and e.weight is not null
          ), '[]'::jsonb),
          'weight_kg', (case when baseline.ready then jsonb_build_array(jsonb_build_object('date', baseline.start_on, 'value', m.start_kg))
                            else '[]'::jsonb end) || coalesce((
            select jsonb_agg(jsonb_build_object('date', e.measured_on, 'value', e.weight) order by e.measured_on)
            from gubbtrim.entries e
            where baseline.ready and e.challenge_id = m.challenge_id and e.profile_id = m.profile_id
              and e.measured_on >= baseline.start_on and e.weight is not null
          ), '[]'::jsonb),
          'fat', '[]'::jsonb, 'muscle', '[]'::jsonb
        )
      ) order by m.color)
      from gubbtrim.members m join gubbtrim.profiles p on p.id = m.profile_id
      cross join lateral (select not c.require_start_weighin or m.start_confirmed_on is not null as ready,
        case when c.require_start_weighin then c.started_on else m.joined_on end as start_on) baseline
      where m.challenge_id = c.id
    ), '[]'::jsonb),
    'own', (
      select jsonb_build_object('start_kg', case when baseline.ready then m.start_kg end, 'target_kg', m.target_kg,
        'joined_on', greatest(c.started_on, m.joined_on), 'start_on', baseline.start_on, 'start_pending', not baseline.ready,
        'entries', coalesce((select jsonb_agg(jsonb_build_object(
          'date', e.measured_on, 'weight', e.weight, 'fat', e.fat, 'muscle', e.muscle
        ) order by e.measured_on) from gubbtrim.entries e
          where baseline.ready and e.challenge_id = c.id and e.profile_id = p_profile
            and e.measured_on >= baseline.start_on), '[]'::jsonb)
      ) from gubbtrim.members m
      cross join lateral (select not c.require_start_weighin or m.start_confirmed_on is not null as ready,
        case when c.require_start_weighin then c.started_on else m.joined_on end as start_on) baseline
      where m.challenge_id = c.id and m.profile_id = p_profile
    ),
    'snapshots', coalesce((
      select jsonb_agg(jsonb_build_object('date', as_of, 'goal', goal_kg, 'lost', lost_kg,
        'remaining', remaining_kg, 'percent', round(100.0 * remaining_kg / goal_kg)) order by as_of)
      from gubbtrim.snapshots where challenge_id = c.id and as_of >= c.started_on
    ), '[]'::jsonb),
    'received', coalesce((
      select jsonb_agg(p.name order by p.name) from gubbtrim.bumps b
      join gubbtrim.profiles p on p.id = b.from_id
      where b.challenge_id = c.id and b.to_id = p_profile and b.sent_on = gubbtrim.today()
    ), '[]'::jsonb)
  )
  from gubbtrim.challenges c where c.id = p_challenge
$$;

create function public.gubbtrim_image_access(p_path text, p_write boolean) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  photo_challenge uuid;
  uploader_id uuid;
  me uuid := gubbtrim.current_profile();
begin
  if me is null or p_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$' then
    return false;
  end if;
  begin
    photo_challenge := split_part(p_path, '/', 1)::uuid;
    uploader_id := split_part(p_path, '/', 2)::uuid;
  exception when invalid_text_representation then
    return false;
  end;
  return exists(select 1 from gubbtrim.members m where m.challenge_id = photo_challenge and m.profile_id = me)
    and (uploader_id = me or (
      not p_write and exists(select 1 from gubbtrim.messages m where m.challenge_id = photo_challenge and m.photo = p_path)
    ));
end
$$;
revoke all on function public.gubbtrim_image_access(text, boolean) from public, anon;
grant execute on function public.gubbtrim_image_access(text, boolean) to authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('gubbtrim-chat', 'gubbtrim-chat', false, 2097152, array['image/jpeg']);
create policy gubbtrim_read_photo on storage.objects for select to authenticated
using (bucket_id = 'gubbtrim-chat' and public.gubbtrim_image_access(name, false));
create policy gubbtrim_upload_photo on storage.objects for insert to authenticated
with check (bucket_id = 'gubbtrim-chat' and public.gubbtrim_image_access(name, true));
create policy gubbtrim_remove_own_photo on storage.objects for delete to authenticated
using (bucket_id = 'gubbtrim-chat' and public.gubbtrim_image_access(name, true));

create function public.gubbtrim_api(p_action text, p_payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
<<gubbtrim_api>>
declare
  device uuid := auth.uid();
  me uuid := gubbtrim.current_profile();
  today date := gubbtrim.today();
  code text;
  name_value text;
  invite_challenge text;
  challenge_id uuid;
  challenge gubbtrim.challenges%rowtype;
  member gubbtrim.members%rowtype;
  new_date date;
  challenge_start date;
  scheduled boolean;
  defer_weighin boolean;
  start_kg numeric(5,1);
  target_kg numeric(5,1);
  weight numeric(5,1);
  fat numeric(4,1);
  muscle numeric(5,1);
  weight_groups uuid[];
  entry_group uuid;
  prior_entry gubbtrim.entries%rowtype;
  entry_weight numeric(5,1);
  entry_fat numeric(4,1);
  entry_muscle numeric(5,1);
  peer uuid;
  message_id uuid;
  parent_id uuid;
  photo text;
  body text;
  chat_message gubbtrim.messages%rowtype;
  reaction_kind text;
  response jsonb;
begin
  if device is null then
    raise exception 'Logga in igen.';
  end if;
  if p_action = 'home' then
    return jsonb_build_object('today', today, 'profile', (
      select jsonb_build_object('id', id, 'name', name, 'guide_seen', guide_seen) from gubbtrim.profiles where id = me
    ), 'challenges', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'ends_on', c.ends_on)
        order by (c.ends_on < today), c.started_on desc, c.id)
      from gubbtrim.challenges c join gubbtrim.members m on m.challenge_id = c.id
      where m.profile_id = me
    ), '[]'::jsonb));
  end if;

  if p_action = 'restore' then
    code := lower(regexp_replace(coalesce(p_payload->>'code', ''), '[[:space:]-]', '', 'g'));
    if me is not null or code !~ '^[a-f0-9]{32}$' then
      raise exception 'Kontrollera återställningskoden.';
    end if;
    select id into me from gubbtrim.profiles where recovery_hash = extensions.digest(code, 'sha256');
    if me is null then
      raise exception 'Återställningskoden hittades inte.';
    end if;
    insert into gubbtrim.devices(auth_id, profile_id) values (device, me);
    return jsonb_build_object('ok', true);
  end if;

  if p_action in ('register', 'create', 'join') and me is null then
    perform pg_advisory_xact_lock(hashtextextended(device::text, 71));
    me := gubbtrim.current_profile();
    if me is null then
      name_value := btrim(coalesce(p_payload->>'name', ''));
      if char_length(name_value) not between 1 and 32 then
        raise exception 'Fyll i ditt namn.';
      end if;
      code := encode(extensions.gen_random_bytes(16), 'hex');
      insert into gubbtrim.profiles(name, recovery_hash) values (name_value, extensions.digest(code, 'sha256'))
        returning id into me;
      insert into gubbtrim.devices(auth_id, profile_id) values (device, me);
    end if;
  end if;
  if p_action = 'register' then
    return jsonb_build_object('recovery_code', code);
  end if;
  if p_action in ('create', 'join') then
    scheduled := p_action = 'create' and p_payload->>'started_on' is not null;
    challenge_start := case when scheduled then (p_payload->>'started_on')::date else today end;
    if p_action = 'create' then
      name_value := btrim(coalesce(p_payload->>'title', ''));
      new_date := (p_payload->>'ends_on')::date;
      if char_length(name_value) not between 1 and 48 then
        raise exception 'Fyll i utmaningens namn.';
      end if;
      if not isfinite(challenge_start) or challenge_start < today or new_date is null
        or not isfinite(new_date) or new_date < challenge_start then
        raise exception 'Välj ett startdatum från idag och ett slutdatum på eller efter starten.';
      end if;
      insert into gubbtrim.challenges(owner_id, title, started_on, ends_on, require_start_weighin)
        values (me, name_value, challenge_start, new_date, scheduled) returning id into challenge_id;
    else
      invite_challenge := lower(btrim(p_payload->>'challenge_id'));
      if invite_challenge !~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then
        invite_challenge := null;
      end if;
      select c.id into challenge_id from gubbtrim.challenges c
      where c.invite_code = upper(regexp_replace(coalesce(p_payload->>'invite_code', ''), '[[:space:]-]', '', 'g'))
        and (invite_challenge is null or c.id::text = invite_challenge);
      if challenge_id is null then
        raise exception 'Utmaningen hittades inte. Kontrollera inbjudningslösenordet.';
      end if;
    end if;
    perform pg_advisory_xact_lock(hashtextextended(challenge_id::text, 0));
    if exists(select 1 from gubbtrim.members m where m.challenge_id = gubbtrim_api.challenge_id and m.profile_id = me) then
      return jsonb_build_object('challenge_id', challenge_id);
    end if;
    select c.* into strict challenge from gubbtrim.challenges c where c.id = challenge_id;
    if challenge.ends_on < today then
      raise exception 'Utmaningen har avslutats.';
    end if;
    defer_weighin := challenge.require_start_weighin and today < challenge.started_on;
    if not defer_weighin then
      start_kg := (p_payload->>'start_kg')::numeric;
      target_kg := (p_payload->>'target_kg')::numeric;
      if start_kg is null or target_kg is null or start_kg not between 20 and 500
        or target_kg not between 20 and 500 or target_kg >= start_kg then
        raise exception 'Fyll i startvikt och en lägre målvikt.';
      end if;
    end if;
    if p_action = 'join' and challenge.require_start_weighin and not defer_weighin
      and (p_payload->>'start_measured_on') is distinct from challenge.started_on::text then
      raise exception 'Öppna inbjudan eller uppdatera appen och ange din vikt från %.', to_char(challenge.started_on, 'DD/MM');
    end if;
    insert into gubbtrim.members(challenge_id, profile_id, joined_on, start_kg, target_kg, color, start_confirmed_on)
    select gubbtrim_api.challenge_id, me, today, gubbtrim_api.start_kg, gubbtrim_api.target_kg, count(*)::integer,
      case when challenge.require_start_weighin and not defer_weighin then today end
    from gubbtrim.members m where m.challenge_id = gubbtrim_api.challenge_id;
    return jsonb_build_object('challenge_id', challenge_id, 'recovery_code', code);
  end if;

  if me is null then
    raise exception 'Gå med i en utmaning först.';
  end if;
  if p_action = 'recovery' then
    code := encode(extensions.gen_random_bytes(16), 'hex');
    update gubbtrim.profiles set recovery_hash = extensions.digest(code, 'sha256') where id = me;
    return jsonb_build_object('recovery_code', code);
  end if;
  if p_action = 'weighin_groups' then
    return coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title,
        'entry_from', greatest(m.joined_on, c.started_on)) order by c.title, c.id)
      from gubbtrim.members m join gubbtrim.challenges c on c.id = m.challenge_id
      where m.profile_id = me and today between greatest(m.joined_on, c.started_on) and c.ends_on
        and (not c.require_start_weighin or m.start_confirmed_on is not null)
    ), '[]'::jsonb);
  end if;
  if p_action = 'start_weight_suggestion' then
    new_date := (p_payload->>'date')::date;
    return jsonb_build_object('weight', coalesce(
      (select e.weight from gubbtrim.entries e
        left join lateral (
          select w.id, w.changed_at from gubbtrim.weight_events w
          where w.challenge_id = e.challenge_id and w.profile_id = e.profile_id and w.measured_on = e.measured_on
          order by w.changed_at desc, w.id desc limit 1
        ) as last_weighin on true
        where e.profile_id = me and e.measured_on = new_date and e.measured_on <= today and e.weight is not null
        order by coalesce(last_weighin.changed_at, e.updated_at) desc, last_weighin.id desc nulls last, e.challenge_id limit 1),
      (select case when count(distinct m.start_kg) = 1 then min(m.start_kg) end
        from gubbtrim.members m join gubbtrim.challenges c on c.id = m.challenge_id
        where m.profile_id = me and new_date <= today and
          ((c.require_start_weighin and m.start_confirmed_on is not null and c.started_on = new_date)
           or (not c.require_start_weighin and m.joined_on = new_date)))
    ));
  end if;
  challenge_id := (p_payload->>'challenge_id')::uuid;
  select m.* into member from gubbtrim.members m where m.challenge_id = gubbtrim_api.challenge_id and m.profile_id = me;
  if not found then
    raise exception 'Du behöver vara med i gruppen.';
  end if;
  select c.* into strict challenge from gubbtrim.challenges c where c.id = challenge_id;

  case p_action
  when 'group' then
    perform gubbtrim.make_snapshot(challenge_id);
    return gubbtrim.group_payload(challenge_id, me);
  when 'end_date' then
    perform pg_advisory_xact_lock(hashtextextended(challenge_id::text, 0));
    select c.* into strict challenge from gubbtrim.challenges c where c.id = challenge_id;
    new_date := (p_payload->>'ends_on')::date;
    if challenge.owner_id <> me or challenge.ends_on < today or new_date is null
      or not isfinite(new_date) or new_date < greatest(today, challenge.started_on) then
      raise exception 'Gruppens administratör kan välja ett framtida slutdatum eller dagens datum.';
    end if;
    update gubbtrim.challenges set ends_on = new_date where id = challenge_id;
  when 'start_weighin' then
    perform pg_advisory_xact_lock(hashtextextended(challenge_id::text, 0));
    select c.* into strict challenge from gubbtrim.challenges c where c.id = challenge_id;
    select m.* into strict member from gubbtrim.members m
    where m.challenge_id = gubbtrim_api.challenge_id and m.profile_id = me;
    if not challenge.require_start_weighin or member.start_confirmed_on is not null then
      raise exception 'Din startvikt är redan låst.';
    end if;
    if today < challenge.started_on or today > challenge.ends_on then
      raise exception 'Startinvägningen kan registreras från % till och med slutdagen.', to_char(challenge.started_on, 'DD/MM');
    end if;
    start_kg := (p_payload->>'start_kg')::numeric;
    target_kg := coalesce((p_payload->>'target_kg')::numeric, member.target_kg);
    if start_kg is null or start_kg not between 20 and 500 or target_kg is null
      or target_kg not between 20 and 500 or target_kg >= start_kg then
      raise exception 'Fyll i startvikt och en lägre målvikt.';
    end if;
    if target_kg <> member.target_kg and member.target_kg < start_kg then
      raise exception 'Din tidigare målvikt gäller.';
    end if;
    update gubbtrim.members m
      set previous_start_kg = m.start_kg, previous_target_kg = m.target_kg,
          start_kg = gubbtrim_api.start_kg, target_kg = gubbtrim_api.target_kg, start_confirmed_on = today
    where m.challenge_id = gubbtrim_api.challenge_id and m.profile_id = me;
  when 'entry' then
    new_date := (p_payload->>'date')::date;
    weight := (p_payload->>'weight')::numeric;
    fat := (p_payload->>'fat')::numeric;
    muscle := (p_payload->>'muscle')::numeric;
    if new_date is null or not isfinite(new_date) or new_date > today then
      raise exception 'Välj en dag under utmaningen fram till idag.';
    end if;
    if num_nonnulls(weight, fat, muscle) = 0 or weight not between 20 and 500
      or fat not between 0 and 100 or muscle not between 0 and 500 then
      raise exception 'Kontrollera dina mätvärden och fyll i minst ett värde.';
    end if;
    if p_payload ? 'challenge_ids' then
      if jsonb_typeof(p_payload->'challenge_ids') is distinct from 'array' or weight is null then
        raise exception 'Välj vilka utmaningar vikten ska sparas i.';
      end if;
      select array_agg(distinct id::uuid) into weight_groups
      from jsonb_array_elements_text(p_payload->'challenge_ids') as selected(id);
      if weight_groups is null or array_position(weight_groups, null) is not null then
        raise exception 'Välj minst en utmaning.';
      end if;
    else
      weight_groups := array[challenge_id];
    end if;
    -- Take the existing per-challenge locks in the same order for every multi-group save.
    for entry_group in
      select id from unnest(weight_groups) as chosen(id)
      union
      select challenge_id where fat is not null or muscle is not null
      order by 1
    loop
      perform pg_advisory_xact_lock(hashtextextended(entry_group::text, 0));
      select m.* into member from gubbtrim.members m where m.challenge_id = entry_group and m.profile_id = me;
      if not found then
        raise exception 'Du behöver vara med i alla valda utmaningar.';
      end if;
      select c.* into strict challenge from gubbtrim.challenges c where c.id = entry_group;
      if challenge.require_start_weighin and member.start_confirmed_on is null then
        raise exception 'Registrera din vikt från startdagen först.';
      end if;
      if challenge.ends_on < today or new_date < greatest(member.joined_on, challenge.started_on)
        or new_date > challenge.ends_on then
        raise exception 'Välj en dag under utmaningen fram till idag.';
      end if;
      select e.* into prior_entry from gubbtrim.entries e
      where e.challenge_id = entry_group and e.profile_id = me and e.measured_on = new_date;
      entry_weight := case when entry_group = any(weight_groups) then weight else prior_entry.weight end;
      entry_fat := case when entry_group = challenge_id then fat else prior_entry.fat end;
      entry_muscle := case when entry_group = challenge_id then muscle else prior_entry.muscle end;
      insert into gubbtrim.entries as previous (challenge_id, profile_id, measured_on, weight, fat, muscle)
      values (entry_group, me, new_date, entry_weight, entry_fat, entry_muscle)
      on conflict on constraint entries_pkey do update set
        weight = excluded.weight, fat = excluded.fat, muscle = excluded.muscle, updated_at = now()
      where (previous.weight, previous.fat, previous.muscle)
        is distinct from (excluded.weight, excluded.fat, excluded.muscle);
      if entry_weight is distinct from prior_entry.weight then
        insert into gubbtrim.weight_events(challenge_id, profile_id, measured_on, weight)
        values (entry_group, me, new_date, entry_weight);
      end if;
    end loop;
  when 'bump' then
    peer := (p_payload->>'profile_id')::uuid;
    if peer = me or not exists(select 1 from gubbtrim.members m
      where m.challenge_id = gubbtrim_api.challenge_id and m.profile_id = peer) then
      raise exception 'Välj en kompis i gruppen.';
    end if;
    insert into gubbtrim.bumps values (challenge_id, me, peer, today) on conflict do nothing;
  when 'chat' then
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id, 'profile_id', m.profile_id, 'name', p.name, 'color', gm.color, 'parent_id', m.parent_id,
      'text', m.body, 'photo', m.photo, 'created_at', m.created_at, 'edited_at', m.edited_at,
      'reactions', coalesce((select jsonb_agg(jsonb_build_object('id', rp.id, 'name', rp.name, 'kind', r.kind)
        order by rp.name, rp.id)
        from gubbtrim.reactions r join gubbtrim.profiles rp on rp.id = r.profile_id
        where r.message_id = m.id and (r.kind = 'fist' or p_payload->>'reaction_catalog' = '2')), '[]'::jsonb)
    ) order by m.created_at, m.id), '[]'::jsonb) into response
    from gubbtrim.messages m join gubbtrim.profiles p on p.id = m.profile_id
    join gubbtrim.members gm on gm.challenge_id = m.challenge_id and gm.profile_id = m.profile_id
    where m.challenge_id = gubbtrim_api.challenge_id;
    return response;
  when 'message' then
    parent_id := (p_payload->>'parent_id')::uuid;
    message_id := (p_payload->>'message_id')::uuid;
    photo := nullif(p_payload->>'photo', '');
    body := btrim(coalesce(p_payload->>'text', ''));
    if char_length(body) > 1500 or (body = '' and photo is null) then
      raise exception 'Skriv något eller lägg till en bild.';
    end if;
    if parent_id is not null and not exists(select 1 from gubbtrim.messages m
      where m.id = gubbtrim_api.parent_id and m.challenge_id = gubbtrim_api.challenge_id and m.parent_id is null) then
      raise exception 'Kommentaren behöver höra till ett inlägg i gruppen.';
    end if;
    if photo is not null and (
      split_part(photo, '/', 1) <> challenge_id::text or not public.gubbtrim_image_access(photo, true)
      or not exists(select 1 from storage.objects s where s.bucket_id = 'gubbtrim-chat' and s.name = photo)
    ) then
      raise exception 'Bilden kunde inte användas.';
    end if;
    insert into gubbtrim.messages(id, challenge_id, profile_id, parent_id, body, photo)
      values (coalesce(message_id, gen_random_uuid()), challenge_id, me, parent_id, body, photo)
      on conflict (id) do nothing;
  when 'edit_message' then
    message_id := (p_payload->>'message_id')::uuid;
    body := btrim(coalesce(p_payload->>'text', ''));
    select m.* into chat_message from gubbtrim.messages m
      where m.id = message_id and m.challenge_id = gubbtrim_api.challenge_id and m.profile_id = me
      for update;
    if not found then
      raise exception 'Du kan bara redigera dina egna meddelanden.';
    end if;
    if char_length(body) > 1500 or (body = '' and chat_message.photo is null) then
      raise exception 'Skriv ett meddelande på upp till 1 500 tecken.';
    end if;
    if body is distinct from chat_message.body then
      if chat_message.edited_at is distinct from (p_payload->>'edited_at')::timestamptz then
        raise exception 'Meddelandet har ändrats. Stäng rutan och öppna det igen.';
      end if;
      update gubbtrim.messages m set body = gubbtrim_api.body, edited_at = clock_timestamp()
        where m.id = chat_message.id;
    end if;
  when 'reaction' then
    message_id := (p_payload->>'message_id')::uuid;
    reaction_kind := coalesce(p_payload->>'kind', 'fist');
    if not exists(select 1 from gubbtrim.messages m where m.id = message_id and m.challenge_id = gubbtrim_api.challenge_id) then
      raise exception 'Inlägget finns inte i gruppen.';
    end if;
    if (p_payload->>'active')::boolean is true then
      insert into gubbtrim.reactions as saved (message_id, profile_id, kind) values (message_id, me, reaction_kind)
        on conflict on constraint reactions_pkey do update set kind = excluded.kind
        where saved.kind is distinct from excluded.kind;
    else
      delete from gubbtrim.reactions r where r.message_id = gubbtrim_api.message_id and r.profile_id = me
        and r.kind = reaction_kind;
    end if;
  else
    raise exception 'Okänd åtgärd.';
  end case;
  return jsonb_build_object('ok', true);
end
$$;

revoke all on function public.gubbtrim_api(text,jsonb) from public, anon;
grant execute on function public.gubbtrim_api(text,jsonb) to authenticated;

-- Keep privileged implementations outside the exposed API schema.
create schema gubbtrim_access;
revoke all on schema gubbtrim_access from public, anon, authenticated;
grant usage on schema gubbtrim_access to authenticated;
alter function public.gubbtrim_api(text,jsonb) set schema gubbtrim_access;
alter function public.gubbtrim_image_access(text,boolean) set schema gubbtrim_access;

create function public.gubbtrim_api(p_action text, p_payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  select gubbtrim_access.gubbtrim_api(p_action, p_payload)
$$;
create function public.gubbtrim_image_access(p_path text, p_write boolean) returns boolean
language sql stable security invoker set search_path = '' as $$
  select gubbtrim_access.gubbtrim_image_access(p_path, p_write)
$$;
revoke all on function public.gubbtrim_api(text,jsonb) from public, anon;
revoke all on function public.gubbtrim_image_access(text,boolean) from public, anon;
grant execute on function public.gubbtrim_api(text,jsonb) to authenticated;
grant execute on function public.gubbtrim_image_access(text,boolean) to authenticated;

-- An invitation link can display its start date before an account exists.
create function gubbtrim_access.invite_schedule(p_challenge_id uuid, p_invite_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('today', gubbtrim.today(), 'title', case when p_invite_code is not null then c.title end,
    'started_on', c.started_on, 'start_on', case when c.require_start_weighin then c.started_on end,
    'ends_on', c.ends_on)
  from gubbtrim.challenges c
  where (p_challenge_id is null or c.id = p_challenge_id)
    and (p_invite_code is null or c.invite_code = upper(regexp_replace(p_invite_code, '[[:space:]-]', '', 'g')))
    and (p_challenge_id is not null or p_invite_code is not null)
$$;
create function public.gubbtrim_invite_schedule(p_challenge_id uuid, p_invite_code text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select gubbtrim_access.invite_schedule(p_challenge_id, p_invite_code)
$$;
grant usage on schema gubbtrim_access to anon;
revoke all on function gubbtrim_access.invite_schedule(uuid,text) from public;
revoke all on function public.gubbtrim_invite_schedule(uuid,text) from public;
grant execute on function gubbtrim_access.invite_schedule(uuid,text) to anon, authenticated;
grant execute on function public.gubbtrim_invite_schedule(uuid,text) to anon, authenticated;

-- Optional workouts belong to a challenge and use their own records.
create table gubbtrim.workout_groups (
  challenge_id uuid primary key references gubbtrim.challenges(id) on delete cascade
);

create table gubbtrim.workout_days (
  challenge_id uuid not null references gubbtrim.workout_groups(challenge_id) on delete cascade,
  workout_on date not null,
  movements jsonb not null check (jsonb_array_length(movements) = 5),
  primary key (challenge_id, workout_on)
);

create table gubbtrim.workout_progress (
  challenge_id uuid not null references gubbtrim.workout_groups(challenge_id) on delete cascade,
  profile_id uuid not null,
  workout_on date not null,
  participates boolean not null,
  checked smallint not null default 0 check (checked between 0 and 31),
  completed_at timestamptz,
  primary key (challenge_id, profile_id, workout_on),
  foreign key (challenge_id, profile_id) references gubbtrim.members on delete cascade,
  check (participates or checked = 0),
  check ((completed_at is not null) = (checked = 31))
);

alter table gubbtrim.workout_groups enable row level security;
alter table gubbtrim.workout_days enable row level security;
alter table gubbtrim.workout_progress enable row level security;

create function gubbtrim.draw_workout(p_challenge_id uuid, p_workout_on date) returns void
language sql set search_path = '' as $$
  with catalog(category, exercise, title, amount, hint) as (
    values
      (1, 'leg_raises', 'Leg raises over object', '20 reps', null),
      (1, 'situps', 'Situps', '30 reps', null),
      (1, 'v_ups', 'V-ups', '20 reps', null),
      (2, 'air_squats', 'Air squats', '30 reps', null),
      (2, 'lunges', 'Utfall', '30 reps totalt', null),
      (2, 'complex', 'Complex', '20 complex', 'Ett complex är två utfall och en air squat.'),
      (3, 'pushups', 'Pushups', '30 reps', null),
      (3, 'dips', 'Dips', '20 reps', null),
      (3, 'pike_pushups', 'Pike pushups', '10 reps', null),
      (4, 'burpees', 'Burpees', '20 reps', null),
      (4, 'wall_sit', 'Jägarvila', '1 minut', null),
      (4, 'split_squats', 'Bulgarian split squat', '30 reps', '15 repetitioner per ben.')
  ), history as (
    select item->>'exercise' as exercise, count(*)::int as uses
    from gubbtrim.workout_days d
    cross join lateral jsonb_array_elements(d.movements) item
    where d.challenge_id = p_challenge_id and d.workout_on < p_workout_on
    group by item->>'exercise'
  ), candidates as materialized (
    select catalog.*, coalesce(history.uses, 0) as uses, extensions.gen_random_bytes(4) as draw
    from catalog left join history using (exercise)
  ), weighted as (
    select candidates.*, power(max(uses) over (partition by category) - uses + 1, 2) as weight
    from candidates
  ), selected as (
    select distinct on (category) category, exercise, title, amount, hint
    from weighted
    -- An exponential draw gives every exercise a chance and favors those used less often.
    order by category, -ln((1.0 + get_byte(draw, 0)::bigint * 16777216 +
      get_byte(draw, 1) * 65536 + get_byte(draw, 2) * 256 + get_byte(draw, 3)) / 4294967297.0) / weight
  ), movements as (
    select * from selected
    union all select 5, 'plank', 'Planka', '2 minuter', null
  )
  insert into gubbtrim.workout_days(challenge_id, workout_on, movements)
  select p_challenge_id, p_workout_on, jsonb_agg(
    jsonb_build_object('id', category, 'exercise', exercise, 'title', title, 'amount', amount, 'hint', hint)
    order by category)
  from movements
  on conflict (challenge_id, workout_on) do nothing;
$$;
revoke all on function gubbtrim.draw_workout(uuid,date) from public, anon, authenticated;

create function gubbtrim_access.workout(
  p_challenge_id uuid, p_action text, p_workout_on date, p_movement int, p_checked boolean
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := gubbtrim.current_profile();
  today date := gubbtrim.today();
  active_day boolean;
  progress gubbtrim.workout_progress%rowtype;
  current_status text := 'closed';
  stars int;
  mask int;
  standings jsonb;
begin
  if me is null or not exists (
    select 1 from gubbtrim.members m where m.challenge_id = p_challenge_id and m.profile_id = me
  ) then
    raise exception 'Du behöver vara med i gruppen.';
  end if;
  if p_action is null or p_action not in ('state', 'accept', 'decline', 'check') then
    raise exception 'Okänd åtgärd för dagens challenge.';
  end if;
  select today between c.started_on and c.ends_on and extract(isodow from today) in (1, 3, 5)
    into active_day
    from gubbtrim.challenges c
    join gubbtrim.workout_groups w on w.challenge_id = c.id
    where c.id = p_challenge_id;
  if not found then
    return jsonb_build_object('enabled', false, 'date', today);
  end if;
  if p_action <> 'state' and (not active_day or p_workout_on is distinct from today) then
    raise exception 'Dagens pass har ändrats. Öppna dagens challenge på nytt.';
  end if;
  if active_day then
    if p_action = 'accept' then
      perform pg_advisory_xact_lock(hashtextextended(p_challenge_id::text || '/' || today::text, 70));
      if not exists (
        select 1 from gubbtrim.workout_days d where d.challenge_id = p_challenge_id and d.workout_on = today
      ) then
        perform gubbtrim.draw_workout(p_challenge_id, today);
      end if;
      insert into gubbtrim.workout_progress(challenge_id, profile_id, workout_on, participates)
        values (p_challenge_id, me, today, true)
        on conflict (challenge_id, profile_id, workout_on) do update set participates = true;
    elsif p_action = 'decline' then
      insert into gubbtrim.workout_progress(challenge_id, profile_id, workout_on, participates)
        values (p_challenge_id, me, today, false)
        on conflict (challenge_id, profile_id, workout_on) do nothing;
    elsif p_action = 'check' then
      select * into progress from gubbtrim.workout_progress
        where challenge_id = p_challenge_id and profile_id = me and workout_on = today
        for update;
      if not found or not progress.participates then
        raise exception 'Tacka ja till dagens challenge först.';
      end if;
      if p_movement is null or p_movement not between 1 and 5 or p_checked is null then
        raise exception 'Välj ett av dagens fem moment.';
      end if;
      if progress.completed_at is null then
        mask := 1 << (p_movement - 1);
        mask := case when p_checked then progress.checked | mask else progress.checked & ~mask end;
        update gubbtrim.workout_progress
          set checked = mask, completed_at = case when mask = 31 then now() end
          where challenge_id = p_challenge_id and profile_id = me and workout_on = today;
      end if;
    end if;

    select * into progress from gubbtrim.workout_progress
      where challenge_id = p_challenge_id and profile_id = me and workout_on = today;
    current_status := case
      when not found then 'prompt'
      when progress.completed_at is not null then 'complete'
      when progress.participates then 'accepted'
      else 'declined'
    end;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', m.profile_id, 'name', p.name, 'color', m.color,
    'stars', x.stars, 'status', case when x.finished_today then 'complete' when x.joined_today then 'accepted' end)
    order by x.stars desc, m.color), '[]'::jsonb) into standings
    from gubbtrim.members m
    join gubbtrim.profiles p on p.id = m.profile_id
    cross join lateral (
      select count(*) filter (where w.completed_at is not null) as stars,
        bool_or(active_day and w.workout_on = today and w.participates) as joined_today,
        bool_or(active_day and w.workout_on = today and w.completed_at is not null) as finished_today
      from gubbtrim.workout_progress w where w.challenge_id = p_challenge_id and w.profile_id = m.profile_id
    ) x
    where m.challenge_id = p_challenge_id;

  select (item->>'stars')::int into stars from jsonb_array_elements(standings) as item where item->>'id' = me::text;
  return jsonb_build_object(
    'enabled', true, 'date', today, 'status', current_status, 'stars', stars, 'standings', standings,
    'checked', coalesce(progress.checked, 0),
    'movements', case when progress.participates then (
      select jsonb_agg(item order by (item->>'id')::int)
      from gubbtrim.workout_days d
      cross join lateral jsonb_array_elements(d.movements) item
      where d.challenge_id = p_challenge_id and d.workout_on = today
    ) end
  );
end
$$;

create function public.gubbtrim_workout(
  p_challenge_id uuid, p_action text, p_workout_on date, p_movement int, p_checked boolean
) returns jsonb
language sql security invoker set search_path = '' as $$
  select gubbtrim_access.workout(p_challenge_id, p_action, p_workout_on, p_movement, p_checked)
$$;
revoke all on function gubbtrim_access.workout(uuid,text,date,int,boolean) from public, anon;
revoke all on function public.gubbtrim_workout(uuid,text,date,int,boolean) from public, anon;
grant execute on function gubbtrim_access.workout(uuid,text,date,int,boolean) to authenticated;
grant execute on function public.gubbtrim_workout(uuid,text,date,int,boolean) to authenticated;

-- Private data follows the profile across devices. The browser encrypts each photo.
create table gubbtrim.body_measurements (
  profile_id uuid not null references gubbtrim.profiles(id) on delete cascade,
  measured_on date not null,
  chest numeric(4,1) check (chest between 10 and 300),
  waist numeric(4,1) check (waist between 10 and 300),
  hip numeric(4,1) check (hip between 10 and 300),
  primary key (profile_id, measured_on),
  check (num_nonnulls(chest, waist, hip) > 0)
);

create table gubbtrim.photo_keys (
  profile_id uuid primary key references gubbtrim.profiles(id) on delete cascade,
  salt bytea check (octet_length(salt) = 16),
  iv bytea check (octet_length(iv) = 12),
  wrapped_key bytea check (octet_length(wrapped_key) = 48),
  profile_secret_id uuid,
  constraint photo_key_access_check check (
    num_nonnulls(salt, iv, wrapped_key) = 3 or
    (num_nonnulls(salt, iv, wrapped_key) = 0 and profile_secret_id is not null)
  )
);

create table gubbtrim.private_photos (
  profile_id uuid not null references gubbtrim.photo_keys(profile_id) on delete cascade,
  id uuid not null,
  taken_on date not null,
  angle text not null check (angle in ('front', 'side', 'back', 'other')),
  iv bytea not null check (octet_length(iv) = 12),
  ciphertext bytea not null check (octet_length(ciphertext) between 17 and 1048592),
  created_at timestamptz not null default now(),
  primary key (profile_id, id)
);

alter table gubbtrim.body_measurements enable row level security;
alter table gubbtrim.photo_keys enable row level security;
alter table gubbtrim.private_photos enable row level security;

create function gubbtrim_access.personal(p_action text, p_payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := gubbtrim.current_profile();
  day date;
  chest_value numeric;
  waist_value numeric;
  hip_value numeric;
  photo_id uuid;
  saved_photo_key gubbtrim.photo_keys%rowtype;
  raw_photo_key text;
  has_legacy_photos boolean;
  result jsonb;
begin
  if auth.uid() is null or me is null then
    raise exception 'Logga in igen.';
  end if;
  case p_action
  when 'guide_seen' then
    update gubbtrim.profiles set guide_seen = true where id = me and not guide_seen;
  when 'read' then
    return jsonb_build_object(
      'measurements', coalesce((select jsonb_agg(
        jsonb_build_object('date', m.measured_on, 'chest', m.chest, 'waist', m.waist, 'hip', m.hip)
        order by m.measured_on)
        from gubbtrim.body_measurements m where m.profile_id = me), '[]'::jsonb),
      'photo_key', (select jsonb_build_object('salt', encode(k.salt, 'base64'), 'iv', encode(k.iv, 'base64'),
        'wrapped', encode(k.wrapped_key, 'base64')) from gubbtrim.photo_keys k
        where k.profile_id = me and k.profile_secret_id is null),
      'photo_access', case
        when exists(select 1 from gubbtrim.photo_keys k where k.profile_id = me and k.profile_secret_id is not null) then 'profile'
        when exists(select 1 from gubbtrim.private_photos f where f.profile_id = me) then 'legacy'
        else 'none' end,
      'photos', coalesce((select jsonb_agg(
        jsonb_build_object('id', f.id, 'date', f.taken_on, 'angle', f.angle)
        order by f.taken_on desc, f.created_at desc, f.id)
        from gubbtrim.private_photos f where f.profile_id = me), '[]'::jsonb));
  when 'measure' then
    day := (p_payload->>'date')::date;
    chest_value := (p_payload->>'chest')::numeric;
    waist_value := (p_payload->>'waist')::numeric;
    hip_value := (p_payload->>'hip')::numeric;
    if day is null or day > gubbtrim.today() or not isfinite(day) or
      num_nonnulls(chest_value, waist_value, hip_value) = 0 or
      chest_value not between 10 and 300 or waist_value not between 10 and 300 or hip_value not between 10 and 300 then
      raise exception 'Ange minst ett mått och ett datum fram till idag.';
    end if;
    insert into gubbtrim.body_measurements as current_measurement (profile_id, measured_on, chest, waist, hip)
    values (me, day, chest_value, waist_value, hip_value)
    on conflict (profile_id, measured_on) do update set
      chest = coalesce(excluded.chest, current_measurement.chest),
      waist = coalesce(excluded.waist, current_measurement.waist),
      hip = coalesce(excluded.hip, current_measurement.hip);
  when 'set_photo_key' then
    perform pg_advisory_xact_lock(hashtextextended(me::text, 94));
    if length(p_payload->>'salt') is distinct from 24
      or length(p_payload->>'iv') is distinct from 16
      or length(p_payload->>'wrapped') is distinct from 64 then
      raise exception 'Bildlåset kunde inte sparas.';
    end if;
    insert into gubbtrim.photo_keys (profile_id, salt, iv, wrapped_key)
      values (me, decode(p_payload->>'salt', 'base64'), decode(p_payload->>'iv', 'base64'),
        decode(p_payload->>'wrapped', 'base64'))
      on conflict (profile_id) do nothing;
    if not found then
      raise exception 'Det finns redan ett bildlösenord för din profil. Öppna Mina bilder igen för att låsa upp.';
    end if;
  when 'photo_profile_key', 'migrate_photo_key' then
    perform pg_advisory_xact_lock(hashtextextended(me::text, 94));
    select * into saved_photo_key from gubbtrim.photo_keys k where k.profile_id = me;
    if saved_photo_key.profile_secret_id is null then
      select exists(select 1 from gubbtrim.private_photos f where f.profile_id = me) into has_legacy_photos;
      if has_legacy_photos then
        if p_action <> 'migrate_photo_key' then
          return jsonb_build_object('mode', 'legacy');
        end if;
        raw_photo_key := p_payload->>'key';
        if not coalesce(raw_photo_key ~ '^[A-Za-z0-9+/]{43}=$', false) then
          raise exception 'Bilderna kunde inte kopplas till profilen.';
        end if;
      else
        raw_photo_key := encode(extensions.gen_random_bytes(32), 'base64');
      end if;
      insert into gubbtrim.photo_keys (profile_id, profile_secret_id)
        values (me, vault.create_secret(raw_photo_key))
        on conflict (profile_id) do update set profile_secret_id = excluded.profile_secret_id;
    else
      select v.decrypted_secret into raw_photo_key from vault.decrypted_secrets v
        where v.id = saved_photo_key.profile_secret_id;
    end if;
    if raw_photo_key is null then raise exception 'Bildvalvet kunde inte öppnas.'; end if;
    return jsonb_build_object('mode', 'profile', 'key', raw_photo_key);
  when 'save_photo' then
    perform pg_advisory_xact_lock(hashtextextended(me::text, 94));
    select * into saved_photo_key from gubbtrim.photo_keys k where k.profile_id = me;
    if (saved_photo_key.profile_secret_id is not null) is distinct from coalesce(p_payload->>'profile_key' = 'true', false) then
      raise exception 'Uppdatera Gubbtrim och öppna Mina bilder igen för att spara bilden.';
    end if;
    day := (p_payload->>'date')::date;
    photo_id := (p_payload->>'id')::uuid;
    if day is null or day > gubbtrim.today() or not isfinite(day) or photo_id is null or
      length(p_payload->>'iv') is distinct from 16 or
      not coalesce(length(p_payload->>'ciphertext') between 24 and 1398124, false) or
      saved_photo_key.profile_id is null then
      raise exception 'Bilden kunde inte sparas. Kontrollera datumet och försök igen.';
    end if;
    insert into gubbtrim.private_photos (profile_id, id, taken_on, angle, iv, ciphertext)
      values (me, photo_id, day, p_payload->>'angle', decode(p_payload->>'iv', 'base64'),
        decode(p_payload->>'ciphertext', 'base64'))
      on conflict (profile_id, id) do nothing;
  when 'get_photo' then
    select jsonb_build_object('iv', encode(f.iv, 'base64'), 'ciphertext', encode(f.ciphertext, 'base64'))
      into result from gubbtrim.private_photos f
      where f.profile_id = me and f.id = (p_payload->>'id')::uuid;
    if not found then
      raise exception 'Bilden finns inte på din sida.';
    end if;
    return result;
  when 'delete_photo' then
    perform pg_advisory_xact_lock(hashtextextended(me::text, 94));
    delete from gubbtrim.private_photos f where f.profile_id = me and f.id = (p_payload->>'id')::uuid;
  else
    raise exception 'Okänd åtgärd.';
  end case;
  return jsonb_build_object('ok', true);
end
$$;

create function public.gubbtrim_personal(p_action text, p_payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  select gubbtrim_access.personal(p_action, p_payload)
$$;
revoke all on function gubbtrim_access.personal(text,jsonb) from public, anon;
revoke all on function public.gubbtrim_personal(text,jsonb) from public, anon;
grant execute on function gubbtrim_access.personal(text,jsonb) to authenticated;
grant execute on function public.gubbtrim_personal(text,jsonb) to authenticated;

create table gubbtrim.training_sessions (
  challenge_id uuid not null,
  id uuid not null default gen_random_uuid(),
  profile_id uuid not null,
  trained_on date not null check (isfinite(trained_on)),
  kind text not null check (kind in ('crossfit', 'gym', 'walking', 'running', 'cycling', 'rowing', 'ski', 'mikkos', 'challenge')),
  distance_km numeric(5,1) check (distance_km between 0.1 and 1000),
  minutes smallint check (minutes between 1 and 1440),
  distance_m integer check (distance_m between 1 and 1000000),
  duration_seconds integer check (duration_seconds between 1 and 86400),
  calories integer check (calories between 1 and 100000),
  workout_on date,
  created_at timestamptz not null default now(),
  primary key (challenge_id, id),
  unique (challenge_id, profile_id, workout_on),
  foreign key (challenge_id, profile_id) references gubbtrim.members on delete cascade,
  foreign key (challenge_id, profile_id, workout_on) references gubbtrim.workout_progress on delete cascade,
  check ((kind = 'challenge') = (workout_on is not null)),
  check (workout_on is null or workout_on = trained_on),
  constraint training_sessions_metrics_check check (
    (distance_km is null or kind in ('walking', 'running', 'cycling'))
    and (minutes is null or kind in ('crossfit', 'gym', 'walking', 'running', 'cycling'))
    and (distance_m is null or kind in ('rowing', 'ski'))
    and (duration_seconds is null or kind in ('rowing', 'ski', 'mikkos'))
    and ((kind = 'mikkos') = (calories is not null))
    and (kind <> 'mikkos' or duration_seconds is not null)
  )
);

create index training_sessions_by_date
  on gubbtrim.training_sessions(challenge_id, trained_on desc, created_at desc, id);

create table gubbtrim.training_reactions (
  challenge_id uuid not null,
  session_id uuid not null,
  profile_id uuid not null,
  primary key (challenge_id, session_id, profile_id),
  foreign key (challenge_id, session_id) references gubbtrim.training_sessions on delete cascade,
  foreign key (challenge_id, profile_id) references gubbtrim.members on delete cascade
);

alter table gubbtrim.training_sessions enable row level security;
alter table gubbtrim.training_reactions enable row level security;

create function gubbtrim.record_workout_in_training() returns trigger
language plpgsql set search_path = '' as $$
begin
  insert into gubbtrim.training_sessions(challenge_id, profile_id, trained_on, kind, workout_on, created_at)
  values (new.challenge_id, new.profile_id, new.workout_on, 'challenge', new.workout_on, new.completed_at)
  on conflict (challenge_id, profile_id, workout_on) do nothing;
  return new;
end
$$;
revoke all on function gubbtrim.record_workout_in_training() from public, anon, authenticated;

create trigger gubbtrim_workout_training
after insert or update of completed_at on gubbtrim.workout_progress
for each row when (new.completed_at is not null)
execute function gubbtrim.record_workout_in_training();

insert into gubbtrim.training_sessions(challenge_id, profile_id, trained_on, kind, workout_on, created_at)
select challenge_id, profile_id, workout_on, 'challenge', workout_on, completed_at
from gubbtrim.workout_progress where completed_at is not null
on conflict (challenge_id, profile_id, workout_on) do nothing;

create function gubbtrim_access.training(p_action text, p_payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := gubbtrim.current_profile();
  group_id uuid := (p_payload->>'challenge_id')::uuid;
  target_id uuid := (p_payload->>'id')::uuid;
  joined date;
  today date := gubbtrim.today();
  end_day date;
  training_day date;
  activity text;
  distance_value numeric;
  minutes_value numeric;
  meters_value numeric;
  seconds_value numeric;
  calories_value numeric;
  supports_machines boolean := coalesce(p_payload->>'catalog' = '2', false);
  active boolean;
begin
  if auth.uid() is null or me is null then
    raise exception 'Logga in igen.';
  end if;
  select m.joined_on into joined from gubbtrim.members m where m.challenge_id = group_id and m.profile_id = me;
  if not found then
    raise exception 'Du behöver vara med i gruppen.';
  end if;

  case p_action
  when 'read' then
    return jsonb_build_object(
      'joined_on', joined,
      'feed', coalesce((
        select jsonb_agg(jsonb_build_object('id', s.id, 'profile_id', s.profile_id, 'date', s.trained_on,
          'kind', s.kind, 'km', s.distance_km, 'minutes', s.minutes,
          'meters', s.distance_m, 'seconds', s.duration_seconds, 'calories', s.calories, 'name', p.name, 'color', m.color,
          'bumps', r.number, 'bumped', coalesce(r.mine, false),
          'bump_names', r.names) order by s.trained_on desc, s.created_at desc, s.id)
        from (select * from gubbtrim.training_sessions where challenge_id = group_id
          -- Earlier PWA releases only understand the original activities.
          and (supports_machines or kind not in ('rowing', 'ski', 'mikkos'))
          order by trained_on desc, created_at desc, id limit 20) s
        join gubbtrim.members m on m.challenge_id = s.challenge_id and m.profile_id = s.profile_id
        join gubbtrim.profiles p on p.id = s.profile_id
        cross join lateral (
          select count(*) as number, bool_or(b.profile_id = me) as mine,
            coalesce(jsonb_agg(reactor.name order by reactor.name, reactor.id)
              filter (where s.profile_id = me), '[]'::jsonb) as names
          from gubbtrim.training_reactions b join gubbtrim.profiles reactor on reactor.id = b.profile_id
          where b.challenge_id = s.challenge_id and b.session_id = s.id
        ) r
      ), '[]'::jsonb),
      'own', coalesce((
        select jsonb_agg(jsonb_build_object('date', s.trained_on, 'kind', s.kind,
          'km', s.distance_km, 'minutes', s.minutes, 'meters', s.distance_m, 'seconds', s.duration_seconds,
          'calories', s.calories) order by s.trained_on, s.created_at, s.id)
        from gubbtrim.training_sessions s where s.challenge_id = group_id and s.profile_id = me
          and (supports_machines or s.kind not in ('rowing', 'ski', 'mikkos'))
      ), '[]'::jsonb));
  when 'save' then
    activity := p_payload->>'kind';
    training_day := (p_payload->>'date')::date;
    distance_value := (p_payload->>'km')::numeric;
    minutes_value := (p_payload->>'minutes')::numeric;
    meters_value := (p_payload->>'meters')::numeric;
    seconds_value := (p_payload->>'seconds')::numeric;
    calories_value := (p_payload->>'calories')::numeric;
    if target_id is null or activity is null or activity not in ('crossfit', 'gym', 'walking', 'running', 'cycling', 'rowing', 'ski', 'mikkos')
      or distance_value not between 0.1 and 1000 or distance_value <> round(distance_value, 1)
      or minutes_value not between 1 and 1440 or minutes_value <> trunc(minutes_value)
      or meters_value not between 1 and 1000000 or meters_value <> trunc(meters_value)
      or seconds_value not between 1 and 86400 or seconds_value <> trunc(seconds_value)
      or calories_value not between 1 and 100000 or calories_value <> trunc(calories_value)
      or (distance_value is not null and activity not in ('walking', 'running', 'cycling'))
      or (minutes_value is not null and activity in ('rowing', 'ski', 'mikkos'))
      or (meters_value is not null and activity not in ('rowing', 'ski'))
      or (seconds_value is not null and activity not in ('rowing', 'ski', 'mikkos'))
      or ((activity = 'mikkos') <> (calories_value is not null))
      or (activity = 'mikkos' and seconds_value is null) then
      raise exception 'Kontrollera aktivitet, distans, tid och kalorier.';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(group_id::text, 0));
    if exists(select 1 from gubbtrim.training_sessions s where s.challenge_id = group_id and s.id = target_id
      and s.profile_id = me
      and (s.kind, s.trained_on, s.distance_km, s.minutes, s.distance_m, s.duration_seconds, s.calories)
      is not distinct from (activity, training_day, distance_value, minutes_value, meters_value, seconds_value, calories_value)) then
      return jsonb_build_object('ok', true);
    end if;
    select c.ends_on into strict end_day from gubbtrim.challenges c where c.id = group_id;
    if today > end_day or training_day is null or training_day not between joined and today then
      raise exception 'Välj ett datum från den dag du gick med till och med idag, medan utmaningen pågår.';
    end if;
    insert into gubbtrim.training_sessions(challenge_id, id, profile_id, trained_on, kind, distance_km, minutes,
      distance_m, duration_seconds, calories)
    values (group_id, target_id, me, training_day, activity, distance_value, minutes_value,
      meters_value, seconds_value, calories_value);
  when 'react' then
    active := (p_payload->>'active')::boolean;
    if active is null or not exists(select 1 from gubbtrim.training_sessions s
      where s.challenge_id = group_id and s.id = target_id and s.profile_id <> me) then
      raise exception 'Välj ett träningspass från en kompis i gruppen.';
    end if;
    if active then
      insert into gubbtrim.training_reactions values (group_id, target_id, me) on conflict do nothing;
    else
      delete from gubbtrim.training_reactions r where r.challenge_id = group_id
        and r.session_id = target_id and r.profile_id = me;
    end if;
  else
    raise exception 'Okänd åtgärd för träning.';
  end case;
  return jsonb_build_object('ok', true);
end
$$;

create function public.gubbtrim_training(p_action text, p_payload jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  select gubbtrim_access.training(p_action, p_payload)
$$;
revoke all on function gubbtrim_access.training(text,jsonb) from public, anon;
revoke all on function public.gubbtrim_training(text,jsonb) from public, anon;
grant execute on function gubbtrim_access.training(text,jsonb) to authenticated;
grant execute on function public.gubbtrim_training(text,jsonb) to authenticated;

alter table gubbtrim.profiles enable row level security;
alter table gubbtrim.devices enable row level security;
alter table gubbtrim.challenges enable row level security;
alter table gubbtrim.members enable row level security;
alter table gubbtrim.entries enable row level security;
alter table gubbtrim.weight_events enable row level security;
alter table gubbtrim.snapshots enable row level security;
alter table gubbtrim.messages enable row level security;
alter table gubbtrim.reactions enable row level security;
alter table gubbtrim.bumps enable row level security;
commit;
