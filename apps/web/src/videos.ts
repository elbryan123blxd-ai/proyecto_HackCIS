import { useEffect, useState } from "react";

/** Videos guía y retos de las carreras (archivos estáticos en /carreras). Código del catálogo (C01…C40) → carpeta. */
export interface VideoCarrera { codigo: string; slug: string; nombre: string; duracion: number }

const BASE = (import.meta.env.BASE_URL ?? "/").replace(/\/?$/, "/");
export const urlVideo = (slug: string, voz = true) => `${BASE}carreras/${slug}/index.html?embed=1${voz ? "" : "&voz=0"}`;

let cache: Map<string, VideoCarrera> | null = null;
let pendiente: Promise<Map<string, VideoCarrera>> | null = null;

const cargar = () => {
  pendiente ??= fetch(`${BASE}carreras/carreras.json`)
    .then((r) => (r.ok ? r.json() : []))
    .then((lista: VideoCarrera[]) => (cache = new Map(lista.map((v) => [v.codigo, v]))))
    .catch(() => (cache = new Map()));
  return pendiente;
};

/** Mapa de carreras que tienen video. Vacío mientras carga o si no se pudo leer. */
export function useVideos(): Map<string, VideoCarrera> {
  const [m, setM] = useState<Map<string, VideoCarrera>>(cache ?? new Map());
  useEffect(() => { if (!cache) void cargar().then(setM); }, []);
  return m;
}
