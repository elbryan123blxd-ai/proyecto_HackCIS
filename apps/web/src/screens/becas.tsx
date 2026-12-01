import { ExternalLink, GraduationCap } from "lucide-react";
import { FINANCIAMIENTO, matchBecas } from "@rumbo/engine";
import { useApp } from "../store";
import { Card, Note, Screen, Tag } from "../ui";
import { ALCANCE } from "../becas";

/** Ayudas para quien ya está matriculado: no sirven para el ingreso. */
const YA_ESTUDIANDO = ["F02", "F03"];

/** Oportunidades: qué becas y créditos existen y a qué carreras y tipos de estudio aplican. */
export function Becas() {
  const { profile, budgetKnown, rec } = useApp();
  const list = budgetKnown ? matchBecas(FINANCIAMIENTO, { budget: profile.budget, grades: profile.grades }) : FINANCIAMIENTO.map((beca) => ({ beca, porque: "Consulta los requisitos y las bases oficiales." }));
  const nombreBeca = (id: string) => FINANCIAMIENTO.find((f) => f.id === id)?.nombre ?? id;
  return (
    <Screen>
      <h1 className="text-[32px] font-extrabold">Oportunidades de becas</h1>
      <p className="mt-2 text-ink2">Becas y créditos que existen y para qué estudios sirve cada una. No todas aceptan todas las carreras: antes de postular, confirma los requisitos y las fechas en la web oficial.</p>

      <section className="mt-5" aria-labelledby="para-tus-rumbos">
        <h2 id="para-tus-rumbos" className="text-2xl font-extrabold">Para tus rumbos</h2>
        <div className="scholarship-grid scholarship-summary mt-3 grid gap-3">
          {(["U", "T"] as const).map((tipo) => {
            const carreras = rec.top.map(({ c }) => c).filter((c) => c.tipo === tipo);
            if (!carreras.length) return null;
            const ok = Object.entries(ALCANCE).filter(([, a]) => a.tipos.includes(tipo));
            const ingreso = ok.filter(([id, a]) => !a.especifica && !YA_ESTUDIANDO.includes(id)).map(([id]) => id);
            const especificas = ok.filter(([, a]) => a.especifica).map(([id]) => id);
            const despues = ok.filter(([id]) => YA_ESTUDIANDO.includes(id)).map(([id]) => id);
            return (
              <Card key={tipo}>
                <h3 className="flex flex-wrap items-center gap-2 text-xl font-extrabold"><Tag tone={tipo === "U" ? "magenta" : "lago"}>{tipo === "U" ? "Universidad" : "Instituto"}</Tag></h3>
                <p className="mt-2 text-sm text-ink2">Tus rumbos de este tipo: <b>{carreras.map((c) => c.nombre).join(", ")}</b>.</p>
                <p className="mt-3 font-bold">Para empezar a estudiar:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">{ingreso.map((id) => <li key={id}><b>{nombreBeca(id)}</b>: {ALCANCE[id]!.corto}</li>)}</ul>
                {especificas.length > 0 && <><p className="mt-3 font-bold">Solo en una universidad concreta:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">{especificas.map((id) => <li key={id}><b>{nombreBeca(id)}</b>: {ALCANCE[id]!.corto}</li>)}</ul></>}
                {despues.length > 0 && <><p className="mt-3 font-bold">Para cuando ya estés estudiando:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">{despues.map((id) => <li key={id}><b>{nombreBeca(id)}</b>: {ALCANCE[id]!.corto}</li>)}</ul></>}
                <p className="mt-3 text-sm text-ink2">Digo «podrían» porque además deben cumplirse los requisitos de cada una y que tu programa esté en su lista.</p>
              </Card>
            );
          })}
        </div>
      </section>

      <h2 className="scholarship-all-heading text-2xl font-extrabold">Todas las oportunidades</h2>
      <div className="scholarship-grid mt-3 grid gap-3">
        {list.map(({ beca: f, porque }) => {
          const a = ALCANCE[f.id];
          return (
            <Card key={f.id}>
              <h3 className="text-2xl font-extrabold">{f.nombre}</h3>
              <p className="text-sm font-semibold text-ink2">{f.entidad}</p>
              {a && <div className="mt-2 flex flex-wrap gap-1.5">{a.tipos.map((t) => <Tag key={t} tone={t === "U" ? "magenta" : "lago"}><GraduationCap size={14} className="mr-1" aria-hidden />{t === "U" ? "Universidad" : "Instituto"}</Tag>)}</div>}
              <div className="mt-2"><Note tone="lago">{porque}</Note></div>
              {a && <><h4 className="mt-3 font-extrabold">A qué estudios aplica</h4><p>{a.aplica}</p><p className="mt-1 text-sm text-ink2">{a.confirma}</p></>}
              <h4 className="mt-3 font-extrabold">Para quién</h4>
              <p>{f.para_quien}</p>
              <h4 className="mt-3 font-extrabold">Qué cubre</h4>
              <p>{f.cubre}</p>
              <details className="mt-3">
                <summary className="cursor-pointer font-bold">Requisitos (resumen)</summary>
                <p className="mt-1">{f.requisitos_resumen}</p>
              </details>
              <p className="mt-3 text-sm text-ink2">Revisado: {f.fecha_verificacion}. Las bases cambian cada año.</p>
              {f.url && <a href={f.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 font-bold text-magenta underline"><ExternalLink size={16} aria-hidden />Bases oficiales</a>}
            </Card>
          );
        })}
        <div className="scholarship-footer"><Note>Pregunta también en cada universidad o instituto por becas por rendimiento, descuentos por hermanos y escalas de pensión.</Note></div>
      </div>
    </Screen>
  );
}
