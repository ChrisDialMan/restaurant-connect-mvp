-- ============================================================================
-- Restaurant Connect MVP – Initial PostgreSQL & Supabase Migration
--
-- VIGTIGT OM ANSVAR:
-- Platformen er udelukkende en matchmaking-tjeneste mellem restauranter og
-- medarbejdere. Platformen er IKKE arbejdsgiver, IKKE vikarbureau og
-- modtager, opbevarer, overfører eller verificerer ALDRIG penge.
-- Der gemmes INGEN CPR-numre, kortdata, bankkonti eller lønsedler.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILER (primærnøgle = auth.users.id UUID – aldrig e-mail eller telefon)
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text check (role in ('medarbejder', 'restaurant')),
  display_name text not null default '' check (char_length(display_name) <= 80),
  email_verified_at timestamptz,
  -- Kun restauranter: 8-cifret dansk CVR (formatvalidering; manuel godkendelse i drift)
  cvr text check (cvr is null or (cvr ~ '^[0-9]{8}$' and cvr <> '00000000')),
  restaurant_name text check (restaurant_name is null or char_length(restaurant_name) <= 100),
  restaurant_status text not null default 'ikke_relevant'
    check (restaurant_status in ('ikke_relevant', 'afventer', 'godkendt', 'afvist')),
  city text not null default '' check (char_length(city) <= 60),
  bio text not null default '' check (char_length(bio) <= 500),
  skills text[] not null default '{}',
  -- Valgfrit, uverificeret kontaktnummer (bruges ikke til login og ingen SMS i MVP)
  contact_phone text check (contact_phone is null or contact_phone ~ '^\+45[0-9]{8}$'),
  -- Premium feature-flag (entitlement-flag til fremtidige funktioner; INGEN betaling i MVP)
  -- Bemærk: Optjent "Premium"-badge beregnes ud fra vagter/rating, ikke dette flag.
  premium_entitlement boolean not null default false,
  terms_version text,
  terms_accepted_at timestamptz,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_role_cvr check (
    (role is null and cvr is null and restaurant_status = 'ikke_relevant' and onboarding_completed_at is null)
    or (role = 'medarbejder' and cvr is null and restaurant_status = 'ikke_relevant')
    or (role = 'restaurant' and cvr is not null and restaurant_status <> 'ikke_relevant')
  ),
  constraint profiles_completed check (
    onboarding_completed_at is null
    or (
      role is not null
      and char_length(btrim(display_name)) >= 2
      and terms_accepted_at is not null
      and terms_version is not null
      and email_verified_at is not null
    )
  )
);

create index profiles_cvr_idx on public.profiles (cvr) where cvr is not null;
create index profiles_role_idx on public.profiles (role);

-- Fase 2-forberedelse: MitID-verifikation kobles på eksisterende bruger-UUID (ingen CPR)
create table public.identity_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null check (provider in ('idura', 'criipto')),
  issuer text not null,
  subject_hash text not null,
  loa text not null,
  verified_at timestamptz not null default now(),
  unique (provider, subject_hash)
);

-- ----------------------------------------------------------------------------
-- 2. VAGTER (OPSLAG FRA RESTAURANTER)
-- ----------------------------------------------------------------------------
create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 100),
  role_category text not null check (role_category in (
    'tjener', 'kok', 'bartender', 'opvasker', 'koekkenassistent', 'runner', 'andet'
  )),
  area text not null check (char_length(btrim(area)) between 2 and 80),
  address_hint text not null default '' check (char_length(address_hint) <= 120),
  shift_date date not null,
  start_time time not null,
  end_time time not null,
  -- Vejledende sats i øre (kun oplysning mellem parterne – platformen udbetaler aldrig løn)
  informational_hourly_rate_ore integer check (
    informational_hourly_rate_ore is null or informational_hourly_rate_ore between 10000 and 200000
  ),
  is_urgent boolean not null default false,
  description text not null default '' check (char_length(description) <= 1500),
  dress_code text not null default '' check (char_length(dress_code) <= 120),
  status text not null default 'aaben' check (status in ('aaben', 'matchet', 'gennemfoert', 'aflyst')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index shifts_status_date_idx on public.shifts (status, shift_date);
create index shifts_area_idx on public.shifts (area);
create index shifts_role_idx on public.shifts (role_category);
create index shifts_restaurant_idx on public.shifts (restaurant_id);

-- ----------------------------------------------------------------------------
-- 3. ANSØGNINGER
-- ----------------------------------------------------------------------------
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid not null references public.shifts (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  message text not null default '' check (char_length(message) <= 600),
  status text not null default 'afventer' check (status in ('afventer', 'accepteret', 'afvist', 'trukket_tilbage')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shift_id, worker_id)
);

create index applications_shift_idx on public.applications (shift_id);
create index applications_worker_idx on public.applications (worker_id);

-- ----------------------------------------------------------------------------
-- 4. MATCHES (AFTALE MELLEM RESTAURANT OG MEDARBEJDER)
-- ----------------------------------------------------------------------------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid not null unique references public.shifts (id) on delete cascade,
  application_id uuid unique references public.applications (id) on delete set null,
  restaurant_id uuid not null references public.profiles (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'aktiv' check (status in ('aktiv', 'gennemfoert', 'aflyst', 'udeblivelse')),
  agreement_acknowledged_by_restaurant boolean not null default true,
  agreement_acknowledged_by_worker boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index matches_restaurant_idx on public.matches (restaurant_id);
create index matches_worker_idx on public.matches (worker_id);

-- ----------------------------------------------------------------------------
-- 5. CHAT-BESKEDER PR. MATCH (Supabase Realtime)
-- ----------------------------------------------------------------------------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index messages_match_created_idx on public.messages (match_id, created_at);

-- ----------------------------------------------------------------------------
-- 6. ANMOD OM BETALING (KUN OPLYSNING & PARTERNES EGNE MARKERINGER)
--    Platformen rører ALDRIG pengene. Medarbejderens MobilePay-nummer gemmes
--    kun pr. anmodning med udtrykkeligt samtykke og er kun synligt for den
--    matchede restaurant via RLS.
-- ----------------------------------------------------------------------------
create table public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null unique references public.matches (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  restaurant_id uuid not null references public.profiles (id) on delete cascade,
  -- Kun oplysning om det beløb, parterne selv har aftalt. Angivet i øre (fx 120000 = 1.200 kr.).
  informational_agreed_amount_ore integer not null check (
    informational_agreed_amount_ore between 100 and 100000000
  ),
  currency text not null default 'DKK' check (currency = 'DKK'),
  purpose text not null default 'freelancer_faktura' check (
    purpose in ('freelancer_faktura', 'aftalt_udlaeg')
  ),
  note text not null default '' check (char_length(note) <= 300),
  -- Medarbejderens 8-cifrede danske MobilePay/Vipps-nummer – KUN synligt for matchet restaurant
  recipient_phone text not null check (recipient_phone ~ '^[0-9]{8}$'),
  recipient_consent_at timestamptz not null,
  recipient_consent_version text not null,
  status text not null default 'anmodet' check (
    status in ('anmodet', 'markeret_betalt', 'bekraeftet_modtaget', 'uenighed')
  ),
  previous_open_status text check (
    previous_open_status is null or previous_open_status in ('anmodet', 'markeret_betalt', 'bekraeftet_modtaget')
  ),
  dispute_reason text check (
    dispute_reason is null or dispute_reason in ('forkert_beloeb', 'ikke_modtaget', 'forkert_modtager', 'andet')
  ),
  dispute_resolved_by text[] not null default '{}',
  restaurant_marked_paid_at timestamptz,
  worker_confirmed_received_at timestamptz,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index payment_requests_match_idx on public.payment_requests (match_id);

-- Audit trail for ALLE statusændringer på betalingsanmodninger (append-only)
create table public.payment_request_audit (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.payment_requests (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  actor_role text not null check (actor_role in ('medarbejder', 'restaurant')),
  event text not null,
  from_status text,
  to_status text not null,
  reason text,
  created_at timestamptz not null default now()
);

create index payment_request_audit_req_idx on public.payment_request_audit (request_id, created_at);

-- ----------------------------------------------------------------------------
-- 7. BEDØMMELSER (GENSIDIGE EFTER GENNEMFØRT VAGT)
-- ----------------------------------------------------------------------------
create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  rater_id uuid not null references public.profiles (id) on delete cascade,
  ratee_id uuid not null references public.profiles (id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (match_id, rater_id),
  constraint ratings_no_self check (rater_id <> ratee_id)
);

create index ratings_ratee_idx on public.ratings (ratee_id);

-- ----------------------------------------------------------------------------
-- 8. TRIGGERS: SYNC AUTH.USERS -> PROFILES + UPDATED_AT + AUDIT TRAIL
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger shifts_updated_at before update on public.shifts
  for each row execute function public.set_updated_at();
create trigger applications_updated_at before update on public.applications
  for each row execute function public.set_updated_at();
create trigger matches_updated_at before update on public.matches
  for each row execute function public.set_updated_at();
create trigger payment_requests_updated_at before update on public.payment_requests
  for each row execute function public.set_updated_at();

-- Automatisk oprettelse/synkronisering af profil når en bruger oprettes eller bekræfter e-mail
create or replace function public.handle_auth_user_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email_verified_at)
  values (new.id, new.email_confirmed_at)
  on conflict (id) do update
    set email_verified_at = excluded.email_verified_at;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.handle_auth_user_sync();

-- Beskyt server-styrede felter på profiles mod manipulation fra klienten
create or replace function public.guard_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if current_user = 'authenticated' then
    if new.email_verified_at is distinct from old.email_verified_at then
      raise exception 'email_verified_at kan kun opdateres af serveren';
    end if;
    if new.premium_entitlement is distinct from old.premium_entitlement then
      raise exception 'premium_entitlement kan kun opdateres af serveren';
    end if;
    if new.restaurant_status is distinct from old.restaurant_status then
      -- Tillad kun overgang til afventer ved første valg af restaurant-rolle
      if not (old.role is null and new.role = 'restaurant' and new.restaurant_status = 'afventer') then
        raise exception 'restaurant_status kan kun ændres af administrator';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_columns before update on public.profiles
  for each row execute function public.guard_profile_columns();

-- Automatisk audit trail ved oprettelse og statusændring af betalingsanmodninger
create or replace function public.log_payment_request_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid;
  v_actor_role text;
  v_event text;
begin
  v_actor_id := coalesce(auth.uid(), new.worker_id);
  select role into v_actor_role from public.profiles where id = v_actor_id;
  v_actor_role := coalesce(v_actor_role, 'medarbejder');

  if tg_op = 'INSERT' then
    insert into public.payment_request_audit (
      request_id, actor_id, actor_role, event, from_status, to_status
    ) values (
      new.id, v_actor_id, v_actor_role, 'created', null, new.status
    );
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    v_event := case
      when new.status = 'markeret_betalt' then 'mark_paid'
      when new.status = 'bekraeftet_modtaget' then 'confirm_received'
      when new.status = 'uenighed' then 'dispute'
      else 'resolve_dispute'
    end;
    insert into public.payment_request_audit (
      request_id, actor_id, actor_role, event, from_status, to_status, reason
    ) values (
      new.id, v_actor_id, v_actor_role, v_event, old.status, new.status, new.dispute_reason
    );
  end if;
  return new;
end;
$$;

create trigger payment_requests_audit_trigger
  after insert or update on public.payment_requests
  for each row execute function public.log_payment_request_audit();

-- RPC til atomar accept af ansøgning -> opret match og opdater vagtstatus
create or replace function public.accept_application(p_application_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_app record;
  v_shift record;
  v_match_id uuid;
begin
  select * into v_app from public.applications where id = p_application_id;
  if not found then
    raise exception 'Ansøgning findes ikke';
  end if;

  select * into v_shift from public.shifts where id = v_app.shift_id;
  if not found or v_shift.restaurant_id <> auth.uid() then
    raise exception 'Kun restauranten bag vagten kan acceptere ansøgninger';
  end if;

  if v_shift.status <> 'aaben' then
    raise exception 'Vagten er ikke længere åben';
  end if;

  update public.applications
    set status = 'accepteret'
    where id = p_application_id;

  update public.applications
    set status = 'afvist'
    where shift_id = v_shift.id and id <> p_application_id and status = 'afventer';

  update public.shifts
    set status = 'matchet'
    where id = v_shift.id;

  insert into public.matches (shift_id, application_id, restaurant_id, worker_id, status)
  values (v_shift.id, p_application_id, v_shift.restaurant_id, v_app.worker_id, 'aktiv')
  returning id into v_match_id;

  return v_match_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 9. VISNING TIL REWARD-STATISTIK PR. MEDARBEJDER
-- ----------------------------------------------------------------------------
create or replace view public.worker_reward_stats as
select
  p.id as worker_id,
  count(distinct m.id) filter (where m.status = 'gennemfoert')::int as completed_shifts,
  count(distinct m.id) filter (where m.status = 'udeblivelse')::int as no_shows,
  count(distinct m.id) filter (
    where m.status = 'udeblivelse' and m.updated_at >= now() - interval '90 days'
  )::int as no_shows_last_90d,
  count(distinct m.restaurant_id) filter (where m.status = 'gennemfoert')::int as distinct_restaurants,
  coalesce(round(avg(r.stars)::numeric, 2), 0)::double precision as average_rating,
  count(distinct r.id)::int as rating_count,
  count(distinct r.rater_id)::int as distinct_raters
from public.profiles p
left join public.matches m on m.worker_id = p.id
left join public.ratings r on r.ratee_id = p.id
where p.role = 'medarbejder'
group by p.id;

-- ----------------------------------------------------------------------------
-- 10. STRAM ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.identity_verifications enable row level security;
alter table public.shifts enable row level security;
alter table public.applications enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.payment_requests enable row level security;
alter table public.payment_request_audit enable row level security;
alter table public.ratings enable row level security;

-- PROFILES: Alle indloggede brugere kan læse basisprofiler; man kan kun redigere egen profil
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- IDENTITY VERIFICATIONS: Kun egen bruger kan se egne verifikationer
create policy "identity_verifications_select_own"
  on public.identity_verifications for select
  to authenticated
  using (auth.uid() = user_id);

-- SHIFTS: Alle kan læse åbne vagter; restauranter kan oprette/redigere egne vagter
create policy "shifts_select_open_or_participant"
  on public.shifts for select
  to authenticated
  using (
    status = 'aaben'
    or restaurant_id = auth.uid()
    or exists (
      select 1 from public.matches m
      where m.shift_id = shifts.id and (m.worker_id = auth.uid() or m.restaurant_id = auth.uid())
    )
    or exists (
      select 1 from public.applications a
      where a.shift_id = shifts.id and a.worker_id = auth.uid()
    )
  );

create policy "shifts_insert_restaurant"
  on public.shifts for insert
  to authenticated
  with check (
    restaurant_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'restaurant' and p.onboarding_completed_at is not null
    )
  );

create policy "shifts_update_own_restaurant"
  on public.shifts for update
  to authenticated
  using (restaurant_id = auth.uid())
  with check (restaurant_id = auth.uid());

-- APPLICATIONS: Medarbejder ser egne; restaurant ser ansøgninger til egne vagter
create policy "applications_select_involved"
  on public.applications for select
  to authenticated
  using (
    worker_id = auth.uid()
    or exists (
      select 1 from public.shifts s where s.id = applications.shift_id and s.restaurant_id = auth.uid()
    )
  );

create policy "applications_insert_worker"
  on public.applications for insert
  to authenticated
  with check (
    worker_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'medarbejder' and p.onboarding_completed_at is not null
    )
    and exists (
      select 1 from public.shifts s where s.id = applications.shift_id and s.status = 'aaben'
    )
  );

create policy "applications_update_involved"
  on public.applications for update
  to authenticated
  using (
    worker_id = auth.uid()
    or exists (
      select 1 from public.shifts s where s.id = applications.shift_id and s.restaurant_id = auth.uid()
    )
  );

-- MATCHES: Kun de to parter i matchet kan se og opdatere det
create policy "matches_select_participants"
  on public.matches for select
  to authenticated
  using (worker_id = auth.uid() or restaurant_id = auth.uid());

create policy "matches_update_participants"
  on public.matches for update
  to authenticated
  using (worker_id = auth.uid() or restaurant_id = auth.uid())
  with check (worker_id = auth.uid() or restaurant_id = auth.uid());

-- MESSAGES: Kun de to parter i matchet kan læse og skrive i chatten
create policy "messages_select_participants"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.matches m
      where m.id = messages.match_id and (m.worker_id = auth.uid() or m.restaurant_id = auth.uid())
    )
  );

create policy "messages_insert_participants"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.matches m
      where m.id = messages.match_id and (m.worker_id = auth.uid() or m.restaurant_id = auth.uid())
    )
  );

-- PAYMENT REQUESTS: Kun medarbejder og matchet restaurant kan se (inkl. recipient_phone)
create policy "payment_requests_select_participants"
  on public.payment_requests for select
  to authenticated
  using (worker_id = auth.uid() or restaurant_id = auth.uid());

create policy "payment_requests_insert_worker"
  on public.payment_requests for insert
  to authenticated
  with check (
    worker_id = auth.uid()
    and exists (
      select 1 from public.matches m
      where m.id = payment_requests.match_id
        and m.worker_id = auth.uid()
        and m.restaurant_id = payment_requests.restaurant_id
        and m.status = 'gennemfoert'
    )
  );

create policy "payment_requests_update_participants"
  on public.payment_requests for update
  to authenticated
  using (worker_id = auth.uid() or restaurant_id = auth.uid())
  with check (worker_id = auth.uid() or restaurant_id = auth.uid());

-- AUDIT TRAIL: Kun parterne kan læse; ingen klient må slette eller ændre rækker
create policy "payment_request_audit_select_participants"
  on public.payment_request_audit for select
  to authenticated
  using (
    exists (
      select 1 from public.payment_requests pr
      where pr.id = payment_request_audit.request_id
        and (pr.worker_id = auth.uid() or pr.restaurant_id = auth.uid())
    )
  );

-- RATINGS: Alle indloggede brugere kan se bedømmelser; kun match-parter efter gennemført vagt kan oprette
create policy "ratings_select_authenticated"
  on public.ratings for select
  to authenticated
  using (true);

create policy "ratings_insert_match_participant"
  on public.ratings for insert
  to authenticated
  with check (
    rater_id = auth.uid()
    and exists (
      select 1 from public.matches m
      where m.id = ratings.match_id
        and m.status = 'gennemfoert'
        and (
          (m.worker_id = auth.uid() and m.restaurant_id = ratings.ratee_id)
          or (m.restaurant_id = auth.uid() and m.worker_id = ratings.ratee_id)
        )
    )
  );

-- Aktivér Supabase Realtime på chat-beskeder og betalingsanmodninger
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.payment_requests;
