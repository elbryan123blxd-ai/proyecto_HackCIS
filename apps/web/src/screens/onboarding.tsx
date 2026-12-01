import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { ArrowLeft, ArrowRight, ChartColumn, Clock3, Compass, Heart, HelpCircle, Sparkles, Users, Volume2, VolumeX, X } from "lucide-react";
import { CARDS, CIUDADES, CONCERNS, CURSOS, PERFILES, type Concern, type Gestion, type Pref } from "@rumbo/engine";
import { useApp, type Nota } from "../store";
import { Mascot, Speech, type Mood } from "../Mascot";
import { useVoice, stopVoice } from "../voice";
import { Btn, Icon } from "../ui";
import { validarApodo } from "../nick";

export function VoiceToggle() {
  const { s, set } = useApp();
  return (
    <button
      onClick={() => { stopVoice(); set({ voiceOn: !s.voiceOn, speaking: false }); }}
      aria-pressed={s.voiceOn}
      aria-label={s.voiceOn ? "Silenciar a Rumbi" : "Activar la voz de Rumbi"}
      title={s.voiceOn ? "Silenciar a Rumbi" : "Activar la voz de Rumbi"}
      className="grid h-11 w-11 place-items-center rounded-full border-2 border-line bg-white"
    >
      {s.voiceOn ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
    </button>
  );
}

export function Welcome() {
  const { s, set, go, useDemo } = useApp();
  const demoDialog = useRef<HTMLDialogElement>(null);
  const [errNick, setErrNick] = useState("");
  const start = () => {
    const v = validarApodo(s.nick);
    if (!v.ok) { setErrNick(v.motivo); return; }
    setErrNick("");
    if (v.valor !== s.nick) set({ nick: v.valor });
    // Si cambió el apodo, la conversación anterior era de otra persona: se empieza una nueva.
    const mismoApodo = s.ia.hist[0]?.texto.startsWith(`¡Hola${v.valor ? ` ${v.valor}` : ""}! Soy Rumbi`);
    if (s.ia.hist.length > 0 && mismoApodo) { go("conversa"); return; }
    set({ w: {}, idx: 0, step: 0, demoId: null, chat: [], bonus: {}, ia: { hist: [], perfil: null, estado: null, sugerencias: [], rec: null, busy: false, error: null } });
    go("conversa");
  };
  return (
    <main className="welcome-screen contour safe-top">
      <header className="welcome-header">
        <span className="font-display text-3xl font-extrabold">rumbo<span className="text-magenta">.</span></span>
        <div className="flex items-center gap-3"><span className="welcome-header-note">Tu futuro, a tu manera</span><VoiceToggle /></div>
      </header>
      <div className="welcome-layout">
        <section className="welcome-intro" aria-labelledby="welcome-title">
          <p className="welcome-eyebrow"><Compass size={16} aria-hidden />Tu siguiente paso empieza aquí</p>
          <h1 id="welcome-title">Tu próximo rumbo<br /><span>empieza contigo.</span></h1>
          <p className="welcome-description">¿No sabes qué estudiar después del cole? Explora carreras universitarias y técnicas según tus gustos, tus posibilidades y lo que quieres para tu futuro.</p>
          <div className="welcome-guide">
            <div className="welcome-mascot"><Mascot mood="happy" size={200} /></div>
            <div className="welcome-guide-message">
              <p className="font-display text-xl font-extrabold">¡Hola! Soy Rumbi.</p>
              <p>Tu gallito de las rocas y compañero de exploración. Te ayudo a descubrir opciones y conversar con tu familia.</p>
            </div>
          </div>
        </section>
        <section className="welcome-form" aria-labelledby="start-title">
          <div className="welcome-card-heading">
            <span className="welcome-card-icon"><Sparkles size={24} aria-hidden /></span>
            <h2 id="start-title">Descubre tus primeros 3 rumbos</h2>
          </div>
          <p className="welcome-card-description"><span>No necesitas tenerlo claro todavía. </span>Empecemos por conocerte un poco.</p>
          <ol className="welcome-steps">
            <li><span>1</span><div><b>Cuéntanos qué te gusta</b><p>Tus intereses y lo que buscas para ti.</p></div></li>
            <li><span>2</span><div><b>Explora opciones para ti</b><p>Conoce por qué podrían encajar contigo.</p></div></li>
            <li><span>3</span><div><b>Compara antes de decidir</b><p>Costos, ingresos y dónde estudiar.</p></div></li>
          </ol>
          <form className="welcome-start-form" onSubmit={(e) => { e.preventDefault(); start(); }}>
            <label htmlFor="nick">¿Cómo quieres que te llame Rumbi?</label>
            <input id="nick" aria-describedby="nick-hint" maxLength={14} autoComplete="off" value={s.nick} onChange={(e) => { setErrNick(""); set({ nick: e.target.value }); }} placeholder="Tu apodo" aria-invalid={errNick ? true : undefined} />
            {errNick ? <p id="nick-hint" role="alert" className="font-semibold text-magenta">{errNick}</p> : <p id="nick-hint">Un nombre o apodo que puedas compartir en el colegio. También puedes dejarlo vacío.</p>}
            <Btn type="submit">{s.ia.hist.length > 0 ? "Seguir mi conversación" : "Descubrir mis rumbos"}<ArrowRight size={20} aria-hidden /></Btn>
            {s.ia.hist.length > 0 && <button type="button" className="mt-2 w-full text-center text-sm text-ink2 underline" onClick={() => { set({ w: {}, idx: 0, step: 0, demoId: null, chat: [], bonus: {}, ia: { hist: [], perfil: null, estado: null, sugerencias: [], rec: null, busy: false, error: null } }); go("conversa"); }}>Empezar de cero</button>}
          </form>
          <p className="welcome-time"><Clock3 size={15} aria-hidden />Unos 3 minutos<span aria-hidden>·</span>Sin crear una cuenta</p>
          {import.meta.env.DEV && <div className="mt-4 border-t border-line pt-4"><Btn variant="secondary" small onClick={() => demoDialog.current?.showModal()}>Ver un ejemplo<ArrowRight size={18} aria-hidden /></Btn><p className="mt-2 text-center text-xs text-ink2">Acceso temporal de diseño · sin conexión al orientador</p></div>}
        </section>
      </div>
      <section className="welcome-benefits" aria-label="Qué encontrarás en Rumbo">
        <div><span><Compass size={22} aria-hidden /></span><div><h2>Afinidad contigo</h2><p>Opciones según tus intereses.</p></div></div>
        <div><span><ChartColumn size={22} aria-hidden /></span><div><h2>Datos para comparar</h2><p>Costos e ingresos de referencia.</p></div></div>
        <div><span><Users size={22} aria-hidden /></span><div><h2>Una decisión compartida</h2><p>Información para conversar en casa.</p></div></div>
      </section>
      <footer className="welcome-footer">Rumbo orienta, no decide. <b>Tú y tu familia deciden.</b></footer>
      <dialog ref={demoDialog} className="demo-dialog" aria-labelledby="demo-title" onClick={(e) => { if (e.target === e.currentTarget) demoDialog.current?.close(); }}>
        <div className="demo-dialog-content">
          <header><h2 id="demo-title">Explora con un ejemplo</h2><button autoFocus onClick={() => demoDialog.current?.close()} aria-label="Cerrar ejemplos"><X size={22} aria-hidden /></button></header>
          <p>Elige un perfil inventado y descubre cómo se ven sus recomendaciones. No usamos datos de menores reales.</p>
          <div className="demo-profile-grid">{PERFILES.map((p) => (
            <button key={p.id} onClick={() => { demoDialog.current?.close(); useDemo(p.id); }}>
              <b>{p.id} · {p.ciudad}</b><span>{p.edad} años · {p.intereses.join(", ")}</span><span className="demo-profile-link">Explorar sus rumbos <ArrowRight size={14} aria-hidden /></span>
            </button>
          ))}</div>
        </div>
      </dialog>
    </main>
  );
}

function Option({ on, onClick, children, sub }: { on: boolean; onClick: () => void; children: ReactNode; sub?: string }) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      aria-pressed={on}
      className={`guide-option w-full rounded-2xl border-2 px-4 py-3.5 text-left text-[17px] font-bold transition-colors ${on ? "sticker border-ink bg-lago-soft" : "border-line bg-white"}`}
    >
      {children}
      {sub && <span className="block text-sm font-medium text-ink2">{sub}</span>}
    </motion.button>
  );
}

function SwipeCard({ idx, onAnswer }: { idx: number; onAnswer: (a: "yes" | "no" | "maybe") => void }) {
  const card = CARDS[idx]!;
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-12, 12]);
  const yesO = useTransform(x, [20, 100], [0, 1]);
  const noO = useTransform(x, [-100, -20], [1, 0]);
  const end = (_: unknown, i: PanInfo) => (i.offset.x > 90 ? onAnswer("yes") : i.offset.x < -90 ? onAnswer("no") : undefined);
  return (
    <motion.div
      drag="x"
      dragSnapToOrigin
      dragElastic={0.6}
      style={{ x, rotate }}
      onDragEnd={end}
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ x: 0, opacity: 0, scale: 0.9 }}
      className="guide-interest-card sticker absolute inset-0 flex cursor-grab touch-pan-y flex-col items-center justify-center rounded-[28px] bg-white p-6 text-center"
    >
      <motion.span style={{ opacity: yesO }} className="absolute left-4 top-4 -rotate-6 rounded-lg border-[3px] border-lago px-3 py-1 text-xl font-extrabold text-lago">¡SÍ!</motion.span>
      <motion.span style={{ opacity: noO }} className="absolute right-4 top-4 rotate-6 rounded-lg border-[3px] border-magenta px-3 py-1 text-xl font-extrabold text-magenta">NO</motion.span>
      <div className="grid h-24 w-24 place-items-center rounded-full border-2 border-ink bg-sol"><Icon name={card.icon} size={48} /></div>
      <p className="mt-5 font-display text-[26px] font-extrabold leading-tight">{card.text}</p>
    </motion.div>
  );
}

const NOTAS: Nota[] = ["AD", "A", "B", "C"];
const TIPOS: { id: Pref; label: string; sub: string }[] = [
  { id: "uni", label: "Universidad", sub: "5 años o más, con bachiller" },
  { id: "corta", label: "Instituto (carrera técnica)", sub: "Unos 3 años, para trabajar antes" },
  { id: "trabajar", label: "Estudiar y trabajar a la vez", sub: "Horarios flexibles" },
  { id: "nose", label: "Todavía no sé", sub: "Te muestro de todo un poco" },
];
const GESTION: { id: Gestion; label: string; sub: string }[] = [
  { id: "publica", label: "Nacional (pública)", sub: "Sin pensión, pero el examen es muy competido" },
  { id: "privada", label: "Particular (privada)", sub: "Se paga pensión; hay becas y descuentos" },
  { id: "nose", label: "Me da igual / no sé", sub: "Te muestro las dos" },
];

export function Guide() {
  const { s, set, go, addXp, badge } = useApp();
  const speak = useVoice();
  const [mood, setMood] = useState<Mood>("idle");
  const [react, setReact] = useState<string | null>(null);
  const nick = s.nick ? `, ${s.nick}` : "";
  const total = 8;
  const titles = ["¿En qué grado estás?", "¿Dónde empieza tu rumbo?", "Descubre lo que te gusta", "Cuéntanos cómo te va", "¿Cómo te imaginas estudiando?", "¿Qué institución prefieres?", "Pensemos en tu presupuesto", "¿Qué te preocupa del siguiente paso?"];
  const stepNames = ["Tu grado", "Tu ciudad", "Tus intereses", "Tus notas", "Tipo de estudio", "Tu institución", "Tu presupuesto", "Tus inquietudes"];

  const answered = [
    s.grado != null,
    s.ciudad != null,
    s.idx >= CARDS.length,
    Object.values(s.notas).filter(Boolean).length >= 4,
    true,
    true,
    true,
    true,
  ];

  const say = [
    `¡Hola${nick}! Empecemos. ¿En qué grado estás?`,
    "¿En qué ciudad vives? Así te muestro dónde estudiar cerca.",
    react ?? "¿Te gustaría hacer esto? Desliza a la derecha si sí, a la izquierda si no.",
    "Ahora tu libreta: ¿qué nota sacas en cada curso? Marca al menos 4.",
    "¿Qué tipo de estudio te imaginas?",
    "¿Universidad nacional o particular?",
    "¿Cuánto podría pagar tu familia al mes? Si no sabes, pregúntales: es solo una referencia.",
    "Última: ¿qué te preocupa? Puedes saltarla.",
  ][s.step]!;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.step]);

  const next = () => {
    setMood("happy");
    setReact(null);
    if (s.step + 1 >= total) {
      addXp(50);
      go("results");
      return;
    }
    set({ step: s.step + 1 });
    window.setTimeout(() => setMood("idle"), 700);
  };
  const back = () => (s.step === 0 ? go("welcome") : set({ step: s.step - 1 }));

  const swipe = (a: "yes" | "no" | "maybe") => {
    const wt = a === "yes" ? 2 : a === "maybe" ? 1 : -2;
    const w = { ...s.w };
    for (const t of CARDS[s.idx]!.tags) w[t] = (w[t] ?? 0) + wt;
    setMood(a === "yes" ? "happy" : a === "maybe" ? "think" : "idle");
    const line = a === "yes" ? ["¡Bacán!", "¡Anotado!", "¡Eso!", "Te late, ya veo."][s.idx % 4]! : a === "maybe" ? "Puede ser, lo tomo en cuenta." : "Ok, siguiente.";
    setReact(line);
    const done = s.idx + 1 >= CARDS.length;
    set({ w, idx: s.idx + 1 });
    if (done) {
      badge("explorer");
      window.setTimeout(next, 300);
    }
  };

  const content = (() => {
    switch (s.step) {
      case 0:
        return (
          <div className="grid gap-3">
            {(["4", "5"] as const).map((g) => (
              <Option key={g} on={s.grado === g} onClick={() => { set({ grado: g }); setMood("happy"); }} sub={g === "5" ? "Este año decides: vamos con todo" : "Tienes tiempo para probar"}>{g}.º de secundaria</Option>
            ))}
          </div>
        );
      case 1:
        return (
           <div className="guide-city-grid grid grid-cols-2 gap-2">
            {[...CIUDADES, "Otra"].map((c) => (
              <Option key={c} on={s.ciudad === c} onClick={() => { set({ ciudad: c }); setMood("happy"); }}>{c}</Option>
            ))}
          </div>
        );
      case 2:
        return (
          <div className="guide-interest-activity">
            <p className="guide-interest-count mb-2 text-sm font-semibold text-ink2">{Math.min(s.idx + 1, CARDS.length)} de {CARDS.length}</p>
            <div className="guide-swipe-stack relative h-[300px]">
              <AnimatePresence>{s.idx < CARDS.length && <SwipeCard key={s.idx} idx={s.idx} onAnswer={swipe} />}</AnimatePresence>
            </div>
            <div className="guide-interest-actions mt-5 grid grid-cols-3 gap-3">
              <button onClick={() => swipe("no")} className="grid min-h-16 place-items-center rounded-2xl border-2 border-ink bg-white font-bold"><X aria-hidden /><span className="text-sm">No</span></button>
              <button onClick={() => swipe("maybe")} className="grid min-h-16 place-items-center rounded-2xl border-2 border-ink bg-white font-bold"><HelpCircle aria-hidden /><span className="text-sm">A veces</span></button>
              <button onClick={() => swipe("yes")} className="sticker grid min-h-16 place-items-center rounded-2xl bg-lago font-bold text-white"><Heart aria-hidden /><span className="text-sm">Sí</span></button>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="guide-grades grid gap-2">
            <p className="guide-grade-legend text-sm text-ink2">AD = logro destacado, A = logrado, B = en proceso, C = en inicio.</p>
            <div className="guide-grade-heading" aria-hidden="true"><span>Curso</span><div>{NOTAS.map((n) => <span key={n}>{n}</span>)}</div></div>
            {CURSOS.map((c) => (
              <div key={c} className="guide-grade-row flex items-center justify-between gap-2 rounded-2xl border border-line bg-white px-3 py-2">
                <span className="text-[15px] font-semibold">{c}</span>
                <div className="flex gap-1" role="radiogroup" aria-label={`Nota en ${c}`}>
                  {NOTAS.map((n) => (
                    <button
                      key={n}
                      role="radio"
                      aria-checked={s.notas[c] === n}
                      onClick={() => { set({ notas: { ...s.notas, [c]: s.notas[c] === n ? null : n } }); setMood(n === "AD" || n === "A" ? "happy" : "idle"); }}
                      className={`h-11 w-11 rounded-xl border-2 text-sm font-extrabold ${s.notas[c] === n ? (n === "C" ? "border-ink bg-magenta text-white" : "border-ink bg-ink text-white") : "border-line bg-paper"}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        );
      case 4:
        return <div className="grid gap-3">{TIPOS.map((t) => <Option key={t.id} on={s.pref === t.id} sub={t.sub} onClick={() => { set({ pref: t.id }); setMood("happy"); }}>{t.label}</Option>)}</div>;
      case 5:
        return <div className="grid gap-3">{GESTION.map((t) => <Option key={t.id} on={s.gestion === t.id} sub={t.sub} onClick={() => { set({ gestion: t.id }); setMood("happy"); }}>{t.label}</Option>)}</div>;
      case 6:
        return (
          <div className="guide-budget rounded-[22px] border-2 border-ink bg-white p-5 text-center">
            <p className="font-display text-[48px] font-extrabold" aria-live="polite">S/ {s.budget.toLocaleString("es-PE")}</p>
            <p className="text-ink2">al mes</p>
            <input type="range" min={0} max={3000} step={100} value={s.budget} onChange={(e) => set({ budget: +e.target.value })} aria-label="Presupuesto mensual en soles" className="mt-3 h-10 w-full accent-magenta" />
            <div className="mt-1 flex justify-between text-sm text-ink2"><span>S/ 0 (pública)</span><span>S/ 3,000</span></div>
          </div>
        );
      case 7:
        return (
          <div className="guide-concern-grid grid gap-2">
            <p className="guide-concern-hint text-sm text-ink2">Elige hasta 2 opciones. También puedes continuar sin marcar ninguna.</p>
            {CONCERNS.map((c) => {
              const on = s.concerns.includes(c.id);
              const tog = (id: Concern) => set({ concerns: on ? s.concerns.filter((x) => x !== id) : s.concerns.length < 2 ? [...s.concerns, id] : s.concerns });
              return <Option key={c.id} on={on} onClick={() => tog(c.id)}>{c.label}</Option>;
            })}
          </div>
        );
    }
    return null;
  })();

  return (
    <main className="guide-screen">
      <header className="guide-header safe-top flex items-center gap-3">
        <button onClick={back} aria-label="Volver" className="grid h-11 w-11 place-items-center rounded-full"><ArrowLeft aria-hidden /></button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={s.step + 1} aria-valuemax={total} aria-label={`Pregunta ${s.step + 1} de ${total}`}>
          <motion.div className="h-full rounded-full bg-lago" animate={{ width: `${((s.step + (s.step === 2 ? s.idx / CARDS.length : 0)) / total) * 100}%` }} />
        </div>
        <VoiceToggle />
      </header>
      <div className="guide-stage">
      <section className={`guide-panel guide-panel--${["grade", "city", "interests", "grades", "study", "institution", "budget", "concerns"][s.step]}`} aria-labelledby="guide-title">
        <header className="guide-panel-heading">
          <p className="guide-step-label">Paso {s.step + 1} de {total} · {stepNames[s.step]}</p>
          <h1 id="guide-title">{titles[s.step]}</h1>
        </header>
        <div className="guide-layout">
        <aside className="guide-companion">
        <Speech text={say} mood={mood} talking={s.speaking} onReplay={() => speak(say)} />
        </aside>
        <div className="guide-answer-column">
        <AnimatePresence mode="wait">
          <motion.div key={s.step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }} className="guide-question">
            {content}
          </motion.div>
        </AnimatePresence>
      {s.step !== 2 && (
        <footer className="guide-footer">
          <Btn disabled={!answered[s.step]} onClick={next}>{s.step === total - 1 ? "Ver mis 3 rumbos" : "Continuar"}<ArrowRight size={20} aria-hidden /></Btn>
        </footer>
      )}
        </div>
        </div>
      </section>
      </div>
    </main>
  );
}
