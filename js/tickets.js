// ============================================================
// FUNCIONES DE TICKETS
// ============================================================
import { supabase } from './config.js';

// Obtener lista de tickets según rol (RLS filtra automáticamente)
export async function obtenerTickets(filtros = {}) {
  let query = supabase
    .from('tickets')
    .select(`
      *,
      categoria:categorias(id, nombre),
      usuario:usuario_id(id, nombre, email, telefono),
      tecnico:tecnico_id(id, nombre, email)
    `)
    .order('creado_en', { ascending: false });

  if (filtros.estado) query = query.eq('estado', filtros.estado);
  if (filtros.prioridad) query = query.eq('prioridad', filtros.prioridad);
  if (filtros.categoria_id) query = query.eq('categoria_id', filtros.categoria_id);
  if (filtros.tecnico_id) query = query.eq('tecnico_id', filtros.tecnico_id);
  if (filtros.busqueda) query = query.ilike('titulo', `%${filtros.busqueda}%`);

  const { data, error } = await query;
  if (error) console.error('Error obteniendo tickets:', error);
  return data || [];
}

// Obtener un ticket por ID con relaciones completas
export async function obtenerTicket(id) {
  const { data, error } = await supabase
    .from('tickets')
    .select(`
      *,
      categoria:categorias(id, nombre),
      usuario:usuario_id(id, nombre, email, telefono),
      tecnico:tecnico_id(id, nombre, email, telefono)
    `)
    .eq('id', id)
    .single();

  if (error) console.error('Error obteniendo ticket:', error);
  return data;
}

// Crear ticket
export async function crearTicket({ titulo, descripcion, categoria_id, prioridad, usuario_id }) {
  const { data, error } = await supabase
    .from('tickets')
    .insert({ titulo, descripcion, categoria_id, prioridad, usuario_id })
    .select()
    .single();

  if (error) console.error('Error creando ticket:', error);
  return { data, error };
}

// Actualizar campos del ticket (estado, prioridad, técnico asignado, satisfacción)
export async function actualizarTicket(id, cambios) {
  const { data, error } = await supabase
    .from('tickets')
    .update(cambios)
    .eq('id', id)
    .select()
    .single();

  if (error) console.error('Error actualizando ticket:', error);
  return { data, error };
}

// Eliminar ticket (solo admin, vía RLS)
export async function eliminarTicket(id) {
  const { error } = await supabase.from('tickets').delete().eq('id', id);
  if (error) console.error('Error eliminando ticket:', error);
  return { error };
}

// ---------- CATEGORÍAS ----------
export async function obtenerCategorias() {
  const { data, error } = await supabase
    .from('categorias')
    .select('*')
    .eq('activo', true)
    .order('nombre');
  if (error) console.error('Error obteniendo categorías:', error);
  return data || [];
}

// ---------- COMENTARIOS ----------
export async function obtenerComentarios(ticketId) {
  const { data, error } = await supabase
    .from('comentarios')
    .select('*, usuario:usuario_id(id, nombre, rol)')
    .eq('ticket_id', ticketId)
    .order('creado_en', { ascending: true });

  if (error) console.error('Error obteniendo comentarios:', error);
  return data || [];
}

export async function crearComentario({ ticket_id, usuario_id, mensaje, es_interno = false }) {
  const { data, error } = await supabase
    .from('comentarios')
    .insert({ ticket_id, usuario_id, mensaje, es_interno })
    .select('*, usuario:usuario_id(id, nombre, rol)')
    .single();

  if (error) console.error('Error creando comentario:', error);
  return { data, error };
}

// ---------- HISTORIAL ----------
export async function obtenerHistorial(ticketId) {
  const { data, error } = await supabase
    .from('historial_tickets')
    .select('*, usuario:usuario_id(nombre)')
    .eq('ticket_id', ticketId)
    .order('creado_en', { ascending: false });

  if (error) console.error('Error obteniendo historial:', error);
  return data || [];
}

// ---------- ADJUNTOS ----------
export async function subirAdjunto(ticketId, file, usuarioId) {
  const ext = file.name.split('.').pop();
  const path = `${ticketId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('adjuntos-tickets')
    .upload(path, file);

  if (uploadError) {
    console.error('Error subiendo archivo:', uploadError);
    return { error: uploadError };
  }

  const { data, error } = await supabase
    .from('adjuntos')
    .insert({
      ticket_id: ticketId,
      nombre_archivo: file.name,
      ruta_storage: path,
      subido_por: usuarioId,
    })
    .select()
    .single();

  if (error) console.error('Error registrando adjunto:', error);
  return { data, error };
}

export async function obtenerAdjuntos(ticketId) {
  const { data, error } = await supabase
    .from('adjuntos')
    .select('*')
    .eq('ticket_id', ticketId)
    .order('creado_en', { ascending: false });

  if (error) console.error('Error obteniendo adjuntos:', error);
  return data || [];
}

export async function obtenerUrlAdjunto(path) {
  const { data, error } = await supabase.storage
    .from('adjuntos-tickets')
    .createSignedUrl(path, 3600); // 1 hora

  if (error) {
    console.error('Error generando URL:', error);
    return null;
  }
  return data.signedUrl;
}

// ---------- ESTADÍSTICAS ----------
export async function obtenerEstadisticas() {
  const { data, error } = await supabase.from('vista_estadisticas').select('*').single();
  if (error) {
    console.error('Error obteniendo estadísticas:', error);
    return null;
  }
  return data;
}

// ---------- TÉCNICOS (para asignación) ----------
export async function obtenerTecnicos() {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, email')
    .in('rol', ['tecnico', 'admin'])
    .eq('activo', true)
    .order('nombre');

  if (error) console.error('Error obteniendo técnicos:', error);
  return data || [];
}

// ---------- SUSCRIPCIÓN REALTIME ----------
export function suscribirCambiosTickets(callback) {
  return supabase
    .channel('tickets-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'comentarios' }, callback)
    .subscribe();
}
