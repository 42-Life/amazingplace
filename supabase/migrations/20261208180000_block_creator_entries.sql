-- Creators can't enter their own challenges, free or paid.
-- The submissions insert and update policies both call this function, so one change covers both.
--
-- Entries creators made before this stay as they are, but can no longer be changed.
create or replace function public.has_challenge_access(p_challenge_id text, p_account_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
    select p_account_id is not null and exists (
        select 1 from public.challenges c
        where c.id = p_challenge_id
          -- "is distinct from", not "<>": old challenges with no recorded creator stay open to everyone
          and c.creator_account_id is distinct from p_account_id
          and (
              c.price_cents = 0
              or exists (
                  select 1 from public.challenge_entries e
                  where e.challenge_id = c.id
                    and e.account_id = p_account_id
                    and e.status = 'paid'
              )
          )
    )
$$;
