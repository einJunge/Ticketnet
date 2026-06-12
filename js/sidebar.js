// ============================================================
// SIDEBAR / NAVEGACIÓN
// ============================================================
import { obtenerPerfil, pintarUsuarioHeader, cerrarSesion } from './auth.js';

/**
 * Renderiza el sidebar dentro de #sidebar-container y marca el link activo.
 * @param {string} paginaActual - nombre del archivo actual (ej: 'dashboard.html')
 */
export async function renderSidebar(paginaActual) {
  const perfil = await obtenerPerfil();
  const esTecnicoOAdmin = perfil && ['tecnico', 'admin'].includes(perfil.rol);
  const esAdmin = perfil && perfil.rol === 'admin';

  const links = [
    { href: 'dashboard.html', icon: '📊', label: 'Dashboard', show: true },
    { href: 'tickets.html', icon: '🎫', label: esTecnicoOAdmin ? 'Todos los tickets' : 'Mis tickets', show: true },
    { href: 'nuevo-ticket.html', icon: '➕', label: 'Nuevo ticket', show: true },
    { href: 'admin.html', icon: '⚙️', label: 'Administración', show: esAdmin },
  ];

  const container = document.getElementById('sidebar-container');
  if (!container) return;

  container.innerHTML = `
    <div class="logo">TICKET<span>/IT</span></div>
    <div class="logo-sub">Soporte Informático</div>
    <nav>
      ${links.filter(l => l.show).map(l => `
        <a href="${l.href}" class="nav-link ${l.href === paginaActual ? 'active' : ''}">
          <span class="icon">${l.icon}</span> ${l.label}
        </a>
      `).join('')}
    </nav>
    <div class="sidebar-footer">
      <button class="btn-logout" id="btn-cerrar-sesion">Cerrar sesión</button>
    </div>
  `;

  document.getElementById('btn-cerrar-sesion').addEventListener('click', cerrarSesion);

  await pintarUsuarioHeader();
  return perfil;
}
