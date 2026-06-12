-- ============================================================
-- SISTEMA DE TICKETS - DEPARTAMENTO DE INFORMÁTICA
-- Esquema completo para Supabase (PostgreSQL)
-- ============================================================

-- ---------- TABLA: perfiles ----------
-- Extiende auth.users con datos de rol y contacto
create table perfiles (
  id uuid references auth.users(id) on delete cascade primary key,
  nombre text not null,
  email text not null,
  telefono text, -- formato internacional sin '+', ej: 50212345678
  rol text not null default 'usuario' check (rol in ('usuario','tecnico','admin')),
  activo boolean default true,
  creado_en timestamptz default now()
);

-- ---------- TABLA: categorias ----------
create table categorias (
  id serial primary key,
  nombre text not null unique,
  descripcion text,
  activo boolean default true
);

insert into categorias (nombre, descripcion) values
  ('Hardware', 'Problemas con equipos físicos, impresoras, periféricos'),
  ('Software', 'Instalación, errores o configuración de programas'),
  ('Red / Conectividad', 'Internet, WiFi, VPN, red local'),
  ('Cuentas y Accesos', 'Usuarios, contraseñas, permisos'),
  ('Correo Electrónico', 'Problemas con cuentas de correo'),
  ('Otro', 'Solicitudes generales no clasificadas');

-- ---------- TABLA: tickets ----------
create table tickets (
  id serial primary key,
  titulo text not null,
  descripcion text not null,
  categoria_id int references categorias(id),
  prioridad text not null default 'media' check (prioridad in ('baja','media','alta','urgente')),
  estado text not null default 'abierto' check (estado in ('abierto','en_proceso','pendiente','resuelto','cerrado','reabierto')),
  usuario_id uuid references perfiles(id) not null,
  tecnico_id uuid references perfiles(id),
  satisfaccion int check (satisfaccion between 1 and 5),
  creado_en timestamptz default now(),
  actualizado_en timestamptz default now(),
  cerrado_en timestamptz
);

-- ---------- TABLA: comentarios ----------
create table comentarios (
  id serial primary key,
  ticket_id int references tickets(id) on delete cascade not null,
  usuario_id uuid references perfiles(id) not null,
  mensaje text not null,
  es_interno boolean default false, -- solo visible para técnicos/admin
  creado_en timestamptz default now()
);

-- ---------- TABLA: adjuntos ----------
create table adjuntos (
  id serial primary key,
  ticket_id int references tickets(id) on delete cascade not null,
  nombre_archivo text not null,
  ruta_storage text not null,
  subido_por uuid references perfiles(id) not null,
  creado_en timestamptz default now()
);

-- ---------- TABLA: historial_tickets (auditoría) ----------
create table historial_tickets (
  id serial primary key,
  ticket_id int references tickets(id) on delete cascade not null,
  usuario_id uuid references perfiles(id),
  accion text not null, -- 'creado','asignado','cambio_estado','cambio_prioridad','cerrado','reabierto'
  valor_anterior text,
  valor_nuevo text,
  creado_en timestamptz default now()
);

-- ---------- TABLA: notificaciones_log ----------
create table notificaciones_log (
  id serial primary key,
  ticket_id int references tickets(id) on delete cascade,
  tipo text not null default 'whatsapp', -- whatsapp | email (futuro)
  destinatario text,
  mensaje text,
  estado text default 'enviado', -- enviado | error | pendiente
  creado_en timestamptz default now()
);

-- ============================================================
-- FUNCIONES Y TRIGGERS
-- ============================================================

-- Crear perfil automáticamente al registrarse un usuario
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.perfiles (id, nombre, email, telefono, rol)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email,'@',1)),
    new.email,
    new.raw_user_meta_data->>'telefono',
    'usuario'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Actualizar timestamp 'actualizado_en' en cada update de ticket
create or replace function public.actualizar_timestamp_ticket()
returns trigger as $$
begin
  new.actualizado_en = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_actualizar_ticket
  before update on tickets
  for each row execute procedure public.actualizar_timestamp_ticket();

-- Registrar historial automático en cambios de estado/prioridad/asignación
create or replace function public.registrar_historial_ticket()
returns trigger as $$
begin
  if old.estado is distinct from new.estado then
    insert into historial_tickets (ticket_id, usuario_id, accion, valor_anterior, valor_nuevo)
    values (new.id, auth.uid(), 'cambio_estado', old.estado, new.estado);
    if new.estado = 'cerrado' then
      new.cerrado_en = now();
    end if;
  end if;

  if old.prioridad is distinct from new.prioridad then
    insert into historial_tickets (ticket_id, usuario_id, accion, valor_anterior, valor_nuevo)
    values (new.id, auth.uid(), 'cambio_prioridad', old.prioridad, new.prioridad);
  end if;

  if old.tecnico_id is distinct from new.tecnico_id then
    insert into historial_tickets (ticket_id, usuario_id, accion, valor_anterior, valor_nuevo)
    values (new.id, auth.uid(), 'asignado', old.tecnico_id::text, new.tecnico_id::text);
  end if;

  return new;
end;
$$ language plpgsql security definer;

create trigger trg_historial_ticket
  before update on tickets
  for each row execute procedure public.registrar_historial_ticket();

-- Historial al crear ticket
create or replace function public.registrar_creacion_ticket()
returns trigger as $$
begin
  insert into historial_tickets (ticket_id, usuario_id, accion, valor_nuevo)
  values (new.id, new.usuario_id, 'creado', new.estado);
  return new;
end;
$$ language plpgsql security definer;

create trigger trg_creacion_ticket
  after insert on tickets
  for each row execute procedure public.registrar_creacion_ticket();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table perfiles enable row level security;
alter table categorias enable row level security;
alter table tickets enable row level security;
alter table comentarios enable row level security;
alter table adjuntos enable row level security;
alter table historial_tickets enable row level security;
alter table notificaciones_log enable row level security;

-- Función helper: rol del usuario actual
create or replace function public.rol_actual()
returns text as $$
  select rol from perfiles where id = auth.uid();
$$ language sql stable security definer;

-- ---------- PERFILES ----------
create policy "ver perfiles" on perfiles for select
  using (auth.uid() = id or rol_actual() in ('tecnico','admin'));

create policy "actualizar propio perfil" on perfiles for update
  using (auth.uid() = id or rol_actual() = 'admin');

create policy "admin inserta perfiles" on perfiles for insert
  with check (rol_actual() = 'admin' or auth.uid() = id);

-- ---------- CATEGORIAS ----------
create policy "todos ven categorias" on categorias for select
  using (true);

create policy "admin gestiona categorias" on categorias for all
  using (rol_actual() = 'admin')
  with check (rol_actual() = 'admin');

-- ---------- TICKETS ----------
-- Visibilidad:
--   - usuario: solo sus propios tickets
--   - tecnico: tickets asignados a él, o sin asignar (tecnico_id is null)
--   - admin: todos los tickets
create policy "ver tickets segun rol" on tickets for select
  using (
    usuario_id = auth.uid()
    or tecnico_id = auth.uid()
    or (rol_actual() = 'tecnico' and tecnico_id is null)
    or rol_actual() = 'admin'
  );

create policy "usuarios crean tickets" on tickets for insert
  with check (usuario_id = auth.uid());

create policy "actualizar tickets segun rol" on tickets for update
  using (
    rol_actual() = 'admin'
    or tecnico_id = auth.uid()
    or (rol_actual() = 'tecnico' and tecnico_id is null)
    or (usuario_id = auth.uid() and estado in ('resuelto','reabierto'))
  );

create policy "admin elimina tickets" on tickets for delete
  using (rol_actual() = 'admin');

-- ---------- COMENTARIOS ----------
create policy "ver comentarios" on comentarios for select
  using (
    (es_interno = false and exists (
      select 1 from tickets t where t.id = ticket_id
      and (
        t.usuario_id = auth.uid()
        or t.tecnico_id = auth.uid()
        or (rol_actual() = 'tecnico' and t.tecnico_id is null)
        or rol_actual() = 'admin'
      )
    ))
    or (es_interno = true and (
      rol_actual() = 'admin'
      or exists (
        select 1 from tickets t where t.id = ticket_id
        and (t.tecnico_id = auth.uid() or (rol_actual() = 'tecnico' and t.tecnico_id is null))
      )
    ))
  );

create policy "crear comentarios" on comentarios for insert
  with check (
    exists (
      select 1 from tickets t where t.id = ticket_id
      and (
        t.usuario_id = auth.uid()
        or t.tecnico_id = auth.uid()
        or (rol_actual() = 'tecnico' and t.tecnico_id is null)
        or rol_actual() = 'admin'
      )
    )
    and (es_interno = false or rol_actual() in ('tecnico','admin'))
  );

-- ---------- ADJUNTOS ----------
create policy "ver adjuntos" on adjuntos for select
  using (
    exists (
      select 1 from tickets t where t.id = ticket_id
      and (
        t.usuario_id = auth.uid()
        or t.tecnico_id = auth.uid()
        or (rol_actual() = 'tecnico' and t.tecnico_id is null)
        or rol_actual() = 'admin'
      )
    )
  );

create policy "subir adjuntos" on adjuntos for insert
  with check (
    exists (
      select 1 from tickets t where t.id = ticket_id
      and (
        t.usuario_id = auth.uid()
        or t.tecnico_id = auth.uid()
        or (rol_actual() = 'tecnico' and t.tecnico_id is null)
        or rol_actual() = 'admin'
      )
    )
  );

-- ---------- HISTORIAL ----------
create policy "ver historial" on historial_tickets for select
  using (
    exists (
      select 1 from tickets t where t.id = ticket_id
      and (
        t.usuario_id = auth.uid()
        or t.tecnico_id = auth.uid()
        or (rol_actual() = 'tecnico' and t.tecnico_id is null)
        or rol_actual() = 'admin'
      )
    )
  );

-- ---------- NOTIFICACIONES LOG ----------
create policy "ver notificaciones" on notificaciones_log for select
  using (rol_actual() in ('tecnico','admin'));

create policy "insertar notificaciones" on notificaciones_log for insert
  with check (true);

-- ============================================================
-- STORAGE: bucket para adjuntos
-- ============================================================
-- Ejecutar en el dashboard de Supabase (Storage) o vía SQL:
insert into storage.buckets (id, name, public)
values ('adjuntos-tickets', 'adjuntos-tickets', false)
on conflict do nothing;

create policy "ver adjuntos storage"
on storage.objects for select
using (
  bucket_id = 'adjuntos-tickets'
  and auth.role() = 'authenticated'
);

create policy "subir adjuntos storage"
on storage.objects for insert
with check (
  bucket_id = 'adjuntos-tickets'
  and auth.role() = 'authenticated'
);

-- ============================================================
-- VISTA: estadísticas para dashboard
-- ============================================================
create or replace view vista_estadisticas as
select
  count(*) as total_tickets,
  count(*) filter (where estado = 'abierto') as abiertos,
  count(*) filter (where estado = 'en_proceso') as en_proceso,
  count(*) filter (where estado = 'pendiente') as pendientes,
  count(*) filter (where estado = 'resuelto') as resueltos,
  count(*) filter (where estado = 'cerrado') as cerrados,
  count(*) filter (where prioridad = 'urgente' and estado not in ('resuelto','cerrado')) as urgentes_abiertos
from tickets;

-- ============================================================
-- NOTA IMPORTANTE: PRIMER USUARIO ADMIN
-- ============================================================
-- Después de registrar tu primer usuario desde la app, ejecuta:
--
-- update perfiles set rol = 'admin' where email = 'tu_correo@dominio.com';
--
-- ============================================================
