import type { Concern, Pref } from "./types";

export const CURSOS = [
  "Matemática",
  "Comunicación",
  "Ciencia y Tecnología",
  "Ciencias Sociales",
  "Inglés",
  "Arte y Cultura",
  "Educación para el Trabajo",
] as const;

export interface SwipeCard {
  icon: string;
  text: string;
  tags: string[];
}

export const CARDS: SwipeCard[] = [
  { icon: "wrench", text: "Arreglar motos, autos o aparatos", tags: ["reparar equipos", "autos", "máquinas"] },
  { icon: "code", text: "Programar una app o un videojuego", tags: ["programar", "crear aplicaciones", "tecnología"] },
  { icon: "shield", text: "Proteger sistemas de los hackers", tags: ["seguridad digital", "tecnología", "investigar"] },
  { icon: "cpu", text: "Armar circuitos, robots o instalaciones", tags: ["circuitos", "robótica", "armar cosas", "instalaciones"] },
  { icon: "palette", text: "Dibujar, diseñar o crear marcas", tags: ["dibujar", "diseño", "creatividad"] },
  { icon: "clapperboard", text: "Hacer videos, podcast o contenido", tags: ["contar historias", "medios", "redes sociales"] },
  { icon: "heart-pulse", text: "Cuidar a alguien cuando está mal", tags: ["salud", "ayudar a personas"] },
  { icon: "ear", text: "Escuchar y entender cómo piensa la gente", tags: ["escuchar", "ayudar a personas", "comunidad"] },
  { icon: "store", text: "Armar un negocio y vender", tags: ["negocios", "emprender"] },
  { icon: "chart", text: "Resolver problemas con números y datos", tags: ["números", "datos", "analizar", "orden"] },
  { icon: "compass", text: "Liderar y organizar equipos", tags: ["liderar", "organizar", "mejorar procesos"] },
  { icon: "globe", text: "Hablar idiomas y conocer otros países", tags: ["idiomas", "viajar", "atender personas"] },
  { icon: "leaf", text: "Investigar la naturaleza y el planeta", tags: ["medio ambiente", "naturaleza", "investigar"] },
  { icon: "scale", text: "Debatir y defender ideas", tags: ["debatir", "leer", "justicia", "sociedad"] },
  { icon: "building", text: "Construir casas, puentes o planos", tags: ["construcción", "diseño", "trabajo de campo"] },
  { icon: "chef", text: "Cocinar y crear platos nuevos", tags: ["cocinar", "creatividad"] },
  { icon: "dumbbell", text: "Deporte y alimentación sana", tags: ["deporte", "alimentación"] },
  { icon: "book", text: "Enseñar y explicar a otros", tags: ["enseñar", "comunidad"] },
];

export const PREFS: { id: Pref; label: string; hint: string }[] = [
  { id: "corta", label: "Carrera corta para trabajar pronto", hint: "Programas técnicos de unos 3 años" },
  { id: "uni", label: "Universidad", hint: "Carrera universitaria de 5 años o más" },
  { id: "trabajar", label: "Estudiar y trabajar a la vez", hint: "Horarios flexibles, programas técnicos" },
  { id: "nose", label: "Todavía no sé", hint: "Está bien: te mostramos de todo un poco" },
];

export const CONCERNS: { id: Concern; label: string }[] = [
  { id: "caro", label: "Que sea muy cara" },
  { id: "larga", label: "Que sea muy larga" },
  { id: "notas", label: "Que mis notas no alcancen" },
  { id: "familia", label: "La presión de mi familia" },
  { id: "elegirmal", label: "Elegir mal y perder plata" },
  { id: "atrasado", label: "Siento que todos ya decidieron" },
];

/** Sinónimos para que intereses de los perfiles ficticios coincidan con el catálogo. */
export const ALIAS: Record<string, string[]> = {
  videojuegos: ["programar", "crear aplicaciones", "tecnología"],
  música: ["creatividad", "medios", "contar historias"],
  "resolver problemas": ["resolver problemas"],
};

export interface SimOption {
  text: string;
  pasion: number;
  estres: number;
  result: string;
}
export interface SimStep {
  q: string;
  options: SimOption[];
}

const o = (text: string, pasion: number, estres: number, result: string): SimOption => ({ text, pasion, estres, result });

export const SIM: Record<string, SimStep[]> = {
  Tecnología: [
    { q: "Son las 4 p. m. y tu programa falla justo antes de la entrega. ¿Qué haces?", options: [o("Respiro, leo el error y pruebo paso a paso", 2, 0, "Encuentras el fallo en 40 minutos. Te sientes detective."), o("Pido ayuda al equipo y lo resolvemos juntos", 1, 0, "Aprendes un truco nuevo. Trabajar en equipo es parte del día.")] },
    { q: "Tu jefe pide una página web nueva para mañana. Nadie te explicó cómo.", options: [o("Busco tutoriales y lo armo desde cero", 2, 1, "Terminas tarde, pero con algo que funciona y orgullo de crearlo."), o("Reviso si ya hay una plantilla que sirva", 1, 0, "Ahorras tiempo. En tecnología reutilizar bien es una habilidad.")] },
  ],
  Ingeniería: [
    { q: "En la obra hay un retraso y el cliente está molesto. ¿Qué haces?", options: [o("Voy a campo, reviso y propongo un nuevo cronograma", 2, 1, "Hablar con obreros y números a la vez cansa, pero resuelves."), o("Calculo costos y alternativas en la oficina", 1, 0, "Tomas la decisión con datos. Aun así, tendrás que salir a campo.")] },
    { q: "Hay que mejorar un proceso que desperdicia material.", options: [o("Mido, comparo y pruebo un cambio pequeño", 2, 0, "Ahorras plata a la empresa. Te gusta ver resultados medibles."), o("Pregunto a quienes lo hacen todos los días", 1, 0, "Descubres algo que ningún plano mostraba.")] },
  ],
  Salud: [
    { q: "Llega un paciente asustado y no entiende su diagnóstico.", options: [o("Me tomo tiempo para explicarle con palabras simples", 2, 1, "Se tranquiliza y te da las gracias. Pero la jornada se alarga."), o("Sigo el protocolo y derivo a quien corresponda", 1, 0, "Haces lo correcto, aunque sientes que faltó calidez.")] },
    { q: "Llevas 10 horas de turno y llega una urgencia.", options: [o("Respiro y sigo: aquí importa la constancia", 1, 2, "Salvas la situación, pero terminas agotado/a. Es parte real del trabajo."), o("Pido apoyo al compañero del turno", 2, 0, "Aprendes que en salud nadie trabaja solo.")] },
  ],
  Negocios: [
    { q: "Tu cliente quiere un descuento que te deja sin ganancia.", options: [o("Negocio: ofrezco algo extra en vez de bajar el precio", 2, 0, "Cierras la venta y cuidas tu margen. Negociar se siente bien."), o("Acepto para no perderlo", 0, 1, "Ganas el cliente pero la cuenta no cuadra. Lección aprendida.")] },
    { q: "Fin de mes: cuadrar números mientras tu equipo espera.", options: [o("Ordeno los datos y lo reviso dos veces", 1, 1, "Todo cuadra. Hay días de concentración silenciosa."), o("Delego y superviso lo importante", 2, 0, "Aprendes a liderar sin hacerlo todo tú.")] },
  ],
  "Sociales y comunicación": [
    { q: "Debes presentar una idea frente a un grupo que no está de acuerdo.", options: [o("Escucho sus objeciones y respondo con datos", 2, 1, "Cambias la mirada de alguien. Argumentar emociona, pero cansa."), o("Preparo mejor mi historia y la cuento con ejemplos", 2, 0, "La gente se engancha. Contar bien es poder.")] },
    { q: "Tienes que leer 80 páginas para mañana.", options: [o("Subrayo ideas clave y hago un resumen", 1, 1, "Lo logras, aunque lees mucho. Aquí leer es el día a día."), o("Lo comparto con compañeros y dividimos", 1, 0, "Trabajar en equipo te salva, pero hay que organizarse.")] },
  ],
  "Arte y diseño": [
    { q: "El cliente dice: «No me gusta, pero no sé por qué».", options: [o("Le hago preguntas para entender qué siente", 2, 0, "Descubres lo que quería. Diseñar también es escuchar."), o("Le muestro tres opciones distintas", 1, 1, "Elige una. Hay presión por ser creativo a pedido.")] },
    { q: "Tu trabajo debe estar listo en 2 horas y se te acabaron las ideas.", options: [o("Busco referencias y las combino a mi manera", 2, 1, "Sale algo bueno. La creatividad también se entrena."), o("Me tomo un respiro corto y vuelvo", 1, 0, "Con la mente fresca, llegan ideas.")] },
  ],
  Industria: [
    { q: "Una máquina se detuvo y la fábrica pierde plata cada minuto.", options: [o("Diagnostico con calma, paso por paso", 2, 1, "La reparas. Se siente genial, pero hay presión real."), o("Reviso el manual y pido apoyo a un técnico senior", 1, 0, "Aprendes del que sabe. En talleres eso es oro.")] },
    { q: "Trabajar con las manos todo el día, de pie y entre aceite y polvo.", options: [o("Me gusta: veo resultados concretos hoy mismo", 2, 1, "Terminas cansado/a, pero con cosas hechas."), o("Prefiero un trabajo con menos esfuerzo físico", 0, 0, "Es válido saberlo ahora: anótalo.")] },
  ],
  Servicios: [
    { q: "Llegan 30 clientes juntos y falta personal.", options: [o("Organizo prioridades y mantengo la sonrisa", 2, 2, "Sales agotado/a, pero resuelves. Atender es energía pura."), o("Pido refuerzos y reparto tareas", 1, 1, "El servicio sale bien. Aprendes a coordinar.")] },
    { q: "Un cliente reclama y no tiene razón.", options: [o("Lo escucho, le explico con respeto y propongo solución", 2, 1, "Se va conforme. Se necesita paciencia."), o("Llamo a mi jefe para que intervenga", 0, 0, "Evitas el conflicto, pero no practicas esa habilidad.")] },
  ],
};

export const VOCES: Record<string, string> = {
  Tecnología: "Lo que más me sorprendió es que casi todo se aprende probando y equivocándote.",
  Ingeniería: "Hay mucha matemática, sí, pero ver que algo que calculaste se construye vale la pena.",
  Salud: "Cansa, y mucho. Pero cuando un paciente mejora, entiendes por qué elegiste esto.",
  Negocios: "No es solo números: es hablar con gente y tomar decisiones con poca información.",
  "Sociales y comunicación": "Lees y escribes más de lo que pensaba, pero aprendes a defender lo que crees.",
  "Arte y diseño": "Mi familia dudaba. Mostrarles mi portafolio y mis primeros clientes los convenció.",
  Industria: "Salí del instituto trabajando en prácticas. Lo manual también tiene futuro.",
  Servicios: "Trabajas fines de semana, pero conoces gente de todo el mundo.",
};

export interface RoadmapStep {
  mes: string;
  titulo: string;
  detalle: string;
}

export const RUTA_12_MESES: RoadmapStep[] = [
  { mes: "Mes 1–2", titulo: "Habla en casa y elige 3 opciones", detalle: "Usa el resumen Familia. Anoten dudas y miedos de cada uno, sin decidir todavía." },
  { mes: "Mes 3–4", titulo: "Prueba antes de elegir", detalle: "Asiste a una charla, taller o clase abierta. Pregunta a alguien que estudie o trabaje en lo que te interesa." },
  { mes: "Mes 5–6", titulo: "Revisa costos y apoyos", detalle: "Compara pensiones y pregunta por descuentos y becas. Verifica requisitos y fechas en las fuentes oficiales." },
  { mes: "Mes 7–8", titulo: "Conoce los exámenes de admisión", detalle: "Confirma en la web de cada institución las fechas y el temario. Haz un plan de repaso realista." },
  { mes: "Mes 9–10", titulo: "Prepárate y ten plan B", detalle: "Practica con exámenes pasados. Deja listo un plan B que te sirva de puente." },
  { mes: "Mes 11–12", titulo: "Decide y postula", detalle: "Con datos y conversaciones, decide con tu familia. Recuerda: cambiar de rumbo después no es fracaso." },
];
