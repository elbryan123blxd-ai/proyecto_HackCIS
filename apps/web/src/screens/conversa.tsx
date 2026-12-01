import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Mic, Send, Sparkles, Square, Volume2 } from "lucide-react";
import { useApp } from "../store";
import { Mascot } from "../Mascot";
import { useVoice, stopVoice } from "../voice";
import { Btn, Icon, Note } from "../ui";
import { iaChat, iaRecomendar, type IaMsg } from "../orientador";
import { PERFILES } from "@rumbo/engine";
import { VoiceToggle } from "./onboarding";

const RASGO: Record<string, string> = {
  R: "Trabajar con cosas, máquinas o herramientas",
  I: "Investigar y resolver problemas",
  A: "Crear, diseñar y expresarte",
  S: "Ayudar y acompañar a otras personas",
  E: "Liderar, convencer y emprender",
  C: "Organizar y trabajar con orden y números",
};
type Riasec = Record<string, { puntaje: number; evidencia: string[] }>;
const RASGO_ICON: Record<string, string> = { R: "wrench", I: "compass", A: "palette", S: "heart-pulse", E: "store", C: "chart" };

const saludo = (nick: string) =>
  `¡Hola${nick ? ` ${nick}` : ""}! Soy Rumbi. Voy a conocerte con unas preguntas; no hay respuestas correctas. Para empezar: ¿qué te gusta hacer en tu tiempo libre?`;

interface Reconocedor { lang: string; interimResults: boolean; continuous: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void }
const crearReconocedor = (): Reconocedor | null => {
  const w = window as unknown as { SpeechRecognition?: new () => Reconocedor; webkitSpeechRecognition?: new () => Reconocedor };
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return C ? new C() : null;
};
const hayDictado = () => typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

export function Conversa() {
  const { s, set, go, notify, addXp, badge, useDemo } = useApp();
  const speak = useVoice();
  const [texto, setTexto] = useState("");
  const [panel, setPanel] = useState(false);
  const mensajes = useRef<HTMLDivElement>(null);
  const [oyendo, setOyendo] = useState(false);
  const reco = useRef<Reconocedor | null>(null);
  const request = useRef(0);
  const dictadoOk = hayDictado();
  const ia = s.ia;
  const hist: IaMsg[] = ia.hist.length ? ia.hist : [{ rol: "assistant", texto: saludo(s.nick) }];
  const turnos = hist.filter((m) => m.rol === "user").length;
  const riasec = ((ia.perfil as { riasec?: Riasec } | null)?.riasec ?? {}) as Riasec;
  const entendido = Object.entries(riasec).filter(([, v]) => v.puntaje >= 2);

  useEffect(() => {
    if (!ia.hist.length) {
      set((o) => ({ ia: { ...o.ia, hist: [{ rol: "assistant", texto: saludo(o.nick) }] } }));
    }
    return () => { request.current++; stopVoice(); reco.current?.stop(); set((o) => ({ ia: { ...o.ia, busy: false } })); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const list = mensajes.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [hist.length, ia.busy]);

  const enviar = useCallback(
    async (t: string) => {
      const q = t.trim().slice(0, 500);
      if (!q || ia.busy) return;
      const token = ++request.current;
      const nuevo: IaMsg[] = [...hist, { rol: "user", texto: q }];
      set((o) => ({ ia: { ...o.ia, hist: nuevo, busy: true, error: null, sugerencias: [] } }));
      setTexto("");
      try {
        const r = await iaChat(nuevo.slice(-24), ia.perfil);
        if (token !== request.current) return;
        const conRespuesta: IaMsg[] = [...nuevo, { rol: "assistant", texto: r.mensaje }];
        set((o) => ({ ia: { ...o.ia, hist: conRespuesta, perfil: r.perfil, estado: r.estado, sugerencias: r.tipo === "apoyo" ? [] : (r.sugerencias ?? []), apoyo: r.tipo === "apoyo", busy: false } }));
        if (turnos === 0) addXp(5);
      } catch {
        if (token !== request.current) return;
        set((o) => ({ ia: { ...o.ia, hist: nuevo, busy: false, error: "No pude conectarme ahora. Revisa tu internet e inténtalo otra vez." } }));
      }
    },
    [hist, ia.busy, ia.perfil, set, speak, turnos, addXp],
  );

  const dictar = () => {
    if (oyendo) { reco.current?.stop(); return; }
    const r = crearReconocedor();
    if (!r) return;
    stopVoice();
    const base = texto.trim();
    r.lang = "es-PE";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      const dicho = Array.from(e.results).map((x) => x[0]?.transcript ?? "").join(" ").trim();
      setTexto(`${base ? base + " " : ""}${dicho}`.slice(0, 500));
    };
    r.onend = () => setOyendo(false);
    r.onerror = () => setOyendo(false);
    reco.current = r;
    setOyendo(true);
    try { r.start(); } catch { setOyendo(false); }
  };

  const verOpciones = async () => {
    if (ia.busy || turnos < 2) return;
    const token = ++request.current;
    set((o) => ({ ia: { ...o.ia, busy: true, error: null } }));
    try {
      const r = await iaRecomendar(ia.perfil, turnos);
      if (token !== request.current) return;
      set({ demoId: null });
      set((o) => ({ ia: { ...o.ia, rec: r, busy: false } }));
      badge("explorer");
      go("results");
    } catch (e) {
      if (token !== request.current) return;
      const poco = e instanceof Error && e.message === "perfil_insuficiente";
      set((o) => ({ ia: { ...o.ia, busy: false, error: poco ? "Cuéntame un poco más de lo que te gusta y lo que te preocupa, y te muestro opciones." : "No pude preparar tus opciones ahora. Inténtalo otra vez." } }));
      if (!poco) notify("Sin conexión con el orientador");
    }
  };

  const listo = ia.estado?.listo_para_recomendar === true && !ia.apoyo;
  return (
    <main className="conversation-screen">
      <div className="conversation-workspace">
        <header className="conversation-header flex items-center gap-2">
          <button onClick={() => go(ia.rec ? "results" : "welcome")} aria-label={ia.rec ? "Volver a mis rumbos" : "Volver al inicio"} className="grid h-11 w-11 place-items-center rounded-full border-2 border-line bg-white"><ArrowLeft size={20} aria-hidden /></button>
          <Mascot size={52} mood={ia.busy ? "think" : "happy"} talking={s.speaking} />
          <div className="flex-1">
            <p className="conversation-brand text-[13px] font-semibold text-ink2"><b className="font-display text-base font-extrabold text-ink">rumbo<span className="text-magenta">.</span></b><span>Orienta, no decide</span></p>
            <h1 className="text-xl font-extrabold">Conversemos</h1>
            <p className="text-sm text-ink2">{ia.busy ? "Rumbi está pensando…" : "Cuéntame con tus palabras"}</p>
          </div>
          <div className="conversation-header-actions"><button onClick={() => setPanel(!panel)} aria-expanded={panel} aria-controls="conversation-insights" className="conversation-panel-toggle min-h-11 rounded-full border-2 border-line bg-white px-3 text-sm font-semibold">Lo que entiendo</button><VoiceToggle /></div>
        </header>

        <div className="conversation-layout">
          <aside id="conversation-insights" className={`conversation-insights ${panel ? "is-open" : ""}`} aria-labelledby="conversation-insights-title">
            <div className="conversation-companion"><div className="conversation-companion-heading"><div className="conversation-mascot-halo"><Mascot size={64} mood={ia.busy ? "think" : "happy"} talking={s.speaking} /></div><span>Vamos a<br />tu ritmo</span></div><p>Cada respuesta nos ayuda a conocerte mejor.</p></div>
            <p className="conversation-eyebrow">LO QUE DESCUBRIMOS</p>
            <h2 id="conversation-insights-title">Tus intereses</h2>
            {entendido.length === 0 && <p className="conversation-insights-empty">Aquí aparecerán los intereses que vayamos descubriendo mientras conversamos.</p>}
            <ul className="conversation-traits">
              {entendido.map(([l, v]) => (
                <li key={l}><div className="conversation-trait-heading"><span className="conversation-trait-icon"><Icon name={RASGO_ICON[l] ?? "compass"} size={18} /></span><b>{RASGO[l] ?? l}</b></div>{v.evidencia?.[0] && <p className="conversation-trait-evidence" title={v.evidencia[0]}>Tú dijiste: «{v.evidencia[0]}»</p>}</li>
              ))}
            </ul>
            {ia.estado && <p className="conversation-confidence"><Sparkles size={16} aria-hidden />Seguimos conociéndote</p>}
          </aside>

        <section className="conversation-chat" aria-label="Conversación con Rumbi">
        <div className="conversation-chat-label"><span />Tu conversación con Rumbi</div>
        <div ref={mensajes} className="conversation-messages" aria-live="polite" role="log" aria-label="Mensajes">
          {hist.map((m, i) => (
            <div key={i} className={`my-2 flex ${m.rol === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`conversation-bubble whitespace-pre-wrap rounded-[20px] ${m.rol === "user" ? "rounded-br-md bg-ink text-white" : "rounded-bl-md border border-line bg-white"}`}>{m.texto}{m.rol === "assistant" && <button className="message-listen" disabled={!s.voiceOn} onClick={() => void speak(m.texto)} aria-label={`Escuchar mensaje ${i + 1}`}><Volume2 size={15} aria-hidden />Escuchar</button>}</div>
            </div>
          ))}
          {ia.busy && <div className="my-2 flex justify-start"><div className="animate-pulse rounded-[20px] rounded-bl-md border border-line bg-white px-3.5 py-2.5 text-ink2">Pensando…</div></div>}
          {ia.error && <Note tone="magenta">{ia.error}{import.meta.env.DEV && <button className="mt-2 block min-h-11 text-sm font-bold underline underline-offset-4" onClick={() => useDemo(PERFILES[0].id)}>Ver un ejemplo sin conexión →</button>}</Note>}
        </div>

        <div className="conversation-composer">
          {ia.sugerencias.length > 0 && !ia.busy && (
            <div className="conversation-suggestions">
              {ia.sugerencias.map((q) => <button key={q} onClick={() => void enviar(q)} className="min-h-11 shrink-0 rounded-full border-2 border-line bg-white px-3 text-sm font-semibold">{q}</button>)}
            </div>
          )}
          {listo && (
            <div className="mb-2">
              <Btn small variant="primary" disabled={ia.busy} onClick={() => void verOpciones()}>
                <Sparkles size={18} aria-hidden />Ver mis opciones<ArrowRight size={18} aria-hidden />
              </Btn>
            </div>
          )}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void enviar(texto); }}>
            <label htmlFor="conversa-in" className="sr-only">Escribe tu respuesta</label>
            <input id="conversa-in" value={texto} maxLength={500} onChange={(e) => setTexto(e.target.value)} disabled={ia.busy} placeholder="Escribe aquí…" autoComplete="off" className="min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-line bg-white px-3 text-[16px]" />
            {dictadoOk && <button type="button" onClick={dictar} disabled={ia.busy} aria-pressed={oyendo} aria-label={oyendo ? "Detener el dictado" : "Dictar con el micrófono"} className={`grid h-12 w-12 place-items-center rounded-2xl border-2 ${oyendo ? "border-magenta bg-magenta-soft text-magenta" : "border-line bg-white"} disabled:opacity-40`}>{oyendo ? <Square size={18} aria-hidden /> : <Mic size={20} aria-hidden />}</button>}
            <button type="submit" disabled={ia.busy || !texto.trim()} aria-label="Enviar" className="grid h-12 w-12 place-items-center rounded-2xl bg-magenta text-white disabled:opacity-40"><Send size={20} aria-hidden /></button>
          </form>
          <p className="conversation-input-hint">{oyendo ? "Te escucho… habla y se escribe sola." : "Evita compartir tu nombre completo o DNI."}</p>
        </div>
        </section>
        </div>
      </div>
    </main>
  );
}
