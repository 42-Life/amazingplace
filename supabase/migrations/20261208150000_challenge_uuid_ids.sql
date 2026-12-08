-- The database now makes each new challenge's id, as a random UUID.
-- The column stays text, so existing challenges keep their old ids (made from their titles)
-- and everything that points at them keeps working.

alter table public.challenges
    alter column id set default gen_random_uuid()::text;
