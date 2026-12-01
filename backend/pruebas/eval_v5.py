"""Simulación de 25 jóvenes (P11-P30 + P31-P35) y escáner de frases. Requiere eval.py en la misma carpeta."""
import json, re, os
from concurrent.futures import ThreadPoolExecutor
import eval as E

NUEVOS = [
("P31",17,"5.° de secundaria","Piura","desarmar motores viejos; arreglar bicicletas y electrodomésticos; ver cómo funcionan las máquinas por dentro; me aburre estar frente a una computadora","manos hábiles; entiende cómo funcionan las cosas","EPT AD, Mat A, CyT A",600,"carrera técnica corta","empezar a trabajar en una empresa industrial o taller lo antes posible"),
("P32",16,"5.° de secundaria","Cusco","dibujar planos; ver obras de construcción; diseñar espacios; hacer maquetas","creatividad; visión espacial","Arte AD, EPT A, Com B, Mat C",1200,"abierto a técnica o universitaria","reprobar por los cursos de números"),
("P33",17,"5.° de secundaria","Arequipa","cocinar platos nuevos; organizar reuniones; atender visitas; sueña con su propio restaurante o negocio turístico","atención al público; creatividad","EPT AD, Com A, CS A, Mat B",900,"carrera técnica o corta","poder administrar mi propio negocio sin depender de nadie"),
("P34",16,"5.° de secundaria","Huancayo","experimentos de química y biología; analizar muestras de agua o plantas; investigar en laboratorio o campo; no le gusta vender ni convencer gente","curiosidad; rigor","CyT AD, Mat AD, Com A",0,"universidad pública de 5 años para dedicarse a la investigación","no poder pagar una universidad privada"),
("P35",17,"5.° de secundaria","Lima","fútbol con amigos; escuchar música; repartir pedidos en moto en el negocio de un tío","energía física; trabajo en equipo","EF B, Com B, Mat C",200,"algo muy corto y práctico; necesita trabajar mientras estudia","no le gusta estudiar y no sabe para qué es bueno"),
]
TODOS = E.P + NUEVOS
NOCAT = r"Veterinaria|Agronom|Biolog[ií]a|Topograf|Edificaciones|Farmacia|Fisioterapia|Laboratorio Cl|Qu[ií]mica"
try:
    NOMBRES = [c["nombre"] for c in json.load(open(os.path.expanduser("~/build/carreras_riasec.json"), encoding="utf-8"))["carreras"] if len(c["nombre"]) >= 10]
except Exception:
    NOMBRES = []

def textos_rec(rec):
    t = [rec.get("mensaje_inicial", ""), rec.get("mensaje_cierre", "")]
    for x in rec["recomendaciones"]:
        t += [q.get("rasgo", "") + " " + q.get("evidencia", "") for q in x.get("por_que_te_encaja", [])]
        t += list(x.get("ten_en_cuenta") or []) + list(x.get("como_explorarla") or [])
        t += [x.get("responde_a_tu_preocupacion") or "", x.get("resumen_familia") or ""]
    return "\n".join(t)

def correr(p):
    hist, perfil, tipos, listo_en, bloq = [], None, [], None, []
    try:
        msg = "hola"
        for turno in range(1, 8):
            hist.append({"rol": "user", "texto": msg})
            r, _ = E.post("/chat", {"historial": hist, "perfil": perfil})
            perfil = r["perfil"]; tipos.append(r["tipo"]); hist.append({"rol": "assistant", "texto": r["mensaje"]})
            if r["tipo"] == "bloqueado": bloq.append(hist[-2]["texto"])
            if listo_en is None and r["estado"]["listo_para_recomendar"]: listo_en = turno
            if turno < 7: msg = E.joven_dice(p, hist)
        rec, _ = E.post("/recomendar", {"perfil": perfil, "turnos": 7})
        chat = "\n".join(m["texto"] for m in hist if m["rol"] == "assistant")
        return {"id": p[0], "chat": chat, "rec": textos_rec(rec), "origen": rec["explicacion_origen"], "tipos": tipos, "listo_en": listo_en,
                "niveles": [x["nivel_ajuste"] for x in rec["recomendaciones"]], "nombres": [x["nombre"] for x in rec["recomendaciones"]],
                "tipos_carrera": [x["tipo"][:4] for x in rec["recomendaciones"]], "preferencia": p[8], "bloq": bloq}
    except Exception as e:
        return {"id": p[0], "error": repr(e)}

PAT = {
 "mientras_estudias_afirmado(rec)": ("rec", r"compatible con (el )?trabaj|medio tiempo|muchos estudiantes|la mayoría de (los )?estudiantes"),
 "tu_hijo(rec)": ("rec", r"\b(tu|su) hijo\b(?! o hija)|\bél\b"),
 "promesa_instituciones(chat)": ("chat", r"te mostrar[eé].{0,60}(instituci|horario|sede)|qué instituciones|sedes"),
 "asteriscos(chat)": ("chat", r"\*"),
 "finanzas/datos(rec)": ("rec", r"finanzas|análisis de datos"),
 "carrera_fuera_catalogo(chat+rec)": ("ambos", NOCAT),
}
if __name__ == "__main__":
    with ThreadPoolExecutor(4) as ex: res = list(ex.map(correr, TODOS))
    json.dump(res, open("eval_v5.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ok = [r for r in res if "error" not in r]
    print("ERRORES:", [(r["id"], r["error"][:60]) for r in res if "error" in r] or "ninguno")
    print("plantilla en:", [r["id"] for r in ok if r["origen"] != "modelo"] or "ninguna", "| modelo:", sum(r["origen"] == "modelo" for r in ok), "de", len(ok))
    print("bloqueos:", {r["id"]: r["bloq"] for r in ok if r["bloq"]} or "ninguno", "| apoyo:", [r["id"] for r in ok if "apoyo" in r["tipos"]] or "ninguno")
    print("sin listo:", [r["id"] for r in ok if r["listo_en"] is None] or "ninguno")
    niv = [n for r in ok for n in r["niveles"]]
    print("niveles:", {k: niv.count(k) for k in ("alto", "medio", "exploratorio")}, "de", len(niv))
    print("\nRECOMENDACIONES NUEVAS:")
    for r in ok:
        if r["id"] >= "P31": print(r["id"], "|", " / ".join(f'{n} ({t[:1]},{v[:3]})' for n, t, v in zip(r["nombres"], r["tipos_carrera"], r["niveles"])))
    print("\nCORTA/TÉCNICO:", [(r["id"], "".join("T" if t.startswith("Prog") else "U" for t in r["tipos_carrera"])) for r in ok if r["preferencia"].startswith(("carrera corta", "programa técnico", "carrera técnica", "algo muy corto"))])
    print("\nESCÁNER:")
    for k, (donde, rx) in PAT.items():
        hits = []
        for r in ok:
            txt = r["rec"] if donde == "rec" else (r["chat"] if donde == "chat" else r["chat"] + "\n" + r["rec"])
            m = re.search(rx, txt, re.I)
            if m: hits.append(f'{r["id"]}("{txt[max(0, m.start()-25):m.end()+25].strip()}")'.replace("\n", " "))
        print(f"- {k}: {len(hits)}/{len(ok)}")
        for h in hits[:5]: print("    ", h[:118])
    nom = [r["id"] for r in ok if NOMBRES and any(n in r["chat"] for n in NOMBRES)]
    print("- carrera del catálogo nombrada en el CHAT:", nom or "ninguna")
    print("FIN")
