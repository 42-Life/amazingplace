-- A creator can't delete a challenge that people have paid to enter: deleting it would also
-- delete the record of their payments, and the prize with it.
-- challenge_pot_cents adds up the confirmed entry fees, so 0 means nobody has paid.
alter policy "creators delete their own challenges"
    on public.challenges
    using (
        creator_account_id = public.current_account_id()
        and public.challenge_pot_cents(id) = 0
    );
