import { useEffect, useState } from "react";
import { CARRERAS, QUE_HARAS } from "@rumbo/engine";
import { ArrowLeft, ArrowRight, Search, Star } from "lucide-react";
import { useApp } from "../store";
import { AreaIcon, Screen, Tag } from "../ui";

const areas = [...new Set(CARRERAS.map((c) => c.area))].sort((a, b) => a.localeCompare(b, "es"));
const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const catalogPageSize = () => window.matchMedia("(min-width: 1280px)").matches
  ? (window.matchMedia("(min-height: 740px)").matches ? 6 : 3) : 4;
const accents: Record<string, string> = {
  Tecnología: "#087d8a", Ingeniería: "#5868b2", Salud: "#b94773", Negocios: "#976b14",
  "Sociales y comunicación": "#9d5c32", "Arte y diseño": "#8754ad", Industria: "#526c78", Servicios: "#39816a",
};

export function Carreras() {
  const { s, set, go } = useApp();
  const { query, area, page } = s.catalog;
  const [pageSize, setPageSize] = useState(catalogPageSize);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1280px)");
    const heightMedia = window.matchMedia("(min-height: 740px)");
    const update = () => setPageSize(catalogPageSize());
    media.addEventListener("change", update);
    heightMedia.addEventListener("change", update);
    return () => { media.removeEventListener("change", update); heightMedia.removeEventListener("change", update); };
  }, []);
  const careers = CARRERAS.filter((c) => (!area || c.area === area) && normalize(`${c.nombre} ${c.area}`).includes(normalize(query.trim())));
  const totalPages = Math.max(1, Math.ceil(careers.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const updateFilters = (filters: Partial<typeof s.catalog>) => set({ catalog: { ...s.catalog, ...filters, page: 1 } });
  const changePage = (next: number) => {
    set({ catalog: { ...s.catalog, page: next } });
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("career-catalog-title")?.focus({ preventScroll: true });
  };
  return (
    <Screen>
      <div className="career-page">
      <h1 id="career-catalog-title" tabIndex={-1} className="text-[30px] font-extrabold">Carreras</h1>
      <p className="mt-2 text-ink2">Explora todas las carreras y descubre qué podrías hacer en cada una.</p>
      <div className="career-filters">
        <label className="career-search"><Search size={20} aria-hidden /><span className="sr-only">Buscar carreras</span><input value={query} onChange={(e) => updateFilters({ query: e.target.value })} placeholder="Busca una carrera o un área" type="search" /></label>
        <label className="career-area"><span>Área</span><select value={area} onChange={(e) => updateFilters({ area: e.target.value })}><option value="">Todas las áreas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
      </div>
      <p className="career-count text-sm font-semibold text-ink2" role="status">{careers.length ? `Mostrando ${start + 1}–${Math.min(start + pageSize, careers.length)} de ${careers.length} carreras` : "0 carreras encontradas"}</p>
      <ul className="career-catalog m-0 grid list-none gap-5 p-0">
        {careers.slice(start, start + pageSize).map((c) => {
          const fav = s.fav.includes(c.id);
          return <li key={c.id} className="career-catalog-card rounded-3xl border-2 border-line bg-white p-5" style={{ borderTopColor: accents[c.area] ?? "#087d8a" }}>
            <div className="career-card-header"><span className="career-card-area" style={{ color: accents[c.area] ?? "#087d8a" }}><span className="career-card-icon"><AreaIcon area={c.area} size={22} /></span>{c.area}</span><button aria-label={`${fav ? "Quitar de favoritas" : "Guardar"}: ${c.nombre}`} aria-pressed={fav} onClick={() => set((o) => ({ fav: o.fav.includes(c.id) ? o.fav.filter((id) => id !== c.id) : [...o.fav, c.id] }))} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line"><Star size={20} className={fav ? "fill-sol" : ""} aria-hidden /></button></div>
            <h2 className="mt-1 text-2xl font-extrabold leading-tight">{c.nombre}</h2>
            <div className="career-card-tags flex flex-wrap gap-2"><Tag tone={c.tipo === "U" ? "magenta" : "lago"}>{c.tipo === "U" ? "Universidad" : "Instituto"}</Tag><Tag>{c.dur} años</Tag></div>
            {QUE_HARAS[c.id] && <p className="career-card-description text-[15px] text-ink2">{QUE_HARAS[c.id]!.haras.join(" · ")}</p>}
            <button className="career-explore" onClick={() => { set({ sel: c.id, tab: "resumen", detailOrigin: "carreras" }); go("detail"); }}>Explorar carrera<ArrowRight size={18} aria-hidden /></button>
          </li>;
        })}
      </ul>
      {careers.length > 0 && <nav className="career-pagination" aria-label="Páginas de carreras">
        <button disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)}><ArrowLeft size={18} aria-hidden /><span>Anterior</span></button>
        <div className="career-page-numbers">{Array.from({ length: totalPages }, (_, i) => i + 1).filter((n) => n === 1 || n === totalPages || Math.abs(n - currentPage) <= 1).map((n, i, visible) => <span className="career-page-item" key={n}>{i > 0 && n - visible[i - 1]! > 1 && <span className="career-page-ellipsis" aria-hidden="true">…</span>}<button aria-label={`Página ${n}`} aria-current={n === currentPage ? "page" : undefined} onClick={() => changePage(n)}>{n}</button></span>)}</div>
        <span className="career-page-mobile">{currentPage} / {totalPages}</span>
        <button disabled={currentPage === totalPages} onClick={() => changePage(currentPage + 1)}><span>Siguiente</span><ArrowRight size={18} aria-hidden /></button>
      </nav>}
      {careers.length === 0 && <div className="rounded-3xl border border-line bg-white p-8 text-center"><h2 className="text-xl font-bold">No encontramos carreras con esos filtros</h2><p className="mt-2 text-ink2">Prueba otro nombre o explora todas las áreas.</p><button onClick={() => updateFilters({ query: "", area: "" })} className="mt-4 min-h-11 font-bold text-magenta">Limpiar filtros</button></div>}
      </div>
    </Screen>
  );
}
