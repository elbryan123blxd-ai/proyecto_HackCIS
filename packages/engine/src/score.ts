import { ALIAS, CURSOS } from "./content";
import type { Career, Concern, DemoProfile, Pref, Profile, Recommendation, Scored } from "./types";

export const NEUTRAL_GRADE = 2.5;

export interface ProfileInput {
  w: Record<string, number>;
  strong: string[];
  hard: string[];
  budget: number;
  pref: Pref;
  concerns: Concern[];
  bonus?: Record<string, number>;
  grades?: Record<string, number>;
}

export function buildProfile(i: ProfileInput): Profile {
  const grades: Record<string, number> = {};
  for (const c of CURSOS) grades[c] = i.hard.includes(c) ? 1 : i.strong.includes(c) ? 4 : NEUTRAL_GRADE;
  if (i.grades) Object.assign(grades, i.grades);
  return { w: { ...i.w }, grades, budget: i.budget, pref: i.pref, concerns: [...i.concerns], bonus: { ...(i.bonus ?? {}) } };
}

export function profileFromDemo(p: DemoProfile): Profile {
  const w: Record<string, number> = {};
  for (const t of p.intereses) {
    for (const k of ALIAS[t] ?? [t]) w[k] = (w[k] ?? 0) + 2;
  }
  return { w, grades: { ...p.notas }, budget: p.presupuesto, pref: p.pref, concerns: [...p.preocupaciones], bonus: {} };
}

export function gradeOf(P: Profile, curso: string): number {
  return P.grades[curso] ?? NEUTRAL_GRADE;
}

export interface Weights {
  int: number;
  gr: number;
  cost: number;
  pref: number;
  dur: number;
}

export function weights(P: Profile): Weights {
  const b: Weights = { int: 0.45, gr: 0.2, cost: 0.2, pref: 0.15, dur: 0 };
  if (P.concerns.includes("caro")) b.cost += 0.1;
  if (P.concerns.includes("notas")) b.gr += 0.1;
  if (P.concerns.includes("larga")) b.dur = 0.1;
  return b;
}

export interface Breakdown {
  intereses: number;
  cursos: number;
  costo: number;
  preferencia: number;
  duracion: number;
  bonus: number;
  total: number;
}

export function breakdown(c: Career, P: Profile): Breakdown {
  let sum = 0;
  for (const p of c.int) sum += P.w[p] ?? 0;
  const den = 2 * Math.min(c.int.length, 2);
  const intereses = (Math.max(-0.5, Math.min(1, sum / den)) + 0.5) / 1.5;
  const cursos = c.cur.reduce((a, x) => a + gradeOf(P, x), 0) / c.cur.length / 4;
  let costo: number;
  if (P.budget >= c.max) costo = 1;
  else if (P.budget >= c.min) costo = 0.5 + (0.5 * (P.budget - c.min)) / Math.max(1, c.max - c.min);
  else costo = Math.max(0, 0.4 - (0.4 * (c.min - P.budget)) / c.min);
  let preferencia = 0.8;
  if (P.pref === "corta") preferencia = c.tipo === "T" ? 1 : 0.45;
  else if (P.pref === "uni") preferencia = c.tipo === "U" ? 1 : 0.5;
  else if (P.pref === "trabajar") preferencia = c.tipo === "T" ? 1 : 0.55;
  const duracion = c.dur <= 3 ? 1 : c.dur <= 5 ? 0.6 : 0.3;
  const w = weights(P);
  const tot = w.int + w.gr + w.cost + w.pref + w.dur;
  const bonus = P.bonus[c.id] ?? 0;
  const raw = (100 * (w.int * intereses + w.gr * cursos + w.cost * costo + w.pref * preferencia + w.dur * duracion)) / tot + bonus;
  return { intereses, cursos, costo, preferencia, duracion, bonus, total: Math.max(0, Math.min(99, Math.round(raw))) };
}

export const scoreOne = (c: Career, P: Profile): number => breakdown(c, P).total;

export function recommend(careers: Career[], P: Profile): Recommendation {
  const all: Scored[] = careers.map((c) => ({ c, s: scoreOne(c, P) })).sort((a, b) => b.s - a.s || a.c.dur - b.c.dur);
  const overlaps = (x: Scored) => x.c.int.some((p) => (P.w[p] ?? 0) > 0);
  const top: Scored[] = [];
  const count: Record<string, number> = {};
  const passes: ((x: Scored) => boolean)[] = [
    (x) => overlaps(x) && (count[x.c.area] ?? 0) < 2,
    (x) => overlaps(x),
    (x) => (count[x.c.area] ?? 0) < 2,
    () => true,
  ];
  for (const ok of passes) {
    for (const x of all) {
      if (top.length >= 3) break;
      if (!top.includes(x) && ok(x)) {
        top.push(x);
        count[x.c.area] = (count[x.c.area] ?? 0) + 1;
      }
    }
  }
  top.sort((a, b) => b.s - a.s || a.c.dur - b.c.dur);
  const rest = all.filter((x) => !top.includes(x));
  const first = top[0];
  const opp = rest.filter((x) => first && x.c.tipo !== first.c.tipo && overlaps(x) && x.s >= 45);
  const planB = (first && opp.find((x) => x.c.area === first.c.area)) || opp[0] || null;
  const more = rest.filter((x) => x !== planB).slice(0, 5);
  return { top, planB, more, all };
}

export const afinidad = (s: number): "alta" | "media" | "baja" => (s >= 70 ? "alta" : s >= 50 ? "media" : "baja");
