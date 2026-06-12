-- ============================================================
-- MIGRACIÓN: Ajuste de visibilidad para técnicos
-- ============================================================
-- Ejecuta este script SOLO SI ya corriste schema.sql anteriormente
-- y quieres actualizar las políticas sin recrear las tablas.
--
-- Nuevo comportamiento:
--   - usuario: solo sus propios tickets (sin cambios)
--   - tecnico: tickets asignados a él, o sin asignar (tecnico_id is null)
--   - admin: todos los tickets (sin cambios)
-- ============================================================

-- ---------- TICKETS ----------
drop policy if exists "ver tickets segun rol" on tickets;
create policy "ver tickets segun rol" on tickets for select
  using (
    usuario_id = auth.uid()
    or tecnico_id = auth.uid()
    or (rol_actual() = 'tecnico' and tecnico_id is null)
    or rol_actual() = 'admin'
  );

drop policy if exists "actualizar tickets segun rol" on tickets;
create policy "actualizar tickets segun rol" on tickets for update
  using (
    rol_actual() = 'admin'
    or tecnico_id = auth.uid()
    or (rol_actual() = 'tecnico' and tecnico_id is null)
    or (usuario_id = auth.uid() and estado in ('resuelto','reabierto'))
  );

-- ---------- COMENTARIOS ----------
drop policy if exists "ver comentarios" on comentarios;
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

drop policy if exists "crear comentarios" on comentarios;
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
drop policy if exists "ver adjuntos" on adjuntos;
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

drop policy if exists "subir adjuntos" on adjuntos;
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
drop policy if exists "ver historial" on historial_tickets;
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
