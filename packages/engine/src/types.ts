export type Tipo = "U" | "T";

export interface Career {
  id: string;
  nombre: string;
  tipo: Tipo;
  area: string;
  dur: number;
  min: number;
  max: number;
  req: string[];
  cur: string[];
  int: string[];
  sal: string[];
}

export type Pref = "corta" | "uni" | "trabajar" | "nose";
export type Concern = "caro" | "larga" | "notas" | "familia" | "elegirmal" | "atrasado";

export interface Profile {
  w: Record<string, number>;
  grades: Record<string, number>;
  budget: number;
  pref: Pref;
  concerns: Concern[];
  bonus: Record<string, number>;
}

export interface DemoProfile {
  id: string;
  edad: number;
  ciudad: string;
  intereses: string[];
  fortalezas: string[];
  notas: Record<string, number>;
  presupuesto: number;
  pref: Pref;
  prefTexto: string;
  preocupacionTexto: string;
  preocupaciones: Concern[];
}

export type Demanda = "alta" | "media" | "baja" | "sin_dato";

export interface Market {
  ingresoMediano: number | null;
  p10: number | null;
  p90: number | null;
  empleoFormalPct: number | null;
  demanda: Demanda;
  fuente: string;
  url: string;
  fechaDato: string;
  confianza: "alta" | "media" | "baja";
}

export interface Scored {
  c: Career;
  s: number;
}

export interface Recommendation {
  top: Scored[];
  planB: Scored | null;
  more: Scored[];
  all: Scored[];
}

export interface Explanation {
  reasons: string[];
  warnings: string[];
}
