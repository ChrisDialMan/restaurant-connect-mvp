-- ============================================================================
-- Demo-data til lokal kørsel (supabase db reset)
-- Demo-logins (adgangskode for alle: Demo123456!):
--   Restaurant 1: bistro@demo.dk   (Bistro Nord, København N, CVR 12345678)
--   Restaurant 2: havn@demo.dk     (Havnecaféen, Aarhus C, CVR 87654321)
--   Medarbejder 1: sofie@demo.dk   (Sofie Møller, Tjener/Bartender)
--   Medarbejder 2: karim@demo.dk   (Karim Haddad, Kok)
-- ============================================================================

do $$
declare
  v_rest1 uuid := '11111111-1111-4111-8111-111111111111';
  v_rest2 uuid := '22222222-2222-4222-8222-222222222222';
  v_work1 uuid := '33333333-3333-4333-8333-333333333333';
  v_work2 uuid := '44444444-4444-4444-8444-444444444444';
  v_pw text := crypt('Demo123456!', gen_salt('bf'));
  v_shift_open1 uuid := 'aaaa1111-1111-4111-8111-111111111111';
  v_shift_open2 uuid := 'aaaa2222-2222-4222-8222-222222222222';
  v_shift_open3 uuid := 'aaaa3333-3333-4333-8333-333333333333';
  v_shift_done uuid  := 'aaaa4444-4444-4444-8444-444444444444';
  v_app_done uuid    := 'bbbb4444-4444-4444-8444-444444444444';
  v_match_done uuid  := 'cccc4444-4444-4444-8444-444444444444';
begin
  -- Opret demo-brugere i auth.users (triggeren opretter automatisk rækker i public.profiles)
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) values
    (v_rest1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bistro@demo.dk', v_pw, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
    (v_rest2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'havn@demo.dk',   v_pw, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
    (v_work1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sofie@demo.dk',  v_pw, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
    (v_work2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'karim@demo.dk',  v_pw, now(), '{"provider":"email","providers":["email"]}', '{}', now(), now())
  on conflict (id) do nothing;

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  ) values
    (gen_random_uuid(), v_rest1, jsonb_build_object('sub', v_rest1::text, 'email', 'bistro@demo.dk'), 'email', 'bistro@demo.dk', now(), now(), now()),
    (gen_random_uuid(), v_rest2, jsonb_build_object('sub', v_rest2::text, 'email', 'havn@demo.dk'),   'email', 'havn@demo.dk',   now(), now(), now()),
    (gen_random_uuid(), v_work1, jsonb_build_object('sub', v_work1::text, 'email', 'sofie@demo.dk'),  'email', 'sofie@demo.dk',  now(), now(), now()),
    (gen_random_uuid(), v_work2, jsonb_build_object('sub', v_work2::text, 'email', 'karim@demo.dk'),  'email', 'karim@demo.dk',  now(), now(), now())
  on conflict do nothing;

  -- Udfyld profiler
  update public.profiles set
    role = 'restaurant',
    display_name = 'Mads Lind',
    restaurant_name = 'Bistro Nord',
    cvr = '12345678',
    restaurant_status = 'godkendt',
    city = 'København N',
    bio = 'Fransk-nordisk nabolagsbistro med travle aftenvagter torsdag–lørdag.',
    terms_version = '2026-12-mvp',
    terms_accepted_at = now(),
    onboarding_completed_at = now()
  where id = v_rest1;

  update public.profiles set
    role = 'restaurant',
    display_name = 'Line Skov',
    restaurant_name = 'Havnecaféen',
    cvr = '87654321',
    restaurant_status = 'godkendt',
    city = 'Aarhus C',
    bio = 'Brunch- og aftensted på havnen med plads til 90 gæster.',
    terms_version = '2026-12-mvp',
    terms_accepted_at = now(),
    onboarding_completed_at = now()
  where id = v_rest2;

  update public.profiles set
    role = 'medarbejder',
    display_name = 'Sofie Møller',
    city = 'København N',
    bio = 'Studerende med 3 års erfaring som tjener og bartender i København.',
    skills = array['A la carte', 'Vinservering', 'Cocktails'],
    terms_version = '2026-12-mvp',
    terms_accepted_at = now(),
    onboarding_completed_at = now()
  where id = v_work1;

  update public.profiles set
    role = 'medarbejder',
    display_name = 'Karim Haddad',
    city = 'Aarhus C',
    bio = 'Uddannet kok med fokus på nordisk køkken og selskaber.',
    skills = array['Varmt køkken', 'Selskaber', 'Hygiejnebevis'],
    premium_entitlement = true,
    terms_version = '2026-12-mvp',
    terms_accepted_at = now(),
    onboarding_completed_at = now()
  where id = v_work2;

  -- Åbne demo-vagter i jobfeedet
  insert into public.shifts (
    id, restaurant_id, title, role_category, area, address_hint,
    shift_date, start_time, end_time, informational_hourly_rate_ore,
    is_urgent, description, dress_code, status
  ) values
    (
      v_shift_open1, v_rest1,
      'Aftentjener til travl fredagsservice', 'tjener', 'København N', 'Nørrebrogade',
      current_date + 2, '17:00', '23:00', 18500, true,
      'Vi søger en smilende og selvkørende tjener til aftenservice. Intro kl. 16.45. Aftale og afregning sker direkte med Bistro Nord.',
      'Sort skjorte og mørke sko', 'aaben'
    ),
    (
      v_shift_open2, v_rest1,
      'Bartender til lørdagsaften', 'bartender', 'København N', 'Nørrebrogade',
      current_date + 3, '18:00', '01:00', 19500, false,
      'Klassiske cocktails, vin og fadøl i højt tempo. Erfaring med POS er et plus.',
      'Sort t-shirt eller skjorte', 'aaben'
    ),
    (
      v_shift_open3, v_rest2,
      'Kok til søndagsbrunch og forberedelse', 'kok', 'Aarhus C', 'Hack Kampmanns Plads',
      current_date + 4, '08:00', '15:00', 22000, false,
      'Hjælp til varmt køkken og anretning af brunch. Godt arbejdsmiljø og frokost inkluderet.',
      'Kokkejakke og sikkerhedssko', 'aaben'
    ),
    (
      v_shift_done, v_rest1,
      'Torsdagsvagt – tjener i hovedsalen', 'tjener', 'København N', 'Nørrebrogade',
      current_date - 2, '17:00', '22:00', 18000, false,
      'Gennemført demo-vagt så du med det samme kan teste chat, Anmod om betaling og rating.',
      'Sort skjorte', 'gennemfoert'
    )
  on conflict (id) do nothing;

  -- Demo-ansøgning og gennemført match mellem Bistro Nord og Sofie
  insert into public.applications (id, shift_id, worker_id, message, status)
  values (v_app_done, v_shift_done, v_work1, 'Hej! Jeg har god erfaring med aftenservice og bor 5 min. væk.', 'accepteret')
  on conflict (id) do nothing;

  insert into public.matches (
    id, shift_id, application_id, restaurant_id, worker_id, status,
    agreement_acknowledged_by_restaurant, agreement_acknowledged_by_worker, completed_at
  ) values (
    v_match_done, v_shift_done, v_app_done, v_rest1, v_work1, 'gennemfoert',
    true, true, now() - interval '1 day'
  ) on conflict (id) do nothing;

  -- Demo-chatbeskeder
  insert into public.messages (match_id, sender_id, body) values
    (v_match_done, v_rest1, 'Hej Sofie! Dejligt at du kan tage torsdagsvagten. Kig forbi kl. 16.45 til en hurtig gennemgang.'),
    (v_match_done, v_work1, 'Hej Mads! Det lyder godt, jeg er der kl. 16.45.'),
    (v_match_done, v_rest1, 'Tusind tak for en super indsats i aftes! Send bare en betalingsanmodning, så overfører jeg direkte.');

  -- Demo-bedømmelse fra restaurant til Sofie
  insert into public.ratings (match_id, rater_id, ratee_id, stars, comment)
  values (v_match_done, v_rest1, v_work1, 5, 'Mødte til tiden, stærkt overblik og super god med gæsterne.')
  on conflict (match_id, rater_id) do nothing;
end $$;
