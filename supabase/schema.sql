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
  -- La escribe el webhook de pagos; el cliente solo la lee.
  subscription jsonb,
  -- Datos de referido: mi código, quién me trajo, mis créditos, a
  -- quién he traído. La escriben los endpoints de servicio (con
  -- service_role), el cliente solo la lee.
  referral jsonb,
  updated_at timestamptz not null default now()
);

-- Para proyectos creados con versiones anteriores del esquema:
-- añaden columnas sin tocar datos (inofensivo si ya existen).
alter table public.user_state add column if not exists invoices jsonb;
alter table public.user_state add column if not exists settings jsonb;
alter table public.user_state add column if not exists subscription jsonb;
alter table public.user_state add column if not exists referral jsonb;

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

-- ============================================================
-- Índice de códigos de referido (de usuario y de creador).
--
-- Filas de usuario:  kind = 'user',   user_id = su id.
-- Códigos de creador: kind = 'lifetime' | 'commission',
--                     user_id = null, los insertas tú a mano
--                     (ver README → Referidos → Códigos de creador).
--
-- RLS activado y SIN políticas para el cliente: solo el servidor
-- (service_role) puede leer o escribir esta tabla. Así nadie puede
-- enumerar códigos ni auto-asignarse crédito desde el navegador.
-- ============================================================
create table if not exists public.referral_codes (
  code text primary key,
  user_id uuid references auth.users (id) on delete cascade,
  kind text not null default 'user', -- 'user' | 'lifetime' | 'commission'
  label text,                        -- nombre del creador / notas (informativo)
  paid_signups integer not null default 0, -- altas de pago traídas (creador 'commission')
  created_at timestamptz not null default now()
);

-- Un usuario tiene como mucho un código propio.
create unique index if not exists referral_codes_user_id_key
  on public.referral_codes (user_id)
  where kind = 'user';

alter table public.referral_codes enable row level security;
-- (Deliberadamente sin políticas: el acceso es 100 % de servidor.)
