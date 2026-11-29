import { costTotals } from "./explain";
import type { Career, Market } from "./types";

export type Light = "verde" | "ambar" | "rojo" | "gris";
export interface Signal {
  light: Light;
  title: string;
  value: string;
  detail: string;
}
export type Gestion = "publica" | "privada" | "nose";

/** Mediana de los ingresos promedio disponibles: sirve de línea base "como el promedio". */
export function incomeBaseline(markets: Record<string, Market>): number | null {
  const v = Object.values(markets).map((m) => m.ingresoMediano).filter((x): x is number => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid]! : (v[mid - 1]! + v[mid]!) / 2;
}

export function payLevel(m: Market | undefined, base: number | null): Signal {
  if (!m?.ingresoMediano || !base) return { light: "gris", title: "¿Paga bien?", value: "Sin dato", detail: "No hay una cifra oficial verificada para esta carrera." };
  const r = m.ingresoMediano / base;
  const value = `S/ ${Math.round(m.ingresoMediano).toLocaleString("es-PE")} al mes`;
  if (r >= 1.15) return { light: "verde", title: "¿Paga bien?", value, detail: "Paga más que la mayoría de carreras del catálogo." };
  if (r >= 0.85) return { light: "ambar", title: "¿Paga bien?", value, detail: "Paga parecido al promedio de las carreras." };
  return { light: "rojo", title: "¿Paga bien?", value, detail: "Paga menos que la mayoría; puede compensarse si te encanta." };
}

/** Costo total esperado según la gestión que prefiere el estudiante. */
export function expectedCost(c: Career, g: Gestion): number {
  const t = costTotals(c);
  return g === "publica" ? t.minTotal : g === "privada" ? t.maxTotal : Math.round((t.minTotal + t.maxTotal) / 2);
}

export function worthIt(c: Career, m: Market | undefined, g: Gestion): Signal {
  const cost = expectedCost(c, g);
  if (cost === 0) return { light: "verde", title: "¿Vale la pena?", value: "Casi sin pensión", detail: "En una institución pública no pagarías pensión; sí hay otros gastos (materiales, pasajes)." };
  if (!m?.ingresoMediano) return { light: "gris", title: "¿Vale la pena?", value: "Sin dato", detail: "Sin un sueldo oficial no podemos comparar costo y sueldo." };
  const months = Math.round(cost / m.ingresoMediano);
  const value = `≈ ${months} meses de sueldo`;
  const detail = `Lo que cuesta estudiarla equivale a unos ${months} meses de sueldo promedio.`;
  if (months <= 12) return { light: "verde", title: "¿Vale la pena?", value, detail };
  if (months <= 30) return { light: "ambar", title: "¿Vale la pena?", value, detail };
  return { light: "rojo", title: "¿Vale la pena?", value, detail: detail + " Busca becas o una opción pública." };
}

export function future(m: Market | undefined): Signal {
  const d = m?.demanda ?? "sin_dato";
  if (d === "alta") return { light: "verde", title: "¿Tiene futuro?", value: "Demanda alta", detail: "Las empresas buscan más personas de las que egresan." };
  if (d === "media") return { light: "ambar", title: "¿Tiene futuro?", value: "Demanda media", detail: "Hay trabajo, pero también competencia." };
  if (d === "baja") return { light: "rojo", title: "¿Tiene futuro?", value: "Demanda baja", detail: "Egresan más personas de las que se contratan." };
  return { light: "gris", title: "¿Tiene futuro?", value: "Sin dato", detail: "Aún no hay un dato oficial de demanda. Pregúntale a Rumbi cómo averiguarlo." };
}

export function youtubeSearch(c: Career, institucion?: string): string {
  const q = `qué se estudia en ${c.nombre}${institucion ? " " + institucion : ""} Perú experiencia`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}
