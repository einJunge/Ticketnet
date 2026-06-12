// ============================================================
// NOTIFICACIONES WHATSAPP
// ============================================================
// MODO ACTUAL: enlaces "Click to Chat" (wa.me) — sin costo, sin API.
// Abre WhatsApp Web/App con un mensaje prellenado para que el
// destinatario (soporte o usuario) lo envíe manualmente con un clic.
//
// MODO FUTURO: función enviarWhatsAppTwilio() queda lista para
// activar envíos automáticos vía Twilio API (requiere backend/Edge
// Function + credenciales). Ver sección al final de este archivo.

import { supabase, WHATSAPP_SOPORTE } from './config.js';

/**
 * Genera y abre un enlace wa.me con mensaje prellenado.
 * @param {string} numero - Número en formato internacional sin '+' (ej: 50212345678)
 * @param {string} mensaje - Texto del mensaje
 * @param {boolean} abrirVentana - Si true, abre el enlace en nueva pestaña
 * @returns {string} La URL generada
 */
export function generarEnlaceWhatsApp(numero, mensaje, abrirVentana = true) {
  const texto = encodeURIComponent(mensaje);
  const url = `https://wa.me/${numero}?text=${texto}`;
  if (abrirVentana) {
    window.open(url, '_blank');
  }
  return url;
}

/**
 * Notifica al departamento de soporte sobre un nuevo ticket.
 * Abre WhatsApp con un mensaje prellenado dirigido al número de soporte.
 */
export async function notificarNuevoTicket(ticket, nombreUsuario) {
  const mensaje =
    `🆕 *Nuevo Ticket #${ticket.id}*\n` +
    `Título: ${ticket.titulo}\n` +
    `Prioridad: ${ticket.prioridad.toUpperCase()}\n` +
    `Solicitante: ${nombreUsuario}\n` +
    `Descripción: ${ticket.descripcion}`;

  await registrarNotificacion(ticket.id, WHATSAPP_SOPORTE, mensaje);
  return generarEnlaceWhatsApp(WHATSAPP_SOPORTE, mensaje, false);
}

/**
 * Notifica al usuario solicitante sobre un cambio de estado en su ticket.
 * @param {object} ticket - registro del ticket
 * @param {string} telefonoUsuario - teléfono del solicitante (sin '+')
 * @param {string} nuevoEstado
 */
export async function notificarCambioEstado(ticket, telefonoUsuario, nuevoEstado) {
  if (!telefonoUsuario) return null;

  const estados = {
    abierto: 'Abierto',
    en_proceso: 'En proceso',
    pendiente: 'Pendiente',
    resuelto: 'Resuelto',
    cerrado: 'Cerrado',
    reabierto: 'Reabierto',
  };

  const mensaje =
    `🔔 *Actualización de Ticket #${ticket.id}*\n` +
    `Título: ${ticket.titulo}\n` +
    `Nuevo estado: ${estados[nuevoEstado] || nuevoEstado}\n` +
    `Puedes revisar los detalles ingresando al sistema.`;

  await registrarNotificacion(ticket.id, telefonoUsuario, mensaje);
  return generarEnlaceWhatsApp(telefonoUsuario, mensaje, false);
}

/**
 * Notifica sobre un nuevo comentario en el ticket.
 */
export async function notificarNuevoComentario(ticket, telefonoDestino, autor) {
  if (!telefonoDestino) return null;

  const mensaje =
    `💬 *Nuevo comentario en Ticket #${ticket.id}*\n` +
    `${autor} respondió en: "${ticket.titulo}"\n` +
    `Ingresa al sistema para ver el detalle.`;

  await registrarNotificacion(ticket.id, telefonoDestino, mensaje);
  return generarEnlaceWhatsApp(telefonoDestino, mensaje, false);
}

/**
 * Registra un envío de notificación en la tabla notificaciones_log
 */
async function registrarNotificacion(ticketId, destinatario, mensaje) {
  const { error } = await supabase.from('notificaciones_log').insert({
    ticket_id: ticketId,
    tipo: 'whatsapp',
    destinatario,
    mensaje,
    estado: 'enviado',
  });
  if (error) console.error('Error registrando notificación:', error);
}

// ============================================================
// FUTURO: ENVÍO AUTOMÁTICO VÍA TWILIO (NO ACTIVO)
// ============================================================
// Para activar envíos automáticos sin intervención manual:
//
// 1. Crear cuenta en Twilio + activar WhatsApp Sandbox/Sender
// 2. Crear Edge Function en Supabase (supabase/functions/send-whatsapp-twilio)
//    que reciba { to, body } y llame a la API de Twilio usando
//    TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN y TWILIO_WHATSAPP_FROM
//    como variables de entorno (Supabase secrets).
// 3. Reemplazar las llamadas a generarEnlaceWhatsApp() por:
//
// export async function enviarWhatsAppTwilio(numero, mensaje) {
//   const { data, error } = await supabase.functions.invoke('send-whatsapp-twilio', {
//     body: { to: `whatsapp:+${numero}`, body: mensaje },
//   });
//   if (error) console.error('Error Twilio:', error);
//   return data;
// }
//
// La plantilla de la Edge Function está incluida en:
// /supabase/functions/send-whatsapp/index.ts (comentada, lista para activar)
// ============================================================
