import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Send, X } from "lucide-react";
import { CARRERA_BY_ID, QUICK, deterministicReply, intentOf, type QuickIntent } from "@rumbo/engine";
import { useApp, type ChatMsg } from "./store";
import { Mascot } from "./Mascot";
import { useVoice, stopVoice } from "./voice";
import { VoiceToggle } from "./screens/onboarding";

const RISK = /(suicid|matarme|hacerme daño|no quiero vivir|quitarme la vida|me quiero morir)/i;
const CARE =
  "Gracias por contármelo. Lo que sientes importa. Habla hoy con un adulto de confianza o con el orientador de tu colegio. Si sientes que estás en peligro, llama gratis a la Línea 113, opción 5 (Minsa). Aquí sigo cuando quieras hablar de tus estudios.";

async function callApi(body: unknown): Promise<{ reply: string; mode: "ai" | "determinista"; agents?: string[] } | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export function Rumbi() {
  const { s, set, profile, hasProfile, badge, addXp } = useApp();
  const speak = useVoice();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const careerId = s.screen === "detail" ? s.sel : s.screen === "sim" ? (s.sim?.id ?? null) : null;

  const ask = useCallback(
    async (q: string, intent?: QuickIntent, ctxId?: string | null) => {
      const history: ChatMsg[] = [...s.chat, { role: "user", content: q }];
      set({ chat: [...history, { role: "assistant", content: "…" }], chatOpen: true });
      badge("pregunton");
      if (s.chat.length === 0) addXp(5);
      setBusy(true);
      let reply: ChatMsg;
      if (RISK.test(q)) reply = { role: "assistant", content: CARE, mode: "determinista", agents: ["Cuidado y bienestar"] };
      else if (!hasProfile) reply = { role: "assistant", content: "Primero respondamos mis preguntas (son 3 minutos) y así te explico tus rumbos con datos.", mode: "determinista" };
      else {
        const api = await callApi({ messages: history.map(({ role, content }) => ({ role, content })), profile, currentCareerId: ctxId ?? careerId, ciudad: s.ciudad, gestion: s.gestion });
        reply = api?.reply
          ? { role: "assistant", content: api.reply, mode: api.mode, agents: api.agents }
          : { role: "assistant", content: deterministicReply(intent ?? intentOf(q), profile, q), mode: "determinista", agents: ["Respuesta sin conexión"] };
      }
      set({ chat: [...history, reply] });
      setBusy(false);
      void speak(reply.content);
    },
    [s.chat, s.ciudad, s.gestion, set, badge, addXp, hasProfile, profile, careerId, speak],
  );

  useEffect(() => {
    const h = (e: Event) => {
      const d = (e as CustomEvent<{ text: string; careerId?: string }>).detail;
      void ask(d.text, undefined, d.careerId);
    };
    window.addEventListener("rumbi-ask", h);
    return () => window.removeEventListener("rumbi-ask", h);
  }, [ask]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [s.chat, s.chatOpen]);
  useEffect(() => {
    if (!s.chatOpen) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && set({ chatOpen: false });
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [s.chatOpen, set]);

  if (s.screen === "welcome" || s.screen === "guide") return null;
  const ctxName = careerId ? CARRERA_BY_ID[careerId]?.nombre : null;
  const withNav = ["results", "carreras", "detail", "familia", "becas", "ruta"].includes(s.screen);
  const close = () => {
    stopVoice();
    set({ chatOpen: false, speaking: false });
  };

  return (
    <>
      <motion.button
        onClick={() => set({ chatOpen: true })}
        aria-label="Hablar con Rumbi"
        whileTap={{ scale: 0.92 }}
        className={`rumbi-launcher fixed z-30 rounded-full ${withNav ? "bottom-[84px]" : "bottom-5"}`}
      >
        <span className="sticker grid h-[70px] w-[70px] place-items-center overflow-hidden rounded-full bg-white">
          <Mascot size={54} talking={s.speaking && !s.chatOpen} />
        </span>
      </motion.button>

      <AnimatePresence>
        {s.chatOpen && (
          <motion.div className="rumbi-overlay fixed inset-0 z-40 flex items-end justify-center bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && close()}>
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label="Chat con Rumbi"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="rumbi-panel safe-bottom flex h-[90dvh] w-full max-w-[460px] flex-col rounded-t-[28px] border-2 border-b-0 border-ink bg-paper"
            >
              <header className="flex items-center gap-2 border-b border-line px-3 py-2">
                <Mascot size={52} talking={s.speaking} mood={busy ? "think" : "idle"} />
                <div className="flex-1">
                  <h2 className="text-lg font-extrabold">Rumbi</h2>
                  <p className="text-sm text-ink2">{busy ? "Consultando a mi equipo…" : ctxName ? `Hablemos de ${ctxName}` : "Pregúntame lo que quieras"}</p>
                </div>
                <VoiceToggle />
                <button onClick={close} aria-label="Cerrar chat" className="grid h-11 w-11 place-items-center rounded-full border-2 border-line"><X size={20} aria-hidden /></button>
              </header>

              <div className="flex-1 overflow-y-auto px-4 py-3" aria-live="polite">
                <Bubble m={{ role: "assistant", content: `¡Hola${s.nick ? ` ${s.nick}` : ""}! Pregúntame si una carrera paga bien, cuánto cuesta, dónde estudiarla o qué becas hay. Yo te doy datos; tú decides.` }} />
                {s.chat.map((m, i) => <Bubble key={i} m={m} />)}
                <div ref={end} />
              </div>

              <div className="border-t border-line px-4 pb-3 pt-2">
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
                  {QUICK.map((q) => (
                    <button key={q.id} disabled={busy} onClick={() => ask(q.label, q.id)} className="min-h-11 shrink-0 rounded-full border-2 border-line bg-white px-3 text-sm font-semibold disabled:opacity-50">{q.label}</button>
                  ))}
                </div>
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = text.trim(); if (t && !busy) { setText(""); void ask(t); } }}>
                  <label htmlFor="rumbi-in" className="sr-only">Escribe tu pregunta</label>
                  <input id="rumbi-in" value={text} maxLength={400} onChange={(e) => setText(e.target.value)} placeholder="¿Ingeniería Civil paga bien?" className="min-h-12 flex-1 rounded-2xl border-2 border-line bg-white px-3 text-base" />
                  <button type="submit" disabled={busy || !text.trim()} aria-label="Enviar" className="grid h-12 w-12 place-items-center rounded-2xl bg-magenta text-white disabled:opacity-40"><Send size={20} aria-hidden /></button>
                </form>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Bubble({ m }: { m: ChatMsg }) {
  const u = m.role === "user";
  return (
    <div className={`my-2 flex ${u ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[86%] whitespace-pre-wrap rounded-[20px] px-3.5 py-2.5 text-[15px] ${u ? "rounded-br-md bg-ink text-white" : "rounded-bl-md border border-line bg-white"}`}>
        {m.content === "…" ? <span className="animate-pulse">Pensando…</span> : m.content}
        {!u && m.agents?.length ? <span className="mt-1.5 block text-xs text-ink2">Respondió: {m.agents.filter((a) => a !== "Router").join(" → ")}</span> : null}
      </div>
    </div>
  );
}
