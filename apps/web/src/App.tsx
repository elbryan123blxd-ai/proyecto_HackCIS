import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { ArrowRight, Award, BookOpen, Compass, Sparkles, Users } from "lucide-react";
import { useApp, type Screen } from "./store";
import { Guide, Welcome } from "./screens/onboarding";
import { stopVoice } from "./voice";
import { Conversa } from "./screens/conversa";
import { Detail, Results, Sim } from "./screens/results";
import { Familia } from "./screens/family";
import { Becas } from "./screens/becas";
import { Explorar } from "./screens/explorar";
import { Rumbi } from "./Rumbi";
import { Carreras } from "./screens/carreras";

const VIEWS: Record<Screen, () => React.ReactNode> = {
  welcome: Welcome, conversa: Conversa, guide: Guide, results: Results, carreras: Carreras, detail: Detail,
  sim: Sim, familia: Familia, becas: Becas, explorar: Explorar,
};

const TABS: { id: Screen; label: string; Icon: typeof Compass; match: Screen[] }[] = [
  { id: "results", label: "Rumbos", Icon: Compass, match: ["results", "detail"] },
  { id: "familia", label: "Familia", Icon: Users, match: ["familia"] },
  { id: "becas", label: "Oportunidades", Icon: Award, match: ["becas"] },
  { id: "carreras", label: "Carreras", Icon: BookOpen, match: ["carreras"] },
];

export default function App() {
  const { s, set, go, hasProfile } = useApp();
  useEffect(() => {
    stopVoice();
    set({ speaking: false });
    return stopVoice;
  }, [s.screen, set]);
  const View = VIEWS[s.screen];
  const needsProfile = !["welcome", "conversa", "guide"].includes(s.screen);
  const showNav = hasProfile && TABS.some((t) => t.match.includes(s.screen));
  const showWelcome = s.screen === "welcome" || (needsProfile && !hasProfile);
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only">Saltar al contenido</a>
      <div id="contenido" className={`app-shell ${showNav ? "app-shell--nav app-shell--wide" : ""} ${showWelcome ? "app-shell--welcome" : ""} ${s.screen === "guide" || s.screen === "conversa" ? "app-shell--guide" : ""}`}>{needsProfile && !hasProfile ? <Welcome /> : <View />}</div>
      {showNav && (
        <nav aria-label="Secciones" className="app-nav safe-bottom">
          <div className="app-nav-brand"><Compass size={28} aria-hidden /><span>rumbo<span className="block font-body text-xs font-medium text-ink2">Orienta, no decide</span></span></div>
          {TABS.map(({ id, label, Icon, match }) => {
            const on = s.screen === "detail" ? id === s.detailOrigin : match.includes(s.screen);
            return (
              <button key={id} onClick={() => go(id)} aria-current={on ? "page" : undefined} className={`app-nav-link ${on ? "text-magenta" : "text-ink2"}`}>
                <Icon size={22} aria-hidden />{label}
              </button>
            );
          })}
          <div className="app-nav-note">
            <h2><Sparkles size={16} aria-hidden />A tu ritmo</h2>
            <p>No necesitas decidir hoy. Explora una carrera y descubre qué te da curiosidad.</p>
            <button onClick={() => go("carreras")}>Explorar carreras<ArrowRight size={15} aria-hidden /></button>
          </div>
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
