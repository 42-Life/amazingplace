-- Gives every challenge that still has a title-based id (e.g. "marsh-plaza-freeze-frame") a UUID,
-- and updates everything that points at it.
--
-- All or nothing: it's one block, so any error undoes the whole thing.
-- Safe to rerun: challenges that already have a UUID are left alone.

do $$
begin
    -- STEP 1: Pick a new id for each challenge that doesn't have a UUID yet
    create temporary table new_challenge_ids on commit drop as
    select id as old_id, gen_random_uuid()::text as new_id
    from public.challenges
    where id !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$';

    -- STEP 2: Turn off the rules that stop ids from changing
    alter table public.votes drop constraint votes_submission_id_fkey;
    alter table public.votes drop constraint votes_challenge_id_fkey;
    alter table public.submissions drop constraint submissions_challenge_id_fkey;
    alter table public.challenge_entries drop constraint challenge_entries_challenge_id_fkey;
    alter table public.challenge_winnings drop constraint challenge_winnings_challenge_id_fkey;
    alter table public.notifications drop constraint notifications_challenge_id_fkey;

    alter table public.challenges disable trigger validate_challenge_edit;
    alter table public.submissions disable trigger validate_submission_update;
    alter table public.votes disable trigger validate_vote_update;

    -- STEP 3: Forget unfinished payments. Stripe has the old id saved on them, so someone who came
    --   back to finish one would be charged but not entered. They get a new payment instead.
    update public.challenge_entries e
    set stripe_payment_intent_id = null
    from new_challenge_ids n
    where e.challenge_id = n.old_id and e.status in ('pending', 'failed');

    -- STEP 4: Swap the ids
    update public.challenges t set id = n.new_id from new_challenge_ids n where t.id = n.old_id;
    update public.submissions t set challenge_id = n.new_id from new_challenge_ids n where t.challenge_id = n.old_id;
    update public.votes t set challenge_id = n.new_id from new_challenge_ids n where t.challenge_id = n.old_id;
    update public.challenge_entries t set challenge_id = n.new_id from new_challenge_ids n where t.challenge_id = n.old_id;
    update public.challenge_winnings t set challenge_id = n.new_id from new_challenge_ids n where t.challenge_id = n.old_id;
    update public.notifications t set challenge_id = n.new_id from new_challenge_ids n where t.challenge_id = n.old_id;

    -- STEP 5: Turn the rules back on. Adding a foreign key checks every row, so this fails
    --   (and undoes everything) if anything still points at an old id.
    alter table public.challenges enable trigger validate_challenge_edit;
    alter table public.submissions enable trigger validate_submission_update;
    alter table public.votes enable trigger validate_vote_update;

    alter table public.submissions add constraint submissions_challenge_id_fkey
        foreign key (challenge_id) references public.challenges (id) on delete cascade;
    alter table public.votes add constraint votes_challenge_id_fkey
        foreign key (challenge_id) references public.challenges (id) on delete cascade;
    alter table public.votes add constraint votes_submission_id_fkey
        foreign key (submission_id, challenge_id) references public.submissions (id, challenge_id) on delete cascade;
    alter table public.challenge_entries add constraint challenge_entries_challenge_id_fkey
        foreign key (challenge_id) references public.challenges (id) on delete cascade;
    alter table public.challenge_winnings add constraint challenge_winnings_challenge_id_fkey
        foreign key (challenge_id) references public.challenges (id) on delete cascade;
    alter table public.notifications add constraint notifications_challenge_id_fkey
        foreign key (challenge_id) references public.challenges (id) on delete set null;

    raise notice 'Gave % challenges a new id.', (select count(*) from new_challenge_ids);
end
$$;
