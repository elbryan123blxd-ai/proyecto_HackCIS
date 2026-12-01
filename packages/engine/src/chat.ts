import { CARRERAS, CARRERA_BY_ID, MERCADO } from "./index";
import { costFit, costTotals, costTxt, demandaLabel, explain, fuenteCorta, money } from "./explain";
import { recommend } from "./score";
import type { Career, Profile } from "./types";

export type QuickIntent = "why" | "parents" | "planb" | "compare" | "money" | "work";

export const QUICK: { id: QuickIntent; label: string }[] = [
  { id: "why", label: "¿Por qué mi Top 1?" },
  { id: "parents", label: "Explícaselo a mis papás" },
  { id: "planb", label: "¿Y si no ingreso?" },
  { id: "compare", label: "Compara mis 3" },
  { id: "money", label: "¿Y la plata?" },
  { id: "work", label: "¿Hay trabajo?" },
];

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function marketLine(c: Career): string {
  const m = MERCADO[c.id];
  if (!m || (m.demanda === "sin_dato" && !m.ingresoMediano)) {
    return `Para ${c.nombre} no tengo un dato verificado de sueldos o demanda. Míralo en Mi Carrera (micarrera.trabajo.gob.pe) o Ponte en Carrera (ponteencarrera.minedu.gob.pe).`;
  }
  const parts = [demandaLabel[m.demanda] ?? "Sin dato"];
  if (m.ingresoMediano) parts.push(`ingreso promedio ${money(m.ingresoMediano)} al mes`);
  if (m.empleoFormalPct != null) parts.push(`${m.empleoFormalPct}% con empleo formal`);
  return `${c.nombre}: ${parts.join(", ")}. Fuente: ${fuenteCorta(m)}${m.fechaDato ? `, datos de ${m.fechaDato}` : ""}. Son promedios del empleo formal, no una garantía.`;
}

export function findCareer(text: string): Career | undefined {
  const t = norm(text);
  return [...CARRERAS].sort((a, b) => b.nombre.length - a.nombre.length).find((c) => t.includes(norm(c.nombre)));
}

export function intentOf(text: string): QuickIntent | null {
  const t = norm(text);
  if (/(sueldo|gana|ganar|trabajo|demanda|salida|empleo)/.test(t)) return "work";
  if (/(plata|costo|cuesta|pension|pagar|caro|beca|credito)/.test(t)) return "money";
  if (/(compar|diferencia)/.test(t)) return "compare";
  if (/(no ingreso|plan b|no entro|no pase)/.test(t)) return "planb";
  if (/(papa|mama|familia|padres)/.test(t)) return "parents";
  if (/(por que|porque|top 1|primera)/.test(t)) return "why";
  return null;
}

export function deterministicReply(intent: QuickIntent | null, P: Profile, text = ""): string {
  const R = recommend(CARRERAS, P);
  const a = R.top[0]?.c;
  if (!a) return "Primero responde el test y vuelvo con tus rumbos.";
  const about = findCareer(text);
  if (intent === "work") {
    const list = about ? [about] : R.top.map((x) => x.c);
    return list.map(marketLine).join("\n\n") + "\n\n¿Qué te importa más: un buen ingreso, disfrutar el trabajo o conseguir empleo rápido?";
  }
  if (intent === "why" || (!intent && about)) {
    const c = about ?? a;
    const e = explain(c, P);
    return `${c.nombre}:\n• ${e.reasons.join("\n• ")}${e.warnings.length ? "\n\nOjo: " + e.warnings[0] : ""}\n\n¿Qué parte te emociona más y cuál te da dudas?`;
  }
  if (intent === "parents")
    return `Para tu familia: ${R.top.map((x) => `${x.c.nombre} (${x.c.dur} años, ${costTxt(x.c)})`).join("; ")}. Salieron según tus gustos, tus cursos y el presupuesto de S/ ${P.budget} al mes. Es una guía, no una decisión: la idea es conversar. En la pestaña Familia hay un resumen y preguntas para hablar en casa.`;
  if (intent === "planb") {
    const b = R.planB?.c;
    return b
      ? `Un puente posible: ${b.nombre} (${b.tipo === "T" ? "técnico" : "universitario"}, ${b.dur} años). Pregunta en la institución si convalidan cursos para seguir después. No es fracaso: es otro camino. ¿Qué harías primero si no ingresas este año?`
      : "Mira «Más para explorar» en tus resultados para ver alternativas.";
  }
  if (intent === "compare")
    return R.top.map((x) => `• ${x.c.nombre}: ${x.c.dur} años, ${costTxt(x.c)}, afinidad ${x.s}.`).join("\n") + "\n\n¿Cuál te da más curiosidad de probar con «Un día en la vida»?";
  if (intent === "money")
    return R.top.map((x) => `• ${x.c.nombre}: ${costFit(x.c, P)} Total aproximado de pensiones: ${money(costTotals(x.c).minTotal)}–${money(costTotals(x.c).maxTotal)}.`).join("\n") +
      "\n\nSon pensiones referenciales. Revisa becas y créditos en la pestaña Oportunidades y confirma requisitos y fechas en la fuente oficial.";
  const c = CARRERA_BY_ID[a.id]!;
  return `Puedo ayudarte con tus 3 rumbos. Prueba una pregunta rápida de abajo, o pregúntame por ${c.nombre} u otra carrera del catálogo.`;
}
