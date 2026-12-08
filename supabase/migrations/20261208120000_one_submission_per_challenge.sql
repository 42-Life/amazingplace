-- One submission per account per challenge.
--
-- This fails, changing nothing, while any account still has two submissions in the same challenge.
-- Delete the extra ones first.

alter table public.submissions
    add constraint submissions_account_challenge_key unique (account_id, challenge_id);
