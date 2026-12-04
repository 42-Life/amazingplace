-- NOTIFICATIONS, WINNERS AND ACCOUNT STATS


-- NOTIFICATIONS TABLE
-- One row per message in a user's inbox. read_at stays null until they open it.
create table if not exists public.notifications (
                                                    id           uuid primary key default gen_random_uuid(),
    account_id   uuid not null references public.accounts(id) on delete cascade,
    type         text not null default 'system',        -- 'challenge_won', etc.
    title        text not null,
    body         text not null,
    challenge_id text references public.challenges(id) on delete set null,
    read_at      timestamptz,
    created_at   timestamptz not null default now()
    );

create index if not exists notifications_account_created_idx
    on public.notifications (account_id, created_at desc);

-- the unread badge only ever counts rows where read_at is null
create index if not exists notifications_unread_idx
    on public.notifications (account_id) where read_at is null;

alter table public.notifications enable row level security;

drop policy if exists "read own notifications" on public.notifications;
create policy "read own notifications" on public.notifications
    for select to authenticated
                        using (account_id in (select id from public.accounts where auth_user_id = auth.uid()));

drop policy if exists "update own notifications" on public.notifications;
create policy "update own notifications" on public.notifications
    for update to authenticated
                        using (account_id in (select id from public.accounts where auth_user_id = auth.uid()))
        with check (account_id in (select id from public.accounts where auth_user_id = auth.uid()));

-- users can read their messages and mark them read, nothing else.
-- new messages only come from the functions below.
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- realtime, so the dot on the Account tab updates without a refresh
do $$
begin
    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
    ) then
        alter publication supabase_realtime add table public.notifications;
end if;
end $$;


-- CHALLENGE WINNERS
-- Top-voted submission(s) in each challenge whose voting period has ended.
-- A tie means every tied submission wins.
create or replace view public.challenge_winners as
with counts as (
    select s.challenge_id, s.id as submission_id, s.account_id, count(v.id) as vote_count
    from public.submissions s
    left join public.votes v on v.submission_id = s.id
    group by s.challenge_id, s.id, s.account_id
), ranked as (
    select *, max(vote_count) over (partition by challenge_id) as top_count
    from counts
)
select r.challenge_id, r.submission_id, r.account_id, r.vote_count
from ranked r
         join public.challenges c on c.id = r.challenge_id
where r.vote_count > 0
  and r.vote_count = r.top_count
  and c.voting_end_at < public.challenge_today();
--   and c.voting_end_at::date < current_date;

grant select on public.challenge_winners to authenticated;


-- ACCOUNT STATS
-- Numbers for the stats card on the Account screen.
-- "entered" counts challenges the user has submitted to.
create or replace function public.my_account_stats()
returns table (challenges_entered integer, challenges_won integer)
language sql stable security definer set search_path = public
as $$
select
    (select count(distinct s.challenge_id)::integer
     from submissions s
              join accounts a on a.id = s.account_id
     where a.auth_user_id = auth.uid()),
    (select count(distinct w.challenge_id)::integer
     from challenge_winners w
              join accounts a on a.id = w.account_id
     where a.auth_user_id = auth.uid());
$$;

revoke execute on function public.my_account_stats() from public, anon;
grant execute on function public.my_account_stats() to authenticated;


-- WINNER MESSAGES
-- Sends one "you won" message per winning account, once voting has closed.
-- winners_notified_at stops a challenge from being announced twice.
alter table public.challenges add column if not exists winners_notified_at timestamptz;

create or replace function public.notify_challenge_winners()
returns void
language plpgsql security definer set search_path = public
as $$
begin
    insert into notifications (account_id, type, title, body, challenge_id)
    select w.account_id,
           'challenge_won',
           'You won!',
           'Your entry won "' || c.title || '" with ' || w.vote_count
               || case when w.vote_count = 1 then ' vote.' else ' votes.' end,
           c.id
    from (
             -- one row per account, even if two of their entries tied
             select distinct on (challenge_id, account_id) challenge_id, account_id, vote_count
             from challenge_winners
             order by challenge_id, account_id, vote_count desc
         ) w
             join challenges c on c.id = w.challenge_id
    where c.winners_notified_at is null

    on conflict do nothing;

    update challenges
    set winners_notified_at = now()
    where winners_notified_at is null
      and voting_end_at::date < public.challenge_today();
end;
$$;

revoke execute on function public.notify_challenge_winners() from public, anon, authenticated;

grant execute on function public.notify_challenge_winners() to service_role;

notify pgrst, 'reload schema';