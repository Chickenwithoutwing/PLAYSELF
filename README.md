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
