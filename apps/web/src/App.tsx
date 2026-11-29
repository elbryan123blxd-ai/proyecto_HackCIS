import { AnimatePresence, motion } from "motion/react";
import { BookOpen, Compass, Map, Users } from "lucide-react";
import { useApp, type Screen } from "./store";
import { Guide, Welcome } from "./screens/onboarding";
import { Detail, Results, Sim } from "./screens/results";
import { Becas, Familia, Ruta } from "./screens/family";
import { Rumbi } from "./Rumbi";
import { Carreras } from "./screens/carreras";

const VIEWS: Record<Screen, () => React.ReactNode> = {
  welcome: Welcome, guide: Guide, results: Results, carreras: Carreras, detail: Detail,
  sim: Sim, familia: Familia, becas: Becas, ruta: Ruta,
};

const TABS: { id: Screen; label: string; Icon: typeof Compass; match: Screen[] }[] = [
  { id: "results", label: "Rumbos", Icon: Compass, match: ["results", "detail"] },
  { id: "familia", label: "Familia", Icon: Users, match: ["familia", "becas"] },
  { id: "ruta", label: "Ruta", Icon: Map, match: ["ruta"] },
  { id: "carreras", label: "Carreras", Icon: BookOpen, match: ["carreras"] },
];

export default function App() {
  const { s, go, hasProfile } = useApp();
  const View = VIEWS[s.screen];
  const needsProfile = !["welcome", "guide"].includes(s.screen);
  const showNav = hasProfile && TABS.some((t) => t.match.includes(s.screen));
  const showWelcome = s.screen === "welcome" || (needsProfile && !hasProfile);
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only">Saltar al contenido</a>
      <div id="contenido" className={`app-shell ${showNav ? "app-shell--nav app-shell--wide" : ""} ${showWelcome ? "app-shell--welcome" : ""} ${s.screen === "guide" ? "app-shell--guide" : ""}`}>{needsProfile && !hasProfile ? <Welcome /> : <View />}</div>
      {showNav && (
        <nav aria-label="Secciones" className="app-nav safe-bottom">
          <div className="app-nav-brand"><Compass size={28} aria-hidden /><span>rumbo<span className="block font-body text-xs font-medium text-ink2">Encuentra tu camino</span></span></div>
          {TABS.map(({ id, label, Icon, match }) => {
            const on = s.screen === "detail" ? id === s.detailOrigin : match.includes(s.screen);
            return (
              <button key={id} onClick={() => go(id)} aria-current={on ? "page" : undefined} className={`app-nav-link ${on ? "text-magenta" : "text-ink2"}`}>
                <Icon size={22} aria-hidden />{label}
              </button>
            );
          })}
        </nav>
      )}
      <Rumbi />
      <AnimatePresence>
        {s.toast && (
          <motion.div role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed left-1/2 top-3 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white">
            {s.toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
