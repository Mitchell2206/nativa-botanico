-- ============================================================
-- NATIVA BOTÁNICO · Base de datos (Supabase)
-- Pegá TODO este archivo en Supabase → SQL Editor → New query → Run.
-- Antes, cambiá TU_EMAIL@ejemplo.com (al final) por el email con el
-- que vas a entrar al panel.
-- ============================================================

-- Pedidos que llegan desde el presupuestador de la web
create table if not exists public.pedidos (
  id             bigint generated always as identity primary key,
  codigo         text not null unique,
  creado         timestamptz not null default now(),
  estado         text not null default 'nuevo'
                 check (estado in ('nuevo','cotizado','confirmado','entregado','cancelado')),
  ocasion        text,
  es_evento      boolean not null default false,
  cliente_nombre text not null check (char_length(cliente_nombre) between 2 and 120),
  cliente_tel    text not null check (char_length(cliente_tel) between 6 and 30),
  cliente_email  text check (cliente_email is null or char_length(cliente_email) <= 160),
  fecha_entrega  date,
  total_estimado numeric,
  monto_final    numeric,
  detalle        jsonb not null default '{}'::jsonb,
  mensaje        text check (mensaje is null or char_length(mensaje) <= 6000),
  notas_admin    text
);
create index if not exists pedidos_creado_idx on public.pedidos (creado desc);

-- Ajustes editables desde el panel: 'precios' y 'temporada'
create table if not exists public.ajustes (
  clave       text primary key,
  datos       jsonb not null,
  actualizado timestamptz not null default now()
);

-- Quiénes pueden entrar al panel (lista de emails)
create table if not exists public.admins (
  email text primary key
);

create or replace function public.es_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

-- ---------- Permisos de la API (las políticas de abajo filtran qué filas) ----------
grant usage on schema public to anon, authenticated;
grant insert on public.pedidos to anon, authenticated;
grant select, update, delete on public.pedidos to authenticated;
grant select on public.ajustes to anon, authenticated;
grant insert, update on public.ajustes to authenticated;
revoke all on public.admins from anon, authenticated;
grant execute on function public.es_admin() to anon, authenticated;

-- ---------- Seguridad (Row Level Security) ----------
alter table public.pedidos enable row level security;
alter table public.ajustes enable row level security;
alter table public.admins  enable row level security;   -- sin políticas: nadie lo lee desde la web

-- Cualquier visitante puede CREAR un pedido nuevo, pero no verlos ni editarlos
drop policy if exists "web crea pedidos" on public.pedidos;
create policy "web crea pedidos" on public.pedidos
  for insert to anon, authenticated
  with check (estado = 'nuevo' and monto_final is null and notas_admin is null);

drop policy if exists "admin lee pedidos" on public.pedidos;
create policy "admin lee pedidos" on public.pedidos
  for select to authenticated using (public.es_admin());

drop policy if exists "admin edita pedidos" on public.pedidos;
create policy "admin edita pedidos" on public.pedidos
  for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists "admin borra pedidos" on public.pedidos;
create policy "admin borra pedidos" on public.pedidos
  for delete to authenticated using (public.es_admin());

-- Precios y temporada: todos los leen (la web los necesita), solo el admin los cambia
drop policy if exists "todos leen ajustes" on public.ajustes;
create policy "todos leen ajustes" on public.ajustes
  for select to anon, authenticated using (true);

drop policy if exists "admin crea ajustes" on public.ajustes;
create policy "admin crea ajustes" on public.ajustes
  for insert to authenticated with check (public.es_admin());

drop policy if exists "admin edita ajustes" on public.ajustes;
create policy "admin edita ajustes" on public.ajustes
  for update to authenticated using (public.es_admin()) with check (public.es_admin());

-- ---------- Tu usuario administrador ----------
-- Cambiá este email por el tuyo (el mismo con el que creás el usuario en Authentication).
insert into public.admins (email) values ('TU_EMAIL@ejemplo.com')
on conflict do nothing;
