import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "packages/engine/src/data");
mkdirSync(out, { recursive: true });

function parseCsv(text) {
  const rows = [];
  let row = [], cur = "", q = false;
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); cur = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else cur += c;
  }
  if (cur !== "" || row.length) { row.push(cur); if (row.some((x) => x !== "")) rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}
const read = (p) => (existsSync(join(root, p)) ? parseCsv(readFileSync(join(root, p), "utf8")) : []);
const split = (s) => s.split(";").map((x) => x.trim()).filter(Boolean);
const num = (s) => (s === "" || s == null || isNaN(Number(s)) ? null : Number(s));

const carreras = read("data/manantial-carreras.csv").map((r) => ({
  id: r.id,
  nombre: r.nombre,
  tipo: r.tipo.startsWith("Carrera") ? "U" : "T",
  area: r.area,
  dur: Number(r.duracion_anios),
  min: Number(r.pension_mensual_min_soles_ref),
  max: Number(r.pension_mensual_max_soles_ref),
  req: split(r.requisitos),
  cur: split(r.cursos_relacionados),
  int: split(r.intereses_afines),
  sal: split(r.salidas_laborales),
}));

const NOTA = { AD: 4, A: 3, B: 2, C: 1 };
const CURSOS = ["Matemática", "Comunicación", "Ciencia y Tecnología", "Ciencias Sociales", "Inglés", "Arte y Cultura", "Educación para el Trabajo"];
const PREF = (t) => {
  t = t.toLowerCase();
  if (t.includes("corta") || t.includes("técnico")) return "corta";
  if (t.includes("universidad")) return "uni";
  if (t.includes("trabajar")) return "trabajar";
  return "nose";
};
const CON = (t) => {
  t = t.toLowerCase();
  const o = [];
  if (/cara|costo|pagar|plata|dinero/.test(t)) o.push("caro");
  if (/larga|aguantar/.test(t)) o.push("larga");
  if (/rendimiento|notas|alcance/.test(t)) o.push("notas");
  if (/casa|familia|presión/.test(t)) o.push("familia");
  if (/elegir mal/.test(t)) o.push("elegirmal");
  if (/todos ya decidieron/.test(t)) o.push("atrasado");
  return o;
};
const perfiles = read("data/manantial-perfiles.csv").map((r) => ({
  id: r.id,
  edad: Number(r.edad),
  ciudad: r.ciudad,
  intereses: split(r.intereses),
  fortalezas: split(r.fortalezas),
  notas: Object.fromEntries(CURSOS.map((c) => [c, NOTA[r["nota_" + c]] ?? 2.5])),
  presupuesto: Number(r.presupuesto_mensual_soles),
  pref: PREF(r.preferencia),
  prefTexto: r.preferencia,
  preocupacionTexto: r.preocupacion,
  preocupaciones: CON(r.preocupacion),
}));

const mercadoRows = read("data/curated/mercado.csv");
const mercado = Object.fromEntries(
  carreras.map((c) => {
    const m = mercadoRows.find((r) => r.carrera_id === c.id);
    return [
      c.id,
      m
        ? {
            ingresoMediano: num(m.ingreso_mediano_soles),
            p10: num(m.ingreso_p10),
            p90: num(m.ingreso_p90),
            empleoFormalPct: num(m.empleo_formal_pct),
            demanda: m.demanda || "sin_dato",
            fuente: m.fuente || "",
            url: m.url || "",
            fechaDato: m.fecha_dato || "",
            confianza: m.confianza || "baja",
          }
        : { ingresoMediano: null, p10: null, p90: null, empleoFormalPct: null, demanda: "sin_dato", fuente: "", url: "", fechaDato: "", confianza: "baja" },
    ];
  }),
);

const financiamiento = read("data/curated/financiamiento.csv");

const instituciones = read("data/curated/universidades.csv")
  .filter((r) => r.nombre)
  .map((r) => ({
    id: r.id,
    nombre: r.nombre,
    siglas: r.siglas || "",
    tipo: (r.tipo || "universidad").toLowerCase().startsWith("inst") ? "instituto" : "universidad",
    gestion: (r.gestion || "").toLowerCase().startsWith("pub") || (r.gestion || "").toLowerCase().startsWith("púb") ? "publica" : "privada",
    ciudad: r.ciudad || "",
    region: r.region || "",
    carreras: split(r.carreras_ids || ""),
    pensionMin: num(r.pension_min_ref),
    pensionMax: num(r.pension_max_ref),
    admision: r.admision || "",
    exoneraPrimeros: ["si", "no"].includes((r.exonera_primeros_puestos || "").toLowerCase()) ? r.exonera_primeros_puestos.toLowerCase() : "sin_dato",
    url: r.url || "",
    fuente: r.fuente || "",
    fecha: r.fecha_verificacion || "",
    confianza: r.confianza || "baja",
  }));

const w = (n, d) => writeFileSync(join(out, n), JSON.stringify(d, null, 1));
w("carreras.json", carreras);
w("perfiles.json", perfiles);
w("mercado.json", mercado);
w("financiamiento.json", financiamiento);
w("instituciones.json", instituciones);
console.log(`datos: ${carreras.length} carreras, ${perfiles.length} perfiles, mercado con dato: ${Object.values(mercado).filter((m) => m.demanda !== "sin_dato" || m.ingresoMediano).length}, financiamiento: ${financiamiento.length}`);
