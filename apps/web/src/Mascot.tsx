import { motion, useReducedMotion } from "motion/react";
import rumbi from "./assets/rumbi.webp";

export type Mood = "idle" | "happy" | "think" | "wow";

/** Una única imagen de Rumbi para todas las pantallas, con movimiento suave. */
export function Mascot({ mood = "idle", talking = false, size = 96 }: { mood?: Mood; talking?: boolean; size?: number }) {
  const reduce = useReducedMotion();
  const jump = mood === "happy" || mood === "wow";
  return (
    <motion.svg
      viewBox="0 0 160 180"
      width={size}
      height={size * 1.125}
      role="img"
      aria-label="Rumbi, tu guía, un gallito de las rocas"
      className="rumbi-mascot"
      animate={reduce ? undefined : { y: talking ? [0, -3, 0] : jump ? [0, -5, 0] : [0, -2, 0] }}
      transition={talking ? { duration: 0.55, repeat: Infinity } : jump ? { duration: 0.7 } : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
    >
      <image href={rumbi} width="160" height="180" preserveAspectRatio="xMidYMid meet" />
    </motion.svg>
  );
}

/** Rumbi + globo de diálogo, como en las lecciones de Duolingo. */
export function Speech({ text, mood, talking, onReplay }: { text: string; mood?: Mood; talking?: boolean; onReplay?: () => void }) {
  return (
    <div className="speech flex items-end gap-2">
      <div className="speech-mascot shrink-0">
        <Mascot mood={mood} talking={talking} size={84} />
      </div>
      <motion.div
        key={text}
        initial={{ opacity: 0, scale: 0.92, x: -6 }}
        animate={{ opacity: 1, scale: 1, x: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 26 }}
        className="speech-bubble relative mb-6 flex-1 rounded-[20px] border-2 border-ink bg-white px-4 py-3 text-[17px] font-semibold leading-snug"
        aria-live="polite"
      >
        <span className="absolute -left-[9px] bottom-4 h-4 w-4 rotate-45 border-b-2 border-l-2 border-ink bg-white" aria-hidden />
        {text}
        {onReplay && (
          <button onClick={onReplay} className="ml-2 inline-flex h-8 items-center rounded-full bg-lago-soft px-2 align-middle text-xs font-bold text-[#075d65]" aria-label="Escuchar de nuevo">
            ▶ Escuchar
          </button>
        )}
      </motion.div>
    </div>
  );
}
