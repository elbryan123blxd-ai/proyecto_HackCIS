import { useEffect } from "react";
import { TrendingUp, Wallet } from "lucide-react";
import { MERCADO, expectedCost, money } from "@rumbo/engine";
import { useApp } from "../store";
import { AreaIcon, Card, Note, Screen } from "../ui";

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
  const { s, rec, badge, iaOf } = useApp();
  const ingreso = (id: string) => { const r = iaOf(id); return r ? (r.mercado?.ingreso_egresados_2018_2022?.promedio ?? null) : (MERCADO[id]?.ingresoMediano ?? null); };
  useEffect(() => badge("familia"), [badge]);

  const presupuesto = ((s.ia.perfil as { restricciones?: { presupuesto_mensual?: number | null } } | null)?.restricciones?.presupuesto_mensual) ?? null;
  const maxIncome = Math.max(1, ...rec.top.map(({ c }) => ingreso(c.id) ?? 0));

  return (
    <Screen>
      <div className="family-page">
      <h1 className="text-[32px] font-extrabold">Para la familia</h1>

      <section className="family-study-grid" aria-label="Qué prever para cada carrera">
        {rec.top.map(({ c }, i) => {
          const checks = FAMILY_CHECKS[c.area] ?? { expenses: "Consulta por materiales, equipos y transporte para las prácticas.", check: "¿Qué pagos adicionales debes prever además de la pensión?" };
          const cost = expectedCost(c, s.gestion);
          const hasCost = Number.isFinite(cost) && cost >= 0;
          return <Card key={c.id} className="family-study-card">
            <header><div className="family-card-top"><span className="family-area-icon"><AreaIcon area={c.area} size={23} /></span><span>OPCIÓN {i + 1}</span></div><h2>{c.nombre}</h2><p>{c.tipo === "U" ? "Universidad" : "Instituto"} · {c.dur} años de estudio</p></header>
            <div className="family-investment"><h3><Wallet size={17} aria-hidden />Inversión en pensiones</h3><p className="family-cost">{hasCost ? cost === 0 ? "Sin pensión estimada" : `≈ ${money(cost)}` : "Costo por confirmar"}</p><p>{hasCost ? "Total referencial de toda la carrera." : "Confirma los pagos con la institución."}</p><span>{s.gestion === "publica" ? "Referencia para opción pública" : s.gestion === "privada" ? "Referencia para opción privada" : "Referencia intermedia del catálogo"}</span>{presupuesto != null && iaOf(c.id)?.pension && <p className="mt-2 font-semibold">{iaOf(c.id)!.pension!.max <= presupuesto ? `Tu presupuesto de ${money(presupuesto)} al mes alcanza para la pensión máxima de referencia (${money(iaOf(c.id)!.pension!.max)}).` : `Tu presupuesto de ${money(presupuesto)} al mes cubre solo parte de las opciones privadas (hasta ${money(iaOf(c.id)!.pension!.max)} al mes); revisa también la opción pública.`}</p>}</div>
            <section className="family-expenses"><h3>Gastos por consultar</h3><p>{checks.expenses}</p></section>
            {iaOf(c.id)?.resumen_familia && <section className="family-expenses"><h3>Para conversar en casa</h3><p>{iaOf(c.id)?.resumen_familia}</p></section>}
            <section className="family-enrollment"><h3>Antes de matricularse</h3><p>{checks.check}</p></section>
          </Card>
        })}
      </section>
      <p className="family-cost-note">Pensiones referenciales del catálogo, calculadas con 12 pagos al año. No incluyen matrícula, materiales, transporte ni titulación. Confirma montos y número de pagos con cada institución.</p>

      <section className="family-income" aria-labelledby="family-income-title">
        <div className="family-income-heading"><span className="family-income-icon"><TrendingUp size={23} aria-hidden /></span><div><h2 id="family-income-title">Ingresos mensuales de referencia</h2><p>Promedio de egresados con empleo formal.</p></div></div>
        <ul>{rec.top.map(({ c }) => {
          const income = ingreso(c.id);
          const hasIncome = income != null && income > 0;
          return <li key={c.id}><span className="family-income-name">{c.nombre}</span><span className="family-income-track" aria-hidden="true">{hasIncome && <span style={{ width: `${income / maxIncome * 100}%` }} />}</span><b>{hasIncome ? <>{money(income)} <small>/ mes</small></> : "Sin dato oficial"}</b></li>;
        })}</ul>
        <p className="family-income-source">Fuente: Minedu y Pronabec (dic. 2024). Son valores orientativos, no sueldos garantizados.</p>
      </section>
      </div>
    </Screen>
  );
}
