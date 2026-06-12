// ============================================================
// EDGE FUNCTION: send-whatsapp (Twilio) — NO ACTIVA
// ============================================================
// Esta función queda preparada para una futura implementación de
// envío automático de WhatsApp vía Twilio. Actualmente el sistema
// usa enlaces wa.me (click-to-chat) desde el frontend, por lo que
// esta función NO es necesaria para el funcionamiento básico.
//
// PARA ACTIVARLA:
// 1. Crear cuenta en Twilio y habilitar WhatsApp (Sandbox o número aprobado)
// 2. Configurar variables de entorno en Supabase:
//      supabase secrets set TWILIO_ACCOUNT_SID=xxxx
//      supabase secrets set TWILIO_AUTH_TOKEN=xxxx
//      supabase secrets set TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
// 3. Desplegar: supabase functions deploy send-whatsapp
// 4. Descomentar el código de abajo y eliminar el "return" temprano
// 5. En js/notificaciones.js, usar enviarWhatsAppTwilio() en lugar
//    de generarEnlaceWhatsApp()
// ============================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

serve(async (req: Request) => {
  // --- DESACTIVADO: elimina este bloque para activar ---
  return new Response(
    JSON.stringify({ status: "disabled", message: "Función no activa. Ver comentarios en el código." }),
    { headers: { "Content-Type": "application/json" }, status: 200 }
  );
  // --- FIN BLOQUE DESACTIVADO ---

  /*
  const { to, body } = await req.json();

  const accountSid = Deno.env.get("TWILIO_ACCOUNT_SID");
  const authToken = Deno.env.get("TWILIO_AUTH_TOKEN");
  const from = Deno.env.get("TWILIO_WHATSAPP_FROM");

  const credentials = btoa(`${accountSid}:${authToken}`);

  const resp = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        "Authorization": `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        From: from!,
        To: to,
        Body: body,
      }),
    }
  );

  const data = await resp.json();
  return new Response(JSON.stringify(data), {
    headers: { "Content-Type": "application/json" },
  });
  */
});
