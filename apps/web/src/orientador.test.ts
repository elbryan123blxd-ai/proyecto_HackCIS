import { describe, expect, it } from "vitest";
import fixture from "../../../backend/pruebas/ejemplo_respuesta_recomendar.json";
import { validResponse } from "./orientador";

describe("orientador response validation", () => {
  it("accepts real recommendations including unknown budget", () => {
    expect(validResponse("recomendar", fixture)).toBe(true);
    const result = structuredClone(fixture);
    Object.assign(result.perfil.restricciones, { presupuesto_mensual: null });
    expect(validResponse("recomendar", result)).toBe(true);
  });
  it("rejects malformed collections, unknown careers and duplicate recommendations", () => {
    for (const recomendaciones of [null, {}, [], [fixture.recomendaciones[0]], Array(3).fill(fixture.recomendaciones[0])]) {
      expect(validResponse("recomendar", { ...fixture, recomendaciones })).toBe(false);
    }
    const result = structuredClone(fixture);
    result.recomendaciones[0].carrera_id = "unknown";
    expect(validResponse("recomendar", result)).toBe(false);
  });
  it("rejects objects where rendered text or numbers are expected", () => {
    const result = structuredClone(fixture);
    Object.assign(result.recomendaciones[0].presupuesto, { mensaje: {} });
    expect(validResponse("recomendar", result)).toBe(false);
    expect(validResponse("chat", { tipo: "conversacion", mensaje: {}, estado: { listo_para_recomendar: false } })).toBe(false);
  });
});
