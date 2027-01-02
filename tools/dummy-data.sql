-- DUMMY DATA for testing (dev project only). Every dummy id starts with 'dddddddd-'.
-- Dummy logins: <name>@dummy.playself.test with the password Dummy#12345
-- Remove it all with tools/dummy-cleanup.sql before going live.
do $$
declare
  B constant uuid := 'd7fcf7bc-0fe5-4fae-86b4-049b3cbbaec9';
  u uuid[] := array[
    'dddddddd-0000-4000-8000-000000000001','dddddddd-0000-4000-8000-000000000002','dddddddd-0000-4000-8000-000000000003','dddddddd-0000-4000-8000-000000000004',
    'dddddddd-0000-4000-8000-000000000005','dddddddd-0000-4000-8000-000000000006','dddddddd-0000-4000-8000-000000000007','dddddddd-0000-4000-8000-000000000008']::uuid[];
  fn text[] := array['Bruno','Carla','Diogo','Eva','Filipe','Gabriela','Hugo','Ines'];
  ln text[] := array['Costa','Mendes','Ferreira','Santos','Rocha','Lopes','Martins','Carvalho'];
  em text[] := array['bruno','carla','diogo','eva','filipe','gabriela','hugo','ines'];
  lv numeric[] := array[4.6,3.8,4.2,5.0,3.2,4.0,4.4,3.5];
  cl text[] := array['Padel Alvalade','Lisbon Padel Club','Cascais Padel Center','Padel Alvalade','Oeiras Padel Arena','Lisbon Padel Club','Cascais Padel Center','Oeiras Padel Arena'];
  ci text[] := array['Lisbon','Lisbon','Cascais','Lisbon','Oeiras','Lisbon','Cascais','Oeiras'];
  hd text[] := array['right','left','right','right','left','right','right','right'];
  sd text[] := array['left','right','no_preference','right','left','no_preference','left','right'];
  ag int[] := array[34,29,41,27,36,31,45,25];
  ge text[] := array['male','female','male','female','male','female','male','female'];
  i int; m uuid; c uuid; d date := current_date;
  M1 uuid := 'dddddddd-1000-4000-8000-000000000001'; M2 uuid := 'dddddddd-1000-4000-8000-000000000002'; M3 uuid := 'dddddddd-1000-4000-8000-000000000003';
  M4 uuid := 'dddddddd-1000-4000-8000-000000000004'; M5 uuid := 'dddddddd-1000-4000-8000-000000000005';
  P1 uuid := 'dddddddd-1000-4000-8000-000000000011'; P2 uuid := 'dddddddd-1000-4000-8000-000000000012'; P3 uuid := 'dddddddd-1000-4000-8000-000000000013';
  P4 uuid := 'dddddddd-1000-4000-8000-000000000014'; P5 uuid := 'dddddddd-1000-4000-8000-000000000015';
  C1 uuid := 'dddddddd-2000-4000-8000-000000000001'; C2 uuid := 'dddddddd-2000-4000-8000-000000000002'; RUI uuid := 'dddddddd-0000-4000-8000-0000000000a1';
begin
  insert into clubs(name) values ('Padel Alvalade'),('Lisbon Padel Club'),('Cascais Padel Center'),('Oeiras Padel Arena') on conflict do nothing;

  for i in 1..8 loop
    insert into auth.users(id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
    values (u[i], '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', em[i] || '@dummy.playself.test', extensions.crypt('Dummy#12345', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('first_name', fn[i], 'last_name', ln[i], 'plays_at', cl[i], 'country', 'Portugal', 'city', ci[i], 'age', ag[i]::text, 'phone', '+351 91000000' || i, 'gender', ge[i]),
      now() - interval '40 days', now(), '', '', '', '');
    insert into auth.identities(id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u[i], jsonb_build_object('sub', u[i]::text, 'email', em[i] || '@dummy.playself.test', 'email_verified', true), 'email', u[i]::text, now(), now(), now());
    update profiles set level = lv[i], hand = hd[i], side = sd[i], nationality = 'Portuguese', club = cl[i], age = ag[i], reliability = 0.4, bio = case i when 1 then 'Left-side lover. Smash first, questions later.' when 4 then 'Plays every Saturday morning.' else '' end where id = u[i];
  end loop;
  update profiles set plays_at = 'Padel Alvalade', club = 'Padel Alvalade', bio = coalesce(nullif(bio,''), 'Testing PLAYSELF.'), reliability = 0.5, nationality = 'Portuguese' where id = B;

  insert into coach_profiles(user_id, specialties, languages, price_per_hour, verified) values (u[7], 'Beginners, smash and bandeja', 'Portuguese, English', 35, true);

  -- friends (stored both ways when accepted)
  foreach c in array array[u[1],u[2],u[3],u[4]] loop
    insert into friendships(user_id, friend_id, status) values (B, c, 'accepted'), (c, B, 'accepted');
  end loop;
  insert into friendships(user_id, friend_id, status) values (u[5], B, 'pending'), (B, u[6], 'pending'), (u[1], u[2], 'accepted'), (u[2], u[1], 'accepted');
  insert into partners(user_id, partner_id) values (B, u[4]);

  -- guest placeholder for the league
  insert into profiles(id, first_name, last_name, plays_at, country, city, bio, nationality, hand, side, club, event_types, guest_of)
    values (RUI, 'Rui', '', '', '', '', '', '', '', '', '', '{}', B);

  -- upcoming games
  insert into matches(id, created_by, type, starts_at, ends_at, location, is_open, status, event_type, event_name, gender, court, city) values
   (M1, B, 'friendly', date_trunc('day', now()) + interval '1 day 19 hours', date_trunc('day', now()) + interval '1 day 20 hours 30 minutes', 'Padel Alvalade', true, 'scheduled', 'casual', 'Friday night social', 'mixed', 'Court 3', 'Lisbon'),
   (M2, u[3], 'friendly', date_trunc('day', now()) + interval '3 days 18 hours 30 minutes', date_trunc('day', now()) + interval '3 days 20 hours', 'Cascais Padel Center', true, 'scheduled', 'casual', '', 'mixed', 'Court 1', 'Cascais'),
   (M3, u[1], 'competitive', date_trunc('day', now()) + interval '5 days 20 hours', date_trunc('day', now()) + interval '5 days 21 hours 30 minutes', 'Lisbon Padel Club', false, 'scheduled', 'casual', '', 'male', 'Court 2', 'Lisbon'),
   (M4, u[7], 'friendly', date_trunc('day', now()) + interval '4 days 10 hours', date_trunc('day', now()) + interval '4 days 11 hours 30 minutes', 'Oeiras Padel Arena', false, 'scheduled', 'casual', 'Sunday doubles', 'mixed', 'Court 5', 'Oeiras');
  insert into match_players(match_id, team, side, user_id, invite) values
   (M1,1,'left',B,'accepted'),(M1,1,'right',u[1],'accepted'),(M1,2,'left',u[2],'accepted'),
   (M2,1,'left',u[3],'accepted'),(M2,1,'right',u[4],'accepted'),
   (M3,1,'left',B,'accepted'),(M3,1,'right',u[1],'accepted'),(M3,2,'left',u[2],'accepted'),(M3,2,'right',u[3],'accepted'),
   (M4,1,'left',u[7],'accepted'),(M4,1,'right',u[8],'accepted');
  insert into match_invites(match_id, user_id, invited_by) values (M4, B, u[7]);

  -- yesterday: finished, result still needed, with a proposal waiting for Bernardo
  insert into matches(id, created_by, type, starts_at, ends_at, location, is_open, status, event_type, gender, court, city) values
   (M5, B, 'friendly', date_trunc('day', now()) - interval '4 hours', date_trunc('day', now()) - interval '2 hours 30 minutes', 'Padel Alvalade', false, 'scheduled', 'casual', 'mixed', 'Court 4', 'Lisbon');
  insert into match_players(match_id, team, side, user_id, invite) values (M5,1,'left',B,'accepted'),(M5,1,'right',u[4],'accepted'),(M5,2,'left',u[1],'accepted'),(M5,2,'right',u[2],'accepted');
  insert into match_proposals(match_id, type, proposed_by, team, data) values (M5, 'score', u[1], 2, '{"sets":[[6,4],[3,6],[6,2]]}');

  -- finished games with results
  insert into matches(id, created_by, type, starts_at, ends_at, location, is_open, status, event_type, gender, court, city) values
   (P1, B, 'friendly',    now() - interval '3 days',  now() - interval '3 days' + interval '90 minutes',  'Padel Alvalade',    false, 'completed', 'casual', 'male',  'Court 3', 'Lisbon'),
   (P2, B, 'competitive', now() - interval '7 days',  now() - interval '7 days' + interval '90 minutes',  'Lisbon Padel Club', false, 'completed', 'league', 'mixed', 'Court 2', 'Lisbon'),
   (P3, u[3], 'competitive', now() - interval '12 days', now() - interval '12 days' + interval '90 minutes', 'Cascais Padel Center', false, 'completed', 'casual', 'male', 'Court 1', 'Cascais'),
   (P4, u[4], 'friendly', now() - interval '5 days',  now() - interval '5 days' + interval '90 minutes',  'Padel Alvalade',    false, 'completed', 'casual', 'mixed', 'Court 1', 'Lisbon'),
   (P5, u[1], 'competitive', now() - interval '20 days', now() - interval '20 days' + interval '90 minutes', 'Lisbon Padel Club', false, 'completed', 'casual', 'male', 'Court 6', 'Lisbon');
  insert into match_players(match_id, team, side, user_id, invite) values
   (P1,1,'left',B,'accepted'),(P1,1,'right',u[1],'accepted'),(P1,2,'left',u[2],'accepted'),(P1,2,'right',u[3],'accepted'),
   (P2,1,'left',B,'accepted'),(P2,1,'right',u[4],'accepted'),(P2,2,'left',u[1],'accepted'),(P2,2,'right',u[2],'accepted'),
   (P3,1,'left',B,'accepted'),(P3,1,'right',u[3],'accepted'),(P3,2,'left',u[4],'accepted'),(P3,2,'right',u[7],'accepted'),
   (P4,1,'left',u[4],'accepted'),(P4,1,'right',u[2],'accepted'),(P4,2,'left',u[6],'accepted'),(P4,2,'right',u[5],'accepted'),
   (P5,1,'left',B,'accepted'),(P5,1,'right',u[7],'accepted'),(P5,2,'left',u[1],'accepted'),(P5,2,'right',u[3],'accepted');
  insert into match_results(match_id, sets, submitted_by) values
   (P1, '[[6,3],[6,4]]', B), (P2, '[[4,6],[6,3],[7,5]]', B), (P3, '[[6,2],[6,4]]', u[3]), (P4, '[[6,1],[6,2]]', u[4]), (P5, '[[3,6],[4,6]]', u[1]);
  insert into rating_events(match_id, user_id, old_level, new_level) values (P5, B, 4.10, 4.05), (P3, B, 4.05, 4.15), (P2, B, 4.15, 4.25);
  insert into match_likes(match_id, user_id) values (P1, u[1]), (P1, u[2]), (P2, u[4]), (P2, u[1]), (P4, B);

  -- chat
  insert into match_messages(match_id, user_id, body, created_at) values
   (M1, u[1], 'See you tomorrow!', now() - interval '3 hours'), (M1, u[2], 'Can someone bring new balls?', now() - interval '2 hours'), (M1, B, 'I will bring them 🎾', now() - interval '1 hour'),
   (P1, u[3], 'Good game, rematch soon?', now() - interval '2 days'), (P1, B, 'Anytime!', now() - interval '2 days' + interval '10 minutes');
  insert into chat_reads(match_id, user_id, last_read_at) values (P1, B, now());

  -- competitions
  insert into competitions(id, organizer_id, kind, format, name, created_at) values (C1, B, 'league', 'league', 'Lisbon Winter League', now() - interval '25 days'), (C2, B, 'tournament', 'tournament', 'Summer Social 2026', now() - interval '60 days');
  insert into competition_players(competition_id, user_id) values (C1,B),(C1,u[1]),(C1,u[2]),(C1,u[3]),(C1,u[4]),(C1,u[5]),(C1,u[6]),(C1,RUI),(C2,B),(C2,u[4]),(C2,u[1]),(C2,u[2]);
  -- league: played in pairs, partners change every round
  insert into competition_matches(competition_id, stage, round_name, team_a, team_b, sets, position) values
   (C1,'round','Round 1',array[B,u[1]],array[u[2],u[3]],'[[6,4],[6,3]]',0), (C1,'round','Round 1',array[u[4],u[5]],array[u[6],RUI],'[[6,0],[6,1]]',1),
   (C1,'round','Round 2',array[B,u[2]],array[u[1],u[4]],'[[6,2],[6,3]]',2), (C1,'round','Round 2',array[u[3],u[6]],array[u[5],RUI],'[[6,3],[6,2]]',3),
   (C1,'round','Round 3',array[B,u[4]],array[u[3],u[1]],null,4), (C1,'round','Round 3',array[u[2],u[5]],array[u[6],RUI],'[[3,6],[6,4],[6,2]]',5),
   (C2,'knockout','Final',array[B,u[4]],array[u[1],u[2]],'[[6,4],[6,3]]',0);
  insert into trophies(user_id, text, competition_id) values (B, 'Champion · Summer Social 2026', C2), (u[4], 'Champion · Summer Social 2026', C2);
  insert into organizer_stats(user_id, events_count, last_event_on) values (B, 2, current_date) on conflict (user_id) do update set events_count = 2, last_event_on = current_date;

  -- alerts for Bernardo
  insert into notifications(user_id, body, kind, match_id, read, created_at) values
   (B, 'A result was proposed for your game. Review and approve it.', 'action', M5, false, now() - interval '1 hour'),
   (B, 'Hugo invited you to a game.', 'action', M4, false, now() - interval '3 hours'),
   (B, 'A player joined your open game.', 'info', M1, false, now() - interval '5 hours'),
   (B, 'Filipe Rocha sent you a friend request.', 'action', null, false, now() - interval '1 day'),
   (B, 'You were added to Lisbon Winter League.', 'info', null, true, now() - interval '25 days');

  -- things the admin will see
  insert into feedback_messages(user_id, type, body, status, reply, created_at) values
   (u[1], 'Feedback', 'Love the calendar. Could we get a dark/light switch?', 'new', null, now() - interval '2 hours'),
   (u[2], 'Report a problem', 'The chat did not open on my phone after the last update.', 'new', null, now() - interval '1 day'),
   (u[5], 'Ask a question', 'How do I change my club?', 'answered', 'You can change it in Edit profile, under Where you play.', now() - interval '3 days');
  insert into change_requests(user_id, field, old_value, new_value, extra, created_at) values
   (u[6], 'coach', null, 'verification', '{"specialties":"Juniors and beginners","languages":"Portuguese","price":30,"note":"Certified by the Portuguese Padel Federation.","files":[]}', now() - interval '6 hours'),
   (u[2], 'age', '29', '30', null, now() - interval '1 day');
end $$;

-- Event tags so the Home feed shows the league podium and tournament/mix trophy icons
update matches set event_type = 'league', event_name = 'Lisbon Winter League' where id = 'dddddddd-1000-4000-8000-000000000012';
update matches set event_type = 'tournament', event_name = 'Cascais Open' where id = 'dddddddd-1000-4000-8000-000000000013';
update matches set event_type = 'mix', event_name = 'Mixed social' where id = 'dddddddd-1000-4000-8000-000000000014';

-- Link two finished games to the dummy competitions (needs matches.competition_id)
update matches set competition_id = 'dddddddd-2000-4000-8000-000000000001', event_name = 'Lisbon Winter League', event_type = 'league' where id = 'dddddddd-1000-4000-8000-000000000012';
update matches set competition_id = 'dddddddd-2000-4000-8000-000000000002', event_name = 'Summer Social 2026', event_type = 'tournament' where id = 'dddddddd-1000-4000-8000-000000000013';
