import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { runAgent } from "@rumbo/agents";

const app = new Hono();
app.use("*", cors());

const hits = new Map<string, { n: number; t: number }>();
const limited = (ip: string, max: number) => {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > 60_000) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  return ++h.n > max;
};
const ipOf = (h: string | undefined) => h?.split(",")[0]?.trim() || "local";

app.get("/api/health", (c) =>
  c.json({ ok: true, ia: Boolean(process.env.ANTHROPIC_API_KEY), voz: Boolean(process.env.SOL_API_KEY) }),
);

app.post("/api/chat", async (c) => {
  if (limited("chat:" + ipOf(c.req.header("x-forwarded-for")), 20))
    return c.json({ reply: "Estás preguntando muy rápido. Prueba en un minuto.", mode: "determinista", agents: [] }, 429);
  const body = await c.req.json().catch(() => null);
  if (!body?.messages?.length || !body?.profile) return c.json({ error: "Faltan messages o profile" }, 400);
  const messages = body.messages
    .slice(-10)
    .map((m: { role: string; content: string }) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 800) }));
  const gestion = ["publica", "privada", "nose"].includes(body.gestion) ? body.gestion : "nose";
  const out = await runAgent({ messages, profile: body.profile, currentCareerId: body.currentCareerId, ciudad: typeof body.ciudad === "string" ? body.ciudad.slice(0, 40) : null, gestion });
  return c.json(out);
});

// ---- Modelo orientador (Amazon Bedrock): el navegador nunca ve la URL de AWS; este servidor reenvía la petición.
const ORIENTADOR = (process.env.ORIENTADOR_API_URL ?? "").replace(/\/$/, "");
app.get("/api/orientar/salud", (c) => c.json({ configurado: Boolean(ORIENTADOR) }));
for (const ruta of ["chat", "recomendar", "preguntar"] as const) {
  app.post(`/api/orientar/${ruta}`, async (c) => {
    if (!ORIENTADOR) return c.json({ error: "orientador_no_configurado" }, 503);
    if (limited(`or-${ruta}:` + ipOf(c.req.header("x-forwarded-for")), 40)) return c.json({ error: "demasiadas_solicitudes" }, 429);
    const cuerpo = await c.req.text();
    if (cuerpo.length > 60_000) return c.json({ error: "cuerpo_muy_grande" }, 413);
    try {
      const r = await fetch(`${ORIENTADOR}/${ruta}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: cuerpo, signal: AbortSignal.timeout(40_000) });
      return new Response(await r.text(), { status: r.status, headers: { "Content-Type": "application/json" } });
    } catch {
      return c.json({ error: "orientador_no_responde" }, 502);
    }
  });
}

app.post("/api/tts", async (c) => {
  const key = process.env.SOL_API_KEY;
  const voice = process.env.SOL_VOICE_ID?.trim();
  if (!key) return c.body(null, 204);
  if (limited("tts:" + ipOf(c.req.header("x-forwarded-for")), 30)) return c.body(null, 429);
  const body = await c.req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.slice(0, 500) : "";
  if (!text) return c.body(null, 400);
  const r = await fetch("https://api.buildsol.ai/v1/text-to-speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text, ...(voice ? { voice_id: voice } : {}), speed: 1.0, output_format: "mp3" }),
    signal: AbortSignal.timeout(40_000),
  }).catch(() => null);
  if (!r?.ok || !r.body) {
    console.warn("Sol TTS no disponible", { status: r?.status ?? "network_error" });
    return c.body(null, 503);
  }
  return new Response(r.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
});

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port });
console.log(`Rumbo API en http://localhost:${port} · IA: ${process.env.ANTHROPIC_API_KEY ? "sí" : "no (modo determinista)"} · voz Sol: ${process.env.SOL_API_KEY ? "sí" : "no (voz del navegador)"}`);
