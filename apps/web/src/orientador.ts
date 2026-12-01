/** Cliente del modelo orientador (Amazon Bedrock). El navegador habla con /api/orientar/*; el servidor reenvía a AWS. */
import { CARRERA_BY_ID } from "@rumbo/engine";

const object = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown) => typeof v === "string";
const number = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
const texts = (v: unknown) => Array.isArray(v) && v.every(text);
const optional = (o: Record<string, unknown>, key: string, check: (v: unknown) => boolean) => o[key] == null || check(o[key]);
const fields = (v: unknown, checks: Record<string, (v: unknown) => boolean>): boolean => object(v) && Object.entries(checks).every(([k, check]) => optional(v, k, check));
const textList = (v: unknown) => text(v) || texts(v);
const income = (v: unknown) => fields(v, { promedio: number, p10: number, p90: number });
const profileValid = (v: unknown): boolean => v == null || fields(v, {
  restricciones: (x) => fields(x, { presupuesto_mensual: number }),
  notas: (x) => object(x) && Object.values(x).every((n) => n == null || ["AD", "A", "B", "C"].includes(String(n)) && text(n)),
  riasec: (x) => object(x) && Object.values(x).every((r) => object(r) && number(r.puntaje) && optional(r, "evidencia", texts)),
});

/** Validate untrusted JSON before it reaches React or the recommendation store. */
export function validResponse(route: string, v: unknown): boolean {
  if (!object(v) || !profileValid(v.perfil)) return false;
  if (route === "chat") return ["conversacion", "bloqueado", "apoyo"].includes(String(v.tipo)) && text(v.mensaje)
    && object(v.estado) && typeof v.estado.listo_para_recomendar === "boolean" && optional(v, "sugerencias", texts);
  if (route !== "recomendar") return false;
  if (!Array.isArray(v.recomendaciones) || v.recomendaciones.length !== 3) return false;
  if (!v.recomendaciones.every((r) => object(r) && typeof r.carrera_id === "string" && Boolean(CARRERA_BY_ID[r.carrera_id])
    && ["alto", "medio", "exploratorio"].includes(String(r.nivel_ajuste)) && fields(r, {
      nombre: text, tipo: text, area: text, duracion_anios: number,
      pension: (p) => object(p) && number(p.min) && number(p.max) && Number(p.min) <= Number(p.max),
      presupuesto: (p) => fields(p, { estado: text, mensaje: text }),
      por_que_te_encaja: (p) => Array.isArray(p) && p.every((e) => object(e) && text(e.rasgo) && optional(e, "evidencia", text)),
      requisitos: textList, cursos_relacionados: textList, salidas_laborales: textList,
      ten_en_cuenta: textList, como_explorarla: textList, resumen_familia: text, responde_a_tu_preocupacion: text,
      ruta_alterna: (p) => fields(p, { nombre: text, tipo: text, duracion_anios: number, pension_min: number, pension_max: number, presupuesto_mensaje: text }),
      mercado: (p) => fields(p, { ingreso_primer_anio: income, ingreso_egresados_2018_2022: income, demanda_texto: text, calidad_dato: text, nota: text }),
    }))) return false;
  return new Set(v.recomendaciones.map((r) => r.carrera_id)).size === 3 && fields(v, {
    mensaje_inicial: text, mensaje_cierre: text, aviso: text, confianza: text,
    fuentes: (f) => object(f) && Object.values(f).every(text),
  });
}

export interface IaMsg { rol: "user" | "assistant"; texto: string }
export interface IaEstado { listo_para_recomendar: boolean; campos_faltantes: string[]; confianza: "baja" | "media" | "alta"; turnos: number }
export interface IaRasgo { rasgo: string; evidencia: string }
export interface IaRuta { nombre?: string; tipo?: string; duracion_anios?: number; pension_min?: number; pension_max?: number; presupuesto_mensaje?: string }
export interface IaMercado {
  ingreso_primer_anio?: { promedio: number; p10: number; p90: number } | null;
  ingreso_egresados_2018_2022?: { promedio: number; p10: number; p90: number } | null;
  demanda_texto?: string; calidad_dato?: string; nota?: string | null;
}
export interface IaRec {
  carrera_id: string; nombre: string; tipo: string; area: string; duracion_anios: number;
  nivel_ajuste: "alto" | "medio" | "exploratorio";
  pension?: { min: number; max: number };
  presupuesto?: { estado: string; mensaje: string };
  requisitos?: string | string[]; cursos_relacionados?: string | string[]; salidas_laborales?: string | string[];
  por_que_te_encaja?: IaRasgo[]; ten_en_cuenta?: string[] | string;
  responde_a_tu_preocupacion?: string | null; como_explorarla?: string[] | string; resumen_familia?: string;
  ruta_alterna?: IaRuta | null; mercado?: IaMercado | null;
}
export interface IaResultado {
  confianza: string; mensaje_inicial?: string; recomendaciones: IaRec[]; mensaje_cierre?: string;
  aviso?: string; fuentes?: Record<string, string>; perfil?: unknown;
}
export interface IaChat { tipo: "conversacion" | "bloqueado" | "apoyo"; mensaje: string; perfil: unknown; estado: IaEstado; sugerencias?: string[] }

export const NIVEL_TEXTO: Record<string, string> = {
  alto: "Va muy con lo que me contaste",
  medio: "Tiene varias cosas en común contigo",
  exploratorio: "Vale la pena mirarla",
};
export const NIVEL_PUNTAJE: Record<string, number> = { alto: 90, medio: 75, exploratorio: 60 };

export const arr = (x: unknown): string[] => (Array.isArray(x) ? x.map(String) : typeof x === "string" && x ? x.split(/;\s*/) : []);

/** En local el navegador usa el proxy /api/orientar; publicado (GitHub Pages) llama directo a la API de AWS (VITE_ORIENTADOR_URL). */
const BASE = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_ORIENTADOR_URL ?? "").replace(/\/$/, "");

async function post<T>(ruta: string, cuerpo: unknown): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 45000);
  try {
    const r = await fetch(BASE ? `${BASE}/${ruta}` : `/api/orientar/${ruta}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo), signal: ctrl.signal });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) throw new Error(j?.error ?? `http_${r.status}`);
    if (!validResponse(ruta, j)) throw new Error("respuesta_invalida");
    return j as T;
  } finally {
    clearTimeout(t);
  }
}

export const iaChat = (historial: IaMsg[], perfil: unknown) => post<IaChat>("chat", { historial, perfil });
export const iaRecomendar = (perfil: unknown, turnos: number) => post<IaResultado>("recomendar", { perfil, turnos });
