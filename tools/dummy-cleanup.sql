-- Removes everything created by tools/dummy-data.sql (users, games, competitions, chats, alerts, clubs).
-- Bernardo's own account stays. Dev project only.
do $$
declare
  B constant uuid := 'd7fcf7bc-0fe5-4fae-86b4-049b3cbbaec9';
  du uuid[]; dm uuid[];
begin
  select coalesce(array_agg(id), '{}') into du from profiles where id::text like 'dddddddd-%' or guest_of::text like 'dddddddd-%';
  select coalesce(array_agg(id), '{}') into dm from matches where id::text like 'dddddddd-%' or created_by = any(du);

  delete from trophies where competition_id::text like 'dddddddd-%' or user_id = any(du);
  delete from competition_matches where competition_id::text like 'dddddddd-%';
  delete from competition_players where competition_id::text like 'dddddddd-%' or user_id = any(du);
  delete from competitions where id::text like 'dddddddd-%' or organizer_id = any(du);

  delete from match_messages where match_id = any(dm) or user_id = any(du);
  delete from match_likes where match_id = any(dm) or user_id = any(du);
  delete from chat_reads where match_id = any(dm) or user_id = any(du);
  delete from chat_mutes where match_id = any(dm) or user_id = any(du) or reported_by = any(du);
  delete from match_player_prefs where match_id = any(dm) or user_id = any(du);
  delete from match_invites where match_id = any(dm) or user_id = any(du) or invited_by = any(du);
  delete from match_proposals where match_id = any(dm) or proposed_by = any(du);
  delete from match_media where match_id = any(dm) or uploaded_by = any(du);
  delete from rating_events where match_id = any(dm) or user_id = any(du);
  delete from match_results where match_id = any(dm) or submitted_by = any(du);
  delete from match_players where match_id = any(dm) or user_id = any(du);
  delete from notifications where match_id = any(dm) or user_id = any(du);
  delete from matches where id = any(dm);

  delete from friendships where user_id = any(du) or friend_id = any(du);
  delete from partners where user_id = any(du) or partner_id = any(du);
  delete from blacklist where user_id = any(du) or blocked_id = any(du);
  delete from feedback_messages where user_id = any(du);
  delete from change_requests where user_id = any(du) or decided_by = any(du);
  delete from coach_profiles where user_id = any(du);
  delete from organizer_stats where user_id = any(du);
  delete from profile_free_changes where user_id = any(du);
  delete from private_profiles where id = any(du);

  -- alerts that only made sense with the dummy data
  delete from notifications where user_id = B and body in ('A result was proposed for your game. Review and approve it.', 'Hugo invited you to a game.', 'A player joined your open game.', 'Filipe Rocha sent you a friend request.', 'You were added to Lisbon Winter League.');
  update organizer_stats set events_count = 0 where user_id = B and events_count = 2;

  delete from profiles where id = any(du);
  delete from auth.users where id = any(du);
  delete from clubs where name in ('Padel Alvalade','Lisbon Padel Club','Cascais Padel Center','Oeiras Padel Arena');
end $$;
