alter table public.bets
  alter column deposit drop not null,
  alter column deposit set default null,
  alter column odd drop not null,
  alter column odd set default null;

alter table public.bets
  drop constraint if exists bets_status_check;

alter table public.bets
  add constraint bets_status_check
  check (status in ('pending', 'won', 'lost', 'void', 'refunded'));
