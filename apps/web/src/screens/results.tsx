import { useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, ExternalLink, Gamepad2, MessageCircle, Pencil, PlayCircle, Settings, Share2, Sparkles, Star, X, Youtube } from "lucide-react";
import {
  CARRERA_BY_ID,
  INCOME_BASE,
  MERCADO,
  QUE_HARAS,
  SIM,
  afinidad,
  costFit,
  explain,
  future,
  money,
  payLevel,
  scoreOne,
  worthIt,
  youtubeSearch,
  type Career,
  type Scored,
  type Signal,
} from "@rumbo/engine";
import { useApp } from "../store";
import { Speech } from "../Mascot";
import { useVoice } from "../voice";
import { AreaIcon, Btn, Card, Meter, Screen, Tag } from "../ui";
import { shareCard } from "../share";
import { validarApodo } from "../nick";
import { VoiceToggle } from "./onboarding";
import { NIVEL_TEXTO } from "../orientador";
import { useVideos } from "../videos";
import { FuentesAlcance, IaTarjeta, primerPorQue, tonoNivel } from "./iaview";
import { CareerFit, CareerValue } from "./career-decision";

export const askRumbi = (text: string, careerId?: string) => window.dispatchEvent(new CustomEvent("rumbi-ask", { detail: { text, careerId } }));

const LIGHT = {
  verde: { dot: "bg-[#1f9d55]", bg: "bg-[#e3f6ea]", word: "Sí" },
  ambar: { dot: "bg-sol", bg: "bg-sol-soft", word: "Más o menos" },
  rojo: { dot: "bg-magenta", bg: "bg-magenta-soft", word: "No mucho" },
  gris: { dot: "bg-ink2/40", bg: "bg-line/60", word: "Sin dato" },
} as const;

export function SignalPill({ sig, big }: { sig: Signal; big?: boolean }) {
  const l = LIGHT[sig.light];
  if (!big)
    return (
      <div className={`flex items-center gap-2 rounded-xl ${l.bg} px-3 py-2`} title={sig.detail}>
        <span className={`h-3 w-3 shrink-0 rounded-full ${l.dot}`} aria-hidden />
        <span className="flex-1 text-[14px] font-bold">{sig.title}</span>
        <span className="text-right font-display text-[15px] font-extrabold">{sig.light === "gris" ? "Sin dato" : sig.value}</span>
      </div>
    );
  return (
    <div className={`rounded-2xl ${l.bg} px-3 py-2`} title={sig.detail}>
      <p className="flex items-center gap-1.5 text-[13px] font-bold">
        <span className={`h-2.5 w-2.5 rounded-full ${l.dot}`} aria-hidden />
        {sig.title}
      </p>
      <p className={`font-display font-extrabold leading-tight ${big ? "text-xl" : "text-[15px]"}`}>{sig.light === "gris" ? "Sin dato" : sig.value}</p>
      {big && <p className="mt-1 text-sm">{sig.detail}</p>}
    </div>
  );
}

export function signalsFor(c: Career, gestion: Parameters<typeof worthIt>[2]) {
  const m = MERCADO[c.id];
  return [payLevel(m, INCOME_BASE), worthIt(c, m, gestion), future(m)];
}

const openDetail = (set: ReturnType<typeof useApp>["set"], go: ReturnType<typeof useApp>["go"], id: string) => {
  set({ sel: id, tab: "resumen", detailOrigin: "results" });
  go("detail");
};

const startSimulation = (set: ReturnType<typeof useApp>["set"], go: ReturnType<typeof useApp>["go"], id: string) => {
  set({ sel: id, sim: { id, qi: 0, pasion: 50, estres: 30, pick: null, done: false } });
  go("sim");
};

function RumboCard({ x, i }: { x: Scored; i: number }) {
  const tieneVideo = useVideos().has(x.c.id);
  const { s, set, go, profile, iaOf } = useApp();
  const ia = iaOf(x.c.id);
  const e = explain(x.c, profile);
  const nivel = ia?.nivel_ajuste ?? (x.s >= 70 ? "alto" : x.s >= 50 ? "medio" : "exploratorio");
  const fav = s.fav.includes(x.c.id);
  const h = QUE_HARAS[x.c.id];
  return (
    <motion.li initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 * i, duration: 0.35 }} className={`rumbo-card rounded-[24px] bg-white p-4 ${i === 0 ? "rumbo-card--featured" : ""}`}>
      <div className="rumbo-card-heading flex items-start gap-3">
        <div className="rumbo-card-topline"><span className="rumbo-card-number">{i + 1}</span><p><AreaIcon area={x.c.area} size={15} />{x.c.area}</p></div>
        <div className="rumbo-card-title flex-1">
          <h3 className="mt-0.5 text-[24px] font-extrabold">{x.c.nombre}</h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Tag tone={x.c.tipo === "U" ? "magenta" : "lago"}>{x.c.tipo === "U" ? "Universidad" : "Instituto"}</Tag>
            <Tag>{x.c.dur} años</Tag>
            <span className="rumbo-card-fit"><Tag tone={tonoNivel(nivel)}>{NIVEL_TEXTO[nivel]}</Tag></span>
          </div>
        </div>
        <button aria-label={fav ? "Quitar de favoritas" : "Guardar"} aria-pressed={fav} onClick={() => set({ fav: fav ? s.fav.filter((f) => f !== x.c.id) : [...s.fav, x.c.id] })} className="rumbo-card-save">
          <Star size={20} className={fav ? "fill-sol" : ""} aria-hidden />
        </button>
      </div>
      <div className="rumbo-card-reason mt-3 text-[15px]"><p className="rumbo-section-label">Por qué podría encajarte</p><p>{ia ? primerPorQue(ia) || e.reasons[0] : e.reasons[0]}</p></div>
      <IaTarjeta r={ia ?? {
        carrera_id: x.c.id, nombre: x.c.nombre, tipo: x.c.tipo, area: x.c.area,
        duracion_anios: x.c.dur, nivel_ajuste: nivel,
        pension: { min: x.c.min, max: x.c.max },
        presupuesto: {
          estado: profile.budget >= x.c.max ? "cabe_en_cualquiera" : profile.budget >= x.c.min ? "solo_economica_o_publica" : "fuera",
          mensaje: costFit(x.c, profile),
        },
        mercado: { demanda_texto: MERCADO[x.c.id]?.demanda && MERCADO[x.c.id]?.demanda !== "sin_dato" ? future(MERCADO[x.c.id]).detail : "Demanda laboral: por confirmar" },
      }} />
      {h && (
         <div className="rumbo-card-activities mt-3">
           <p className="rumbo-activities-label">Qué harías</p>
           <p className="text-sm">{h.haras.join(" · ")}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{h.manejaras.map((m) => <Tag key={m}>{m}</Tag>)}</div>
        </div>
      )}
      {tieneVideo ? (
        <div className="rumbo-card-actions mt-4 grid gap-2">
          <button className="rumbo-mobile-activity flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-ink bg-magenta px-4 text-base font-extrabold text-white" onClick={() => { set({ sel: x.c.id, videoOrigin: "results", videoView: "video" }); go("explorar"); }}>
            <PlayCircle size={22} aria-hidden />Ver video guía y reto
          </button>
          <p className="rumbo-mobile-activity text-center text-xs font-semibold text-ink2">1 minuto · 3 niveles</p>
          <div className="rumbo-desktop-activities">
            <div><button className="rumbo-video-button" onClick={() => { set({ sel: x.c.id, videoOrigin: "results", videoView: "video" }); go("explorar"); }}><PlayCircle size={20} aria-hidden />Ver video</button><p>1 minuto</p></div>
            <div><button className="rumbo-challenge-button" onClick={() => { set({ sel: x.c.id, videoOrigin: "results", videoView: "reto" }); go("explorar"); }}><Gamepad2 size={20} aria-hidden />Guía y reto</button><p>3 niveles · Sin reloj · Con pistas</p></div>
          </div>
           <button className="rumbo-detail-link" onClick={() => openDetail(set, go, x.c.id)}>Explorar esta carrera<ArrowRight size={17} aria-hidden /></button>
        </div>
      ) : (
        <div className="rumbo-card-actions mt-4 grid grid-cols-2 gap-2">
          <Btn small onClick={() => openDetail(set, go, x.c.id)}>Ver todo</Btn>
          <button className="rumbo-simulation" onClick={() => startSimulation(set, go, x.c.id)}><Gamepad2 size={18} aria-hidden />Simulación</button>
        </div>
      )}
    </motion.li>
  );
}

export function Results() {
  const { s, set, go, rec, restart, badge, addXp, notify } = useApp();
  const [sharing, setSharing] = useState(false);
  const settingsDialog = useRef<HTMLDialogElement>(null);
  const res = s.demoId ? null : s.ia.rec;
  const share = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      if (await shareCard(rec.top, s.nick)) { badge("compartidor"); addXp(15); }
    } catch { notify("No pude preparar la imagen. Inténtalo de nuevo."); }
    finally { setSharing(false); }
  };
  return (
    <Screen>
      <div className="results-heading">
        <h1 className="text-[30px] font-extrabold">Tus 3 rumbos</h1>
        <div className="results-heading-controls">
          <span className="inline-flex min-h-9 items-center gap-1 rounded-full border-2 border-line bg-white px-3 text-sm font-bold" title="Ganas puntos al conversar, explorar y resolver retos" aria-label={`${s.xp} puntos y ${s.badges.length} insignias`}><Star size={16} className="fill-sol" aria-hidden />{s.xp} pts · {s.badges.length} {s.badges.length === 1 ? "insignia" : "insignias"}</span>
        <VoiceToggle />
        <button className="settings-trigger" aria-label="Configuración" onClick={() => settingsDialog.current?.showModal()}><Settings size={22} aria-hidden /></button>
        </div>
      </div>
      <ol className="results-grid m-0 grid list-none gap-4 p-0">{rec.top.map((x, i) => <RumboCard key={x.c.id} x={x} i={i} />)}</ol>
      <FuentesAlcance res={res} />

      <section className="results-next-step" aria-labelledby="results-next-title">
        <div className="results-next-copy"><span><Share2 size={21} aria-hidden /></span><div><h2 id="results-next-title">¿Qué sigue?</h2><p>Comparte tus opciones y conversa sobre lo que te interesa.</p></div></div>
        <div className="results-next-actions">
          <button className="results-share" disabled={sharing} aria-busy={sharing} onClick={() => void share()}><Share2 size={17} aria-hidden />{sharing ? "Preparando imagen…" : "Compartir mis 3 rumbos"}</button>
          <div className="results-update-option"><button className="results-update" onClick={() => go("conversa")}><Pencil size={17} aria-hidden />Actualizar mis respuestas</button><p>Tus intereses pueden cambiar.</p></div>
        </div>
      </section>
      <dialog ref={settingsDialog} className="settings-dialog" aria-labelledby="settings-title" onClick={(e) => { if (e.target === e.currentTarget) settingsDialog.current?.close(); }}>
        <header><h2 id="settings-title">Configuración</h2><button aria-label="Cerrar configuración" onClick={() => settingsDialog.current?.close()}><X size={22} aria-hidden /></button></header>
        <label className="settings-name">Cómo te llamamos<input value={s.nick} maxLength={14} placeholder="Tu nombre o apodo" autoComplete="nickname" onChange={(e) => { const v = validarApodo(e.target.value); if (v.ok || e.target.value.length < 2 || e.target.value.length < s.nick.length) set({ nick: e.target.value.slice(0, 14) }); }} /></label>
        <div className="settings-voice"><span>Leer mensajes en voz alta</span><button role="switch" aria-checked={s.voiceOn} aria-label="Leer mensajes en voz alta" onClick={() => { if (s.voiceOn) window.speechSynthesis?.cancel(); set({ voiceOn: !s.voiceOn, speaking: false }); }}><span /></button></div>
        <button className="settings-answers" onClick={() => { settingsDialog.current?.close(); go("conversa"); }}><span><b>Actualizar mis respuestas</b><small>Vuelve a la conversación con lo que ya me contaste.</small></span><ArrowRight size={20} aria-hidden /></button>
        <button className="settings-answers" onClick={() => { settingsDialog.current?.close(); restart(); }}><span><b>Empezar de cero</b><small>Borra la conversación y empieza otra vez.</small></span><ArrowRight size={20} aria-hidden /></button>
        <Btn onClick={() => settingsDialog.current?.close()}>Listo</Btn>
      </dialog>
    </Screen>
  );
}

const TABS = [
  { id: "resumen", label: "¿Es para mí?" },
  { id: "plata", label: "¿Vale la pena?" },
] as const;

export function Detail() {
  const { s, set, go, profile, iaOf } = useApp();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tieneVideo = useVideos().has(s.sel ?? "");
  const c = s.sel ? CARRERA_BY_ID[s.sel] : undefined;
  if (!c) return null;
  const score = scoreOne(c, profile);
  const ia = iaOf(c.id);
  return (
    <Screen>
      <div className="career-detail-page">
      <button onClick={() => go(s.detailOrigin)} className="mb-3 flex min-h-11 items-center gap-1 font-semibold"><ArrowLeft size={18} aria-hidden />{s.detailOrigin === "carreras" ? "Todas las carreras" : "Mis rumbos"}</button>
      <div className="career-detail-workspace">
      <div className="career-detail-information">
      <header className={`career-detail-header${tieneVideo ? " career-detail-header--activities" : ""}`}>
      <div className="career-detail-identity">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-ink2"><AreaIcon area={c.area} size={16} />{c.area}</p>
      <h1 className="mt-1 text-[32px] font-extrabold">{c.nombre}</h1>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Tag tone={c.tipo === "U" ? "magenta" : "lago"}>{c.tipo === "U" ? "Universidad" : "Instituto"}</Tag>
        <Tag>{c.dur} años</Tag>
        <span className="career-detail-desktop-affinity"><Tag tone="lago">{ia ? NIVEL_TEXTO[ia.nivel_ajuste] : `Afinidad ${afinidad(score)}`}</Tag></span>
      </div>
      {tieneVideo && <button className="career-detail-mobile-activity mt-4 sm:max-w-sm flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-ink bg-magenta px-4 text-base font-extrabold text-white" onClick={() => { set({ sel: c.id, videoOrigin: "detail", videoView: "video" }); go("explorar"); }}><PlayCircle size={22} aria-hidden />Ver video guía y reto</button>}
      <div className="career-detail-mobile-affinity mt-3"><Tag tone="lago">{ia ? NIVEL_TEXTO[ia.nivel_ajuste] : `Afinidad ${afinidad(score)}`}</Tag></div>
      </div>
      {tieneVideo && <div className="career-detail-header-activities">
        <div className="career-detail-activity-options">
          <button className="rumbo-video-button" onClick={() => { set({ sel: c.id, videoOrigin: "detail", videoView: "video" }); go("explorar"); }}><PlayCircle size={20} aria-hidden /><span>Ver video <span className="career-detail-button-meta">· 1 min</span></span></button>
          <button className="rumbo-challenge-button" title="3 niveles · Sin reloj · Con pistas" onClick={() => { set({ sel: c.id, videoOrigin: "detail", videoView: "reto" }); go("explorar"); }}><Gamepad2 size={20} aria-hidden /><span>Guía y reto <span className="career-detail-button-meta">· 3 niveles</span></span></button>
        </div>
      </div>}
      </header>

      <div role="tablist" aria-label="Información de la carrera" className="career-detail-tabs">
        {TABS.map((t, i) => (
          <button ref={(el) => { tabRefs.current[i] = el; }} id={`career-tab-${t.id}`} aria-controls="career-detail-panel" key={t.id} role="tab" tabIndex={s.tab === t.id ? 0 : -1} aria-selected={s.tab === t.id} onClick={() => set({ tab: t.id })} onKeyDown={(e) => {
            const next = e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i + TABS.length - 1) % TABS.length : -1;
            if (next < 0) return; e.preventDefault(); set({ tab: TABS[next]!.id }); tabRefs.current[next]?.focus();
          }}>{t.label}</button>
        ))}
      </div>
      <div id="career-detail-panel" role="tabpanel" tabIndex={0} aria-labelledby={`career-tab-${s.tab}`} className="career-detail-panels">
        {s.tab === "resumen" && <CareerFit c={c} />}
        {s.tab === "plata" && <CareerValue c={c} />}
      </div>
      </div>
      <aside className="career-detail-companion" aria-label="Recursos de la carrera">
        <div className="career-detail-resources">
          <section className="career-video"><span className="career-resource-icon"><Youtube size={24} aria-hidden /></span><div><h2>Conoce la carrera en video</h2><p>Explora experiencias y actividades de esta profesión.</p><a href={youtubeSearch(c)} target="_blank" rel="noopener noreferrer">Buscar en YouTube<ExternalLink size={16} aria-hidden /></a></div></section>
          <section className="career-questions"><div className="career-questions-heading"><MessageCircle size={23} aria-hidden /><h2>Resuelve tus dudas con Rumbi</h2></div><p>¿Qué más te gustaría saber de esta carrera?</p><div>{["¿Qué es lo más difícil?", "¿Cómo sé si me gustaría?", "¿Qué puedo practicar desde el colegio?"].map((question) => <button key={question} onClick={() => askRumbi(`Sobre ${c.nombre}: ${question}`, c.id)}>{question}<ArrowRight size={16} aria-hidden /></button>)}</div></section>
        </div>
      </aside>
      </div>
      </div>
    </Screen>
  );
}

export function CostVsPay({ items }: { items: { name: string; cost: number; year: number | null }[] }) {
  const max = Math.max(1, ...items.flatMap((i) => [i.cost, i.year ?? 0]));
  return (
    <div className="grid gap-4" role="img" aria-label={items.map((i) => `${i.name}: estudiarla cuesta ${money(i.cost)}; en un año de trabajo ganarías ${i.year ? money(i.year) : "sin dato"}`).join(". ")}>
      {items.map((i) => (
        <div key={i.name}>
          <p className="font-bold">{i.name}</p>
          <div className="mt-1 grid gap-1 text-sm">
            <div className="flex items-center gap-2"><span className="w-24 shrink-0">Te cuesta</span><div className="h-4 flex-1 rounded bg-line"><div className="h-4 rounded bg-magenta" style={{ width: `${Math.max(2, (i.cost / max) * 100)}%` }} /></div><b className="w-20 text-right">{money(i.cost)}</b></div>
            <div className="flex items-center gap-2"><span className="w-24 shrink-0">Ganas en 1 año</span><div className="h-4 flex-1 rounded bg-line">{i.year != null && <div className="h-4 rounded bg-lago" style={{ width: `${(i.year / max) * 100}%` }} />}</div><b className="w-20 text-right">{i.year != null ? money(i.year) : "sin dato"}</b></div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Sim() {
  const { s, set, go, addXp, badge, notify } = useApp();
  const speak = useVoice();
  const sim = s.sim;
  const c = sim ? CARRERA_BY_ID[sim.id] : undefined;
  const steps = c ? (SIM[c.area] ?? []) : [];
  const q = sim ? steps[sim.qi] : undefined;
  if (!sim || !c) return null;
  const clamp = (n: number) => Math.max(0, Math.min(100, n));

  if (sim.done || !q) {
    const react = (d: number) => {
      set({ bonus: { ...s.bonus, [c.id]: (s.bonus[c.id] ?? 0) + d }, sim: null });
      addXp(25);
      badge("detective");
      notify(d > 0 ? "Anotado: te gustó" : d < 0 ? "Anotado: no es lo tuyo" : "Anotado");
      go("results");
    };
    return (
      <Screen>
        <Speech text={`Fin del día en ${c.nombre}. ¿Cómo te sentiste?`} mood="wow" talking={s.speaking} />
        <Card className="grid gap-3">
          <Meter value={sim.pasion} label="Pasión" tone="lago" />
          <Meter value={sim.estres} label="Estrés" tone="magenta" />
        </Card>
        <p className="mt-3 text-ink2">Tu respuesta reordena tus recomendaciones.</p>
        <div className="mt-4 grid gap-3">
          <Btn onClick={() => react(8)}>Me emocionó</Btn>
          <Btn variant="secondary" onClick={() => react(0)}>Más o menos</Btn>
          <Btn variant="secondary" onClick={() => react(-8)}>No es lo mío</Btn>
        </div>
        <p className="mt-5 text-sm text-ink2">Simulación referencial: la vida real cambia según el lugar y el trabajo.</p>
      </Screen>
    );
  }
  const picked = sim.pick != null ? q.options[sim.pick] : null;
  const next = () => set({ sim: { ...sim, pick: null, qi: sim.qi + 1, done: sim.qi + 1 >= steps.length } });
  return (
    <Screen>
      <button onClick={() => go("results")} className="mb-2 flex min-h-11 items-center gap-1 font-semibold"><ArrowLeft size={18} aria-hidden />Salir</button>
      <p className="text-sm font-semibold text-ink2">Un día en {c.nombre} · situación {sim.qi + 1} de {steps.length}</p>
       <div className="mt-2"><Speech text={picked ? picked.result : q.q} mood={picked ? "happy" : "think"} talking={s.speaking} onReplay={() => void speak(picked ? picked.result : q.q)} /></div>
      {picked ? (
        <Btn onClick={next}>{sim.qi + 1 < steps.length ? "Siguiente situación" : "Terminar el día"}</Btn>
      ) : (
        <div className="grid gap-3">
          {q.options.map((o, i) => (
            <Btn key={o.text} variant="secondary" className="!justify-start text-left" onClick={() => { set({ sim: { ...sim, pick: i, pasion: clamp(sim.pasion + o.pasion * 12), estres: clamp(sim.estres + o.estres * 14) } }); }}>{o.text}</Btn>
          ))}
        </div>
      )}
    </Screen>
  );
}
