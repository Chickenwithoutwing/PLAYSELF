# PLAYSELF

Padel app: schedule games, find players at your level. Static site (GitHub Pages) + Supabase.

## Layout
- `index.html`, `css/app.css`, `js/app.js`, `js/config.js`
- `vendor/supabase.js`: supabase-js 2.45.4, copied into the repo so the page does not depend on a CDN
- The database (tables, security rules, functions) lives in Supabase, not here.

## Security notes
- `js/config.js` holds only the project URL and the **publishable** key. Never commit the secret (`service_role`) key.
- The page has a strict Content-Security-Policy (no inline scripts or styles; it may only talk to the Supabase project).
- Everything a user types is escaped before being shown.
- What a user may read or change is decided by row-level security in the database, not by this page.

## Supabase settings to check
- Authentication > URL Configuration: Site URL = `https://chickenwithoutwing.github.io/PLAYSELF/`, and add the same address under Redirect URLs.
- Authentication > Sign In / Providers > Email: for testing, turn off "Confirm email".
- Google / Apple log-in: enable in Supabase, then set `SOCIAL_LOGIN: true` in `js/config.js`.

## Progress
- [x] Step 1: log-in, sign-up, password reset, level questionnaire
- [x] Step 2: games and open games
- [x] Step 3: scores, approvals, chat, alerts
- [x] Step 4: profile, friends, blacklist, invitations
- [x] Step 5: photos and videos in games
- [x] Step 6: competitions (league, tournament, mix, free)
- [x] Step 7: feedback to the team, coach requests, admin console (needs a row in the `admins` table)
- [ ] Later: Google and Apple sign-in, fine-tuning

## Step 8 (features from the demo)
- [x] Edit and cancel a game (creator), change positions and remove a player (approval by the others)
- [x] Photos and videos need approval from the other team
- [x] Chats list in Alerts, home feed with likes, score-needed and nearby open games
- [x] Calendar view, add to calendar (.ics with alarm), shareable game link (`#g=<id>`)
- [x] Level chart, win stats, trophies; find players by role, city and club
- [x] Change password; privacy and terms pages (drafts, need a lawyer)
- [x] Delete account, Media tab, help page (below)
- [ ] Push/email notifications, Google and Apple sign-in

## Media (YouTube)
- Channels are listed in `media_sources` (admin console, Profile > Admin > Video channels).
- The Supabase Edge Function `media-refresh` reads each channel's public YouTube feed (at most every 6 hours, or when an admin taps Refresh) and saves the 12 newest videos per channel in `media_videos`. Videos that cannot be embedded are listed with a link to YouTube.
- Videos play in the privacy-friendly player (`youtube-nocookie.com`) only after a tap. CSP allows that one frame host.

## Help page (FAQ)
- Opened from the **?** icon at the top right of Home (tab id `faq`, function `faqTab()` in `js/app.js`).
- A plain-language "How PLAYSELF works" page for players of all ages: a welcome card with the banner, then tap-to-open questions in four sections (Getting started, Playing games, After the game, Friends and community, Reminders and safety).
- The text lives in the `FAQ` array in `js/app.js` (section title plus a list of question and answer pairs; answers are static HTML written by us, never user input). Edit it there, and update it whenever a feature changes.
- Key messages it must keep: build your community in the app, and PLAYSELF does **not** book courts (clubs use their own apps).
- The questions are native `<details>` elements, so they work without extra scripts (the CSP allows no inline scripts).

## Competitions and games
- Every signed-in user can read every competition (league, tournament, mix, free). Only organizers can add players (`add_competition_player`), add matches, enter results and link games to it. Organizers are the creator plus any player the creator promotes (`competition_players.role = 'organizer'`, `set_competition_organizer`); only the creator can promote or demote and delete the competition. Checks use `is_comp_organizer()`.
- Matches inside a competition open a details page (`cmatchTab`); its Event row links back to the competition.
- Organizers can edit a competition (name, and for leagues/mixes/free: show the games **in rounds** or as **just a list**) and rearrange the games with the arrows and the round dropdown (`edit_competition`, `set_competition_order`). Tournaments always use knockout rounds.
- A normal game can optionally belong to a competition (`matches.competition_id`, set with `set_match_competition`: the game's creator, who must also be an organizer of that competition). Its Event row then links to the competition, and it appears in the same list as the organizer's matches (same rounds, same ordering, and its result counts in the league table). A game tagged League or Tournament with no link is a competition that is not in the app yet (plain text event name).
- League points are individual: both players of the winning pair get 3 points; equal points share a position.

## Profile photos
- Profile > pencil > Profile photo. The picture is cropped square, resized to 320 px and saved as JPEG in the private `avatars` bucket (`<user id>/<uuid>.jpg`, 512 KB limit, JPEG/PNG/WebP only).
- `profiles.avatar_path` is changed only through the `set_avatar` RPC (users cannot update it directly). Signed URLs (24 h) are created in batches by `signAv()`; `avIn(id)` returns the image or the initials.
- The `delete-account` edge function (v2) removes the person's avatar files.
