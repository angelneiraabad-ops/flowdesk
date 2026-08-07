-- ============================================================
-- Esquema de FlowDesk para Supabase.
-- Pégalo entero en el SQL Editor de tu proyecto y pulsa "Run".
-- Es idempotente: ejecutarlo dos veces no rompe nada.
-- ============================================================

-- Una fila por usuario con todo su estado: el perfil del
-- onboarding, el plan de fases generado y el progreso sobre él.
-- Las tres columnas JSON calcan los tipos de src/types/index.ts.
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  profile jsonb,
  plan jsonb,
  progress jsonb,
  invoices jsonb,
  settings jsonb,
  -- La escribirá el webhook de Stripe (sesión futura); el cliente la lee.
  subscription jsonb,
  updated_at timestamptz not null default now()
);

-- Para proyectos creados con versiones anteriores del esquema:
-- añaden columnas sin tocar datos (inofensivo si ya existen).
alter table public.user_state add column if not exists invoices jsonb;
alter table public.user_state add column if not exists settings jsonb;
alter table public.user_state add column if not exists subscription jsonb;

-- ------------------------------------------------------------
-- Row Level Security: la privacidad se impone EN la base de
-- datos. Cada fila pertenece a un usuario (user_id) y Postgres
-- rechaza cualquier lectura o escritura de filas ajenas, aunque
-- la petición venga de un navegador manipulado. auth.uid() es el
-- id del usuario con sesión iniciada.
-- ------------------------------------------------------------
alter table public.user_state enable row level security;

drop policy if exists "select_own" on public.user_state;
create policy "select_own" on public.user_state
  for select using (auth.uid() = user_id);

drop policy if exists "insert_own" on public.user_state;
create policy "insert_own" on public.user_state
  for insert with check (auth.uid() = user_id);

drop policy if exists "update_own" on public.user_state;
create policy "update_own" on public.user_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "delete_own" on public.user_state;
create policy "delete_own" on public.user_state
  for delete using (auth.uid() = user_id);
