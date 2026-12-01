import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { CARRERAS, QUE_HARAS } from "@rumbo/engine";
import { ArrowLeft, ArrowRight, BookOpen, Gamepad2, PlayCircle, Search, Star, X } from "lucide-react";
import { useVideos } from "../videos";
import { useApp } from "../store";
import { AreaIcon, Screen, Tag } from "../ui";
import { CareerArtwork } from "./career-artwork";

const areas = [...new Set(CARRERAS.map((c) => c.area))].sort((a, b) => a.localeCompare(b, "es"));
const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const catalogPageSize = () => {
  const tall = window.matchMedia("(min-height: 1000px)").matches;
  if (window.matchMedia("(min-width: 1280px)").matches) return tall ? 6 : 3;
  if (window.matchMedia("(min-width: 1024px)").matches) return tall ? 4 : 2;
  return 4;
};
const accents: Record<string, string> = {
  Tecnología: "#087d8a", Ingeniería: "#5868b2", Salud: "#b94773", Negocios: "#976b14",
  "Sociales y comunicación": "#9d5c32", "Arte y diseño": "#8754ad", Industria: "#526c78", Servicios: "#39816a",
};

export function Carreras() {
  const { s, set, go } = useApp();
  const videos = useVideos();
  const { query, area, page, kind, savedOnly } = s.catalog;
  const [pageSize, setPageSize] = useState(catalogPageSize);
  useEffect(() => {
    const media = ["(min-width: 1280px)", "(min-width: 1024px)", "(min-height: 1000px)"].map((query) => window.matchMedia(query));
    const update = () => setPageSize(catalogPageSize());
    media.forEach((query) => query.addEventListener("change", update));
    return () => media.forEach((query) => query.removeEventListener("change", update));
  }, []);
  const careers = CARRERAS.filter((c) => (!area || c.area === area) && (!kind || c.tipo === kind) && (!savedOnly || s.fav.includes(c.id)) && normalize(`${c.nombre} ${c.area} ${c.int.join(" ")} ${QUE_HARAS[c.id]?.haras.join(" ") ?? ""}`).includes(normalize(query.trim())));
  const totalPages = Math.max(1, Math.ceil(careers.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const updateFilters = (filters: Partial<typeof s.catalog>) => set({ catalog: { ...s.catalog, ...filters, page: 1 } });
  const clearFilters = () => updateFilters({ query: "", area: "", kind: "", savedOnly: false });
  const filtered = Boolean(query || area || kind || savedOnly);
  const openActivity = (id: string, view: "video" | "reto") => { set({ sel: id, videoOrigin: "carreras", videoView: view }); go("explorar"); };
  const changePage = (next: number) => {
    set({ catalog: { ...s.catalog, page: next } });
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("career-catalog-title")?.focus({ preventScroll: true });
  };
  return (
    <Screen>
      <div className="career-page">
      <header className="career-catalog-heading">
        <p className="career-catalog-eyebrow"><BookOpen size={15} aria-hidden />EXPLORA TUS POSIBILIDADES</p>
        <h1 id="career-catalog-title" tabIndex={-1}>Encuentra algo que te interese</h1>
        <p>Explora carreras, conoce sus actividades y prueba un reto.</p>
      </header>
      <div className="career-filters">
        <label className="career-search"><Search size={20} aria-hidden /><span className="sr-only">Buscar carreras</span><input value={query} onChange={(e) => updateFilters({ query: e.target.value })} placeholder="Busca una carrera o actividad…" type="search" /></label>
        <label className="career-area"><span className="sr-only">Tipo de estudio</span><select value={kind} onChange={(e) => updateFilters({ kind: e.target.value as typeof kind })}><option value="">Todos los tipos de estudio</option><option value="U">Universidad</option><option value="T">Instituto</option></select></label>
      </div>
      <div className="career-area-chips" role="group" aria-label="Filtrar por área">
        <button aria-pressed={!area} onClick={() => updateFilters({ area: "" })}>Todas</button>
        {areas.map((a) => <button key={a} aria-pressed={area === a} onClick={() => updateFilters({ area: a })}><AreaIcon area={a} size={16} />{a}</button>)}
      </div>
      <div className="career-catalog-toolbar">
        <p className="career-count" role="status">{careers.length ? <><strong>{careers.length}</strong> carreras <span>· Mostrando {start + 1}–{Math.min(start + pageSize, careers.length)}</span></> : "0 carreras encontradas"}</p>
        <div className="career-catalog-toolbar-actions">
          {filtered && <button className="career-clear-filters" onClick={clearFilters}><X size={14} aria-hidden /><span>Limpiar filtros</span></button>}
          <button className="career-saved-filter" aria-pressed={savedOnly} onClick={() => updateFilters({ savedOnly: !savedOnly })}><Star size={16} className={savedOnly ? "fill-sol" : ""} aria-hidden />Guardadas<span>{CARRERAS.filter((c) => s.fav.includes(c.id)).length}</span></button>
        </div>
      </div>
      <ul className="career-catalog m-0 grid list-none gap-5 p-0">
        {careers.slice(start, start + pageSize).map((c) => {
          const fav = s.fav.includes(c.id);
          return <li key={c.id} className="career-catalog-card" style={{ "--career-accent": accents[c.area] ?? "#087d8a" } as CSSProperties}>
            <div className="career-card-visual">
              <span className="career-card-area"><AreaIcon area={c.area} size={15} />{c.area}</span>
              <CareerArtwork career={c} />
              <button className="career-save" aria-label={`${fav ? "Quitar de favoritas" : "Guardar"}: ${c.nombre}`} aria-pressed={fav} onClick={() => set((o) => ({ fav: o.fav.includes(c.id) ? o.fav.filter((id) => id !== c.id) : [...o.fav, c.id] }))}><Star size={19} className={fav ? "fill-sol" : ""} aria-hidden /></button>
            </div>
            <div className="career-card-body">
            <h2>{c.nombre}</h2>
            <div className="career-card-tags flex flex-wrap gap-2"><Tag tone={c.tipo === "U" ? "magenta" : "lago"}>{c.tipo === "U" ? "Universidad" : "Instituto"}</Tag><Tag>{c.dur} años</Tag></div>
            <p className="career-card-description">{QUE_HARAS[c.id]?.haras.join(" · ") ?? `Conoce sus actividades y oportunidades en ${c.area.toLowerCase()}.`}</p>
            <div className="career-card-actions">
              <button className="career-explore" onClick={() => { set({ sel: c.id, tab: "resumen", detailOrigin: "carreras" }); go("detail"); }}>Explorar carrera<ArrowRight size={17} aria-hidden /></button>
              {videos.has(c.id) && <>
                <div className="career-card-desktop-activities"><button onClick={() => openActivity(c.id, "video")}><PlayCircle size={17} aria-hidden />Ver video</button><button onClick={() => openActivity(c.id, "reto")}><Gamepad2 size={17} aria-hidden />Guía y reto</button></div>
                <button className="career-card-mobile-activity" onClick={() => openActivity(c.id, "video")}><PlayCircle size={18} aria-hidden />Ver video guía y reto<ArrowRight size={16} aria-hidden /></button>
              </>}
            </div>
            </div>
          </li>;
        })}
      </ul>
      {careers.length > 0 && <nav className="career-pagination" aria-label="Páginas de carreras">
        <button disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)}><ArrowLeft size={18} aria-hidden /><span>Anterior</span></button>
        <div className="career-page-numbers">{Array.from({ length: totalPages }, (_, i) => i + 1).filter((n) => n === 1 || n === totalPages || Math.abs(n - currentPage) <= 1).map((n, i, visible) => <span className="career-page-item" key={n}>{i > 0 && n - visible[i - 1]! > 1 && <span className="career-page-ellipsis" aria-hidden="true">…</span>}<button aria-label={`Página ${n}`} aria-current={n === currentPage ? "page" : undefined} onClick={() => changePage(n)}>{n}</button></span>)}</div>
        <span className="career-page-mobile">{currentPage} / {totalPages}</span>
        <button disabled={currentPage === totalPages} onClick={() => changePage(currentPage + 1)}><span>Siguiente</span><ArrowRight size={18} aria-hidden /></button>
      </nav>}
      {careers.length === 0 && <div className="career-catalog-empty"><span><Search size={28} aria-hidden /></span><h2>{savedOnly && !s.fav.length ? "Tus próximas favoritas van aquí" : "No encontramos carreras con esos filtros"}</h2><p>{savedOnly && !s.fav.length ? "Toca la estrella de una carrera para guardarla y encontrarla fácilmente después." : "Prueba otra actividad, cambia el tipo de estudio o explora todas las áreas."}</p><button onClick={clearFilters}>{savedOnly ? "Explorar todas las carreras" : "Limpiar filtros"}<ArrowRight size={17} aria-hidden /></button></div>}
      </div>
    </Screen>
  );
}
