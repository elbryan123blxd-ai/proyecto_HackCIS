import carrerasJson from "./data/carreras.json";
import perfilesJson from "./data/perfiles.json";
import mercadoJson from "./data/mercado.json";
import financiamientoJson from "./data/financiamiento.json";
import institucionesJson from "./data/instituciones.json";
import type { Career, DemoProfile, Market } from "./types";
import type { Beca, Institution } from "./institutions";
import { incomeBaseline } from "./signals";

export * from "./types";
export * from "./content";
export * from "./score";
export * from "./explain";
export * from "./signals";
export * from "./haras";
export * from "./institutions";

export const CARRERAS = carrerasJson as Career[];
export const CARRERA_BY_ID: Record<string, Career> = Object.fromEntries(CARRERAS.map((c) => [c.id, c]));
export const PERFILES = perfilesJson as DemoProfile[];
export const MERCADO = mercadoJson as Record<string, Market>;
export const FINANCIAMIENTO = financiamientoJson as unknown as Beca[];
export const INSTITUCIONES = institucionesJson as unknown as Institution[];
export const AREAS = Array.from(new Set(CARRERAS.map((c) => c.area)));
export const INCOME_BASE = incomeBaseline(MERCADO);
export const CIUDADES = ["Lima", "Arequipa", "Trujillo", "Cusco", "Piura", "Huancayo", "Iquitos", "Chiclayo", "Puno"];
export * from "./chat";
