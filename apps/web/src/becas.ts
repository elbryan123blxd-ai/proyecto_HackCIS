/** A qué tipo de estudio aplica cada beca, según las bases y notas oficiales citadas en data/curated/financiamiento.csv. */
export interface Alcance {
  tipos: ("U" | "T")[];
  /** Resumen de a qué estudios aplica. */
  aplica: string;
  /** Lo que hay que confirmar, porque no todas las carreras califican. */
  confirma: string;
  /** Condición corta para listarla bajo cada carrera. */
  corto: string;
  /** Solo vale en una universidad concreta (hay que confirmar que ofrezca la carrera). */
  especifica?: boolean;
}

export const ALCANCE: Record<string, Alcance> = {
  F01: {
    tipos: ["U", "T"],
    aplica: "Universidades, institutos y escuelas superiores, públicas o privadas.",
    confirma: "Solo cuentan los programas y sedes elegibles de cada convocatoria. En las instituciones privadas, priorizan carreras de alta demanda laboral.",
    corto: "si tu programa y sede son elegibles",
  },
  F02: {
    tipos: ["U"],
    aplica: "Solo universidades públicas, para quienes ya están estudiando (no es para el ingreso).",
    confirma: "Debes tener tu carrera y universidad en la lista de elegibles de la convocatoria.",
    corto: "si estudias en una universidad pública",
  },
  F03: {
    tipos: ["U", "T"],
    aplica: "Universidades e institutos, públicos o privados, para seguir una carrera ya iniciada. Es un préstamo, no una beca.",
    confirma: "Se devuelve después de egresar. Confirma la tasa y las bases de la convocatoria vigente.",
    corto: "para seguir una carrera ya iniciada (se devuelve)",
  },
  F04: {
    tipos: ["U"],
    aplica: "Solo si postulas a la Universidad Nacional Mayor de San Marcos, y solo exonera el pago de inscripción.",
    confirma: "Verifica que la carrera exista en San Marcos y que tengas el 1.er o 2.º puesto de tu promoción.",
    corto: "solo en San Marcos, si ofrece tu carrera",
    especifica: true,
  },
  F05: {
    tipos: ["U"],
    aplica: "Solo carreras universitarias que ofrece la Universidad de Piura.",
    confirma: "Confirma en las bases de la UDEP que tu carrera esté entre sus programas becables.",
    corto: "solo en la UDEP, si ofrece tu carrera",
    especifica: true,
  },
  F06: {
    tipos: ["U", "T"],
    aplica: "Universidades e institutos privados que financian vacantes, para carreras profesionales y técnicas.",
    confirma: "Cada convocatoria define regiones y carreras. Revisa si la tuya está en la lista del momento.",
    corto: "en instituciones privadas con vacantes financiadas",
  },
};
