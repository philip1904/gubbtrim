-- Run after setup.sql and chat_push.sql. The bonus belongs to Gubbtrim 2027.
create table gubbtrim.pushup_bonus (
  challenge_id uuid primary key references gubbtrim.challenges(id) on delete cascade,
  starts_on date not null,
  daily_targets smallint[] not null,
  announcement_queued_at timestamptz,
  check (cardinality(daily_targets) = 31 and array_position(daily_targets, null) is null and 0 < all(daily_targets))
);

create table gubbtrim.pushup_bonus_members (
  challenge_id uuid not null references gubbtrim.pushup_bonus(challenge_id) on delete cascade,
  profile_id uuid not null,
  joined_at timestamptz not null default now(),
  primary key (challenge_id, profile_id),
  foreign key (challenge_id, profile_id) references gubbtrim.members on delete cascade
);

create table gubbtrim.pushup_bonus_entries (
  challenge_id uuid not null,
  profile_id uuid not null,
  performed_on date not null,
  reps smallint not null check (reps between 0 and 1000),
  primary key (challenge_id, profile_id, performed_on),
  foreign key (challenge_id, profile_id) references gubbtrim.pushup_bonus_members on delete cascade
);

alter table gubbtrim.pushup_bonus enable row level security;
alter table gubbtrim.pushup_bonus_members enable row level security;
alter table gubbtrim.pushup_bonus_entries enable row level security;

insert into gubbtrim.pushup_bonus (challenge_id, starts_on, daily_targets)
select c.id, date '2027-01-01',
  array[10,12,14,16,18,20,10,20,22,24,26,28,30,15,30,32,34,36,38,40,20,40,43,46,49,52,55,25,60,65,70]::smallint[]
from gubbtrim.challenges c where c.title = 'Gubbtrim 2027' and c.started_on = date '2026-12-14';

create function gubbtrim_access.pushup_bonus(p_action text, p_payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := gubbtrim.current_profile();
  group_id uuid := (p_payload->>'challenge_id')::uuid;
  today date := gubbtrim.today();
  bonus gubbtrim.pushup_bonus%rowtype;
  joined boolean;
  entry_day date;
  rep_count integer;
begin
  if auth.uid() is null or me is null then raise exception 'Logga in igen.'; end if;
  if not exists (select 1 from gubbtrim.members m where m.challenge_id = group_id and m.profile_id = me) then
    raise exception 'Du behöver vara med i gruppen.';
  end if;
  select b.* into bonus from gubbtrim.pushup_bonus b where b.challenge_id = group_id;
  if not found or today < bonus.starts_on then return 'null'::jsonb; end if;
  select exists (select 1 from gubbtrim.pushup_bonus_members m where m.challenge_id = group_id and m.profile_id = me) into joined;

  case p_action
  when 'read' then
    null;
  when 'join' then
    if not joined and today <> bonus.starts_on then raise exception 'Anmälan stängde efter startdagen.'; end if;
    insert into gubbtrim.pushup_bonus_members (challenge_id, profile_id) values (group_id, me)
      on conflict do nothing;
    joined := true;
  when 'log' then
    if not joined then raise exception 'Gå med i januaribonusen först.'; end if;
    entry_day := (p_payload->>'date')::date;
    if entry_day is null or entry_day not between bonus.starts_on and least(today, bonus.starts_on + 30)
      or today > bonus.starts_on + 30 then
      raise exception 'Välj ett datum under januari till och med idag.';
    end if;
    if not coalesce(p_payload->>'reps' ~ '^[0-9]{1,3}$', false) then
      raise exception 'Ange antal armhävningar som ett heltal.';
    end if;
    rep_count := (p_payload->>'reps')::integer;
    if rep_count > bonus.daily_targets[entry_day - bonus.starts_on + 1] then
      raise exception 'Ange antal upp till dagens mål.';
    end if;
    insert into gubbtrim.pushup_bonus_entries (challenge_id, profile_id, performed_on, reps)
      values (group_id, me, entry_day, rep_count)
      on conflict (challenge_id, profile_id, performed_on) do update set reps = excluded.reps;
  else raise exception 'Okänd bonusåtgärd.';
  end case;

  return jsonb_build_object('today', today, 'starts_on', bonus.starts_on, 'targets', bonus.daily_targets,
    'joined', joined, 'entries', coalesce((
      select jsonb_object_agg(e.performed_on, e.reps) from gubbtrim.pushup_bonus_entries e
      where e.challenge_id = group_id and e.profile_id = me
    ), '{}'::jsonb));
end
$$;

create function public.gubbtrim_pushup_bonus(p_action text, p_payload jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  select gubbtrim_access.pushup_bonus(p_action, p_payload)
$$;
revoke all on function gubbtrim_access.pushup_bonus(text,jsonb), public.gubbtrim_pushup_bonus(text,jsonb) from public, anon;
grant execute on function gubbtrim_access.pushup_bonus(text,jsonb), public.gubbtrim_pushup_bonus(text,jsonb) to authenticated;

alter table gubbtrim.chat_push_queue
  alter column message_id drop not null,
  add column bonus_key text check (bonus_key = 'january_pushups'),
  add constraint chat_push_queue_event_check check (num_nonnulls(message_id, bonus_key) = 1);

create function gubbtrim.queue_pushup_bonus_invitation(p_now timestamptz default now()) returns void
language sql set search_path = '' as $$
  with due as (
    update gubbtrim.pushup_bonus b set announcement_queued_at = p_now
    where b.starts_on = (p_now at time zone 'Europe/Stockholm')::date and b.announcement_queued_at is null
      and p_now >= ((b.starts_on + time '10:00') at time zone 'Europe/Stockholm')
    returning b.challenge_id, b.starts_on
  )
  insert into gubbtrim.chat_push_queue (subscription_id, bonus_key, expires_at)
  select s.id, 'january_pushups', ((due.starts_on + 1)::timestamp at time zone 'Europe/Stockholm')
  from due join gubbtrim.chat_push_subscriptions s on s.challenge_id = due.challenge_id;
$$;
revoke all on function gubbtrim.queue_pushup_bonus_invitation(timestamptz) from public, anon, authenticated;

create or replace function gubbtrim.kick_chat_push() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform gubbtrim.queue_pushup_bonus_invitation();
  if not exists (select 1 from gubbtrim.chat_push_queue where next_attempt_at <= now())
     and exists (select 1 from vault.secrets where name = 'gubbtrim_chat_push_vapid') then return; end if;
  perform gubbtrim.send_chat_push_request();
exception when others then
  raise warning 'Gubbtrim: notisjobbet kunde inte startas (SQLSTATE %)', sqlstate;
end
$$;

create or replace function gubbtrim_access.chat_push_worker(p_action text, p_token text, p_payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  valid_token text;
  vapid jsonb;
  work jsonb;
  result record;
  test_subscription uuid;
begin
  select v.decrypted_secret into valid_token from vault.decrypted_secrets v where v.name = 'gubbtrim_chat_push_token';
  if p_action = 'authorize' then
    delete from gubbtrim.chat_push_dispatch d
      where d.ticket_hash = extensions.digest(p_token, 'sha256') and d.expires_at > now()
      returning d.test_subscription_id into test_subscription;
    if not found or valid_token is null then raise exception 'Obehörigt anrop.' using errcode = '42501'; end if;
    return jsonb_build_object('token', valid_token, 'test_subscription', test_subscription);
  end if;
  if length(p_token) is distinct from 64 or valid_token is null or
     extensions.digest(valid_token, 'sha256') is distinct from extensions.digest(p_token, 'sha256') then
    raise exception 'Obehörigt anrop.' using errcode = '42501';
  end if;
  case p_action
  when 'keys' then
    perform pg_advisory_xact_lock(hashtextextended('gubbtrim_chat_push_vapid', 93));
    select v.decrypted_secret::jsonb into vapid from vault.decrypted_secrets v where v.name = 'gubbtrim_chat_push_vapid';
    if vapid is null and p_payload ? 'keys' then
      vapid := p_payload->'keys';
      if not coalesce(vapid->>'publicKey' ~ '^B[A-Za-z0-9_-]{86}$' and
        vapid->>'privateKey' ~ '^[A-Za-z0-9_-]{43}$', false) then
        raise exception 'Ogiltiga notisnycklar.';
      end if;
      perform vault.create_secret(vapid::text, 'gubbtrim_chat_push_vapid');
    end if;
    return jsonb_build_object('keys', vapid);
  when 'claim' then
    delete from gubbtrim.chat_push_queue q
      where q.expires_at <= now() or (q.attempts >= 5 and q.next_attempt_at <= now());
    with batch as (
      select q.id from gubbtrim.chat_push_queue q
      where q.next_attempt_at <= now()
      order by q.next_attempt_at, q.id
      limit 30 for update skip locked
    ), claimed as (
      update gubbtrim.chat_push_queue q
        set attempts = q.attempts + 1, next_attempt_at = now() + interval '1 minute'
        from batch where q.id = batch.id
        returning q.id, q.message_id, q.subscription_id, q.attempts, q.bonus_key
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id::text, 'attempt', c.attempts, 'message_id', c.message_id, 'bonus_key', c.bonus_key,
      'challenge_id', s.challenge_id, 'endpoint', s.endpoint,
      'keys', jsonb_build_object('p256dh', s.p256dh, 'auth', s.auth_key)
    )), '[]'::jsonb) into work
    from claimed c join gubbtrim.chat_push_subscriptions s on s.id = c.subscription_id;
    return jsonb_build_object('jobs', work);
  when 'test' then
    select jsonb_build_object('id', s.id, 'attempt', 0, 'message_id', null,
      'challenge_id', s.challenge_id, 'endpoint', s.endpoint,
      'keys', jsonb_build_object('p256dh', s.p256dh, 'auth', s.auth_key))
      into work from gubbtrim.chat_push_subscriptions s where s.id = (p_payload->>'subscription_id')::uuid;
    return jsonb_build_object('job', work);
  when 'finish' then
    for result in select * from jsonb_to_recordset(p_payload->'results') as r(id bigint, attempt int, status text)
    loop
      if result.status = 'gone' then
        delete from gubbtrim.chat_push_subscriptions s using gubbtrim.chat_push_queue q
          where q.id = result.id and q.attempts = result.attempt and s.id = q.subscription_id;
      elsif result.status in ('sent', 'invalid') then
        delete from gubbtrim.chat_push_queue q where q.id = result.id and q.attempts = result.attempt;
      end if;
    end loop;
    return jsonb_build_object('ok', true);
  else raise exception 'Okänt notisjobb.';
  end case;
end
$$;
