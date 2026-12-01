import type { ReactNode } from "react";
import { ArrowRight, BookOpen, BriefcaseBusiness, ChevronDown, Compass, GraduationCap, Lightbulb, MessageCircle, ShieldCheck, Sparkles, TrendingUp, Wallet, type LucideIcon } from "lucide-react";
import { explain, costFit, fuenteCorta, future, list, matchBecas, money, FINANCIAMIENTO, MERCADO, QUE_HARAS, VOCES, type Career } from "@rumbo/engine";
import { arr } from "../orientador";
import { useApp } from "../store";
import { Tag } from "../ui";
import { FuentesContenido } from "./iaview";
import { useVideos } from "../videos";

function DecisionSection({ icon: Icon, title, hint, children, open = false }: { icon: LucideIcon; title: string; hint: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="decision-section" open={open}>
      <summary>
        <span className="decision-section-icon"><Icon size={20} aria-hidden /></span>
        <span className="decision-section-label"><span>{title}</span><small>{hint}</small></span>
        <ChevronDown className="decision-chevron" size={18} aria-hidden />
      </summary>
      <div className="decision-section-body">{children}</div>
    </details>
  );
}

function DecisionList({ items }: { items: string[] }) {
  return <ul className="decision-list">{items.map((text, i) => <li key={`${i}-${text}`}>{text}</li>)}</ul>;
}

export function CareerFit({ c }: { c: Career }) {
  const { profile, budgetKnown, iaOf, set, go } = useApp();
  const hasVideo = useVideos().has(c.id);
  const r = iaOf(c.id);
  const e = explain(c, profile);
  const activities = QUE_HARAS[c.id];
  const interests = c.int.filter((interest) => (profile.w[interest] ?? 0) > 0);
  const reasons = r?.por_que_te_encaja?.length ? r.por_que_te_encaja : e.reasons.filter((text) => budgetKnown || !text.startsWith("Cuesta ")).slice(0, 2).map((rasgo) => ({ rasgo, evidencia: "" }));
  const warnings = r ? arr(r.ten_en_cuenta) : e.warnings;
  const requirements = r?.requisitos ? arr(r.requisitos) : c.req;
  const courses = r?.cursos_relacionados ? arr(r.cursos_relacionados) : c.cur;
  const jobs = r?.salidas_laborales ? arr(r.salidas_laborales) : c.sal;
  const exploration = r?.como_explorarla ? arr(r.como_explorarla) : [
    `Habla con alguien que estudie o trabaje en ${c.nombre} y pregúntale cómo es un día habitual.`,
    `Observa qué temas de ${list(c.cur)} disfrutas más y cuáles te cuestan.`,
    `Prueba una actividad introductoria${activities?.haras[0] ? `, como ${activities.haras[0].charAt(0).toLowerCase()}${activities.haras[0].slice(1)}` : " de la carrera"}, y anota qué te gustaría seguir aprendiendo.`,
  ];
  return (
    <div className="career-decision" key={c.id}>
      <section className="decision-overview decision-overview--fit">
        <p className="decision-eyebrow"><Compass size={16} aria-hidden />CONÓCETE Y EXPLORA</p>
        <h2>Tu conexión con esta carrera</h2>
        <p>{reasons[0]?.rasgo ?? "Explora sus actividades y descubre qué conecta con lo que disfrutas."}</p>
        {interests.length > 0 && <div className="decision-tags" aria-label="Intereses en común">{interests.slice(0, 4).map((interest) => <Tag key={interest} tone="lago">{interest}</Tag>)}</div>}
      </section>

      <div className="decision-accordion">
        <DecisionSection icon={Sparkles} title="Tus intereses y fortalezas" hint="Por qué podría encajar contigo" open>
          <div className="decision-reasons">{reasons.map((reason, i) => <div key={i} className="decision-reason"><span aria-hidden>{String(i + 1).padStart(2, "0")}</span><div><p>{reason.rasgo}</p>{reason.evidencia && <blockquote>Tú dijiste: «{reason.evidencia}»</blockquote>}</div></div>)}</div>
          {r?.responde_a_tu_preocupacion && <div className="decision-callout"><h3>Sobre lo que te preocupa</h3><p>{r.responde_a_tu_preocupacion}</p></div>}
        </DecisionSection>
        <DecisionSection icon={BriefcaseBusiness} title="Así sería tu día a día" hint="Actividades, herramientas y dónde trabajarías">
          {activities && <><h3>Qué harías</h3><DecisionList items={activities.haras} /><h3>Herramientas que conocerías</h3><div className="decision-tags">{activities.manejaras.map((tool) => <Tag key={tool} tone="lago">{tool}</Tag>)}</div></>}
          <h3>Dónde podrías trabajar</h3><DecisionList items={jobs} />
        </DecisionSection>
        <DecisionSection icon={BookOpen} title="Qué conviene tener en cuenta" hint="Cursos, requisitos y aspectos por reforzar">
          <h3>Cursos del cole relacionados</h3><div className="decision-tags">{courses.map((course) => <Tag key={course}>{course}</Tag>)}</div>
          <h3>Requisitos</h3><DecisionList items={requirements} />
          {warnings.length > 0 && <div className="decision-callout decision-callout--warm"><h3>Para prepararte mejor</h3><DecisionList items={warnings} /></div>}
        </DecisionSection>
        <DecisionSection icon={Lightbulb} title="Pruébala antes de decidir" hint="Pequeños pasos para descubrir si te gusta">
          <DecisionList items={exploration} />
          {hasVideo && <button className="decision-action" onClick={() => { set({ sel: c.id, videoOrigin: "detail", videoView: "reto" }); go("explorar"); }}>Explorar la guía y el reto<ArrowRight size={17} aria-hidden /></button>}
        </DecisionSection>
        <DecisionSection icon={MessageCircle} title="Para conversar en familia" hint="Ideas para pensar juntos en el siguiente paso">
          <p>{r?.resumen_familia ?? `${c.nombre} dura ${c.dur} años. Conversen sobre las actividades que te interesan, los requisitos de ingreso y los gastos de estudiar. Comparen instituciones y opciones de apoyo antes de decidir.`}</p>
          {r?.ruta_alterna?.nombre && <div className="decision-callout"><h3>Otra ruta hacia lo mismo</h3><p>{r.ruta_alterna.nombre}{r.ruta_alterna.tipo ? ` · ${r.ruta_alterna.tipo}` : ""}{r.ruta_alterna.duracion_anios ? ` · ${r.ruta_alterna.duracion_anios} años` : ""}</p>{r.ruta_alterna.pension_min != null && <p>Pensión referencial: {money(r.ruta_alterna.pension_min)}–{r.ruta_alterna.pension_max != null ? money(r.ruta_alterna.pension_max) : "por confirmar"} al mes.</p>}{r.ruta_alterna.presupuesto_mensaje && <p>{r.ruta_alterna.presupuesto_mensaje}</p>}</div>}
          {VOCES[c.area] && <blockquote className="decision-example">«{VOCES[c.area]}»<small>Voz de ejemplo, inventada. No es de una persona real.</small></blockquote>}
        </DecisionSection>
      </div>
    </div>
  );
}

export function CareerValue({ c }: { c: Career }) {
  const { s, profile, budgetKnown, iaOf } = useApp();
  const r = iaOf(c.id);
  const catalogMarket = MERCADO[c.id];
  const pension = r ? r.pension : { min: c.min, max: c.max };
  const budgetMessage = !budgetKnown ? "Todavía no conocemos tu presupuesto. Consulta las pensiones antes de comparar opciones." : r ? (r.presupuesto?.mensaje ?? "Compara tu presupuesto con las pensiones de las instituciones que te interesen.") : costFit(c, profile);
  const income = r ? r.mercado?.ingreso_egresados_2018_2022?.promedio : catalogMarket?.ingresoMediano;
  const incomeHint = income ?? r?.mercado?.ingreso_primer_anio?.promedio;
  const demand = r ? r.mercado?.demanda_texto : future(catalogMarket).detail;
  const scholarships = (budgetKnown ? matchBecas(FINANCIAMIENTO, { budget: profile.budget, grades: profile.grades }) : FINANCIAMIENTO.map((beca) => ({ beca, porque: "Consulta los requisitos y las bases oficiales." }))).slice(0, 3);
  return (
    <div className="career-decision" key={c.id}>
      <section className="decision-overview decision-overview--value">
        <p className="decision-eyebrow"><Wallet size={16} aria-hidden />COSTOS Y OPORTUNIDADES</p>
        <h2>Lo esencial para comparar</h2>
        <p>Una mirada al tiempo, la inversión y las oportunidades de esta carrera.</p>
        <div className="decision-metrics">
          <div><span>Pensión mensual</span><strong>{pension ? `${money(pension.min)}–${money(pension.max)}` : "Por confirmar"}</strong><small>Referencial · varía por institución</small></div>
          <div><span>Tiempo de estudio</span><strong>{c.dur} años</strong><small>{c.tipo === "U" ? "Carrera universitaria" : "Formación en instituto"}</small></div>
        </div>
      </section>

      <div className="decision-accordion">
        <DecisionSection icon={Wallet} title="Tu presupuesto y los costos" hint="Qué cubre y qué necesitas consultar" open>
          <div className="decision-callout"><h3>{budgetKnown ? `Tu presupuesto: ${money(profile.budget)} al mes` : "Tu presupuesto: por confirmar"}</h3><p>{budgetMessage}</p></div>
          <p className="decision-cost-note">La pensión no incluye matrícula, materiales ni traslados. Consulta los pagos y el número de cuotas directamente con cada institución.</p>
        </DecisionSection>
        <DecisionSection icon={TrendingUp} title="Ingresos y oportunidades laborales" hint={incomeHint != null ? `Ingreso de referencia: ${money(incomeHint)} al mes` : "Ingresos por confirmar · explora el mercado laboral"}>
          {r?.mercado?.ingreso_primer_anio && <div className="decision-income"><span>Ingreso en el primer año</span><strong>{money(r.mercado.ingreso_primer_anio.promedio)} <small>al mes</small></strong><p>Rango de referencia: {money(r.mercado.ingreso_primer_anio.p10)}–{money(r.mercado.ingreso_primer_anio.p90)}.</p></div>}
          {income != null ? <div className="decision-income"><span>{r ? "Egresados 2018–2022" : "Ingreso de referencia de egresados"}</span><strong>{money(income)} <small>al mes</small></strong>{r?.mercado?.ingreso_egresados_2018_2022 && <p>Rango de referencia: {money(r.mercado.ingreso_egresados_2018_2022.p10)}–{money(r.mercado.ingreso_egresados_2018_2022.p90)}.</p>}{!r && catalogMarket?.p10 != null && catalogMarket.p90 != null && <p>Rango de referencia: {money(catalogMarket.p10)}–{money(catalogMarket.p90)}.</p>}</div> : !r?.mercado?.ingreso_primer_anio && <p>No hay una cifra de ingreso propia para esta carrera en las fuentes que usamos.</p>}
          {demand && <><h3>Demanda laboral</h3><p>{demand}</p></>}
          {r?.mercado?.nota && <p className="decision-callout decision-callout--warm">{r.mercado.nota}</p>}
          {(r?.mercado?.calidad_dato === "aproximado" || (!r && income != null && catalogMarket?.confianza !== "alta")) && <p className="decision-callout decision-callout--warm">Dato aproximado: corresponde a un grupo de carreras parecidas.</p>}
          <p className="decision-cost-note">Son referencias del empleo formal, no una promesa de lo que ganarás. Considera también tus intereses al comparar.</p>
        </DecisionSection>
        <DecisionSection icon={GraduationCap} title="Becas y opciones de apoyo" hint="Alternativas para seguir investigando">
          {scholarships.length > 0 ? <ul className="decision-scholarships">{scholarships.map(({ beca, porque }) => <li key={beca.id}><h3>{beca.nombre}</h3><small>{beca.entidad}</small><p>{porque}</p>{beca.url && <a href={beca.url} target="_blank" rel="noopener noreferrer">Ver bases oficiales<ArrowRight size={16} aria-hidden /></a>}</li>)}</ul> : <p>Consulta las becas y los apoyos disponibles en la institución que te interese.</p>}
        </DecisionSection>
        <DecisionSection icon={ShieldCheck} title="Fuentes y alcance de los datos" hint="De dónde viene la información y cómo interpretarla">
          {!r && catalogMarket?.fuente && <p>Fuente: {fuenteCorta(catalogMarket)}, datos de {catalogMarket.fechaDato}. {catalogMarket.url && <a href={catalogMarket.url} target="_blank" rel="noopener noreferrer">Consultar fuente</a>}</p>}
          <FuentesContenido res={r ? s.ia.rec : null} />
        </DecisionSection>
      </div>
    </div>
  );
}
