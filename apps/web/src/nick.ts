/** Filtro de apodos: Rumbo lo usan estudiantes de 15–17 años, así que el apodo debe poder mostrarse en el colegio y en casa. */

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

/** Minúsculas, sin tildes, sin símbolos, con los reemplazos típicos (p0rn0 → porno) y sin letras repetidas seguidas. */
const normalizar = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[01345@$!7]/g, (c) => LEET[c] ?? c)
    .replace(/[^a-zñ]/g, "")
    .replace(/(.)\1+/g, "$1");

// Se bloquean si aparecen dentro del apodo (ya normalizadas, sin letras repetidas).
const CONTIENE = [
  "porn", "sexo", "sexual", "sexy", "xxx", "puta", "puto", "mierda", "carajo", "verga", "pija", "chocha", "coño",
  "follar", "culear", "chupa", "mamada", "mamar", "masturb", "orgasm", "erotic", "desnud", "tetas", "nalgas", "pervert",
  "violar", "violador", "pedofil", "pedo", "cabron", "pendejo", "huevon", "weon", "imbecil", "idiota", "estupid", "maldit", "gilipollas",
  "muerte", "muerto", "muerta", "morir", "cadaver", "sangre", "sangri", "diablo", "satan", "demonio", "infierno", "zombi", "calavera", "asesin", "matar", "odiar", "cortar", "ahorcar", "suicid", "autolesion", "anorex", "bulim", "basura", "inutil", "perdedor", "loser", "estupid", "tarado", "retard", "psicopata", "sicario", "narco", "pistola", "terror", "kill", "death", "devil", "gore", "marica", "maricon", "negro", "terruco", "terrorist", "nazi", "hitler", "asesin", "matar", "suicid",
  "droga", "cocaina", "marihuana", "porro", "fumon", "fuck", "shit", "bitch", "pussy", "nigg", "cunt", "whore", "slut", "rape",
];
// Se bloquean solo si el apodo es exactamente eso (para no vetar nombres como Penélope o Armando).
const EXACTO = ["mata", "dolor", "gordo", "gorda", "flaco", "flaca", "feo", "fea", "hell", "tumba", "odio", "bomba", "dead", "mafia", "concha", "dick", "coger", "pene", "culo", "ano", "sexo", "teta", "tetas", "zorra", "perra", "bobo", "tonto", "mrd", "ptm", "ctm", "csm", "hdp", "gay", "trolo", "mongol", "retrasado", "caca", "pipi", "polla", "pito", "pico", "cola"];

export type ResultadoApodo = { ok: true; valor: string } | { ok: false; motivo: string };

export function validarApodo(texto: string): ResultadoApodo {
  const limpio = texto.replace(/\s+/g, " ").trim().slice(0, 14);
  if (!limpio) return { ok: true, valor: "" };
  if (!/^[\p{L}][\p{L} .'’-]*$/u.test(limpio)) return { ok: false, motivo: "Usa solo letras, sin números ni símbolos." };
  const n = normalizar(limpio);
  if (n.length < 2) return { ok: false, motivo: "Escribe al menos dos letras." };
  const sinEspacios = limpio.split(" ").map(normalizar);
  if (CONTIENE.some((w) => n.includes(normalizar(w))) || EXACTO.some((w) => n === normalizar(w) || sinEspacios.includes(normalizar(w)))) {
    return { ok: false, motivo: "Elige otro apodo: uno que puedas compartir en el colegio y en tu casa." };
  }
  return { ok: true, valor: limpio };
}

/** Para datos ya guardados: si el apodo no pasa el filtro, se descarta. */
export const apodoSeguro = (texto: string | undefined) => { const r = validarApodo(texto ?? ""); return r.ok ? r.valor : ""; };
