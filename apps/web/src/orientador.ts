/** Cliente del modelo orientador (Amazon Bedrock). El navegador habla con /api/orientar/*; el servidor reenvía a AWS. */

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
    return j as T;
  } finally {
    clearTimeout(t);
  }
}

export const iaChat = (historial: IaMsg[], perfil: unknown) => post<IaChat>("chat", { historial, perfil });
export const iaRecomendar = (perfil: unknown, turnos: number) => post<IaResultado>("recomendar", { perfil, turnos });
