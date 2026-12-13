-- Optional chat notifications. Run after setup.sql.
begin;

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create table gubbtrim.chat_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null,
  profile_id uuid not null,
  auth_id uuid not null references gubbtrim.devices(auth_id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth_key text not null,
  enabled_at timestamptz not null default now(),
  foreign key (challenge_id, profile_id) references gubbtrim.members on delete cascade,
  unique (challenge_id, auth_id),
  unique (challenge_id, endpoint)
);
create index chat_push_subscriptions_by_device on gubbtrim.chat_push_subscriptions(auth_id);

create table gubbtrim.chat_push_queue (
  id bigint generated always as identity primary key,
  message_id uuid not null references gubbtrim.messages(id) on delete cascade,
  subscription_id uuid not null references gubbtrim.chat_push_subscriptions(id) on delete cascade,
  next_attempt_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '10 minutes',
  attempts integer not null default 0,
  unique (message_id, subscription_id)
);
create index chat_push_queue_due on gubbtrim.chat_push_queue(next_attempt_at);
create index chat_push_queue_by_subscription on gubbtrim.chat_push_queue(subscription_id);

create table gubbtrim.chat_push_dispatch (
  ticket_hash bytea primary key,
  test_subscription_id uuid references gubbtrim.chat_push_subscriptions(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '2 minutes'
);

alter table gubbtrim.chat_push_subscriptions enable row level security;
alter table gubbtrim.chat_push_queue enable row level security;
alter table gubbtrim.chat_push_dispatch enable row level security;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'gubbtrim_chat_push_token') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'gubbtrim_chat_push_token');
  end if;
end
$$;

create function gubbtrim_access.chat_push(p_action text, p_payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  device uuid := auth.uid();
  profile uuid := gubbtrim.current_profile();
  group_id uuid := (p_payload->>'challenge_id')::uuid;
  dest text := p_payload->>'endpoint';
  key_data text := p_payload->'keys'->>'p256dh';
  auth_data text := p_payload->'keys'->>'auth';
  public_key text;
begin
  if device is null or profile is null then raise exception 'Logga in igen.'; end if;
  if p_action = 'disable_device' then
    perform pg_advisory_xact_lock(hashtextextended(device::text, 93));
    delete from gubbtrim.chat_push_subscriptions s where s.auth_id = device;
    return jsonb_build_object('enabled', false);
  end if;
  if not exists (select 1 from gubbtrim.members m where m.challenge_id = group_id and m.profile_id = profile) then
    raise exception 'Du behöver vara med i gruppen.';
  end if;
  select (v.decrypted_secret::jsonb)->>'publicKey' into public_key
    from vault.decrypted_secrets v where v.name = 'gubbtrim_chat_push_vapid';
  case p_action
  when 'status' then
    return jsonb_build_object('public_key', public_key, 'enabled', exists (
      select 1 from gubbtrim.chat_push_subscriptions s
      where s.auth_id = device and s.challenge_id = group_id and s.endpoint = dest
    ));
  when 'enable' then
    if public_key is null then raise exception 'Chattnotiser är inte färdiga på servern ännu.'; end if;
    if not coalesce(char_length(dest) <= 2000 and dest ~
      '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)?push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|([a-z0-9-]+\.)?notify\.windows\.com)/[^[:space:]#]+$'
      and key_data ~ '^B[A-Za-z0-9_-]{86}$' and auth_data ~ '^[A-Za-z0-9_-]{22}$', false) then
      raise exception 'Den här enheten kunde inte registreras för chattnotiser.';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(device::text, 93));
    delete from gubbtrim.chat_push_subscriptions s
      where (s.auth_id = device and s.challenge_id = group_id
             and (s.endpoint, s.p256dh, s.auth_key) is distinct from (dest, key_data, auth_data))
        or (s.auth_id <> device and s.endpoint = dest and s.p256dh = key_data and s.auth_key = auth_data);
    insert into gubbtrim.chat_push_subscriptions (challenge_id, profile_id, auth_id, endpoint, p256dh, auth_key)
      values (group_id, profile, device, dest, key_data, auth_data)
      on conflict (challenge_id, auth_id) do nothing;
    return jsonb_build_object('enabled', true);
  when 'disable' then
    perform pg_advisory_xact_lock(hashtextextended(device::text, 93));
    delete from gubbtrim.chat_push_subscriptions s where s.auth_id = device and s.challenge_id = group_id;
    return jsonb_build_object('enabled', false);
  else raise exception 'Okänd notisinställning.';
  end case;
end
$$;

create function public.gubbtrim_chat_push(p_action text, p_payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  select gubbtrim_access.chat_push(p_action, p_payload)
$$;
revoke all on function gubbtrim_access.chat_push(text,jsonb), public.gubbtrim_chat_push(text,jsonb) from public, anon;
grant execute on function gubbtrim_access.chat_push(text,jsonb), public.gubbtrim_chat_push(text,jsonb) to authenticated;

create function gubbtrim_access.chat_push_worker(p_action text, p_token text, p_payload jsonb) returns jsonb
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
        returning q.id, q.message_id, q.subscription_id, q.attempts
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id::text, 'attempt', c.attempts, 'message_id', c.message_id,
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

create function public.gubbtrim_chat_push_worker(p_action text, p_token text, p_payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  select gubbtrim_access.chat_push_worker(p_action, p_token, p_payload)
$$;
revoke all on function gubbtrim_access.chat_push_worker(text,text,jsonb), public.gubbtrim_chat_push_worker(text,text,jsonb)
  from public, anon, authenticated;
grant usage on schema gubbtrim_access to service_role;
grant execute on function gubbtrim_access.chat_push_worker(text,text,jsonb), public.gubbtrim_chat_push_worker(text,text,jsonb)
  to service_role;

create function gubbtrim.send_chat_push_request(p_test_subscription uuid default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  worker_url text;
  ticket text;
begin
  select v.decrypted_secret into worker_url from vault.decrypted_secrets v where v.name = 'gubbtrim_chat_push_url';
  if worker_url is null then return null; end if;
  delete from gubbtrim.chat_push_dispatch d where d.expires_at <= now();
  ticket := encode(extensions.gen_random_bytes(32), 'hex');
  insert into gubbtrim.chat_push_dispatch(ticket_hash, test_subscription_id)
    values (extensions.digest(ticket, 'sha256'), p_test_subscription);
  return net.http_post(
    url := worker_url, body := '{}'::jsonb, timeout_milliseconds := 20000,
    headers := jsonb_build_object('Content-Type', 'application/json', 'X-Gubbtrim-Push-Ticket', ticket)
  );
end
$$;
revoke all on function gubbtrim.send_chat_push_request(uuid) from public, anon, authenticated;

create function gubbtrim.kick_chat_push() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from gubbtrim.chat_push_queue where next_attempt_at <= now())
     and exists (select 1 from vault.secrets where name = 'gubbtrim_chat_push_vapid') then return; end if;
  perform gubbtrim.send_chat_push_request();
exception when others then
  raise warning 'Gubbtrim: notisjobbet kunde inte startas (SQLSTATE %)', sqlstate;
end
$$;
revoke all on function gubbtrim.kick_chat_push() from public, anon, authenticated;

create function gubbtrim.queue_chat_push() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into gubbtrim.chat_push_queue(message_id, subscription_id)
    select new.id, s.id from gubbtrim.chat_push_subscriptions s
    where s.challenge_id = new.challenge_id and s.profile_id <> new.profile_id
    on conflict do nothing;
  if found then perform gubbtrim.kick_chat_push(); end if;
  return new;
exception when others then
  -- A notification failure must never prevent the chat message from being saved.
  raise warning 'Gubbtrim: ett chattmeddelande kunde inte köas för notis (SQLSTATE %)', sqlstate;
  return new;
end
$$;
revoke all on function gubbtrim.queue_chat_push() from public, anon, authenticated;

create trigger gubbtrim_chat_push after insert on gubbtrim.messages
for each row execute function gubbtrim.queue_chat_push();

select cron.schedule('gubbtrim-chat-push', '* * * * *', 'select gubbtrim.kick_chat_push()');

commit;
