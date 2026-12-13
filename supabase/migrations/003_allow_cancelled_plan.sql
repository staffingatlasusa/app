-- Allow the 'cancelled' plan value the Stripe webhook writes on cancellation.
-- Without it the update fails and cancelled companies keep access.
-- NOT YET APPLIED (DB was down on 2026-12-14). Check the live constraint first:
--   select pg_get_constraintdef(oid) from pg_constraint where conname = 'companies_plan_check';
alter table public.companies drop constraint if exists companies_plan_check;
alter table public.companies
  add constraint companies_plan_check
  check (plan in ('trial','starter','growth','enterprise','cancelled'));
