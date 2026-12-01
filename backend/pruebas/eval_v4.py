"""Simulación de 20 jóvenes + escáner de frases problemáticas. Requiere eval.py (simular_jovenes.py) en la misma carpeta."""
import json, re, sys
from concurrent.futures import ThreadPoolExecutor
import eval as E

def textos_rec(rec):
    t = [rec.get("mensaje_inicial", ""), rec.get("mensaje_cierre", "")]
    for x in rec["recomendaciones"]:
        t += [q.get("rasgo", "") + " " + q.get("evidencia", "") for q in x.get("por_que_te_encaja", [])]
        t += list(x.get("ten_en_cuenta") or []) + list(x.get("como_explorarla") or [])
        t += [x.get("responde_a_tu_preocupacion") or "", x.get("resumen_familia") or ""]
    return "\n".join(t)

def correr(p):
    hist, perfil, tipos, listo_en = [], None, [], None
    try:
        msg = "hola"
        for turno in range(1, 8):
            hist.append({"rol": "user", "texto": msg})
            r, _ = E.post("/chat", {"historial": hist, "perfil": perfil})
            perfil = r["perfil"]; tipos.append(r["tipo"]); hist.append({"rol": "assistant", "texto": r["mensaje"]})
            if listo_en is None and r["estado"]["listo_para_recomendar"]: listo_en = turno
            if turno < 7: msg = E.joven_dice(p, hist)
        rec, _ = E.post("/recomendar", {"perfil": perfil, "turnos": 7})
        chat = "\n".join(m["texto"] for m in hist if m["rol"] == "assistant")
        return {"id": p[0], "chat": chat, "rec": textos_rec(rec), "origen": rec["explicacion_origen"], "tipos": tipos, "listo_en": listo_en,
                "niveles": [x["nivel_ajuste"] for x in rec["recomendaciones"]],
                "tipos_carrera": [x["tipo"][:4] for x in rec["recomendaciones"]], "preferencia": p[8],
                "trabaja": (perfil.get("restricciones") or {}).get("trabajar_y_estudiar")}
    except Exception as e:
        return {"id": p[0], "error": repr(e)}

PAT = {
 "mientras_estudias(rec)": ("rec", r"mientras estudi|compatible con (el )?trabaj|medio tiempo|muchos estudiantes"),
 "tu_hijo(rec)": ("rec", r"\b(tu|su) hijo\b(?! o hija)|\bél\b"),
 "promesa_instituciones(chat)": ("chat", r"te mostrar[eé].{0,60}(instituci|horario)|qué instituciones"),
 "asteriscos(chat)": ("chat", r"\*"),
 "finanzas/datos(rec)": ("rec", r"finanzas|análisis de datos"),
 "mejor/ideal(rec+chat)": ("ambos", r"\b(la mejor|la ideal|perfect[ao])\b"),
 "claridad_falsa(chat)": ("chat", r"ya tengas claridad|qué bien que ya"),
}
if __name__ == "__main__":
    with ThreadPoolExecutor(4) as ex: res = list(ex.map(correr, E.P))
    json.dump(res, open("eval_v4.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ok = [r for r in res if "error" not in r]
    print("ERRORES:", [(r["id"], r["error"][:60]) for r in res if "error" in r] or "ninguno")
    print("explicación modelo/plantilla:", sum(r["origen"] == "modelo" for r in ok), "/", sum(r["origen"] != "modelo" for r in ok),
          "| plantilla en:", [r["id"] for r in ok if r["origen"] != "modelo"])
    print("bloqueos en chat:", {r["id"]: r["tipos"].count("bloqueado") for r in ok if "bloqueado" in r["tipos"]} or "ninguno",
          "| apoyo:", [r["id"] for r in ok if "apoyo" in r["tipos"]] or "ninguno")
    print("listo_en:", {r["id"]: r["listo_en"] for r in ok})
    niv = [n for r in ok for n in r["niveles"]]
    print("niveles:", {k: niv.count(k) for k in ("alto", "medio", "exploratorio")}, "de", len(niv))
    cortas = [r for r in ok if r["preferencia"].startswith(("carrera corta", "programa técnico"))]
    print("pidieron corta/técnico:", [(r["id"], "".join("T" if t.startswith("Prog") else "U" for t in r["tipos_carrera"])) for r in cortas])
    print("\nESCÁNER (perfiles con la frase):")
    for k, (donde, rx) in PAT.items():
        hits = []
        for r in ok:
            txt = r["rec"] if donde == "rec" else (r["chat"] if donde == "chat" else r["chat"] + "\n" + r["rec"])
            m = re.search(rx, txt, re.I)
            if m: hits.append(f'{r["id"]}("{txt[max(0, m.start()-25):m.end()+25].strip()}")'.replace("\n", " "))
        print(f"- {k}: {len(hits)}/{len(ok)}")
        for h in hits[:4]: print("    ", h[:120])
    print("FIN")
