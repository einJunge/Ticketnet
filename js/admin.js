// ============================================================
// FUNCIONES DE ADMINISTRACIÓN
// ============================================================
import { supabase } from './config.js';

// ---------- USUARIOS / PERFILES ----------
export async function obtenerUsuarios() {
  const { data, error } = await supabase
    .from('perfiles')
    .select('*')
    .order('creado_en', { ascending: false });
  if (error) console.error('Error obteniendo usuarios:', error);
  return data || [];
}

export async function actualizarUsuario(id, cambios) {
  const { data, error } = await supabase
    .from('perfiles')
    .update(cambios)
    .eq('id', id)
    .select()
    .single();
  if (error) console.error('Error actualizando usuario:', error);
  return { data, error };
}

// ---------- CATEGORÍAS ----------
export async function obtenerTodasCategorias() {
  const { data, error } = await supabase
    .from('categorias')
    .select('*')
    .order('nombre');
  if (error) console.error('Error obteniendo categorías:', error);
  return data || [];
}

export async function crearCategoria({ nombre, descripcion }) {
  const { data, error } = await supabase
    .from('categorias')
    .insert({ nombre, descripcion })
    .select()
    .single();
  if (error) console.error('Error creando categoría:', error);
  return { data, error };
}

export async function actualizarCategoria(id, cambios) {
  const { data, error } = await supabase
    .from('categorias')
    .update(cambios)
    .eq('id', id)
    .select()
    .single();
  if (error) console.error('Error actualizando categoría:', error);
  return { data, error };
}

export async function eliminarCategoria(id) {
  const { error } = await supabase.from('categorias').delete().eq('id', id);
  if (error) console.error('Error eliminando categoría:', error);
  return { error };
}

// ---------- LOG DE NOTIFICACIONES ----------
export async function obtenerLogNotificaciones() {
  const { data, error } = await supabase
    .from('notificaciones_log')
    .select('*, ticket:ticket_id(titulo)')
    .order('creado_en', { ascending: false })
    .limit(100);
  if (error) console.error('Error obteniendo log de notificaciones:', error);
  return data || [];
}
