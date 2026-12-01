"""Convierte los 10 perfiles ficticios del reto (CSV) al formato de perfil del backend.
Uso: python3 pruebas/generar_perfiles_ficticios.py ruta/a/manantial-perfiles.csv
Es una conversión mecánica (etiqueta -> RIASEC con el mapa), útil para probar el matching sin conversar.
"""
import csv, json, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "lambda"))
import schemas

ruta = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, "manantial-perfiles.csv")
mapa = {r["etiqueta"]: r for r in csv.DictReader(open(os.path.join(AQUI, "..", "lambda", "mapa_etiquetas_riasec.csv"), encoding="utf-8"))}
PREF = {"P01": ("corta", {}), "P02": ("universidad", {}), "P03": (None, {}), "P04": (None, {"cerca_de_casa": True}),
        "P05": (None, {"trabajar_y_estudiar": True}), "P06": ("tecnica", {}), "P07": ("publica", {}),
        "P08": ("universidad", {}), "P09": ("publica", {}), "P10": (None, {})}
out = {}
for r in csv.DictReader(open(ruta, encoding="utf-8-sig")):
    p = schemas.perfil_vacio()
    etiquetas = [t.strip() for t in (r["intereses"] + ";" + r["fortalezas"]).split(";") if t.strip()]
    suma = {l: 0 for l in schemas.LETRAS}; ev = {l: [] for l in schemas.LETRAS}; temas = []
    for t in etiquetas:
        m = mapa.get(t)
        if not m:
            continue
        for l in schemas.LETRAS:
            w = int(m[l] or 0)
            if w:
                suma[l] += w; ev[l].append(t)
        if m["tema"] and m["tema"] not in temas:
            temas.append(m["tema"])
    mx = max(suma.values()) or 1
    for l in schemas.LETRAS:
        p["riasec"][l] = {"puntaje": round(suma[l] / mx * 4), "evidencia": ev[l][:3]}
    p["temas"] = temas
    p["edad"] = int(r["edad"]); p["grado"] = r["grado"][0]; p["ciudad"] = r["ciudad"]
    p["fortalezas"] = [x.strip() for x in r["fortalezas"].split(";")][:6]
    for a in schemas.AREAS:
        v = r.get("nota_" + a)
        p["notas"][a] = v if v in schemas.NOTAS_VALIDAS else None
    tp, extra = PREF[r["id"]]
    p["restricciones"].update({"presupuesto_mensual": int(r["presupuesto_mensual_soles"]), "tipo_preferido": tp, **extra})
    p["preocupaciones"] = [r["preocupacion"]]
    out[r["id"]] = p
json.dump(out, open(os.path.join(AQUI, "perfiles_ficticios.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("Generados:", list(out))
