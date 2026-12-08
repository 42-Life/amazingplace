-- TIGHTEN challenge_pot_cents
--
-- 20261205130000 granted this to authenticated and service_role but never revoked the default,
-- and in Postgres a new function is executable by PUBLIC unless you say otherwise. Supabase
-- also hands anon its own grant through default privileges. The result was an ACL of
--   =X/postgres | anon=X/postgres | authenticated=X/postgres | service_role=X/postgres
-- so a signed-out caller could ask what any challenge's pot was worth.
--
-- The pot is the entry fees added up, so with price_cents (which anon may read) it also gives
-- away exactly how many people paid to enter. The app never needs this before sign-in: every
-- screen that shows money sits behind the auth gate in src/app/_layout.tsx.
--
-- security definer is what makes this matter. The function reads challenge_entries, which no
-- ordinary role may select from, so its grant list is the only thing standing in the way.

revoke all on function public.challenge_pot_cents(text) from public, anon;

-- Reasserted rather than assumed: revoking from public does not touch these, but keeping them
-- here means this file alone describes who ends up with access.
grant execute on function public.challenge_pot_cents(text) to authenticated, service_role;

notify pgrst, 'reload schema';
