import { createClient } from "npm:@supabase/supabase-js@2";

// Panel privado del CRM de Wonkru (solo lectura del agente + cambios de Javi).
// No toca la función agente-ventas: solo lee/actualiza public.leads y lee public.leads_mensajes.
// Acceso: sesión de Supabase Auth de un email permitido que además sea admin activo en la app.

const PERMITIDOS = ["javigatillomallen92@gmail.com", "crossfitwonkru@gmail.com"];
const ORIGENES = ["https://wonkrutrainingbox.es", "https://www.wonkrutrainingbox.es", "http://localhost:8787"];
const ESTADOS = ["Nuevo", "Cualificado", "Cita propuesta", "Reserva pagada", "Asistió", "Cliente", "Perdido", "Frío"];
const MODELO_RESUMEN = "claude-haiku-5-5";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

async function usuarioPermitido(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  const email = data?.user?.email?.toLowerCase();
  if (error || !email || !PERMITIDOS.includes(email)) return null;
  const { data: m } = await db.from("memberships").select("role, status")
    .eq("user_id", data.user!.id).eq("role", "admin").eq("status", "active").limit(1);
  return m && m.length ? email : null;
}

// ¿Existe ya la columna resumen? (se añade con permiso de Javi; si no está, se resume sin guardar)
let hayResumen: boolean | null = null;
async function columnaResumen() {
  if (hayResumen !== null) return hayResumen;
  const { error } = await db.from("leads").select("resumen").limit(1);
  hayResumen = !error;
  return hayResumen;
}

const CAMPOS_LEAD = "id, nombre, telefono, anuncio_origen, objetivo, experiencia, obstaculo, estado, producto_interes, cita, reserva_pagada, stripe_pago_id, notas, ultimo_mensaje, proximo_seguimiento, derivado_a_javi, creado, actualizado, sesion, canal, cita_propuesta_en, linea, agente_activo";

async function datos() {
  const res = await columnaResumen();
  const { data: leads, error } = await db.from("leads")
    .select(CAMPOS_LEAD + (res ? ", resumen, resumen_en" : ""))
    .order("creado", { ascending: false }).limit(2000);
  if (error) throw error;
  // Número de mensajes por chat
  const { data: cuentas } = await db.from("leads_mensajes").select("sesion").limit(20000);
  const n: Record<string, number> = {};
  for (const c of cuentas ?? []) n[c.sesion] = (n[c.sesion] ?? 0) + 1;
  return { leads: (leads ?? []).map((l: any) => ({ ...l, mensajes: n[l.sesion] ?? 0 })), resumenGuardado: res, stripe: !!Deno.env.get("STRIPE_SECRET_KEY") };
}

async function actualizar(b: any) {
  if (typeof b.id !== "string") throw new Error("Falta la ficha");
  const c: Record<string, unknown> = {};
  if (b.estado !== undefined) {
    if (!ESTADOS.includes(b.estado)) throw new Error("Estado no válido");
    c.estado = b.estado;
    if (b.estado === "Reserva pagada") c.reserva_pagada = true;
  }
  for (const k of ["notas", "nombre", "telefono", "objetivo", "producto_interes"]) {
    if (b[k] !== undefined) c[k] = b[k] === null ? null : String(b[k]).slice(0, 4000);
  }
  for (const k of ["cita", "proximo_seguimiento"]) {
    if (b[k] !== undefined) {
      if (b[k] === null || b[k] === "") c[k] = null;
      else { const d = new Date(b[k]); if (isNaN(+d)) throw new Error("Fecha no válida"); c[k] = d.toISOString(); }
    }
  }
  if (typeof b.reserva_pagada === "boolean") c.reserva_pagada = b.reserva_pagada;
  if (typeof b.derivado_a_javi === "boolean") c.derivado_a_javi = b.derivado_a_javi;
  if (!Object.keys(c).length) throw new Error("Nada que cambiar");
  c.actualizado = new Date().toISOString();
  const { data, error } = await db.from("leads").update(c).eq("id", b.id).select(CAMPOS_LEAD).maybeSingle();
  if (error) throw error;
  return { lead: data };
}

function textoDe(c: any) {
  if (c && typeof c === "object" && typeof c.texto === "string") return c.texto;
  if (typeof c === "string") return c;
  if (Array.isArray(c)) return c.filter((x) => x?.type === "text").map((x) => x.text).join("\n");
  return "";
}

async function chat(sesion: string) {
  const { data, error } = await db.from("leads_mensajes").select("rol, contenido, creado, agente")
    .eq("sesion", sesion).order("id", { ascending: true }).limit(500);
  if (error) throw error;
  return (data ?? []).map((m) => ({ rol: m.rol, texto: textoDe(m.contenido), creado: m.creado, agente: m.agente ?? null })).filter((m) => m.texto);
}

async function resumir(sesion: string) {
  const clave = (Deno.env.get("ANTHROPIC_API_KEY") ?? "").trim();
  if (!clave) throw new Error("Falta la clave de Claude");
  const msgs = await chat(sesion);
  if (!msgs.length) return { resumen: "Sin mensajes todavía." };
  const texto = msgs.map((m) => `${m.rol === "user" ? "CLIENTE" : "ASISTENTE"}: ${m.texto}`).join("\n").slice(-40000);
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": clave, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: MODELO_RESUMEN,
      max_tokens: 400,
      system: "Resumes para Javi, dueño de un box de entrenamiento, el chat de su asistente de ventas con un posible cliente. Español de España, directo, máximo 4 frases cortas: quién es y qué busca, qué le preocupa o le frena, en qué quedó (cita, clase de prueba, pago, derivado) y el siguiente paso recomendado para Javi. Nunca incluyas datos de salud concretos: si salen, di solo 'tema de salud, hablarlo en persona'. Sin saludos ni títulos.",
      messages: [{ role: "user", content: `Chat:\n${texto}` }],
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) { console.error("Claude", r.status, await r.text().catch(() => "")); throw new Error("No se ha podido resumir ahora"); }
  const j = await r.json();
  const resumen = (j.content ?? []).filter((x: any) => x.type === "text").map((x: any) => x.text).join("\n").trim();
  if (await columnaResumen()) {
    await db.from("leads").update({ resumen, resumen_en: new Date().toISOString() }).eq("sesion", sesion);
  }
  return { resumen, resumen_en: new Date().toISOString() };
}

async function pagos() {
  const clave = (Deno.env.get("STRIPE_SECRET_KEY") ?? "").trim();
  if (!clave) return { conectado: false, pagos: [] };
  const lista: any[] = [];
  let desde: string | undefined;
  for (let i = 0; i < 5; i++) {
    const u = new URL("https://api.stripe.com/v1/checkout/sessions");
    u.searchParams.set("limit", "100");
    u.searchParams.set("status", "complete");
    if (desde) u.searchParams.set("starting_after", desde);
    const r = await fetch(u, { headers: { authorization: `Bearer ${clave}` }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) { console.error("Stripe", r.status, await r.text().catch(() => "")); return { conectado: true, error: "Stripe no responde o la clave no tiene permiso para leer pagos", pagos: [] }; }
    const j = await r.json();
    lista.push(...j.data);
    if (!j.has_more || !j.data.length) break;
    desde = j.data[j.data.length - 1].id;
  }
  const { data: leads } = await db.from("leads").select("id, nombre, telefono, sesion");
  const porSesion = new Map((leads ?? []).map((l) => [l.sesion, l]));
  const soloDig = (t: string) => (t ?? "").replace(/\D/g, "").slice(-9);
  const porTel = new Map((leads ?? []).filter((l) => l.telefono).map((l) => [soloDig(l.telefono), l]));
  return {
    conectado: true,
    pagos: lista.filter((s) => s.payment_status === "paid").map((s) => {
      const nombreCampo = (s.custom_fields ?? []).find((f: any) => /nombre/i.test(f.key + (f.label?.custom ?? "")))?.text?.value;
      const telCampo = (s.custom_fields ?? []).find((f: any) => /tel|movil|móvil/i.test(f.key + (f.label?.custom ?? "")))?.text?.value
        ?? (s.custom_fields ?? []).find((f: any) => f.numeric)?.numeric?.value;
      const tel = s.customer_details?.phone ?? telCampo ?? "";
      const lead = (s.client_reference_id && porSesion.get(s.client_reference_id)) || (tel && porTel.get(soloDig(tel))) || null;
      return {
        id: s.payment_intent ?? s.id,
        importe: (s.amount_total ?? 0) / 100,
        moneda: (s.currency ?? "eur").toUpperCase(),
        fecha: new Date(s.created * 1000).toISOString(),
        nombre: nombreCampo ?? s.customer_details?.name ?? null,
        email: s.customer_details?.email ?? null,
        telefono: tel || null,
        lead_id: lead?.id ?? null,
        lead_nombre: lead?.nombre ?? null,
      };
    }),
  };
}

Deno.serve(async (req) => {
  const CORS = cors(req);
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  const quien = await usuarioPermitido(req);
  if (!quien) return json({ error: "No tienes acceso a este panel" }, 403);
  let b: any;
  try { b = await req.json(); } catch { return json({ error: "JSON no válido" }, 400); }
  try {
    switch (b?.accion) {
      case "datos": return json(await datos());
      case "actualizar": return json(await actualizar(b));
      case "chat":
        if (typeof b.sesion !== "string") return json({ error: "Falta el chat" }, 400);
        return json({ mensajes: await chat(b.sesion) });
      case "resumir":
        if (typeof b.sesion !== "string") return json({ error: "Falta el chat" }, 400);
        return json(await resumir(b.sesion));
      case "pagos": return json(await pagos());
      default: return json({ error: "Acción desconocida" }, 400);
    }
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "Error" }, 500);
  }
});
