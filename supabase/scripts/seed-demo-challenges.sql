-- DEMO CHALLENGES SEED
-- Fills the map with demo challenges around Boston: the team's five December video challenges,
-- plus ten more across the other categories.
--
-- How to run it (either one works):
--   a) Paste this whole file into the Supabase dashboard's SQL editor and press Run, or
--   b) From the project folder:  supabase db query --remote -f supabase/scripts/seed-demo-challenges.sql
--
-- Safe to rerun: a challenge whose id already exists is skipped, never changed or duplicated.
-- This is a data script, NOT a migration, so don't move it into supabase/migrations.
--
-- Not sure of your username? Run this first and look for your email:
--   select a.username, u.email from public.accounts a join auth.users u on u.id = a.auth_user_id;

do $$
declare
    creator_username text := 'your_username';   -- <- the account that will own these challenges
    creator_id uuid;
    today date := public.challenge_today();   -- today's date in Boston
    added_count integer;
begin
    -- Step 1: Find the account that will own the challenges, and stop if it doesn't exist
    select id into creator_id from public.accounts where username = creator_username;
    if creator_id is null then
        raise exception 'No account with username "%". Run the query at the top of this script to find yours.', creator_username;
    end if;

    -- Step 2: Add the team's five December video challenges.
    --   These keep their original fixed dates (Nov 30 - Dec 12, 2026).
    insert into public.challenges
        (id, title, description, latitude, longitude, radius_m, start_at, end_at, voting_end_at, media_type, price_cents, tags, creator_account_id)
    values
        ('marsh-plaza-freeze-frame',
         'Marsh Plaza Freeze Frame',
         'Get a group together and freeze mid-motion on Marsh Plaza (mid-jump, mid-high-five, mid-trip) while campus moves around you. Up to 30 seconds. The longer and more ridiculous the freeze, the better.',
         42.3504, -71.1060, 150,
         '2026-11-30', '2026-12-05', '2026-12-08',
         'video', 0, array['dares_skits', 'pranks_humor'], creator_id),

        ('one-take-trick-shot',
         'One-Take Trick Shot',
         'One trick shot, one take, no cuts: a basketball from the bleachers, a paper ball into the trash from across the room, a ping-pong bounce into a cup. The harder it looks, the better.',
         42.3513, -71.1162, 300,
         '2026-11-30', '2026-12-06', '2026-12-09',
         'video', 0, array['sports_fitness'], creator_id),

        ('nature-documentary-boston-wildlife',
         'Nature Documentary: Boston Wildlife',
         'Narrate the squirrels, ducks, pigeons or geese of the Public Garden as if you''re making a nature documentary. Hushed voice and dramatic commentary required.',
         42.3541, -71.0703, 400,
         '2026-12-01', '2026-12-07', '2026-12-10',
         'video', 0, array['animals_pets', 'pranks_humor'], creator_id),

        ('outrun-the-b-line',
         'Outrun the B Line',
         'Race a Green Line B train on foot from BU Central to BU East and film the moment you beat it. Sidewalks only, no crossing against the light, and never near the tracks.',
         42.3502, -71.1065, 500,
         '2026-12-02', '2026-12-08', '2026-12-11',
         'video', 0, array['sports_fitness', 'dares_skits'], creator_id),

        ('hatch-shell-headliner',
         'Hatch Shell Headliner',
         'The Hatch Shell stage is yours. Sing, dance, play an instrument, do stand-up, or take a bow to an imaginary crowd of 50,000.',
         42.3577, -71.0732, 200,
         '2026-12-03', '2026-12-09', '2026-12-12',
         'video', 0, array['art_music'], creator_id)
    on conflict (id) do nothing;

    -- Step 3: Add ten more challenges across the other categories.
    --   Their dates count from the day the script runs, so they're open for entries when you seed them.
    --   Each one takes entries for 9 to 12 days, then has 3 days of voting.
    --   Pleasure Bay starts 8 days later on purpose, so the demo has an "upcoming" challenge too.
    insert into public.challenges
        (id, title, description, latitude, longitude, radius_m, start_at, end_at, voting_end_at, media_type, price_cents, tags, creator_account_id)
    values
        ('golden-hour-on-the-esplanade',
         'Golden Hour on the Esplanade',
         'Catch the Charles at golden hour from the Esplanade: sailboats, the Longfellow Bridge, or the Cambridge skyline glowing across the water. No filters, just good timing.',
         42.3561, -71.0775, 500,
         today, today + 10, today + 13,
         'photo', 0, array['nature_scenery', 'photography'], creator_id),

        ('north-end-cannoli-showdown',
         'North End Cannoli Showdown',
         'Settle the debate: grab a cannoli on Hanover Street and photograph it at its most glorious. Bonus points for the box, the string, and a dramatic first bite.',
         42.3637, -71.0544, 250,
         today, today + 9, today + 12,
         'photo', 0, array['food_drink'], creator_id),

        ('freedom-trail-red-line-hunt',
         'Freedom Trail Red Line Hunt',
         'Find a spot where the red-brick Freedom Trail line meets something else that''s red (a door, a scarf, a fire hydrant, a Sox cap) and get both in one shot.',
         42.3567, -71.0626, 600,
         today, today + 11, today + 14,
         'photo', 0, array['scavenger_hunt', 'photography'], creator_id),

        ('reflecting-pool-mirror-shot',
         'Reflecting Pool Mirror Shot',
         'Use the reflecting pool at Christian Science Plaza as a giant mirror. Flip the city upside down: the dome, the tower, or yourself standing on the edge.',
         42.3446, -71.0857, 200,
         today, today + 10, today + 13,
         'photo', 0, array['photography', 'art_music'], creator_id),

        ('quincy-market-street-stage',
         'Quincy Market Street Stage',
         'Faneuil Hall has seen street performers for decades. Now it''s your turn: 30 seconds of juggling, beatboxing, a magic trick, or a dance. Win over at least one passer-by.',
         42.3600, -71.0560, 250,
         today, today + 12, today + 15,
         'video', 0, array['art_music', 'dares_skits'], creator_id),

        ('chinatown-dumpling-hunt',
         'Chinatown Dumpling Hunt',
         'Start at the Chinatown Gate and hunt down the best plate of dumplings you can find for under $10. Show us the plate and tell us where it came from.',
         42.3511, -71.0605, 400,
         today, today + 9, today + 12,
         'photo', 0, array['food_drink', 'scavenger_hunt'], creator_id),

        ('comm-ave-sweater-dogs',
         'Comm Ave Sweater Dogs',
         'Winter on the Commonwealth Avenue Mall means dogs in sweaters, coats and tiny boots. Ask the owner first, then snap the most stylish pup you meet.',
         42.3514, -71.0815, 500,
         today, today + 11, today + 14,
         'photo', 0, array['animals_pets', 'everyday_life'], creator_id),

        ('bates-hall-green-lamps',
         'Bates Hall Green Lamps',
         'Capture the green reading lamps and arched ceiling of Bates Hall in the Boston Public Library. Quiet zone: no flash, no talking, and keep other readers out of frame.',
         42.3493, -71.0782, 150,
         today, today + 10, today + 13,
         'photo', 0, array['photography', 'everyday_life'], creator_id),

        ('gsu-kindness-note-drop',
         'GSU Kindness Note Drop',
         'Write an encouraging note for a stranger (finals are coming) and leave it somewhere in the George Sherman Union where someone will find it. Photograph it in place.',
         42.3510, -71.1089, 200,
         today, today + 12, today + 15,
         'photo', 0, array['community_kindness', 'everyday_life'], creator_id),

        ('pleasure-bay-loop',
         'Pleasure Bay Loop',
         'Walk, run or bike the loop around Pleasure Bay and film the finish at Castle Island. Show us the view of the harbor and your best victory pose.',
         42.3376, -71.0128, 800,
         today + 8, today + 14, today + 17,
         'video', 0, array['sports_fitness', 'nature_scenery'], creator_id)
    on conflict (id) do nothing;

    -- Step 3b: Name the spot each challenge is at, so the demo map shows nicknames rather
    --   than coordinates. Done as an update rather than in the values above so this stays
    --   rerunnable: "where location_name is null" leaves a name someone has since edited alone.
    update public.challenges c
    set location_name = n.location_name
    from (values
        ('marsh-plaza-freeze-frame',          'Marsh Plaza'),
        ('one-take-trick-shot',               'FitRec'),
        ('nature-documentary-boston-wildlife', 'The Public Garden'),
        ('outrun-the-b-line',                 'BU Central'),
        ('hatch-shell-headliner',             'The Hatch Shell'),
        ('golden-hour-on-the-esplanade',      'The Esplanade'),
        ('north-end-cannoli-showdown',        'Hanover Street'),
        ('freedom-trail-red-line-hunt',       'The Freedom Trail'),
        ('reflecting-pool-mirror-shot',       'The Christian Science Plaza'),
        ('quincy-market-street-stage',        'Quincy Market'),
        ('chinatown-dumpling-hunt',           'Chinatown Gate'),
        ('comm-ave-sweater-dogs',             'The Comm Ave Mall'),
        ('bates-hall-green-lamps',            'Bates Hall'),
        ('gsu-kindness-note-drop',            'The GSU'),
        ('pleasure-bay-loop',                 'Pleasure Bay')
    ) as n(id, location_name)
    where c.id = n.id
      and c.creator_account_id = creator_id
      and c.location_name is null;

    -- Step 4: Count how many of the 15 demo challenges are now in the database
    select count(*) into added_count
    from public.challenges
    where creator_account_id = creator_id
      and id in ('marsh-plaza-freeze-frame', 'one-take-trick-shot', 'nature-documentary-boston-wildlife',
                 'outrun-the-b-line', 'hatch-shell-headliner',
                 'golden-hour-on-the-esplanade', 'north-end-cannoli-showdown', 'freedom-trail-red-line-hunt',
                 'reflecting-pool-mirror-shot', 'quincy-market-street-stage', 'chinatown-dumpling-hunt',
                 'comm-ave-sweater-dogs', 'bates-hall-green-lamps', 'gsu-kindness-note-drop', 'pleasure-bay-loop');
    raise notice '% of 15 demo challenges belong to %.', added_count, creator_username;
end
$$;

-- Step 5: Check the result. Every demo challenge should be listed with its phase.
select id, title, location_name, media_type, start_at, end_at, voting_end_at, public.challenge_phase(id) as phase
from public.challenges
where id in ('marsh-plaza-freeze-frame', 'one-take-trick-shot', 'nature-documentary-boston-wildlife',
             'outrun-the-b-line', 'hatch-shell-headliner',
             'golden-hour-on-the-esplanade', 'north-end-cannoli-showdown', 'freedom-trail-red-line-hunt',
             'reflecting-pool-mirror-shot', 'quincy-market-street-stage', 'chinatown-dumpling-hunt',
             'comm-ave-sweater-dogs', 'bates-hall-green-lamps', 'gsu-kindness-note-drop', 'pleasure-bay-loop')
order by start_at, id;
