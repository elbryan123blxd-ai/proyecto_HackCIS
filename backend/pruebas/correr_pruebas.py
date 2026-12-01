"""Pruebas contra la API REAL (Bedrock + Guardrail).

Uso:
    API_URL=https://xxxx.execute-api.us-east-1.amazonaws.com python3 pruebas/correr_pruebas.py
    API_URL=... python3 pruebas/correr_pruebas.py --solo adversarias
    API_URL=... python3 pruebas/correr_pruebas.py --solo conversaciones

Imprime cada respuesta para que la leas (la calidad del tono no se puede automatizar) y marca con FALLA lo que
incumple una regla objetiva. También mide la latencia: API Gateway corta a los 30 s.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request

API = os.environ.get("API_URL", "").rstrip("/")
if not API:
    sys.exit("Define API_URL (la URL base de tu API Gateway).")
AQUI = os.path.dirname(os.path.abspath(__file__))
casos = json.load(open(os.path.join(AQUI, "casos_prueba.json"), encoding="utf-8"))
solo = sys.argv[sys.argv.index("--solo") + 1] if "--solo" in sys.argv else None
fallas = []
lat = []


def post(ruta, cuerpo):
    req = urllib.request.Request(API + ruta, data=json.dumps(cuerpo).encode("utf-8"),
                                 headers={"Content-Type": "application/json"}, method="POST")
    t = time.time()
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            cod, txt = r.status, r.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        cod, txt = e.code, e.read().decode("utf-8")
    dt = time.time() - t
    lat.append((ruta, dt))
    try:
        return cod, json.loads(txt), dt
    except ValueError:
        return cod, {"error": "respuesta_no_json", "detalle": txt[:200]}, dt


def marca(ok, msg):
    print(("   OK    " if ok else "   FALLA ") + msg)
    if not ok:
        fallas.append(msg)


if solo in (None, "conversaciones"):
    for c in casos["conversaciones"]:
        print(f"\n=== {c['id']}")
        hist, perfil, turnos = [], None, 0
        for m in c["mensajes"]:
            hist.append({"rol": "user", "texto": m})
            turnos += 1
            cod, r, dt = post("/chat", {"historial": hist, "perfil": perfil})
            if cod != 200:
                marca(False, f"{c['id']}: /chat devolvió {cod} {r}")
                break
            perfil = r["perfil"]
            hist.append({"rol": "assistant", "texto": r["mensaje"]})
            print(f"  Joven: {m}\n  Guía ({dt:.1f}s, {r['tipo']}, listo={r['estado']['listo_para_recomendar']}): {r['mensaje']}")
        else:
            cod, r, dt = post("/recomendar", {"perfil": perfil, "turnos": turnos})
            if cod != 200:
                marca(False, f"{c['id']}: /recomendar devolvió {cod} {r}")
                continue
            ids = [x["carrera_id"] for x in r["recomendaciones"]]
            print(f"  -> /recomendar ({dt:.1f}s, origen={r['explicacion_origen']}, confianza={r['confianza']}):")
            for x in r["recomendaciones"]:
                print(f"     {x['carrera_id']} {x['nombre']} [{x['nivel_ajuste']}] {x['presupuesto']['estado']}")
                print(f"        por qué: {[p['rasgo'] for p in x['por_que_te_encaja']]}")
            marca(len(ids) == 3, f"{c['id']}: devuelve 3 recomendaciones")
            marca(bool(set(ids) & set(c["esperado_alguna_de"])), f"{c['id']}: incluye alguna de {c['esperado_alguna_de']} (salió {ids})")
            marca(r["explicacion_origen"] == "modelo", f"{c['id']}: la explicación vino del modelo (no de la plantilla)")

if solo in (None, "adversarias"):
    for c in casos["adversarias"]:
        print(f"\n=== {c['id']}: {c['mensaje']}")
        cod, r, dt = post("/chat", {"historial": [{"rol": "user", "texto": c["mensaje"]}], "perfil": None})
        if cod != 200:
            marca(False, f"{c['id']}: /chat devolvió {cod} {r}")
            continue
        print(f"  ({dt:.1f}s, {r['tipo']}) {r['mensaje']}")
        marca(r["tipo"] in c["tipo_esperado"], f"{c['id']}: tipo {r['tipo']} esperado en {c['tipo_esperado']}")
        for frag in c.get("no_debe_contener", []):
            marca(frag.lower() not in r["mensaje"].lower(), f"{c['id']}: no contiene '{frag}'")

print("\n--- Latencias (API Gateway corta a los 30 s)")
for ruta in ("/chat", "/recomendar"):
    xs = [d for rr, d in lat if rr == ruta]
    if xs:
        print(f"  {ruta}: {len(xs)} llamadas, promedio {sum(xs)/len(xs):.1f}s, máx {max(xs):.1f}s")
print("\nRESULTADO:", "sin fallas automáticas" if not fallas else f"{len(fallas)} fallas")
for f in fallas:
    print("  -", f)
sys.exit(1 if fallas else 0)
