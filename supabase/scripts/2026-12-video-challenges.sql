-- DECEMBER VIDEO CHALLENGES
-- Creates the team's five video challenges for Nov 30 - Dec 12, 2026, under one account.
-- One-off data script: paste it into the Supabase dashboard's SQL editor and run it.
-- It is NOT a migration, so don't move it into supabase/migrations.
--
-- Not sure of your username? Run this first and look for your email:
--   select a.username, u.email from public.accounts a join auth.users u on u.id = a.auth_user_id;
--
-- All or nothing: if the username isn't found, or any challenge id is already taken,
-- it stops with an error and creates nothing.

do $$
declare
    creator_username text := 'your_username';   -- <- the account that will own these challenges
    creator_id uuid;
begin
    select id into creator_id from public.accounts where username = creator_username;
    if creator_id is null then
        raise exception 'No account with username "%". Run the query at the top of this script to find yours.', creator_username;
    end if;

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
         'video', 0, array['art_music'], creator_id);

    raise notice 'Created 5 challenges for %.', creator_username;
end
$$;

-- Check: should list all five, in their entry phase from Nov 30 onwards
select id, title, start_at, end_at, voting_end_at, public.challenge_phase(id) as phase
from public.challenges
where id in ('marsh-plaza-freeze-frame', 'one-take-trick-shot', 'nature-documentary-boston-wildlife',
             'outrun-the-b-line', 'hatch-shell-headliner')
order by start_at, id;
