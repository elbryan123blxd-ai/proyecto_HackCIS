import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apodoSeguro, validarApodo } from "./nick";
import { CARRERAS, CARRERA_BY_ID, CURSOS, PERFILES, buildProfile, profileFromDemo, recommend, type Concern, type Gestion, type Pref, type Profile, type Recommendation } from "@rumbo/engine";

import { NIVEL_PUNTAJE, type IaEstado, type IaMsg, type IaRec, type IaResultado } from "./orientador";

export type Screen = "welcome" | "conversa" | "guide" | "results" | "carreras" | "detail" | "sim" | "familia" | "becas" | "explorar";
export type BadgeId = "explorer" | "detective" | "familia" | "pregunton" | "compartidor" | "retador";
export type Nota = "AD" | "A" | "B" | "C";
export const NOTA_VAL: Record<Nota, number> = { AD: 4, A: 3, B: 2, C: 1 };

export interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  mode?: "ai" | "determinista";
  agents?: string[];
}
export interface SimState {
  id: string;
  qi: number;
  pasion: number;
  estres: number;
  pick: number | null;
  done: boolean;
}

export interface IaState {
  hist: IaMsg[];
  perfil: unknown;
  estado: IaEstado | null;
  sugerencias: string[];
  rec: IaResultado | null;
  busy: boolean;
  error: string | null;
  apoyo?: boolean;
}
const IA0: IaState = { hist: [], perfil: null, estado: null, sugerencias: [], rec: null, busy: false, error: null };

export interface State {
  ia: IaState;
  screen: Screen;
  step: number;
  idx: number;
  w: Record<string, number>;
  notas: Record<string, Nota | null>;
  grado: "4" | "5" | null;
  ciudad: string | null;
  gestion: Gestion;
  budget: number;
  pref: Pref;
  concerns: Concern[];
  bonus: Record<string, number>;
  demoId: string | null;
  nick: string;
  fav: string[];
  xp: number;
  badges: BadgeId[];
  sel: string | null;
  detailOrigin: "results" | "carreras";
  videoOrigin: "results" | "carreras" | "detail";
  videoView: "video" | "reto";
  routeTasks: string[];
  catalog: { query: string; area: string; page: number; kind: "" | "U" | "T"; savedOnly: boolean };
  tab: "resumen" | "plata";
  sim: SimState | null;
  chat: ChatMsg[];
  chatOpen: boolean;
  toast: string | null;
  voiceOn: boolean;
  speaking: boolean;
  familyMode: boolean;
}

const KEY = "rumbo-v2";
const initial: State = {
  ia: IA0,
  screen: "welcome",
  step: 0,
  idx: 0,
  w: {},
  notas: Object.fromEntries(CURSOS.map((c) => [c, null])),
  grado: null,
  ciudad: null,
  gestion: "nose",
  budget: 800,
  pref: "nose",
  concerns: [],
  bonus: {},
  demoId: null,
  nick: "",
  fav: [],
  xp: 0,
  badges: [],
  sel: null,
  detailOrigin: "results",
  videoOrigin: "results",
  videoView: "video",
  routeTasks: [],
  catalog: { query: "", area: "", page: 1, kind: "", savedOnly: false },
  tab: "resumen",
  sim: null,
  chat: [],
  chatOpen: false,
  toast: null,
  voiceOn: true,
  speaking: false,
  familyMode: false,
};

function loadSaved(): Partial<State> {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const strings = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
    return j && typeof j === "object" ? { nick: apodoSeguro(typeof j.nick === "string" ? j.nick : ""), xp: typeof j.xp === "number" && Number.isFinite(j.xp) && j.xp >= 0 ? j.xp : 0, badges: strings(j.badges).filter((x): x is BadgeId => ["explorer", "detective", "familia", "pregunton", "compartidor", "retador"].includes(x)), fav: strings(j.fav).filter((id) => Boolean(CARRERA_BY_ID[id])), voiceOn: typeof j.voiceOn === "boolean" ? j.voiceOn : true, routeTasks: strings(j.routeTasks) } : {};
  } catch {
    return {};
  }
}

interface Ctx {
  s: State;
  set: (p: Partial<State> | ((s: State) => Partial<State>)) => void;
  go: (screen: Screen) => void;
  profile: Profile;
  budgetKnown: boolean;
  rec: Recommendation;
  hasProfile: boolean;
  addXp: (n: number) => void;
  badge: (b: BadgeId) => void;
  notify: (t: string) => void;
  restart: () => void;
  useDemo: (id: string) => void;
  /** Recomendación del modelo orientador para una carrera (null si no viene de la IA). */
  iaOf: (id: string | null | undefined) => IaRec | null;
}

const C = createContext<Ctx | null>(null);

export function Provider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(() => ({ ...initial, ...loadSaved() }));

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ nick: s.nick, xp: s.xp, badges: s.badges, fav: s.fav, voiceOn: s.voiceOn, routeTasks: s.routeTasks }));
    } catch {
      /* sin almacenamiento: la app sigue funcionando */
    }
  }, [s.nick, s.xp, s.badges, s.fav, s.voiceOn, s.routeTasks]);

  const set: Ctx["set"] = useCallback((p) => setS((o) => ({ ...o, ...(typeof p === "function" ? p(o) : p) })), []);
  const go = useCallback(
    (screen: Screen) => {
      set({ screen });
      window.scrollTo(0, 0);
    },
    [set],
  );
  const notify = useCallback(
    (t: string) => {
      set({ toast: t });
      window.setTimeout(() => set((o) => (o.toast === t ? { toast: null } : {})), 2000);
    },
    [set],
  );
  const addXp = useCallback(
    (n: number) => {
      set((o) => ({ xp: o.xp + n }));
      notify(`+${n} XP`);
    },
    [set, notify],
  );
  const badge = useCallback((b: BadgeId) => set((o) => (o.badges.includes(b) ? {} : { badges: [...o.badges, b] })), [set]);

  const profile = useMemo<Profile>(() => {
    const demo = s.demoId ? PERFILES.find((p) => p.id === s.demoId) : null;
    if (demo) return { ...profileFromDemo(demo), bonus: s.bonus };
    const ip = s.ia.rec ? (s.ia.rec.perfil ?? s.ia.perfil) as { restricciones?: { presupuesto_mensual?: number | null }; notas?: Record<string, string | null> } | null : null;
    if (ip) {
      const g: Record<string, number> = {};
      for (const [c, n] of Object.entries(ip.notas ?? {})) if (n && n in NOTA_VAL) g[c] = NOTA_VAL[n as Nota];
      return buildProfile({ w: {}, strong: [], hard: [], grades: g, budget: ip.restricciones?.presupuesto_mensual ?? s.budget, pref: s.pref, concerns: [], bonus: {} });
    }
    const grades: Record<string, number> = {};
    for (const [c, n] of Object.entries(s.notas)) if (n) grades[c] = NOTA_VAL[n];
    return buildProfile({ w: s.w, strong: [], hard: [], grades, budget: s.budget, pref: s.pref, concerns: s.concerns, bonus: s.bonus });
  }, [s.demoId, s.w, s.notas, s.budget, s.pref, s.concerns, s.bonus, s.ia.rec, s.ia.perfil]);

  // Si el modelo orientador ya recomendó, sus 3 opciones mandan; el motor local solo es respaldo.
  const rec = useMemo(() => {
    if (!s.demoId && s.ia.rec) {
      const top = s.ia.rec.recomendaciones
        .map((r) => ({ c: CARRERA_BY_ID[r.carrera_id], s: NIVEL_PUNTAJE[r.nivel_ajuste] ?? 60 }))
        .filter((x) => x.c);
      if (top.length) return { top, planB: null, more: [], all: top };
    }
    return recommend(CARRERAS, profile);
  }, [profile, s.demoId, s.ia.rec]);
  const iaOf = useCallback((id: string | null | undefined) => (!s.demoId && id ? s.ia.rec?.recomendaciones.find((r) => r.carrera_id === id) ?? null : null), [s.demoId, s.ia.rec]);
  const hasProfile = s.demoId !== null || Object.keys(s.w).length > 0 || s.ia.rec !== null;

  const restart = useCallback(() => {
    set((o) => ({ ...initial, nick: o.nick, xp: o.xp, badges: o.badges, fav: o.fav, voiceOn: o.voiceOn, routeTasks: o.routeTasks, screen: "conversa" }));
    window.scrollTo(0, 0);
  }, [set]);

  const useDemo = useCallback(
    (id: string) => {
      const p = PERFILES.find((x) => x.id === id)!;
      const gestion: Gestion = /pública|beca/i.test(p.prefTexto) ? "publica" : "nose";
      set({ demoId: id, ia: IA0, w: {}, bonus: {}, nick: `Perfil ${id}`, ciudad: p.ciudad, gestion, budget: p.presupuesto, chat: [], screen: "results" });
      window.scrollTo(0, 0);
    },
    [set],
  );

  const aiProfile = (s.ia.rec?.perfil ?? s.ia.perfil) as { restricciones?: { presupuesto_mensual?: unknown } } | null;
  const budgetKnown = Boolean(s.demoId) || !s.ia.rec || (typeof aiProfile?.restricciones?.presupuesto_mensual === "number" && Number.isFinite(aiProfile.restricciones.presupuesto_mensual));
  const value = useMemo<Ctx>(() => ({ s, set, go, profile, budgetKnown, rec, hasProfile, addXp, badge, notify, restart, useDemo, iaOf }), [s, set, go, profile, budgetKnown, rec, hasProfile, addXp, badge, notify, restart, useDemo, iaOf]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useApp(): Ctx {
  const v = useContext(C);
  if (!v) throw new Error("useApp fuera del Provider");
  return v;
}
