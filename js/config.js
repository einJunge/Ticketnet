// ============================================================
// CONFIGURACIÓN GLOBAL Y CLIENTE SUPABASE
// ============================================================
// IMPORTANTE: reemplaza estos valores con los de tu proyecto Supabase
// (Project Settings > API)

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPABASE_URL = 'https://orkkwpjvyaxukjdzjsuu.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ya2t3cGp2eWF4dWtqZHpqc3V1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzOTI2NjEsImV4cCI6MjA5MDk2ODY2MX0.Tm6z-LB156niABM2nz-z1tRuMH6DfKd6TP6hsZjTDOU';

// Número de WhatsApp del departamento de informática (formato internacional, sin '+')
// Ejemplo Guatemala: 502 + número => 50212345678
export const WHATSAPP_SOPORTE = '50244601492';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================================
// CONSTANTES COMPARTIDAS
// ============================================================

export const ESTADOS = {
  abierto:     { label: 'Abierto',      color: '#3b82f6' },
  en_proceso:  { label: 'En proceso',   color: '#f59e0b' },
  pendiente:   { label: 'Pendiente',    color: '#a855f7' },
  resuelto:    { label: 'Resuelto',     color: '#10b981' },
  cerrado:     { label: 'Cerrado',      color: '#6b7280' },
  reabierto:   { label: 'Reabierto',    color: '#ef4444' },
};

export const PRIORIDADES = {
  baja:    { label: 'Baja',    color: '#10b981' },
  media:   { label: 'Media',   color: '#3b82f6' },
  alta:    { label: 'Alta',    color: '#f59e0b' },
  urgente: { label: 'Urgente', color: '#ef4444' },
};

export const ROLES = {
  usuario: 'Usuario',
  tecnico: 'Técnico',
  admin: 'Administrador',
};
