import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, ExternalLink, Gamepad2, MessageCircle, Play, Settings, Share2, Sparkles, Star, Volume2, X, Youtube } from "lucide-react";
import {
  CARRERA_BY_ID,
  FINANCIAMIENTO,
  INCOME_BASE,
  MERCADO,
  QUE_HARAS,
  SIM,
  VOCES,
  afinidad,
  costTxt,
  expectedCost,
  explain,
  fuenteCorta,
  future,
  list,
  matchBecas,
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
import { Mascot, Speech } from "../Mascot";
import { useVoice } from "../voice";
import { AreaIcon, Btn, Card, Meter, Note, Screen, Tag } from "../ui";
import { shareCard } from "../share";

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
  const { s, set, go, profile } = useApp();
  const e = explain(x.c, profile);
  const fav = s.fav.includes(x.c.id);
  const h = QUE_HARAS[x.c.id];
  return (
    <motion.li initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 * i, duration: 0.35 }} className={`rumbo-card rounded-[24px] bg-white p-4 ${i === 0 ? "rumbo-card--featured border-2 border-ink" : "border-2 border-line"}`}>
      <div className="rumbo-card-heading flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-ink bg-sol font-display text-lg font-extrabold">{i + 1}</span>
        <div className="rumbo-card-title flex-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-ink2"><AreaIcon area={x.c.area} size={16} />{x.c.area}</p>
          <h3 className="mt-0.5 text-[24px] font-extrabold">{x.c.nombre}</h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Tag tone={x.c.tipo === "U" ? "magenta" : "lago"}>{x.c.tipo === "U" ? "Universidad" : "Instituto"}</Tag>
            <Tag>{x.c.dur} años</Tag>
            <Tag tone={i === 0 ? "lago" : "sol"}>{i === 0 ? "Mayor afinidad" : `Afinidad ${afinidad(x.s)}`}</Tag>
          </div>
        </div>
        <button aria-label={fav ? "Quitar de favoritas" : "Guardar"} aria-pressed={fav} onClick={() => set({ fav: fav ? s.fav.filter((f) => f !== x.c.id) : [...s.fav, x.c.id] })} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-line">
          <Star size={20} className={fav ? "fill-sol" : ""} aria-hidden />
        </button>
      </div>
      <p className="rumbo-card-reason mt-3 text-[15px]">{e.reasons[0]}</p>
      <div className="rumbo-card-signals mt-3 grid gap-1.5">{signalsFor(x.c, s.gestion).map((g) => <SignalPill key={g.title} sig={g} />)}</div>
      {h && (
         <div className="rumbo-card-activities mt-3">
           <p className="rumbo-activities-label">Qué harías</p>
           <p className="text-sm">{h.haras.join(" · ")}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{h.manejaras.map((m) => <Tag key={m}>{m}</Tag>)}</div>
        </div>
      )}
      <div className="rumbo-card-actions mt-4 grid grid-cols-2 gap-2">
        <Btn small onClick={() => openDetail(set, go, x.c.id)}>Ver todo</Btn>
        <button className="rumbo-simulation" onClick={() => startSimulation(set, go, x.c.id)}><Gamepad2 size={18} aria-hidden />Simulación</button>
      </div>
    </motion.li>
  );
}

export function Results() {
  const { s, set, go, rec, restart, badge, addXp } = useApp();
  const speak = useVoice();
  const settingsDialog = useRef<HTMLDialogElement>(null);
  const line = "Estas opciones destacan según tus respuestas. Explóralas y compáralas.";
  useEffect(() => {
    void speak(line);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Screen>
      <div className="flex items-center justify-between">
        <h1 className="text-[30px] font-extrabold">Tus 3 rumbos</h1>
        <button className="settings-trigger" aria-label="Configuración" onClick={() => settingsDialog.current?.showModal()}><Settings size={22} aria-hidden /></button>
      </div>
      <div className="results-intro">
        <Mascot size={44} mood="happy" talking={s.speaking} />
        <p>{line}</p>
        <button className="results-replay" onClick={() => speak(line)} aria-label="Escuchar orientación"><Volume2 size={16} aria-hidden /><span>Escuchar</span></button>
      </div>
      {s.demoId && <p className="mb-3 text-sm text-ink2">Perfil de ejemplo {s.demoId} (inventado).</p>}
      <ol className="results-grid m-0 grid list-none gap-4 p-0">{rec.top.map((x, i) => <RumboCard key={x.c.id} x={x} i={i} />)}</ol>
      <p className="mt-3 text-sm text-ink2">Semáforo con datos oficiales de egresados (Minedu y Pronabec, 2023). Gris = no hay dato y no lo inventamos.</p>

      <section className="results-alternatives" aria-labelledby="alternatives-title">
      <h2 id="alternatives-title" className="text-2xl font-extrabold">Más carreras para explorar</h2>
      <p className="mt-2 text-ink2">Estas opciones también conectan con tus respuestas.</p>
      <ul className="alternatives-grid">
        {rec.more.map((x) => (
          <li key={x.c.id}>
            <button onClick={() => openDetail(set, go, x.c.id)}>
              <span className="alternative-icon"><AreaIcon area={x.c.area} size={24} /></span>
              <span className="alternative-content"><b>{x.c.nombre}</b><span className="alternative-meta">{x.c.tipo === "U" ? "Universidad" : "Instituto"} · {x.c.dur} años</span><span className="alternative-affinity">Afinidad {afinidad(x.s)}</span></span>
              <ArrowRight size={20} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      </section>

      <div className="page-actions mt-8 grid gap-3">
        <Btn onClick={() => { void shareCard(rec.top, s.nick); badge("compartidor"); addXp(15); }}><Share2 size={18} aria-hidden />Compartir mi Top 3</Btn>
        <button className="results-update" onClick={restart}>Actualizar mis respuestas<ArrowRight size={18} aria-hidden /></button>
      </div>
      <p className="mt-6 text-sm text-ink2">Rumbo orienta, no decide.</p>
      <dialog ref={settingsDialog} className="settings-dialog" aria-labelledby="settings-title" onClick={(e) => { if (e.target === e.currentTarget) settingsDialog.current?.close(); }}>
        <header><h2 id="settings-title">Configuración</h2><button aria-label="Cerrar configuración" onClick={() => settingsDialog.current?.close()}><X size={22} aria-hidden /></button></header>
        <label className="settings-name">Cómo te llamamos<input value={s.nick} maxLength={40} placeholder="Tu nombre o apodo" autoComplete="nickname" onChange={(e) => set({ nick: e.target.value })} /></label>
        <div className="settings-voice"><span>Leer mensajes en voz alta</span><button role="switch" aria-checked={s.voiceOn} aria-label="Leer mensajes en voz alta" onClick={() => { if (s.voiceOn) window.speechSynthesis?.cancel(); set({ voiceOn: !s.voiceOn, speaking: false }); }}><span /></button></div>
        <button className="settings-answers" onClick={() => { settingsDialog.current?.close(); restart(); }}><span><b>Actualizar mis respuestas</b><small>Vuelve al cuestionario para revisar tus rumbos.</small></span><ArrowRight size={20} aria-hidden /></button>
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
  const { s, set, go, profile } = useApp();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const c = s.sel ? CARRERA_BY_ID[s.sel] : undefined;
  if (!c) return null;
  const score = scoreOne(c, profile);
  return (
    <Screen>
      <div className="career-detail-page">
      <button onClick={() => go(s.detailOrigin)} className="mb-3 flex min-h-11 items-center gap-1 font-semibold"><ArrowLeft size={18} aria-hidden />{s.detailOrigin === "carreras" ? "Todas las carreras" : "Mis rumbos"}</button>
      <p className="flex items-center gap-1.5 text-sm font-semibold text-ink2"><AreaIcon area={c.area} size={16} />{c.area}</p>
      <h1 className="mt-1 text-[32px] font-extrabold">{c.nombre}</h1>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Tag tone={c.tipo === "U" ? "magenta" : "lago"}>{c.tipo === "U" ? "Universidad" : "Instituto"}</Tag>
        <Tag>{c.dur} años</Tag>
      </div>
      <div className="mt-3"><Meter value={score} label={`Afinidad ${afinidad(score)}`} tone="magenta" /></div>

      <div className="career-detail-workspace">
      <div className="career-detail-information">
      <div role="tablist" aria-label="Información de la carrera" className="career-detail-tabs">
        {TABS.map((t, i) => (
          <button ref={(el) => { tabRefs.current[i] = el; }} id={`career-tab-${t.id}`} aria-controls="career-detail-panel" key={t.id} role="tab" tabIndex={s.tab === t.id ? 0 : -1} aria-selected={s.tab === t.id} onClick={() => set({ tab: t.id })} onKeyDown={(e) => {
            const next = e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i + TABS.length - 1) % TABS.length : -1;
            if (next < 0) return; e.preventDefault(); set({ tab: TABS[next]!.id }); tabRefs.current[next]?.focus();
          }}>{t.label}</button>
        ))}
      </div>
      <div id="career-detail-panel" role="tabpanel" tabIndex={0} aria-labelledby={`career-tab-${s.tab}`} className="career-detail-panels">
        {s.tab === "resumen" && <Resumen c={c} />}
        {s.tab === "plata" && <Plata c={c} />}
      </div>
      </div>
      <aside className="career-detail-companion" aria-label="Experimenta y descubre la carrera">
        <section className="career-experience" aria-labelledby="career-experience-title">
          <div className="experience-eyebrow"><Gamepad2 size={19} aria-hidden />Experiencia interactiva</div>
          <div className="experience-preview" aria-hidden="true"><span className="experience-spark"><Sparkles size={22} /></span><div className="experience-orbit"><span className="experience-area-icon"><AreaIcon area={c.area} size={48} /></span></div><div className="experience-preview-steps"><span>Observa</span><ArrowRight size={14} /><span>Decide</span><ArrowRight size={14} /><span>Descubre</span></div></div>
          <h2 id="career-experience-title">Vive un día en <span>{c.nombre}</span></h2>
          <p>Prueba situaciones de {c.area.toLocaleLowerCase("es")} y descubre cómo te sientes al tomar decisiones.</p>
          <div className="experience-meta"><Gamepad2 size={16} aria-hidden /><span>{(SIM[c.area] ?? []).length} situaciones · Tú decides</span></div>
          <Btn onClick={() => startSimulation(set, go, c.id)}><Play size={20} aria-hidden />Comenzar experiencia<ArrowRight size={19} aria-hidden /></Btn>
        </section>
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

function Resumen({ c }: { c: Career }) {
  const { profile } = useApp();
  const e = explain(c, profile);
  const h = QUE_HARAS[c.id];
  return (
    <>
      <Card className="career-info-card">
        <h2 className="text-xl font-extrabold">Por qué encaja contigo</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">{e.reasons.map((t) => <li key={t}>{t}</li>)}</ul>
        <div className="mt-3 grid gap-2">{e.warnings.map((t) => <Note key={t} tone="magenta">{t}</Note>)}</div>
      </Card>
      {h && (
        <Card className="career-info-card career-activities">
          <h2 className="text-xl font-extrabold">Qué harás</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">{h.haras.map((t) => <li key={t}>{t}</li>)}</ul>
          <h3 className="mt-3 text-lg font-extrabold">Herramientas que usarás</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">{h.manejaras.map((m) => <Tag key={m} tone="lago">{m}</Tag>)}</div>
          <h3 className="mt-3 text-lg font-extrabold">Dónde trabajarás</h3>
          <p className="mt-1">{list(c.sal)}.</p>
        </Card>
      )}
      <Card className="career-info-card">
        <h3 className="text-lg font-extrabold">Requisitos</h3>
        <ul className="mt-1 list-disc pl-5">{c.req.map((r) => <li key={r}>{r}</li>)}</ul>
        <h3 className="mt-3 text-lg font-extrabold">Cursos del cole que más pesan</h3>
        <p className="mt-1">{list(c.cur)}</p>
      </Card>
      <Card className="career-info-card career-quote bg-sol-soft">
        <p className="font-display text-lg font-bold">«{VOCES[c.area]}»</p>
        <p className="mt-2 text-sm text-ink2">Voz de ejemplo, inventada. No es de una persona real.</p>
      </Card>
    </>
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

function Plata({ c }: { c: Career }) {
  const { s, profile } = useApp();
  const m = MERCADO[c.id];
  const becas = matchBecas(FINANCIAMIENTO, { budget: profile.budget, grades: profile.grades }).slice(0, 3);
  const cost = expectedCost(c, s.gestion);
  return (
    <>
      <div className="career-financial-signals grid gap-3">{signalsFor(c, s.gestion).map((g) => <SignalPill key={g.title} sig={g} big />)}</div>
      <Card className="career-info-card">
        <h2 className="text-xl font-extrabold">Lo que cuesta vs. lo que ganarías</h2>
        <p className="mt-1 text-sm text-ink2">Pensión {costTxt(c)}. Calculado para {s.gestion === "publica" ? "una pública" : s.gestion === "privada" ? "una particular (pensión más alta)" : "un punto medio"}, sin materiales ni pasajes.</p>
        <div className="mt-4"><CostVsPay items={[{ name: c.nombre, cost, year: m?.ingresoMediano ? m.ingresoMediano * 12 : null }]} /></div>
        {m?.p10 != null && m.p90 != null && m.ingresoMediano != null && (
          <p className="mt-4 text-sm">8 de cada 10 egresados ganan entre <b>{money(m.p10)}</b> y <b>{money(m.p90)}</b> al mes.</p>
        )}
        {m?.ingresoMediano != null && m.confianza !== "alta" && <div className="mt-3"><Note tone="sol">Dato aproximado: viene de un grupo de carreras parecidas. Tómalo como pista.</Note></div>}
        {m?.fuente ? (
          <p className="mt-3 text-sm text-ink2">Fuente: {fuenteCorta(m)}, datos de {m.fechaDato}. {m.url && <a href={m.url} target="_blank" rel="noopener noreferrer" className="font-bold text-magenta underline">Ver fuente</a>}</p>
        ) : (
          <p className="mt-3 text-sm text-ink2">Sin dato oficial de sueldo. Búscalo en Mi Carrera (MTPE) o Ponte en Carrera (Minedu).</p>
        )}
      </Card>
      <Note tone="lago">Son promedios del empleo formal, no una garantía. Muchos jóvenes terminan trabajando en algo distinto a lo que estudiaron: elige también por lo que disfrutas.</Note>
      <Card className="career-info-card">
        <h2 className="text-xl font-extrabold">Becas que podrías buscar</h2>
        <ul className="mt-2 grid list-none gap-3 p-0">
          {becas.map(({ beca, porque }) => (
            <li key={beca.id} className="rounded-2xl bg-paper p-3">
              <b>{beca.nombre}</b> <span className="text-sm text-ink2">· {beca.entidad}</span>
              <p className="mt-1 text-sm">{porque}</p>
              {beca.url && <a href={beca.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-magenta underline"><ExternalLink size={14} aria-hidden />Bases oficiales</a>}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

export function Sim() {
  const { s, set, go, addXp, badge, notify } = useApp();
  const speak = useVoice();
  const sim = s.sim;
  const c = sim ? CARRERA_BY_ID[sim.id] : undefined;
  const steps = c ? (SIM[c.area] ?? []) : [];
  const q = sim ? steps[sim.qi] : undefined;
  useEffect(() => {
    if (q && sim?.pick == null) void speak(q.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim?.qi]);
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
      <div className="mt-2"><Speech text={picked ? picked.result : q.q} mood={picked ? "happy" : "think"} talking={s.speaking} /></div>
      {picked ? (
        <Btn onClick={next}>{sim.qi + 1 < steps.length ? "Siguiente situación" : "Terminar el día"}</Btn>
      ) : (
        <div className="grid gap-3">
          {q.options.map((o, i) => (
            <Btn key={o.text} variant="secondary" className="!justify-start text-left" onClick={() => { set({ sim: { ...sim, pick: i, pasion: clamp(sim.pasion + o.pasion * 12), estres: clamp(sim.estres + o.estres * 14) } }); void speak(o.result); }}>{o.text}</Btn>
          ))}
        </div>
      )}
    </Screen>
  );
}
