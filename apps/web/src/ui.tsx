import type { ButtonHTMLAttributes, ReactNode } from "react";
import {
  BookOpen,
  Building2,
  ChartColumn,
  ChefHat,
  Clapperboard,
  Compass,
  Cpu,
  Code,
  Dumbbell,
  Ear,
  Globe,
  HeartPulse,
  Leaf,
  Palette,
  Scale,
  Shield,
  Store,
  Wrench,
  Laptop,
  Cog,
  Briefcase,
  Mic,
  Utensils,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  wrench: Wrench, code: Code, shield: Shield, cpu: Cpu, palette: Palette, clapperboard: Clapperboard,
  "heart-pulse": HeartPulse, ear: Ear, store: Store, chart: ChartColumn, compass: Compass, globe: Globe,
  leaf: Leaf, scale: Scale, building: Building2, chef: ChefHat, dumbbell: Dumbbell, book: BookOpen,
};
export function Icon({ name, size = 24, className }: { name: string; size?: number; className?: string }) {
  const I = ICONS[name] ?? Compass;
  return <I size={size} className={className} aria-hidden />;
}

const AREA_ICON: Record<string, LucideIcon> = {
  Tecnología: Laptop, Ingeniería: Cog, Salud: HeartPulse, Negocios: Briefcase,
  "Sociales y comunicación": Mic, "Arte y diseño": Palette, Industria: Wrench, Servicios: Utensils,
};
export function AreaIcon({ area, size = 20 }: { area: string; size?: number }) {
  const I = AREA_ICON[area] ?? Compass;
  return <I size={size} aria-hidden />;
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost"; small?: boolean };
export function Btn({ variant = "primary", small, className = "", ...p }: BtnProps) {
  const base = "flex w-full items-center justify-center gap-2 rounded-2xl font-bold transition active:translate-x-[2px] active:translate-y-[2px] disabled:opacity-40";
  const size = small ? "min-h-11 px-4 py-2 text-[15px]" : "min-h-14 px-5 py-3 text-[17px]";
  const v =
    variant === "primary"
      ? "sticker bg-magenta text-white active:shadow-none"
      : variant === "secondary"
        ? "border-2 border-ink bg-white text-ink"
        : "text-ink2 underline-offset-4 hover:underline";
  return <button className={`${base} ${size} ${v} ${className}`} {...p} />;
}

export function Chip({ on, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return (
    <button
      aria-pressed={on}
      className={`min-h-11 rounded-full border-2 px-4 py-2 text-[15px] font-semibold transition ${on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink"}`}
      {...p}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[20px] border border-line bg-white p-4 ${className}`}>{children}</div>;
}

export function Meter({ value, label, tone = "lago" }: { value: number; label: string; tone?: "lago" | "magenta" | "sol" }) {
  const c = tone === "magenta" ? "bg-magenta" : tone === "sol" ? "bg-sol" : "bg-lago";
  return (
    <div className="flex items-center gap-3 text-sm" role="img" aria-label={`${label}: ${value} de 100`}>
      <span className="w-28 shrink-0 font-semibold">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-line">
        <div className={`h-full rounded-full ${c}`} style={{ width: `${Math.max(3, value)}%` }} />
      </div>
      <b className="w-7 text-right">{value}</b>
    </div>
  );
}

export function Tag({ children, tone = "ink" }: { children: ReactNode; tone?: "ink" | "lago" | "magenta" | "sol" }) {
  const t = { ink: "bg-line text-ink", lago: "bg-lago-soft text-[#075d65]", magenta: "bg-magenta-soft text-[#8c0f48]", sol: "bg-sol-soft text-[#6b4a00]" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[13px] font-semibold ${t}`}>{children}</span>;
}

export function Note({ tone = "sol", children }: { tone?: "sol" | "lago" | "magenta"; children: ReactNode }) {
  const t = { sol: "border-sol bg-sol-soft", lago: "border-lago bg-lago-soft", magenta: "border-magenta bg-magenta-soft" }[tone];
  return <div className={`rounded-xl border-l-4 px-3 py-2 text-[14px] ${t}`}>{children}</div>;
}

export function Screen({ children, pad = true }: { children: ReactNode; pad?: boolean }) {
  return <main className={`page-screen contour ${pad ? "safe-top px-4 pb-32" : ""}`}>{pad && <p className="app-tagline mb-3 text-[13px] font-semibold text-ink2"><b className="font-display text-base font-extrabold text-ink">rumbo<span className="text-magenta">.</span></b> · Orienta, no decide</p>}{children}</main>;
}

export function Progress({ step, total, label }: { step: number; total: number; label: string }) {
  return (
    <div className="mb-5">
      <p className="mb-2 text-sm font-semibold text-ink2">{label}</p>
      <div className="h-2 rounded-full bg-line" role="progressbar" aria-valuenow={step} aria-valuemax={total}>
        <div className="h-full rounded-full bg-magenta transition-all" style={{ width: `${(step / total) * 100}%` }} />
      </div>
    </div>
  );
}
