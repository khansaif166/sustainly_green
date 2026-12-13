-- Admin-only RFQ pipeline tracking: what happened after an RFQ was submitted
-- (did the buyer get the product?), plus follow-up notes.
--
-- Kept out of public.rfqs on purpose: buyers and vendors can read their own
-- rfqs rows ("rfq participant read" policy), and deal values, lost reasons and
-- internal notes must not be visible to them. These tables grant nothing to
-- anon/authenticated; the admin API reads and writes them with the service role.

create table if not exists public.rfq_tracking (
  rfq_id uuid primary key references public.rfqs(id) on delete cascade,
  -- OPEN = still in progress, WON = buyer got the product, LOST = no deal.
  outcome text not null default 'OPEN' check (outcome in ('OPEN', 'WON', 'LOST')),
  lost_reason text check (lost_reason is null or char_length(lost_reason) <= 500),
  deal_value numeric(14, 2) check (deal_value is null or deal_value >= 0),
  follow_up_on date,
  outcome_at timestamptz,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rfq_tracking_outcome_idx on public.rfq_tracking (outcome);
create index if not exists rfq_tracking_follow_up_idx on public.rfq_tracking (follow_up_on) where outcome = 'OPEN';

drop trigger if exists set_rfq_tracking_updated_at on public.rfq_tracking;
create trigger set_rfq_tracking_updated_at before update on public.rfq_tracking
  for each row execute function public.set_updated_at();

create table if not exists public.rfq_notes (
  id uuid primary key default gen_random_uuid(),
  rfq_id uuid not null references public.rfqs(id) on delete cascade,
  author_profile_id uuid references public.profiles(id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists rfq_notes_rfq_created_idx on public.rfq_notes (rfq_id, created_at desc);

alter table public.rfq_tracking enable row level security;
alter table public.rfq_notes enable row level security;

revoke all on public.rfq_tracking, public.rfq_notes from public, anon, authenticated;
grant select, insert, update, delete on public.rfq_tracking, public.rfq_notes to service_role;
