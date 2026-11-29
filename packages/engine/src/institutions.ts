import type { Career } from "./types";
import type { Gestion } from "./signals";

export interface Institution {
  id: string;
  nombre: string;
  siglas: string;
  tipo: "universidad" | "instituto";
  gestion: "publica" | "privada";
  ciudad: string;
  region: string;
  carreras: string[];
  pensionMin: number | null;
  pensionMax: number | null;
  admision: string;
  exoneraPrimeros: "si" | "no" | "sin_dato";
  url: string;
  fuente: string;
  fecha: string;
  confianza: "alta" | "media" | "baja";
}

export interface Beca {
  id: string;
  nombre: string;
  entidad: string;
  para_quien: string;
  cubre: string;
  requisitos_resumen: string;
  requisito_nota?: string;
  url: string;
  fecha_verificacion: string;
}

export interface InstitutionMatch {
  inst: Institution;
  ofreceVerificado: boolean;
  enTuCiudad: boolean;
  alcanza: "si" | "parcial" | "no" | "sin_dato";
  notas: string[];
}

export const avgGrade = (grades: Record<string, number>): number => {
  const v = Object.values(grades);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 2.5;
};

export function matchInstitutions(
  all: Institution[],
  c: Career,
  o: { ciudad: string | null; gestion: Gestion; budget: number; grades: Record<string, number> },
): InstitutionMatch[] {
  const tipo = c.tipo === "U" ? "universidad" : "instituto";
  const high = avgGrade(o.grades) >= 3.3;
  return all
    .filter((i) => i.tipo === tipo && (o.gestion === "nose" || i.gestion === o.gestion))
    .filter((i) => !i.carreras.length || i.carreras.includes(c.id))
    .map((inst) => {
      const ofreceVerificado = inst.carreras.includes(c.id);
      const enTuCiudad = !!o.ciudad && inst.ciudad.toLowerCase() === o.ciudad.toLowerCase();
      let alcanza: InstitutionMatch["alcanza"] = "sin_dato";
      if (inst.gestion === "publica") alcanza = "si";
      else if (inst.pensionMin != null) alcanza = o.budget >= (inst.pensionMax ?? inst.pensionMin) ? "si" : o.budget >= inst.pensionMin ? "parcial" : "no";
      const notas: string[] = [];
      if (inst.gestion === "publica") notas.push("Pública: sin pensión, pero el examen suele ser muy competido.");
      if (high && inst.exoneraPrimeros === "si") notas.push("Con notas altas, pregunta si entras por primeros puestos sin examen general.");
      if (!ofreceVerificado) notas.push("Confirma en su web que ofrece esta carrera.");
      return { inst, ofreceVerificado, enTuCiudad, alcanza, notas };
    })
    .sort((a, b) => Number(b.enTuCiudad) - Number(a.enTuCiudad) || Number(b.ofreceVerificado) - Number(a.ofreceVerificado) || rank(a.alcanza) - rank(b.alcanza))
    .slice(0, 6);
}
const rank = (a: InstitutionMatch["alcanza"]) => ({ si: 0, parcial: 1, sin_dato: 2, no: 3 })[a];

export interface BecaMatch {
  beca: Beca;
  porque: string;
}

export function matchBecas(all: Beca[], o: { budget: number; grades: Record<string, number> }): BecaMatch[] {
  const high = avgGrade(o.grades) >= 3.3;
  return all
    .map((beca) => {
      const req = (beca.requisito_nota ?? "").toLowerCase();
      let porque = "Revisa si cumples los requisitos en la web oficial.";
      if (req && high) porque = `Tus notas son altas: podrías cumplir el requisito (${beca.requisito_nota}). Confírmalo con tu colegio.`;
      else if (req) porque = `Pide nota: ${beca.requisito_nota}. Sube tus notas este año para llegar.`;
      if (/cr[eé]dito/i.test(beca.nombre) && o.budget < 800) porque = "Te ayuda a pagar ahora y devolver después, cuando trabajes.";
      return { beca, porque, score: (req && high ? 2 : 0) + (o.budget < 800 ? 1 : 0) };
    })
    .sort((a, b) => b.score - a.score)
    .map(({ beca, porque }) => ({ beca, porque }));
}
