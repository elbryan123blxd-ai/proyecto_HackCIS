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
  c.json({ ok: true, ia: Boolean(process.env.ANTHROPIC_API_KEY), voz: Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID) }),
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

app.post("/api/tts", async (c) => {
  const key = process.env.ELEVENLABS_API_KEY;
  const voice = process.env.ELEVENLABS_VOICE_ID;
  if (!key || !voice) return c.body(null, 204);
  if (limited("tts:" + ipOf(c.req.header("x-forwarded-for")), 30)) return c.body(null, 429);
  const body = await c.req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.slice(0, 500) : "";
  if (!text) return c.body(null, 400);
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text, model_id: process.env.ELEVENLABS_MODEL ?? "eleven_flash_v2_5" }),
  }).catch(() => null);
  if (!r?.ok || !r.body) return c.body(null, 204);
  return new Response(r.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
});

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port });
console.log(`Rumbo API en http://localhost:${port} · IA: ${process.env.ANTHROPIC_API_KEY ? "sí" : "no (modo determinista)"} · voz ElevenLabs: ${process.env.ELEVENLABS_API_KEY ? "sí" : "no (voz del navegador)"}`);
