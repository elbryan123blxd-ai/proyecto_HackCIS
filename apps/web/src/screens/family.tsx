import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronDown, Compass, ExternalLink, TrendingUp, Volume2, Wallet } from "lucide-react";
import { FINANCIAMIENTO, MERCADO, RUTA_12_MESES, expectedCost, matchBecas, money } from "@rumbo/engine";
import { useApp, type Screen as ScreenId } from "../store";
import { Mascot } from "../Mascot";
import { useVoice } from "../voice";
import { AreaIcon, Btn, Card, Note, Screen } from "../ui";

const FAMILY_CHECKS: Record<string, { expenses: string; check: string }> = {
  Tecnología: { expenses: "Consulta si necesitarás una computadora propia y licencias de software, y qué equipos ofrece la institución.", check: "¿Qué acceso tendrás a laboratorios y software fuera del horario de clases?" },
  Ingeniería: { expenses: "Consulta por materiales de proyectos, equipo de protección y traslados para las prácticas.", check: "¿Los materiales y el uso de laboratorios están incluidos en los pagos?" },
  Salud: { expenses: "Consulta por uniformes, materiales y transporte a los lugares de práctica.", check: "¿Dónde se realizan las prácticas y qué gastos asume el estudiante?" },
  Negocios: { expenses: "Consulta por libros, software y posibles pagos por certificaciones adicionales.", check: "¿Qué certificaciones son opcionales y cuáles están incluidas en la pensión?" },
  "Sociales y comunicación": { expenses: "Consulta por equipos, software y materiales para los proyectos.", check: "¿La institución presta equipos para los trabajos o debes conseguirlos por tu cuenta?" },
  "Arte y diseño": { expenses: "Consulta por materiales, impresiones, software y equipos para los proyectos.", check: "¿Qué materiales y equipos debes adquirir durante el primer ciclo?" },
  Industria: { expenses: "Consulta por herramientas, equipo de protección y materiales de taller.", check: "¿Qué herramientas presta la institución y cuáles debes comprar?" },
  Servicios: { expenses: "Consulta por materiales, uniformes y traslados para actividades prácticas.", check: "¿Qué gastos adicionales pueden tener las actividades y prácticas?" },
};

export function Familia() {
  const { s, rec, badge } = useApp();
  const speak = useVoice();
  useEffect(() => badge("familia"), [badge]);
  const line = "Lo que conviene saber para acompañar sus estudios: tiempo, inversión y gastos por consultar.";
  useEffect(() => {
    void speak(line);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const maxIncome = Math.max(1, ...rec.top.map(({ c }) => MERCADO[c.id]?.ingresoMediano ?? 0));

  return (
    <Screen>
      <div className="family-page">
      <h1 className="text-[32px] font-extrabold">Para la familia</h1>
      <div className="results-intro"><Mascot size={44} mood="happy" talking={s.speaking} /><p>{line}</p><button className="results-replay" onClick={() => speak(line)} aria-label="Escuchar orientación familiar"><Volume2 size={16} aria-hidden /><span>Escuchar</span></button></div>

      <section className="family-study-grid" aria-label="Qué prever para cada carrera">
        {rec.top.map(({ c }, i) => {
          const checks = FAMILY_CHECKS[c.area] ?? { expenses: "Consulta por materiales, equipos y transporte para las prácticas.", check: "¿Qué pagos adicionales debes prever además de la pensión?" };
          const cost = expectedCost(c, s.gestion);
          const hasCost = Number.isFinite(cost) && cost >= 0;
          return <Card key={c.id} className="family-study-card">
            <header><div className="family-card-top"><span className="family-area-icon"><AreaIcon area={c.area} size={23} /></span><span>OPCIÓN {i + 1}</span></div><h2>{c.nombre}</h2><p>{c.tipo === "U" ? "Universidad" : "Instituto"} · {c.dur} años de estudio</p></header>
            <div className="family-investment"><h3><Wallet size={17} aria-hidden />Inversión en pensiones</h3><p className="family-cost">{hasCost ? cost === 0 ? "Sin pensión estimada" : `≈ ${money(cost)}` : "Costo por confirmar"}</p><p>{hasCost ? "Total referencial de toda la carrera." : "Confirma los pagos con la institución."}</p><span>{s.gestion === "publica" ? "Referencia para opción pública" : s.gestion === "privada" ? "Referencia para opción privada" : "Referencia intermedia del catálogo"}</span></div>
            <section className="family-expenses"><h3>Gastos por consultar</h3><p>{checks.expenses}</p></section>
            <section className="family-enrollment"><h3>Antes de matricularse</h3><p>{checks.check}</p></section>
          </Card>
        })}
      </section>
      <p className="family-cost-note">Pensiones referenciales del catálogo, calculadas con 12 pagos al año. No incluyen matrícula, materiales, transporte ni titulación. Confirma montos y número de pagos con cada institución.</p>

      <section className="family-income" aria-labelledby="family-income-title">
        <div className="family-income-heading"><span className="family-income-icon"><TrendingUp size={23} aria-hidden /></span><div><h2 id="family-income-title">Ingresos mensuales de referencia</h2><p>Promedio de egresados con empleo formal.</p></div></div>
        <ul>{rec.top.map(({ c }) => {
          const income = MERCADO[c.id]?.ingresoMediano;
          const hasIncome = income != null && income > 0;
          return <li key={c.id}><span className="family-income-name">{c.nombre}</span><span className="family-income-track" aria-hidden="true">{hasIncome && <span style={{ width: `${income / maxIncome * 100}%` }} />}</span><b>{hasIncome ? <>{money(income)} <small>/ mes</small></> : "Sin dato oficial"}</b></li>;
        })}</ul>
        <p className="family-income-source">Fuente: Minedu y Pronabec (dic. 2024). Son valores orientativos, no sueldos garantizados.</p>
      </section>
      </div>
    </Screen>
  );
}

export function Becas() {
  const { profile, go } = useApp();
  const list = matchBecas(FINANCIAMIENTO, { budget: profile.budget, grades: profile.grades });
  return (
    <Screen>
      <h1 className="text-[32px] font-extrabold">Becas y créditos</h1>
      <p className="mt-2 text-ink2">Ordenadas según tus notas y tu presupuesto. Antes de postular, confirma requisitos y fechas en la web oficial.</p>
      <div className="scholarship-grid mt-5 grid gap-3">
        {list.map(({ beca: f, porque }) => (
          <Card key={f.id}>
            <h2 className="text-2xl font-extrabold">{f.nombre}</h2>
            <p className="text-sm font-semibold text-ink2">{f.entidad}</p>
            <div className="mt-2"><Note tone="lago">{porque}</Note></div>
            <h3 className="mt-3 font-extrabold">Para quién</h3>
            <p>{f.para_quien}</p>
            <h3 className="mt-3 font-extrabold">Qué cubre</h3>
            <p>{f.cubre}</p>
            <details className="mt-3">
              <summary className="cursor-pointer font-bold">Requisitos (resumen)</summary>
              <p className="mt-1">{f.requisitos_resumen}</p>
            </details>
            <p className="mt-3 text-sm text-ink2">Revisado: {f.fecha_verificacion}. Las bases cambian cada año.</p>
            {f.url && <a href={f.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 font-bold text-magenta underline"><ExternalLink size={16} aria-hidden />Bases oficiales</a>}
          </Card>
        ))}
        <Note>Pregunta también en cada universidad o instituto por becas por rendimiento, descuentos por hermanos y escalas de pensión.</Note>
      </div>
      <div className="section-back mt-6"><Btn variant="secondary" onClick={() => go("familia")}>Volver a Familia</Btn></div>
    </Screen>
  );
}

const ROUTE_STEPS: { short: string; tasks: string[]; target: ScreenId; action: string }[] = [
  { short: "Conversa en casa", tasks: ["Elegir tres carreras que quiero explorar", "Compartir mis opciones con mi familia", "Anotar mis dudas y lo que me emociona"], target: "familia", action: "Ver resumen familiar" },
  { short: "Prueba tus opciones", tasks: ["Elegir una carrera para conocer de cerca", "Participar en una charla, taller o clase abierta", "Anotar qué me gustó y qué quiero investigar"], target: "carreras", action: "Explorar carreras" },
  { short: "Costos y apoyos", tasks: ["Comparar los costos de mis opciones", "Revisar becas y posibles apoyos", "Confirmar requisitos en las fuentes oficiales"], target: "becas", action: "Revisar becas y créditos" },
  { short: "Conoce la admisión", tasks: ["Revisar las modalidades de ingreso", "Consultar fechas y temarios oficiales", "Anotar los documentos que necesito"], target: "carreras", action: "Consultar mis opciones" },
  { short: "Prepárate y ten plan B", tasks: ["Organizar un horario de repaso realista", "Practicar con un examen pasado", "Elegir una alternativa como plan B"], target: "results", action: "Revisar mis rumbos" },
  { short: "Decide y postula", tasks: ["Comparar lo que aprendí de cada opción", "Conversar mi decisión con mi familia", "Verificar requisitos y preparar mi postulación"], target: "familia", action: "Preparar la conversación" },
];
const taskId = (step: number, task: number) => `${step}-${task}`;

export function Ruta() {
  const { s, set, go } = useApp();
  const count = (i: number) => ROUTE_STEPS[i]!.tasks.filter((_, t) => s.routeTasks.includes(taskId(i, t))).length;
  const completed = ROUTE_STEPS.filter((r, i) => count(i) === r.tasks.length).length;
  const [active, setActive] = useState(() => Math.max(0, ROUTE_STEPS.findIndex((r, i) => count(i) < r.tasks.length)));
  const toggle = (i: number, t: number) => set((o) => ({ routeTasks: o.routeTasks.includes(taskId(i, t)) ? o.routeTasks.filter((id) => id !== taskId(i, t)) : [...o.routeTasks, taskId(i, t)] }));
  const panel = (i: number) => {
    const step = ROUTE_STEPS[i]!;
    const content = RUTA_12_MESES[i]!;
    const done = count(i) === step.tasks.length;
    return <div className="route-detail-content">
      <div className="route-detail-eyebrow"><span><Compass size={17} aria-hidden />PASO {i + 1} DE 6</span><span>{content.mes}</span></div>
      <h2>{content.titulo}</h2><p className="route-detail-description">{content.detalle}</p>
      <div className="route-task-heading"><h3>Tu lista para avanzar</h3><span>{count(i)} de {step.tasks.length}</span></div>
      <ul className="route-task-list">{step.tasks.map((task, t) => <li key={task}><label><input type="checkbox" checked={s.routeTasks.includes(taskId(i, t))} onChange={() => toggle(i, t)} /><span>{task}</span></label></li>)}</ul>
      <Btn variant="secondary" onClick={() => go(step.target)}>{step.action}<ArrowRight size={18} aria-hidden /></Btn>
      <div className="route-detail-footer"><span role="status">{done ? "¡Etapa completada!" : "Tu avance se guarda en este dispositivo."}</span><Btn small onClick={() => {
        if (done) { setActive((i + 1) % ROUTE_STEPS.length); return; }
        set((o) => ({ routeTasks: [...new Set([...o.routeTasks, ...step.tasks.map((_, t) => taskId(i, t))])] }));
      }}>{done ? "Ver siguiente etapa" : "Completar etapa"}{done ? <ArrowRight size={17} aria-hidden /> : <Check size={17} aria-hidden />}</Btn></div>
    </div>;
  };
  return <Screen><div className="route-page">
    <h1 className="text-[32px] font-extrabold">Tu ruta de 12 meses</h1>
    <p className="mt-2 text-ink2">Pasos pequeños para decidir con más información. Avanza a tu ritmo.</p>
    <div className="route-progress"><div><b>Tu camino, paso a paso</b><span role="status">{completed} de 6 etapas completadas</span></div><progress value={completed} max={6} aria-label="Etapas completadas" /></div>
    <div className="route-workspace"><section className="route-stages" aria-label="Etapas de tu ruta"><h2>Las etapas</h2><ol>{ROUTE_STEPS.map((step, i) => {
      const done = count(i) === step.tasks.length;
      return <li key={step.short} className={active === i ? "route-stage-active" : ""}><button className="route-stage-button" aria-expanded={active === i} aria-controls={`route-mobile-${i}`} onClick={() => setActive(i)}><span className={`route-stage-number ${done ? "is-done" : ""}`}>{done ? <Check size={18} aria-hidden /> : i + 1}</span><span className="route-stage-label"><b>{step.short}</b><small>{RUTA_12_MESES[i]!.mes} · {done ? "Completada" : count(i) ? "En curso" : "Por empezar"}</small></span><ChevronDown size={18} aria-hidden /></button><div id={`route-mobile-${i}`} className="route-mobile-detail" hidden={active !== i}>{active === i && panel(i)}</div></li>;
    })}</ol></section><section className="route-desktop-detail" aria-label={`Detalle de etapa ${active + 1}`}>{panel(active)}</section></div>
    <p className="route-footnote">Los meses son orientativos. Confirma las fechas de admisión y becas con cada institución.</p>
  </div></Screen>;
}
