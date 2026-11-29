import { useCallback, useEffect, useRef } from "react";
import { useApp } from "./store";

let current: HTMLAudioElement | null = null;
let elevenAvailable: boolean | null = null;

function stopAll() {
  current?.pause();
  current = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const vs = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("es"));
  return vs.find((v) => /es-(pe|419|us|mx)/i.test(v.lang)) ?? vs.find((v) => /google|natural|online/i.test(v.name)) ?? vs[0];
}

const plain = (t: string) => t.replace(/[•*_#«»]/g, "").replace(/\n+/g, ". ").slice(0, 480);

/** Voz de Rumbi: ElevenLabs (vía /api/tts) si está configurado; si no, la voz del navegador (gratis, offline). */
export function useVoice() {
  const { s, set } = useApp();
  const on = useRef(s.voiceOn);
  on.current = s.voiceOn;

  useEffect(() => {
    if (!s.voiceOn) {
      stopAll();
      set({ speaking: false });
    }
  }, [s.voiceOn, set]);

  return useCallback(
    async (text: string) => {
      if (!on.current || !text) return;
      stopAll();
      const t = plain(text);
      if (elevenAvailable !== false) {
        try {
          const r = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: t }) });
          if (r.status === 200) {
            elevenAvailable = true;
            const url = URL.createObjectURL(await r.blob());
            const a = new Audio(url);
            current = a;
            a.onplay = () => set({ speaking: true });
            a.onended = a.onpause = () => {
              set({ speaking: false });
              URL.revokeObjectURL(url);
            };
            await a.play();
            return;
          }
          if (r.status === 204) elevenAvailable = false;
        } catch {
          elevenAvailable = false;
        }
      }
      if (!("speechSynthesis" in window)) return;
      const u = new SpeechSynthesisUtterance(t);
      u.lang = "es-PE";
      const v = pickVoice();
      if (v) u.voice = v;
      u.rate = 1.05;
      u.pitch = 1.1;
      u.onstart = () => set({ speaking: true });
      u.onend = u.onerror = () => set({ speaking: false });
      window.speechSynthesis.speak(u);
    },
    [set],
  );
}

export const stopVoice = stopAll;
