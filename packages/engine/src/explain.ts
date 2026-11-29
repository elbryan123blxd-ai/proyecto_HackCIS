import { gradeOf } from "./score";
import type { Career, Explanation, Market, Profile } from "./types";

export const list = (a: string[]): string => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a[a.length - 1]);

export const money = (n: number): string => "S/ " + Math.round(n).toLocaleString("es-PE");

export function costTxt(c: Career): string {
  return c.min === 0
    ? `desde S/ 0 (hay opciones públicas o sin pensión) hasta S/ ${c.max.toLocaleString("es-PE")} al mes`
    : `entre S/ ${c.min.toLocaleString("es-PE")} y S/ ${c.max.toLocaleString("es-PE")} al mes`;
}

export function costFit(c: Career, P: Profile): string {
  if (P.budget >= c.max) return `Te alcanza con tu presupuesto de S/ ${P.budget} al mes.`;
  if (P.budget >= c.min) return `Con S/ ${P.budget} al mes te alcanza en las opciones más económicas.`;
  return `Queda por encima de tu presupuesto (S/ ${P.budget}): mira becas, créditos o alternativas más baratas.`;
}

export interface CostTotals {
  minTotal: number;
  maxTotal: number;
}

/** Total de pensiones de toda la carrera (12 meses al año, referencial; sin materiales ni transporte). */
export function costTotals(c: Career): CostTotals {
  return { minTotal: c.min * 12 * c.dur, maxTotal: c.max * 12 * c.dur };
}

/** Meses de sueldo inicial (mediano) que equivale el costo máximo. Solo si hay dato de ingreso; nunca se inventa. */
export function monthsOfSalary(c: Career, m: Market | undefined): number | null {
  if (!m || !m.ingresoMediano || m.ingresoMediano <= 0) return null;
  return Math.round((costTotals(c).maxTotal / m.ingresoMediano) * 10) / 10;
}

export const demandaLabel: Record<string, string> = {
  alta: "Demanda alta",
  media: "Demanda media",
  baja: "Demanda baja",
  sin_dato: "Demanda: sin dato",
};

/** Nombre corto y entendible de la fuente (el detalle técnico queda en data/curated/mercado.csv). */
export function fuenteCorta(m: Market): string {
  const f = m.fuente.toUpperCase();
  if (f.startsWith("MINEDU-PRONABEC")) return "Informe de ingresos de egresados, Minedu y Pronabec (dic. 2024)";
  if (f.includes("EDO")) return "Encuesta de Demanda Ocupacional, MTPE";
  return m.fuente.split(/[;(]/)[0]!.trim() || "Fuente oficial";
}

export function explain(c: Career, P: Profile): Explanation {
  const reasons: string[] = [];
  const hit = c.int.filter((p) => (P.w[p] ?? 0) > 0);
  if (hit.length) reasons.push(`Marcaste que te late ${list(hit)}, y esta opción trabaja justo con eso.`);
  else reasons.push("No coincide fuerte con tus gustos, pero encaja bien en lo demás (cursos, plata o tiempo).");
  const st = c.cur.filter((x) => gradeOf(P, x) >= 3);
  if (st.length) reasons.push(`Aquí pesan mucho ${list(st)}, y ahí vas bien.`);
  reasons.push(`Cuesta ${costTxt(c)} (referencial). ${costFit(c, P)}`);
  reasons.push(`Dura ${c.dur} años y es ${c.tipo === "U" ? "una carrera universitaria" : "un programa técnico"}.`);

  const warnings: string[] = [];
  const hd = c.cur.filter((x) => gradeOf(P, x) <= 1.5);
  if (hd.length) warnings.push(`${list(hd)} te cuesta y aquí se usa bastante; se puede reforzar con práctica, tutorías o academia.`);
  if (c.req.some((r) => /competitivo/.test(r))) warnings.push("El examen de admisión es muy competitivo: prepárate con tiempo y ten un plan B.");
  if (c.dur >= 6) warnings.push(`Es larga (${c.dur} años): pregúntate si te ves tanto tiempo en esto.`);
  if (c.max >= 3000) warnings.push("Está entre las más caras del catálogo.");
  for (const r of c.req) if (/^costo de|examen médico/.test(r)) warnings.push(`Ojo con este requisito: ${r}.`);
  return { reasons, warnings };
}

export function familyQuestions(P: Profile): string[] {
  const q = [
    "¿Qué te emociona de estas opciones y qué te da miedo?",
    "Si no ingresas este año, ¿cuál sería tu plan B?",
    "¿Quieres que conversemos con alguien que estudie o trabaje en esto?",
    "¿Qué te gustaría probar antes de decidir (un taller, un curso corto, una visita)?",
  ];
  if (P.concerns.includes("familia")) q.unshift("Prometemos escucharte primero: ¿qué es lo que realmente quieres?");
  if (P.concerns.includes("caro")) q.push("Revisemos juntos opciones públicas, becas o créditos y cuánto costaría todo el año.");
  return q;
}

export function familyText(top: { c: Career }[], P: Profile): string {
  const lines = top.map((x, i) => `${i + 1}. ${x.c.nombre} — ${x.c.tipo === "U" ? "Universitaria" : "Técnica"}, ${x.c.dur} años. Pensión referencial: ${costTxt(x.c)}. Salidas: ${x.c.sal.join(", ")}.`);
  return [
    "RESUMEN RUMBO PARA LA FAMILIA (es una guía, no una decisión)",
    "",
    ...lines,
    "",
    `Presupuesto mensual referencial: S/ ${P.budget}.`,
    "Para conversar: ¿Qué te emociona de estas opciones? ¿Qué te preocupa? ¿Cómo podemos probar antes de decidir?",
    "Datos oficiales: Beca 18 (pronabec.gob.pe), Mi Carrera (micarrera.trabajo.gob.pe), Ponte en Carrera (ponteencarrera.minedu.gob.pe).",
  ].join("\n");
}
