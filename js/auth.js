// ============================================================
// AUTENTICACIÓN Y SESIÓN
// ============================================================
import { supabase, ROLES } from './config.js';

// Obtiene la sesión actual; redirige a login si no existe
export async function requireSession() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    window.location.href = 'index.html';
    return null;
  }
  return session;
}

// Obtiene el perfil (rol, nombre, etc.) del usuario actual
export async function obtenerPerfil() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('perfiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) {
    console.error('Error al obtener perfil:', error);
    return null;
  }
  return data;
}

// Restringe el acceso a una página según rol(es) permitidos
export async function requireRol(rolesPermitidos = []) {
  const perfil = await obtenerPerfil();
  if (!perfil) {
    window.location.href = 'index.html';
    return null;
  }
  if (rolesPermitidos.length && !rolesPermitidos.includes(perfil.rol)) {
    alert('No tienes permisos para acceder a esta sección.');
    window.location.href = 'dashboard.html';
    return null;
  }
  return perfil;
}

// Cierra sesión
export async function cerrarSesion() {
  await supabase.auth.signOut();
  window.location.href = 'index.html';
}

// Pinta el nombre/rol del usuario en el header (elemento con id="usuario-info")
export async function pintarUsuarioHeader() {
  const perfil = await obtenerPerfil();
  const el = document.getElementById('usuario-info');
  if (el && perfil) {
    el.innerHTML = `
      <span class="user-name">${perfil.nombre}</span>
      <span class="user-role badge-rol badge-${perfil.rol}">${ROLES[perfil.rol] || perfil.rol}</span>
    `;
  }
  return perfil;
}

// Login
export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { data, error };
}

// Registro
export async function registrar(email, password, nombre, telefono) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { nombre, telefono },
    },
  });
  return { data, error };
}
