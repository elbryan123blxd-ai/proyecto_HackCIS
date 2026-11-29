import { describe, expect, it } from "vitest";
import { CARRERAS, PERFILES, profileFromDemo, recommend, explain, costTotals, monthsOfSalary, MERCADO } from "./index";

describe("motor Rumbo", () => {
  it("carga 40 carreras y 10 perfiles", () => {
    expect(CARRERAS).toHaveLength(40);
    expect(PERFILES).toHaveLength(10);
  });

  it("cada perfil recibe 3 recomendaciones distintas con explicación", () => {
    for (const p of PERFILES) {
      const P = profileFromDemo(p);
      const r = recommend(CARRERAS, P);
      expect(r.top, p.id).toHaveLength(3);
      expect(new Set(r.top.map((x) => x.c.id)).size).toBe(3);
      for (const x of r.top) {
        expect(x.s).toBeGreaterThanOrEqual(0);
        expect(x.s).toBeLessThanOrEqual(99);
        expect(explain(x.c, P).reasons.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("P03 (diseño/redes) recibe opciones creativas", () => {
    const r = recommend(CARRERAS, profileFromDemo(PERFILES.find((p) => p.id === "P03")!));
    const areas = r.top.map((x) => x.c.area);
    expect(areas).toContain("Arte y diseño");
  });

  it("P01 (tecnología, carrera corta) incluye un programa técnico de tecnología", () => {
    const r = recommend(CARRERAS, profileFromDemo(PERFILES.find((p) => p.id === "P01")!));
    expect(r.top.some((x) => x.c.tipo === "T" && x.c.area === "Tecnología")).toBe(true);
  });

  it("nunca inventa meses de sueldo si no hay ingreso", () => {
    const c = CARRERAS[0]!;
    expect(monthsOfSalary(c, { ...MERCADO[c.id]!, ingresoMediano: null })).toBeNull();
    expect(monthsOfSalary(c, { ...MERCADO[c.id]!, ingresoMediano: 2000 })).toBeGreaterThan(0);
  });

  it("calcula el total de pensiones", () => {
    const c = CARRERAS.find((x) => x.id === "C27")!;
    expect(costTotals(c).maxTotal).toBe(900 * 12 * 3);
  });
});
