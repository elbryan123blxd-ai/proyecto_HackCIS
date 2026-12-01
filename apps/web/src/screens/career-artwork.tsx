import { Building2, CircuitBoard, FlaskConical, GraduationCap, HandHeart, HeartPulse, Leaf, Megaphone, Palette, Scale, ShieldCheck, Utensils, Wrench, type LucideIcon } from "lucide-react";
import type { Career } from "@rumbo/engine";

const areaIcons: Record<string, LucideIcon> = {
  Tecnología: CircuitBoard, Ingeniería: Wrench, Salud: HeartPulse, Negocios: Megaphone,
  "Sociales y comunicación": HandHeart, "Arte y diseño": Palette, Industria: Wrench, Servicios: Utensils,
};

/** Small decorative vector scenes; no external images or loading placeholders. */
export function CareerArtwork({ career }: { career: Career }) {
  const name = career.nombre.toLowerCase();
  const scene = /datos|contabilidad|economía|finanzas|administración/.test(name) ? "data"
    : /software|programación|desarrollo|web/.test(name) ? "code"
    : /sistemas|redes|telecomunicaciones/.test(name) ? "network" : "icon";
  const Icon = /seguridad/.test(name) ? ShieldCheck : /electrónica|mecatrónica/.test(name) ? CircuitBoard : /arquitectura|civil/.test(name) ? Building2
    : /ambiental|agro|forestal/.test(name) ? Leaf : /química|laboratorio|farmacia/.test(name) ? FlaskConical
    : /derecho/.test(name) ? Scale : /educación/.test(name) ? GraduationCap : areaIcons[career.area] ?? CircuitBoard;
  return (
    <svg className="career-artwork" viewBox="0 0 220 120" fill="none" aria-hidden="true" focusable="false">
      <ellipse cx="120" cy="108" rx="75" ry="7" fill="currentColor" opacity=".08" />
      <circle cx="112" cy="59" r="47" fill="white" opacity=".45" />
      <circle cx="28" cy="72" r="4" fill="currentColor" opacity=".2" />
      <circle cx="191" cy="29" r="7" stroke="currentColor" opacity=".2" />
      <path d="M34 31h10m-5-5v10M178 87h12m-6-6v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".35" />
      {scene === "data" && <>
        <rect x="55" y="24" width="113" height="75" rx="11" fill="white" fillOpacity=".85" stroke="currentColor" strokeOpacity=".4" strokeWidth="2" />
        <path d="M71 40h27" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity=".3" />
        <rect x="72" y="72" width="15" height="14" rx="3" fill="currentColor" opacity=".25" />
        <rect x="96" y="58" width="15" height="28" rx="3" fill="currentColor" opacity=".45" />
        <rect x="120" y="47" width="15" height="39" rx="3" fill="currentColor" opacity=".7" />
        <path d="m145 60 12-13 9 5 13-19m-10 0h10v10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>}
      {scene === "code" && <>
        <rect x="52" y="22" width="119" height="77" rx="11" fill="white" fillOpacity=".85" stroke="currentColor" strokeOpacity=".4" strokeWidth="2" />
        <path d="M53 40h117" stroke="currentColor" opacity=".2" />
        <circle cx="64" cy="31" r="2.5" fill="currentColor" opacity=".4" /><circle cx="74" cy="31" r="2.5" fill="currentColor" opacity=".25" />
        <path d="m89 56-13 12 13 12m43-24 13 12-13 12m-16-29-9 34" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="152" y="69" width="26" height="37" rx="6" fill="white" stroke="currentColor" strokeOpacity=".6" strokeWidth="2" /><path d="M161 99h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </>}
      {scene === "network" && <>
        <path d="m111 59-43-23m43 23 42-23m-42 23-44 32m44-32 45 31" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" opacity=".6" />
        {[[66, 32], [156, 32], [65, 92], [158, 92]].map(([x, y], i) => <g key={i}><rect x={x - 16} y={y - 12} width="32" height="24" rx="6" fill="white" stroke="currentColor" strokeOpacity=".5" strokeWidth="2" /><path d={`M${x - 5} ${y}h10`} stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".5" /></g>)}
        <rect x="90" y="40" width="42" height="38" rx="12" fill="currentColor" /><CircuitBoard x="100" y="48" width="23" height="23" color="white" strokeWidth="1.6" />
      </>}
      {scene === "icon" && <>
        <rect x="67" y="27" width="85" height="75" rx="18" transform="rotate(-8 67 27)" fill="currentColor" opacity=".12" />
        <rect x="72" y="19" width="85" height="79" rx="18" fill="white" fillOpacity=".85" stroke="currentColor" strokeOpacity=".4" strokeWidth="2" />
        <Icon x="91" y="34" width="48" height="48" strokeWidth="1.6" />
        <circle cx="156" cy="84" r="15" fill="currentColor" /><path d="m150 84 4 4 8-9" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </>}
    </svg>
  );
}
