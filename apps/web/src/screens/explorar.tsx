import { useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { CARRERA_BY_ID } from "@rumbo/engine";
import { useApp } from "../store";
import { urlVideo, useVideos } from "../videos";

type ActivityWindow = Window & { RUMBO_PLAYER?: { pause: () => void } };

// Los documentos de carrera son del mismo origen. Adaptamos su presentación
// sin recargarlos, para conservar el progreso del reto al cambiar de actividad.
const activityStyles = `
@media (min-width: 1024px) {
  html, body { min-height: 100%; }
  .page { max-width: 1000px; padding: 12px 24px 24px; }
  .xhead { margin: 0 0 8px; gap: 6px; }
  .xhead h1 { font-size: clamp(24px, 3vw, 32px); }
  .xabout { margin-bottom: 8px; font-size: 14px; }
  .rv-listen { min-height: 36px; margin-bottom: 12px; padding: 5px 14px; }
  .steps { display: none; }
  .duo { display: flex; justify-content: center; }
  .duo .colh { display: none; }
  body[data-activity="video"] .rcol,
  body[data-activity="reto"] .vcol { display: none; }
  .duo .vcol { width: min(340px, calc((100dvh - 240px) * 9 / 16)); max-width: none; }
  .vcol .ctrl, .vcol .yt { width: max(300px, 100%); position: relative; left: 50%; transform: translateX(-50%); }
  .duo .rcol { width: 100%; max-width: 720px; }
  .rcol .soc { min-height: 0; padding: 20px; }
  .rcol .rm-arte { width: 72px; height: 72px; border-radius: 22px; }
  .rcol .rm-arte svg { max-width: 48px; max-height: 48px; }
  .rcol .soc .gbody { gap: 10px; }
  .chaps { flex-wrap: wrap; overflow: visible; }
}
@media (min-width: 1024px) and (max-height: 720px) {
  .page .xhead { flex-direction: row; justify-content: center; align-items: center; gap: 12px; }
  .xabout { max-width: 90ch; }
  .rcol .soc { padding: 16px; }
  .rcol .rm-arte { width: 56px; height: 56px; border-radius: 16px; }
  .rcol .rm-arte svg { max-width: 36px; max-height: 36px; }
  .rcol .soc .gbody { gap: 8px; }
  .rcol .soc .lead { margin-bottom: 4px; }
}
`;

/** Video guía + mini reto de una carrera. Es una página autónoma dentro de un iframe que avisa con postMessage. */
export function Explorar() {
  const { s, set, go, addXp, badge } = useApp();
  const videos = useVideos();
  const reacciones = useRef(new Set<string>());
  const frame = useRef<HTMLIFrameElement>(null);
  const applyActivity = () => {
    const doc = frame.current?.contentDocument;
    const win = frame.current?.contentWindow as ActivityWindow | null;
    if (!doc?.body) return;
    if (!doc.getElementById("rumbo-activity-layout")) {
      const style = doc.createElement("style");
      style.id = "rumbo-activity-layout";
      style.textContent = activityStyles;
      doc.head.appendChild(style);
    }
    doc.body.dataset.activity = s.videoView ?? "video";
    if (window.matchMedia("(min-width: 1024px)").matches && s.videoView === "reto") {
      win?.RUMBO_PLAYER?.pause();
      win?.speechSynthesis?.cancel();
    }
    win?.dispatchEvent(new Event("resize"));
    win?.scrollTo(0, 0);
  };
  useEffect(applyActivity, [s.videoView]);
  const id = s.sel;
  const carrera = id ? CARRERA_BY_ID[id] : undefined;
  const video = id ? videos.get(id) : undefined;

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin) return;
      const d = e.data as { tipo?: string; carrera?: string; nivel?: number } | null;
      if (!d || typeof d !== "object" || d.carrera !== id || !id) return;
      if (d.tipo === "rumbo-reto-terminado" && !reacciones.current.has("fin")) {
        reacciones.current.add("fin");
        addXp(20);
        badge("retador");
      }
      if (d.tipo === "rumbo-reto-reaccion" && typeof d.nivel === "number" && !reacciones.current.has("reaccion")) {
        reacciones.current.add("reaccion");
        const delta = d.nivel >= 0 ? 1 : -1;
        set((o) => ({ bonus: { ...o.bonus, [id]: (o.bonus[id] ?? 0) + delta } }));
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [id, set, addXp, badge]);

  const volver = () => go(s.videoOrigin);
  const etiqueta = s.videoOrigin === "carreras" ? "Todas las carreras" : s.videoOrigin === "detail" ? "Ficha de la carrera" : "Tus 3 rumbos";

  return (
    <main className="explorar-screen flex h-dvh flex-col bg-white">
      <div className="flex shrink-0 items-center gap-3 border-b-2 border-line px-3 py-2 safe-top">
        <button onClick={volver} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line bg-white px-4 text-sm font-bold">
          <ArrowLeft size={18} aria-hidden />{etiqueta}
        </button>
        <p className="min-w-0 truncate text-sm font-semibold text-ink2">{carrera?.nombre ?? ""}</p>
        <div className="explorar-activity-switch" role="group" aria-label="Actividad de la carrera">
          <button aria-pressed={s.videoView !== "reto"} onClick={() => set({ videoView: "video" })}>Video</button>
          <button aria-pressed={s.videoView === "reto"} onClick={() => set({ videoView: "reto" })}>Guía y reto</button>
        </div>
      </div>
      {video ? (
        <iframe
          key={video.slug}
          ref={frame}
          onLoad={applyActivity}
          src={urlVideo(video.slug, false)}
          title={`Video guía y reto de ${video.nombre}`}
          aria-label={`Video guía y reto de ${video.nombre}`}
          allow="autoplay"
          className="min-h-0 w-full flex-1 border-0"
        />
      ) : (
        <p className="p-6 text-center text-ink2">{videos.size ? "Esta carrera todavía no tiene video guía." : "Cargando…"}</p>
      )}
    </main>
  );
}
