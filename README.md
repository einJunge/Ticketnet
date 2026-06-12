# Sistema de Tickets — Departamento de Informática

Sistema web de gestión de tickets de soporte técnico. Stack 100% frontend (HTML, CSS, JavaScript vanilla con módulos ES) + **Supabase** como backend (Auth, Base de datos PostgreSQL, Storage, Realtime).

Notificaciones por **WhatsApp** mediante enlaces `wa.me` (click-to-chat, sin costo ni API), con una Edge Function de **Twilio** preparada (no activa) para automatización futura.

---

## 1. Estructura del proyecto

```
ticket-system/
├── index.html              → Login / Registro
├── dashboard.html          → Panel de estadísticas
├── tickets.html             → Listado de tickets con filtros
├── nuevo-ticket.html        → Crear ticket
├── ticket.html               → Detalle de ticket (comentarios, historial, adjuntos)
├── admin.html                → Administración (usuarios, categorías, log de notificaciones)
├── css/
│   └── style.css
├── js/
│   ├── config.js            → Configuración de Supabase y constantes
│   ├── auth.js               → Login, registro, sesión, roles
│   ├── sidebar.js            → Navegación lateral
│   ├── tickets.js             → CRUD de tickets, comentarios, adjuntos
│   ├── admin.js               → Funciones de administración
│   └── notificaciones.js      → Notificaciones WhatsApp (wa.me)
└── supabase/
    ├── schema.sql             → Esquema completo (tablas, RLS, triggers, vistas)
    └── functions/
        └── send-whatsapp/     → Edge Function Twilio (no activa, lista para futuro)
```

---

## 2. Configuración de Supabase

### 2.1 Crear proyecto
1. Ve a [supabase.com](https://supabase.com) y crea un nuevo proyecto (plan gratuito es suficiente para iniciar).
2. Anota la **URL del proyecto** y la **clave anon (pública)** desde `Project Settings > API`.

### 2.2 Ejecutar el esquema
1. Abre el **SQL Editor** dentro de Supabase.
2. Copia y ejecuta todo el contenido de `supabase/schema.sql`.
   - Esto crea las tablas, triggers, políticas RLS, la vista de estadísticas y el bucket de almacenamiento `adjuntos-tickets`.

### 2.3 Configurar el frontend
Edita `js/config.js` y reemplaza:

```javascript
export const SUPABASE_URL = 'https://TU-PROYECTO.supabase.co';
export const SUPABASE_ANON_KEY = 'TU-ANON-KEY-PUBLICA';
export const WHATSAPP_SOPORTE = '50212345678'; // número de soporte, formato internacional sin '+'
```

### 2.4 Confirmación de correo (opcional)
Por defecto Supabase requiere confirmar el correo al registrarse. Para pruebas rápidas:
- Ve a `Authentication > Providers > Email` y desactiva "Confirm email", **o**
- Confirma manualmente los usuarios desde `Authentication > Users`.

### 2.4.1 Solución de problemas de login/registro

**Error "email rate limit exceeded":**
Supabase, en el plan gratuito, limita drásticamente el envío de correos (confirmación, recuperación de contraseña) — normalmente unos pocos por hora usando su servidor SMTP compartido. Si ves este error al registrar usuarios de prueba:

1. Ve a `Authentication > Providers > Email` en el dashboard de Supabase.
2. **Desactiva "Confirm email"**. Esto permite que los usuarios queden activos inmediatamente al registrarse, sin enviar ningún correo.
3. Si ya intentaste registrar varias cuentas y fallaron por este límite, espera unos minutos antes de reintentar, o revisa `Authentication > Users` — es posible que algunas cuentas SÍ se hayan creado pero queden "Unconfirmed".
4. Para producción, configura un proveedor SMTP propio en `Authentication > Providers > Email > SMTP Settings` (por ejemplo, usando una cuenta de Gmail/Outlook con contraseña de aplicación, o un servicio como Resend/SendGrid) — esto elimina el límite del SMTP compartido de Supabase.

**"No me acepta las credenciales" al iniciar sesión después de registrarme:**
Esto casi siempre ocurre porque la cuenta quedó en estado **"Unconfirmed"** (no confirmada) — Supabase rechaza el login hasta que el correo se confirma, pero si el correo de confirmación nunca llegó (por el rate limit), el usuario queda bloqueado sin saberlo.

Soluciones:
- **Opción A (recomendada para desarrollo):** desactiva "Confirm email" como se indicó arriba. Las cuentas nuevas funcionarán de inmediato. Las cuentas ya creadas que quedaron "Unconfirmed" deberás confirmarlas manualmente (Opción B) una sola vez.
- **Opción B:** en `Authentication > Users`, busca el usuario, abre el menú de opciones (⋮) y selecciona **"Confirm email"** manualmente. Después de esto, el login funcionará con la contraseña que se usó al registrarse.
- Verifica también que `js/config.js` tenga la **URL y anon key correctas** de tu proyecto — una key incorrecta produce errores de credenciales aunque el usuario sí exista.

### 2.5 Crear el primer administrador
1. Registra una cuenta normal desde `index.html` (pestaña "Crear cuenta").
2. En el SQL Editor de Supabase, ejecuta:

```sql
update perfiles set rol = 'admin' where email = 'tu_correo@dominio.com';
```

3. Cierra sesión y vuelve a iniciar sesión. Verás la opción **Administración** en el menú lateral.

---

## 3. Roles del sistema

| Rol      | Permisos |
|----------|----------|
| **Usuario**  | Crea tickets, ve solo los suyos, comenta, sube adjuntos, califica atención al resolver |
| **Técnico**  | Ve los tickets **asignados a él** y los **sin asignar** (puede autoasignarse), cambia estado/prioridad, agrega notas internas |
| **Admin**    | Ve **todos** los tickets y usuarios, gestiona roles, categorías, reasigna tickets entre técnicos y log de notificaciones |

> Si ya ejecutaste `schema.sql` con una versión anterior, aplica `supabase/migracion_visibilidad_tecnicos.sql` en el SQL Editor para actualizar las políticas de visibilidad sin perder datos.

---

## 4. Notificaciones por WhatsApp (wa.me)

El sistema genera enlaces tipo:

```
https://wa.me/50212345678?text=Mensaje%20prellenado
```

**Comportamiento actual:**
- Al crear un ticket → se registra una notificación y se ofrece un botón para abrir WhatsApp con mensaje prellenado hacia el número de soporte.
- Al cambiar el estado de un ticket → el técnico puede pulsar "Notificar al usuario" para abrir WhatsApp con el número del solicitante y un mensaje prellenado.
- Al comentar → se registra la notificación; el técnico puede notificar manualmente.
- Todas las notificaciones quedan registradas en `notificaciones_log`, visibles en **Administración > Notificaciones**.

Este modo **no requiere API ni costos**, pero requiere un clic manual para enviar cada mensaje (WhatsApp no permite envío 100% automático sin su API oficial).

### 4.1 Activar envío automático con Twilio (futuro)
1. Crea una cuenta en [Twilio](https://www.twilio.com/whatsapp) y habilita WhatsApp (Sandbox o número de producción aprobado por Meta).
2. Despliega la función incluida:

```bash
supabase secrets set TWILIO_ACCOUNT_SID=xxxx
supabase secrets set TWILIO_AUTH_TOKEN=xxxx
supabase secrets set TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
supabase functions deploy send-whatsapp
```

3. En `supabase/functions/send-whatsapp/index.ts`, elimina el bloque marcado como "DESACTIVADO" y descomenta el código de Twilio.
4. En `js/notificaciones.js`, agrega la función `enviarWhatsAppTwilio()` (plantilla incluida en comentarios) y reemplaza las llamadas a `generarEnlaceWhatsApp()` donde quieras envío automático.

---

## 5. Almacenamiento de adjuntos

Los archivos se guardan en el bucket privado `adjuntos-tickets` de Supabase Storage, organizados por `ticket_id/`. El acceso se controla mediante URLs firmadas con expiración de 1 hora, generadas al hacer clic en "Abrir".

---

## 6. Despliegue

Al ser un sitio estático, puede desplegarse en cualquier hosting que sirva archivos HTML/CSS/JS:

- **Netlify / Vercel**: arrastra la carpeta o conecta el repositorio Git.
- **GitHub Pages**: sube el contenido a un repositorio y activa Pages.
- **Hosting compartido**: sube todos los archivos vía FTP a la raíz del dominio.

No se requiere build step ni Node.js en producción — todo corre directamente en el navegador.

---

## 7. Funcionalidades incluidas

- ✅ Autenticación multiusuario (login/registro) con roles
- ✅ CRUD completo de tickets (crear, ver, actualizar estado/prioridad, eliminar)
- ✅ Categorías administrables
- ✅ Comentarios tipo chat, incluyendo notas internas (solo staff)
- ✅ Adjuntos (capturas, logs) vía Supabase Storage
- ✅ Historial/auditoría automática de cambios (timeline)
- ✅ Asignación de técnicos
- ✅ Filtros y búsqueda en listado de tickets
- ✅ Dashboard con estadísticas en vivo (Realtime)
- ✅ Encuesta de satisfacción al cerrar ticket
- ✅ Notificaciones WhatsApp vía wa.me + log de auditoría
- ✅ Edge Function Twilio preparada para automatización futura
- ✅ Diseño responsive (escritorio y móvil)
- ✅ Row Level Security (RLS) en todas las tablas

---

## 8. Próximos pasos sugeridos

- Activar Twilio para notificaciones automáticas sin intervención manual.
- Agregar SLA con alertas de vencimiento (columna `sla_limite` + cron/Edge Function).
- Exportar reportes a PDF/Excel desde el dashboard.
- Agregar base de conocimiento / FAQ vinculada a categorías.
