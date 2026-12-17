-- Выполните целиком в Supabase → SQL Editor
create table public.habits (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  description text not null default '' check (char_length(description) <= 300),
  category text not null check (category in ('health','sport','education','work','growth')),
  icon text not null,
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  days smallint[] not null check (cardinality(days) between 1 and 7 and days <@ array[0,1,2,3,4,5,6]::smallint[]),
  start_date date not null,
  reminder text check (reminder ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.completions (
  habit_id uuid not null,
  user_id uuid not null default auth.uid(),
  date date not null,
  primary key (habit_id, date),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);

create table public.notes (
  id uuid primary key,
  habit_id uuid not null,
  user_id uuid not null default auth.uid(),
  date date not null,
  text text not null check (char_length(trim(text)) between 1 and 500),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);

create index on public.habits (user_id);
create index on public.completions (user_id, date);
create index on public.notes (user_id);

alter table public.habits enable row level security;
alter table public.completions enable row level security;
alter table public.notes enable row level security;

create policy "own habits" on public.habits for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own completions" on public.completions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own notes" on public.notes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.habits, public.completions, public.notes to authenticated;
