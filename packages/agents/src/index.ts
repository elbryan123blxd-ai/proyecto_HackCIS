import Anthropic from "@anthropic-ai/sdk";
import {
  CARRERAS,
  CARRERA_BY_ID,
  FINANCIAMIENTO,
  INCOME_BASE,
  INSTITUCIONES,
  MERCADO,
  QUE_HARAS,
  costTotals,
  deterministicReply,
  explain,
  findCareer,
  future,
  intentOf,
  matchBecas,
  matchInstitutions,
  payLevel,
  recommend,
  worthIt,
  type Gestion,
  type Profile,
  type QuickIntent,
} from "@rumbo/engine";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}
export interface AgentInput {
  messages: ChatTurn[];
  profile: Profile;
  currentCareerId?: string | null;
  ciudad?: string | null;
  gestion?: Gestion;
}
export interface AgentOutput {
  reply: string;
  mode: "ai" | "determinista";
  agents: string[];
}

type SpecialistId = "explicador" | "mercado" | "financiamiento" | "familia" | "bienestar";

const RISK = /(suicid|matarme|hacerme daño|no quiero vivir|quitarme la vida|me quiero morir)/i;

export function route(text: string): SpecialistId {
  if (RISK.test(text)) return "bienestar";
  const t = text.toLowerCase();
  if (/(beca|crédito|credito|pronabec|pagar|plata|pensi|universidad|instituto|nacional|particular|pública|publica|privada|ingres)/.test(t)) return "financiamiento";
  if (/(sueldo|gana|pagad|rentable|futuro|demanda|trabajo|empleo|vale la pena)/.test(t)) return "mercado";
  if (/(papá|papa|mamá|mama|familia|padres|casa)/.test(t)) return "familia";
  return "explicador";
}

const BASE = `Eres parte de Rumbi, el guía de orientación vocacional de Rumbo para estudiantes peruanos de 15 a 17 años y sus familias.
Reglas: español simple (4.º de secundaria), cálido, máximo 4 frases cortas. Explica el POR QUÉ con un ejemplo. Orientas, no decides: nunca "debes estudiar X"; termina con una pregunta corta.
CERO cifras inventadas: cualquier número (soles, %, meses, fechas) debe salir de una herramienta. Si no hay dato, dilo y manda a la fuente oficial (Mi Carrera del MTPE, Ponte en Carrera del Minedu, Pronabec, la web de la institución).
Los sueldos son promedios del empleo formal, no garantías. No pidas datos personales.`;

const SPECIALISTS: Record<Exclude<SpecialistId, "bienestar">, { name: string; prompt: string; tools: string[] }> = {
  explicador: { name: "Explicador de carreras", prompt: "Tu rol: explicar por qué una carrera encaja con el estudiante y qué hará y manejará en ella.", tools: ["get_top_recommendations", "get_career", "compare_careers"] },
  mercado: { name: "Analista de mercado", prompt: "Tu rol: responder si una carrera paga bien, si vale la pena y si tiene futuro, con fuente y fecha.", tools: ["get_top_recommendations", "get_market", "get_career"] },
  financiamiento: { name: "Asesor de becas e instituciones", prompt: "Tu rol: orientar sobre universidades e institutos (pública o particular), costos y becas según sus notas y presupuesto. Nunca inventes requisitos ni fechas.", tools: ["get_top_recommendations", "get_institutions", "get_becas", "get_career"] },
  familia: { name: "Puente con la familia", prompt: "Tu rol: explicar los rumbos a padres sin formación técnica y proponer cómo conversar en casa sin presión.", tools: ["get_top_recommendations", "get_market", "compare_careers"] },
};

const ALL_TOOLS: Anthropic.Tool[] = [
  { name: "get_top_recommendations", description: "Top 3 actual, plan B y por qué.", input_schema: { type: "object", properties: {} } },
  { name: "get_career", description: "Ficha de una carrera del catálogo: requisitos, duración, costo, qué hará y manejará, por qué encaja.", input_schema: { type: "object", properties: { nombre_o_id: { type: "string" } }, required: ["nombre_o_id"] } },
  { name: "get_market", description: "Sueldo promedio, rango, demanda y señales (paga bien, vale la pena, futuro) con fuente y fecha. Puede ser 'sin dato'.", input_schema: { type: "object", properties: { nombre_o_id: { type: "string" } }, required: ["nombre_o_id"] } },
  { name: "compare_careers", description: "Compara hasta 3 carreras.", input_schema: { type: "object", properties: { nombres_o_ids: { type: "array", items: { type: "string" } } }, required: ["nombres_o_ids"] } },
  { name: "get_institutions", description: "Universidades o institutos que encajan con una carrera, la ciudad, la gestión (pública/privada), el presupuesto y las notas.", input_schema: { type: "object", properties: { nombre_o_id: { type: "string" } }, required: ["nombre_o_id"] } },
  { name: "get_becas", description: "Becas y créditos verificados, ordenados según notas y presupuesto.", input_schema: { type: "object", properties: {} } },
];

const lookup = (q: string) => CARRERA_BY_ID[q] ?? findCareer(q) ?? CARRERAS.find((c) => c.nombre.toLowerCase().includes(q.toLowerCase()));

function runTool(name: string, input: Record<string, unknown>, a: AgentInput): unknown {
  const P = a.profile;
  const g: Gestion = a.gestion ?? "nose";
  const R = recommend(CARRERAS, P);
  const c = input.nombre_o_id ? lookup(String(input.nombre_o_id)) : undefined;
  switch (name) {
    case "get_top_recommendations":
      return { top3: R.top.map((x) => ({ id: x.c.id, nombre: x.c.nombre, afinidad: x.s, porque: explain(x.c, P).reasons })), planB: R.planB?.c.nombre ?? null };
    case "get_career":
      return c ? { ...c, ...QUE_HARAS[c.id], ...explain(c, P), costoTotalPensiones: costTotals(c) } : { error: "No está en el catálogo de 40 opciones." };
    case "get_market": {
      if (!c) return { error: "No está en el catálogo." };
      const m = MERCADO[c.id];
      return { carrera: c.nombre, mercado: m, señales: [payLevel(m, INCOME_BASE), worthIt(c, m, g), future(m)] };
    }
    case "compare_careers":
      return ((input.nombres_o_ids as string[]) ?? []).slice(0, 3).map((q) => {
        const k = lookup(q);
        return k ? { nombre: k.nombre, duracion: k.dur, pension: [k.min, k.max], sueldoPromedio: MERCADO[k.id]?.ingresoMediano ?? "sin dato" } : { error: q };
      });
    case "get_institutions":
      if (!c) return { error: "No está en el catálogo." };
      return matchInstitutions(INSTITUCIONES, c, { ciudad: a.ciudad ?? null, gestion: g, budget: P.budget, grades: P.grades }).map((m) => ({ nombre: m.inst.nombre, gestion: m.inst.gestion, ciudad: m.inst.ciudad, pension: [m.inst.pensionMin, m.inst.pensionMax], admision: m.inst.admision, notas: m.notas, url: m.inst.url }));
    case "get_becas":
      return matchBecas(FINANCIAMIENTO, { budget: P.budget, grades: P.grades }).map((b) => ({ ...b.beca, porque: b.porque }));
  }
  return { error: "herramienta desconocida" };
}

/** Verificador: toda cifra de la respuesta debe aparecer en lo que devolvieron las herramientas. */
export function grounded(reply: string, evidence: string): boolean {
  const digits = evidence.replace(/[,\s]/g, "");
  const nums = reply.match(/\d[\d,.]*\d|\d/g) ?? [];
  return nums.every((n) => {
    const clean = n.replace(/[,]/g, "").replace(/\.$/, "");
    return clean.length < 2 || digits.includes(clean) || digits.includes(clean.replace(".", ""));
  });
}

const CARE =
  "Gracias por contármelo. Lo que sientes importa. Habla hoy con un adulto de confianza o con el orientador de tu colegio. Si sientes que estás en peligro, llama gratis a la Línea 113, opción 5 (Minsa). Aquí sigo cuando quieras hablar de tus estudios.";

const INTENT_OF: Record<SpecialistId, QuickIntent | null> = { explicador: "why", mercado: "work", financiamiento: "money", familia: "parents", bienestar: null };

export async function runAgent(input: AgentInput): Promise<AgentOutput> {
  const last = input.messages[input.messages.length - 1]?.content ?? "";
  const spec = route(last);
  if (spec === "bienestar") return { reply: CARE, mode: "determinista", agents: ["Router", "Cuidado y bienestar"] };
  const s = SPECIALISTS[spec];
  const fallback = (extra: string[] = []): AgentOutput => ({
    reply: deterministicReply(intentOf(last) ?? INTENT_OF[spec], input.profile, last),
    mode: "determinista",
    agents: ["Router", s.name, ...extra],
  });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return fallback();

  try {
    const client = new Anthropic({ apiKey: key });
    const model = process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5";
    const ctx = input.currentCareerId && CARRERA_BY_ID[input.currentCareerId] ? `\nEl estudiante está mirando: ${CARRERA_BY_ID[input.currentCareerId]!.nombre}.` : "";
    const tools = ALL_TOOLS.filter((t) => s.tools.includes(t.name));
    const msgs: Anthropic.MessageParam[] = input.messages.slice(-8).map((m) => ({ role: m.role, content: m.content }));
    let evidence = JSON.stringify(input.messages.filter((m) => m.role === "user").map((m) => m.content));
    for (let i = 0; i < 5; i++) {
      const res = await client.messages.create({ model, max_tokens: 500, system: `${BASE}\n${s.prompt}${ctx}`, tools, messages: msgs });
      if (res.stop_reason !== "tool_use") {
        const text = res.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
        if (!text) return fallback();
        if (!grounded(text, evidence)) return fallback(["Verificador: cifra sin fuente, se usó respuesta con datos"]);
        return { reply: text, mode: "ai", agents: ["Router", s.name, "Verificador de datos"] };
      }
      msgs.push({ role: "assistant", content: res.content });
      const results = res.content
        .filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use")
        .map((b) => {
          const out = JSON.stringify(runTool(b.name, b.input as Record<string, unknown>, input));
          evidence += out;
          return { type: "tool_result" as const, tool_use_id: b.id, content: out };
        });
      msgs.push({ role: "user", content: results });
    }
    return fallback();
  } catch {
    return fallback();
  }
}
