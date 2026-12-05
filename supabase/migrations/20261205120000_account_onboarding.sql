-- ACCOUNT ONBOARDING
-- Remembers when each account finished (or skipped) the first-time tutorial.
-- Null means they haven't seen it yet, so the app shows it on their next launch.
alter table public.accounts add column if not exists onboarded_at timestamptz;

-- Accounts that already exist were using the app before the tutorial existed,
-- so mark them done. Only accounts created from now on start with null.
update public.accounts set onboarded_at = created_at where onboarded_at is null;
