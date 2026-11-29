import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { CARRERAS, CURSOS, PERFILES, buildProfile, profileFromDemo, recommend, type Concern, type Gestion, type Pref, type Profile, type Recommendation } from "@rumbo/engine";

export type Screen = "welcome" | "guide" | "results" | "carreras" | "detail" | "sim" | "familia" | "becas" | "ruta";
export type BadgeId = "explorer" | "detective" | "familia" | "pregunton" | "compartidor";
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

export interface State {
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
  routeTasks: string[];
  catalog: { query: string; area: string; page: number };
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
  routeTasks: [],
  catalog: { query: "", area: "", page: 1 },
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
    return j ? { nick: j.nick ?? "", xp: j.xp ?? 0, badges: j.badges ?? [], fav: j.fav ?? [], voiceOn: j.voiceOn ?? true, routeTasks: Array.isArray(j.routeTasks) ? j.routeTasks.filter((x: unknown) => typeof x === "string") : [] } : {};
  } catch {
    return {};
  }
}

interface Ctx {
  s: State;
  set: (p: Partial<State> | ((s: State) => Partial<State>)) => void;
  go: (screen: Screen) => void;
  profile: Profile;
  rec: Recommendation;
  hasProfile: boolean;
  addXp: (n: number) => void;
  badge: (b: BadgeId) => void;
  notify: (t: string) => void;
  restart: () => void;
  useDemo: (id: string) => void;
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
    const grades: Record<string, number> = {};
    for (const [c, n] of Object.entries(s.notas)) if (n) grades[c] = NOTA_VAL[n];
    return buildProfile({ w: s.w, strong: [], hard: [], grades, budget: s.budget, pref: s.pref, concerns: s.concerns, bonus: s.bonus });
  }, [s.demoId, s.w, s.notas, s.budget, s.pref, s.concerns, s.bonus]);

  const rec = useMemo(() => recommend(CARRERAS, profile), [profile]);
  const hasProfile = s.demoId !== null || Object.keys(s.w).length > 0;

  const restart = useCallback(() => {
    set((o) => ({ ...initial, nick: o.nick, xp: o.xp, badges: o.badges, fav: o.fav, voiceOn: o.voiceOn, routeTasks: o.routeTasks, screen: "guide" }));
    window.scrollTo(0, 0);
  }, [set]);

  const useDemo = useCallback(
    (id: string) => {
      const p = PERFILES.find((x) => x.id === id)!;
      const gestion: Gestion = /pública|beca/i.test(p.prefTexto) ? "publica" : "nose";
      set({ demoId: id, w: {}, bonus: {}, nick: `Perfil ${id}`, ciudad: p.ciudad, gestion, budget: p.presupuesto, chat: [], screen: "results" });
      window.scrollTo(0, 0);
    },
    [set],
  );

  const value = useMemo<Ctx>(() => ({ s, set, go, profile, rec, hasProfile, addXp, badge, notify, restart, useDemo }), [s, set, go, profile, rec, hasProfile, addXp, badge, notify, restart, useDemo]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useApp(): Ctx {
  const v = useContext(C);
  if (!v) throw new Error("useApp fuera del Provider");
  return v;
}
