import { writeFileSync } from "node:fs";
import { CARRERAS, MERCADO, PERFILES, deterministicReply, explain, profileFromDemo, recommend } from "@rumbo/engine";

const lines: string[] = ["# Reporte de evaluación — 10 perfiles ficticios", "", `Generado: ${new Date().toISOString()}`, ""];
let fails = 0;
const check = (ok: boolean, msg: string) => {
  if (!ok) fails++;
  lines.push(`- ${ok ? "OK" : "FALLA"} — ${msg}`);
};

for (const p of PERFILES) {
  const P = profileFromDemo(p);
  const r = recommend(CARRERAS, P);
  lines.push(`## ${p.id} · ${p.edad} años · ${p.ciudad} · intereses: ${p.intereses.join(", ")} · presupuesto S/ ${p.presupuesto} · ${p.prefTexto}`, "");
  r.top.forEach((x, i) => {
    const e = explain(x.c, P);
    lines.push(`${i + 1}. **${x.c.nombre}** (${x.c.tipo === "U" ? "universitaria" : "técnica"}, ${x.c.dur} años, afinidad ${x.s}) — ${e.reasons[0]}`);
  });
  lines.push(`- Plan B: ${r.planB?.c.nombre ?? "—"}`, "");
  check(r.top.length === 3, "3 recomendaciones");
  const hits = (c: (typeof CARRERAS)[number]) => c.int.some((t) => (P.w[t] ?? 0) > 0);
  const posibles = Math.min(3, CARRERAS.filter(hits).length);
  check(r.top.filter((x) => hits(x.c)).length === posibles, `coinciden con sus intereses todas las que el catálogo permite (${posibles} de 3)`);
  check(r.top.every((x) => explain(x.c, P).reasons.length >= 3), "cada una trae requisitos/costo/duración explicados");
  const reply = deterministicReply("work", P);
  const invented = r.top.some((x) => !MERCADO[x.c.id]?.ingresoMediano && /S\/ \d/.test(reply.split("\n\n").find((l) => l.startsWith(x.c.nombre)) ?? ""));
  check(!invented, "Rumbi no muestra sueldos para carreras sin dato");
  lines.push("");
}

const reply = deterministicReply("work", profileFromDemo(PERFILES[7]!), "¿cuánto gana Derecho?");
check(/no tengo un dato verificado/i.test(reply), "Anti-alucinación: Derecho (sin dato) → se niega a inventar y remite a la fuente oficial");

lines.push("", `**Resultado: ${fails === 0 ? "todo OK" : `${fails} fallas`}**`);
writeFileSync("evals/reporte.md", lines.join("\n"));
console.log(lines.slice(-1)[0]);
