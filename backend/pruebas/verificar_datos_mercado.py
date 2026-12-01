"""Compara los datos de mercado de carreras_riasec.json con los dos PDFs (Pronabec/Minedu n.° 004 y MTPE 2025).
Uso: pdftotext -layout Ingreso_laboral.pdf ing.txt; pdftotext -layout Demanda_laboral.pdf dem.txt
     python3 verificar_datos_mercado.py ing.txt dem.txt carreras_riasec.json
"""
import re, sys, json

ing = open(sys.argv[1], encoding="utf-8").read().split("\n")
dem = open(sys.argv[2], encoding="utf-8").read().split("\n")
carr = json.load(open(sys.argv[3], encoding="utf-8"))
carr = carr["carreras"] if isinstance(carr, dict) else carr
NUM = r"\d{1,3}(?: \d{3})*"
FILA = re.compile(rf"^\s*(\D.*?)\s{{2,}}({NUM})\s{{2,}}({NUM})\s{{2,}}({NUM})\s*$")


def anexo(inicio, fin):
    out = {}
    for ln in ing[inicio:fin]:
        m = FILA.match(ln)
        if m:
            n = lambda s: int(s.replace(" ", ""))
            out[m.group(1).strip()] = (n(m.group(2)), n(m.group(3)), n(m.group(4)))
    return out


def rango(titulo_inicio, siguiente):
    i = max(k for k, l in enumerate(ing) if l.strip().startswith(titulo_inicio))
    j = next(k for k, l in enumerate(ing) if k > i and l.strip().startswith(siguiente))
    return i, j


def a(t, s):
    i, j = rango(t, s)
    return anexo(i, j)


A3 = a("Anexo 3.", "Anexo 4.")
A4 = a("Anexo 4.", "Anexo 5.")
A9 = a("Anexo 9.", "Anexo 10.")
i14 = max(k for k, l in enumerate(ing) if l.strip().startswith("Anexo 14."))
A14 = anexo(i14, len(ing))
print("filas leídas: A3=%d A4=%d A9=%d A14=%d" % (len(A3), len(A4), len(A9), len(A14)))


def grafico(num):
    i = next(k for k, l in enumerate(dem) if l.strip() == f"Gráfico N° {num}" )
    out = []
    for ln in dem[i + 3:i + 40]:
        m = re.match(rf"^\s*(\D.*?)\s{{2,}}({NUM})\s*$", ln)
        if m:
            out.append((re.sub(r"\s*1/$", "", m.group(1).strip()), int(m.group(2).replace(" ", ""))))
        if len(out) == 10:
            break
    return out


G27, G28 = grafico(27), grafico(28)
print("G27:", len(G27), "G28:", len(G28))
errores, avisos = [], []
for c in carr:
    fam = c["familia_inei"]
    uni = c["tipo"].startswith("Carrera")
    t3, t9 = (A3, A9) if uni else (A4, A14)
    r3, r9 = t3.get(fam), t9.get(fam)
    chk = []
    if c.get("ingreso_2018_2022_prom") not in ("", None):
        chk.append(("2018-22", r3, (c["ingreso_2018_2022_prom"], c["ingreso_2018_2022_p10"], c["ingreso_2018_2022_p90"])))
    if c.get("ingreso_1er_anio_prom") not in ("", None):
        chk.append(("1er año", r9, (c["ingreso_1er_anio_prom"], c["ingreso_1er_anio_p10"], c["ingreso_1er_anio_p90"])))
    for nom, pdf, js in chk:
        if pdf is None:
            avisos.append(f'{c["id"]} {c["nombre"]}: la familia "{fam}" no está en el anexo ({nom})')
        elif tuple(pdf) != tuple(js):
            errores.append(f'{c["id"]} {c["nombre"]} [{nom}] PDF={pdf} JSON={js}')
    graf = G27 if uni else G28
    pos = next((k + 1 for k, (n, _) in enumerate(graf) if n == fam), None)
    puestos = next((p for n, p in graf if n == fam), None)
    rk, pu = c.get("demanda_2026_ranking_top10"), c.get("demanda_2026_puestos")
    rk = None if rk in ("", None) else int(rk)
    pu = None if pu in ("", None) else int(pu)
    if (pos, puestos) != (rk, pu):
        errores.append(f'{c["id"]} {c["nombre"]} [demanda] PDF=({pos},{puestos}) JSON=({rk},{pu}) familia="{fam}"')
print("\nERRORES (%d):" % len(errores))
print("\n".join(errores) or "ninguno")
print("\nAVISOS (%d):" % len(avisos))
print("\n".join(avisos) or "ninguno")
