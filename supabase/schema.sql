-- ============================================================================
-- HOGARIA — Esquema PostgreSQL + Seguridad RLS + Datos Semilla (Supabase)
-- Ejecutar completo en: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Tabla de Administradores autorizados (HU-10, HU-11)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- Función segura para verificar si el usuario autenticado es administrador
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
  );
$$;

drop policy if exists "admins_self_read" on public.admins;
create policy "admins_self_read"
  on public.admins
  for select
  to authenticated
  using (user_id = auth.uid());

-- 2. Tabla de Clientes / Leads (HU-01, HU-10)
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) >= 2),
  whatsapp text not null check (char_length(regexp_replace(whatsapp, '[^0-9]', '', 'g')) >= 9),
  created_at timestamptz not null default now()
);

alter table public.clients enable row level security;

drop policy if exists "clients_public_insert" on public.clients;
create policy "clients_public_insert"
  on public.clients
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "clients_admin_all" on public.clients;
create policy "clients_admin_all"
  on public.clients
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Tabla de Trabajadores — Perfil público (HU-02, HU-03, HU-04, HU-05, HU-06, HU-12)
create table if not exists public.workers (
  id uuid primary key default gen_random_uuid(),
  code text not null default ('#' || lpad((floor(random() * 900 + 100))::text, 3, '0')),
  full_name text not null check (char_length(trim(full_name)) >= 2),
  role_title text not null check (char_length(trim(role_title)) >= 2),
  category text not null check (category in ('limpieza', 'nineras', 'mascotas', 'cocina', 'eventos')),
  district text not null check (char_length(trim(district)) >= 2),
  experience_years integer check (experience_years is null or experience_years >= 0),
  hourly_rate numeric(10,2) check (hourly_rate is null or hourly_rate > 0),
  availability text,
  rating numeric(2,1) check (rating is null or (rating >= 1.0 and rating <= 5.0)),
  completed_services integer not null default 0 check (completed_services >= 0),
  specialties text[] not null default '{}',
  bio text,
  avatar_emoji text not null default '👩🏻',
  card_theme text not null default 'warm' check (card_theme in ('warm', 'mint', 'lavender')),
  work_whatsapp text not null check (char_length(regexp_replace(work_whatsapp, '[^0-9]', '', 'g')) >= 9),
  is_verified boolean not null default false,
  verification_note text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.workers enable row level security;

-- Público solo ve perfiles aprobados; admin ve todos (incluidos pendientes)
drop policy if exists "workers_public_read_approved" on public.workers;
create policy "workers_public_read_approved"
  on public.workers
  for select
  to anon, authenticated
  using (status = 'approved' or public.is_admin());

-- Postulación pública (HU-02): siempre entra como 'pending', no verificado y sin rating inventado
drop policy if exists "workers_public_apply" on public.workers;
create policy "workers_public_apply"
  on public.workers
  for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and is_verified = false
    and rating is null
    and completed_services = 0
  );

drop policy if exists "workers_admin_manage" on public.workers;
create policy "workers_admin_manage"
  on public.workers
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "workers_admin_delete" on public.workers;
create policy "workers_admin_delete"
  on public.workers
  for delete
  to authenticated
  using (public.is_admin());

-- 4. Datos sensibles del trabajador (HU-12: nunca expuestos en perfiles públicos)
create table if not exists public.worker_private (
  worker_id uuid primary key references public.workers(id) on delete cascade,
  document_ref text,
  private_notes text,
  created_at timestamptz not null default now()
);

alter table public.worker_private enable row level security;

drop policy if exists "worker_private_insert" on public.worker_private;
create policy "worker_private_insert"
  on public.worker_private
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "worker_private_admin_all" on public.worker_private;
create policy "worker_private_admin_all"
  on public.worker_private
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Solicitudes de servicios y combos (HU-07, HU-08, HU-09, HU-11)
create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  client_name text not null check (char_length(trim(client_name)) >= 2),
  client_whatsapp text not null check (char_length(regexp_replace(client_whatsapp, '[^0-9]', '', 'g')) >= 9),
  services text[] not null check (array_length(services, 1) >= 1),
  is_combo boolean not null default false,
  worker_id uuid references public.workers(id) on delete set null,
  worker_name text,
  district text not null check (char_length(trim(district)) >= 2),
  service_date text not null,
  duration_hours numeric(5,2) not null check (duration_hours > 0),
  details text not null check (char_length(trim(details)) >= 3),
  status text not null default 'pendiente' check (status in ('pendiente', 'en_coordinacion', 'completada', 'cancelada')),
  created_at timestamptz not null default now()
);

alter table public.service_requests enable row level security;

drop policy if exists "requests_public_insert" on public.service_requests;
create policy "requests_public_insert"
  on public.service_requests
  for insert
  to anon, authenticated
  with check (status = 'pendiente');

drop policy if exists "requests_admin_all" on public.service_requests;
create policy "requests_admin_all"
  on public.service_requests
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Índices para filtros rápidos (HU-03, HU-04)
create index if not exists idx_workers_category_district on public.workers(category, district) where status = 'approved';
create index if not exists idx_requests_created_at on public.service_requests(created_at desc);
create index if not exists idx_clients_created_at on public.clients(created_at desc);

-- Permisos de tabla para PostgREST (las políticas RLS siguen controlando fila por fila)
grant usage on schema public to anon, authenticated;
grant select, insert on public.workers to anon, authenticated;
grant update, delete on public.workers to authenticated;
grant insert on public.clients, public.service_requests, public.worker_private to anon, authenticated;
grant select, update, delete on public.clients, public.service_requests, public.worker_private to authenticated;
grant select on public.admins to authenticated;

-- ============================================================================
-- 6. Datos semilla iniciales (Lima, Perú — 5 categorías del backlog)
-- Incluye perfiles con datos faltantes intencionales para validar HU-05 y HU-06
-- ============================================================================
insert into public.workers (
  code, full_name, role_title, category, district, experience_years,
  hourly_rate, availability, rating, completed_services, specialties,
  bio, avatar_emoji, card_theme, work_whatsapp, is_verified, verification_note, status
)
select * from (values
  (
    '#001', 'María Rojas', 'Especialista en limpieza del hogar', 'limpieza', 'Miraflores', 3,
    45.00, 'Lun a Sáb · Mañanas', 4.9, 128, array['Cocina', 'Baños', 'Planchado'],
    'Enfocada en departamentos y casas familiares. Orden meticuloso y puntualidad.',
    '👩🏻', 'warm', '51987654321', true, 'Identidad validada por Hogaria', 'approved'
  ),
  (
    '#002', 'Rosa Medina', 'Limpieza profunda y desinfección', 'limpieza', 'San Borja', 5,
    55.00, 'Mar a Dom · Todo el día', 5.0, 204, array['Limpieza profunda', 'Vidrios', 'Desinfección'],
    'Experiencia en mudanzas, limpieza post-remodelación y oficinas pequeñas.',
    '👩🏽', 'mint', '51987654322', true, 'Identidad validada por Hogaria', 'approved'
  ),
  (
    '#003', 'Camila Quispe', 'Niñera con formación en estimulación', 'nineras', 'Surco', 4,
    50.00, 'Lun a Vie · Tardes y noches', 4.9, 92, array['Recién nacidos', 'Tareas escolares', 'Primeros auxilios'],
    'Cuidado paciente y creativo para niños de 1 a 10 años. Referencias disponibles.',
    '👩🏻', 'lavender', '51987654323', true, 'Identidad validada por Hogaria', 'approved'
  ),
  (
    '#004', 'Lucía Vargas', 'Cuidado infantil por horas y fines de semana', 'nineras', 'San Isidro', 2,
    null::numeric, null::text, null::numeric, 0, array['Juegos didácticos', 'Fines de semana'],
    'Estudiante de educación inicial disponible para apoyo puntual a familias.',
    '👩🏽', 'warm', '51987654324', false, null::text, 'approved'
  ),
  (
    '#005', 'Alex Paredes', 'Paseador y cuidador de mascotas', 'mascotas', 'Miraflores', 3,
    40.00, 'Todos los días · 7am a 6pm', 4.8, 86, array['Paseos largos', 'Baño en casa', 'Perros grandes'],
    'Amante de los animales, envío fotos y ubicación durante cada paseo.',
    '🧑🏽', 'mint', '51987654325', true, 'Identidad validada por Hogaria', 'approved'
  ),
  (
    '#006', 'Diego Salazar', 'Cuidado de gatos y mascotas senior', 'mascotas', 'Barranco', 2,
    38.00, null::text, 4.7, 31, array['Gatos', 'Medicación oral', 'Visitas a domicilio'],
    'Atención tranquila para mascotas que prefieren quedarse en casa.',
    '🧑🏻', 'lavender', '51987654326', false, null::text, 'approved'
  ),
  (
    '#007', 'Elena Huamán', 'Cocina casera y menú semanal (meal prep)', 'cocina', 'Jesús María', 6,
    60.00, 'Lun, Mié y Vie · Mañanas', 5.0, 145, array['Menú semanal', 'Comida criolla', 'Opciones saludables'],
    'Preparo almuerzos para toda la semana dejando tu cocina limpia y organizada.',
    '👩🏽', 'warm', '51987654327', true, 'Identidad validada por Hogaria', 'approved'
  ),
  (
    '#008', 'Carlos Mendoza', 'Apoyo integral para reuniones y eventos', 'eventos', 'La Molina', 4,
    65.00, 'Vie a Dom · Tardes y noches', 4.8, 64, array['Atención de invitados', 'Barra básica', 'Orden post-evento'],
    'Servicio atento para cumpleaños, cenas en casa y reuniones corporativas.',
    '🧑🏽', 'mint', '51987654328', true, 'Identidad validada por Hogaria', 'approved'
  )
) as v(
  code, full_name, role_title, category, district, experience_years,
  hourly_rate, availability, rating, completed_services, specialties,
  bio, avatar_emoji, card_theme, work_whatsapp, is_verified, verification_note, status
)
where not exists (select 1 from public.workers limit 1);

-- ============================================================================
-- 7. IMPORTANTE: Ejecuta esta línea cambiando el correo por tu usuario admin
-- ============================================================================
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'TU_CORREO_ADMIN@EJEMPLO.COM'
-- on conflict do nothing;
