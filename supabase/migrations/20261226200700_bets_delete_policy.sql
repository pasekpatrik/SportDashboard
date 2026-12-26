create policy bets_delete_own_rows
on public.bets
for delete
to authenticated
using (
  id_user in (
    select users.id
    from public.users
    where users.uuid = (select auth.uid())
  )
);
