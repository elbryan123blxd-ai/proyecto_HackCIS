import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export type Mood = "idle" | "happy" | "think" | "wow";

/** Gallito de las rocas de tres cuartos: cresta integrada, alas plegadas y pico de perfil. */
export function Mascot({ mood = "idle", talking = false, size = 96 }: { mood?: Mood; talking?: boolean; size?: number }) {
  const reduce = useReducedMotion();
  const [blink, setBlink] = useState(false);
  const [mouth, setMouth] = useState(false);

  useEffect(() => {
    if (reduce) return;
    let blinkTimeout: number | undefined;
    const id = window.setInterval(() => {
      setBlink(true);
      blinkTimeout = window.setTimeout(() => setBlink(false), 140);
    }, 3800);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(blinkTimeout);
    };
  }, [reduce]);

  useEffect(() => {
    if (!talking || reduce) {
      setMouth(false);
      return;
    }
    const id = window.setInterval(() => setMouth((m) => !m), 150);
    return () => window.clearInterval(id);
  }, [talking, reduce]);

  const jump = mood === "happy" || mood === "wow";
  const eyesClosed = blink && !reduce;
  const beakOpen = (talking && mouth && !reduce) || mood === "wow";
  const gazeY = mood === "think" ? -2 : 1;
  return (
    <motion.svg
      viewBox="0 0 160 180"
      width={size}
      height={size * 1.125}
      role="img"
      aria-label="Rumbi, tu guía, un gallito de las rocas"
      animate={reduce ? undefined : jump ? { y: [0, -5, 0] } : { y: [0, -2, 0] }}
      transition={jump ? { duration: 0.7 } : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
      key={mood}
    >
      <ellipse cx="79" cy="171" rx="43" ry="5" fill="#181b45" opacity=".1" />
      <g stroke="#252943" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M48 127 Q32 136 23 154 Q45 158 64 146Z" fill="#303348" />
        <path d="M31 150 L47 141" fill="none" stroke="#697080" strokeWidth="2" />
        <path d="M66 149 L63 163 M54 167 L63 163 L71 166 M98 150 L101 163 M93 167 L101 163 L111 166" fill="none" strokeWidth="3" />
      </g>
      <motion.g
        animate={!reduce && mood === "happy" ? { rotate: [0, -9, 2, -6, 0] } : { rotate: 0 }}
        transition={{ duration: 1.2, delay: 0.2 }}
        style={{ transformOrigin: "117px 112px" }}
      >
        <path d={mood === "happy" ? "M112 109 C122 99 127 82 137 78 Q143 77 140 87 Q151 80 150 89 L144 101 Q151 99 148 106 C142 120 128 128 116 128Z" : "M114 102 Q138 110 131 135 Q127 144 115 146 L104 119Z"} fill="#303348" stroke="#252943" strokeWidth="2.6" strokeLinejoin="round" />
        <path d={mood === "happy" ? "M122 117 Q133 108 138 98" : "M120 117 L122 134"} fill="none" stroke="#9ba4b4" strokeWidth="4" strokeLinecap="round" />
      </motion.g>
      {/* A single silhouette joins the semicircular crest, head and rounded breast. */}
      <path d="M44 84 C30 65 34 37 54 22 C77 4 108 14 123 35 C132 48 132 62 127 75 C126 90 119 99 116 103 C130 121 125 143 107 153 C87 165 58 155 47 137 C37 121 36 101 44 84Z" fill="#f4632c" stroke="#252943" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M44 79 C34 57 45 31 65 24 C87 16 112 29 119 49 C104 39 84 41 71 52 C58 63 56 76 57 88Z" fill="#ed4327" />
      <path d="M48 55 C50 37 67 25 85 28" fill="none" stroke="#ffb07b" strokeWidth="4" strokeLinecap="round" />
      <path d="M102 99 C117 110 121 132 105 144 C97 150 88 151 82 149 C105 140 107 122 102 99Z" fill="#e94c25" />
      {/* Folded charcoal wing with the species' pale shoulder feathers. */}
      <path d="M58 96 C42 96 34 111 39 128 C44 145 62 151 78 145 C64 135 70 112 58 96Z" fill="#303348" stroke="#252943" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M46 104 C57 106 62 113 63 125 C54 123 46 117 43 112Z" fill="#b8bec9" />
      <path d="M47 127 Q52 134 59 136" fill="none" stroke="#697080" strokeWidth="2.5" strokeLinecap="round" />
      {eyesClosed ? (
        <g fill="none" stroke="#252943" strokeWidth="3" strokeLinecap="round"><path d="M75 75 Q80 71 85 75" /><path d="M99 76 Q106 71 113 76" /></g>
      ) : (
        <>
          <ellipse cx="81" cy="72" rx="7" ry={mood === "wow" ? 10 : 8} fill="#fff9ef" />
          <ellipse cx="107" cy="74" rx="9" ry={mood === "wow" ? 12 : 10} fill="#fff9ef" />
          <ellipse cx="83" cy={72 + gazeY} rx="3.5" ry="5" fill="#252943" />
          <ellipse cx="110" cy={74 + gazeY} rx="4.5" ry="6" fill="#252943" />
          <circle cx="84" cy={70 + gazeY} r="1.4" fill="white" />
          <circle cx="111" cy={72 + gazeY} r="1.8" fill="white" />
        </>
      )}
      {mood === "think" && <path d="M99 58 Q106 54 113 58" fill="none" stroke="#252943" strokeWidth="2.5" strokeLinecap="round" />}
      <path d="M117 83 Q128 79 139 87 Q129 95 118 94Z" fill="#efc791" stroke="#252943" strokeWidth="2.2" strokeLinejoin="round" />
      <path d={beakOpen ? "M120 95 L135 96 Q127 105 120 100Z" : "M119 92 L136 90 Q128 99 119 96Z"} fill={beakOpen ? "#252943" : "#dda86f"} stroke="#252943" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M119 91 L133 89" fill="none" stroke="#252943" strokeWidth="1.5" strokeLinecap="round" />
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
