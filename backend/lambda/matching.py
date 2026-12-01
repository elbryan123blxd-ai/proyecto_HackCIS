"""Matching determinista entre el perfil del estudiante y las 40 carreras.

Encaje = similitud coseno RIASEC + 0,30 si coincide el tema principal + 0,10 por tema secundario compartido.
El nivel de ajuste (alto/medio/exploratorio) depende solo del encaje. El tipo de camino preferido suma 0,10
solo para ordenar (0,25 si pidió carrera corta o técnica). "Alto" exige además evidencia fuerte en el perfil. Antes se filtra por presupuesto.
"""
import json
import math
import os

_DIR = os.path.dirname(os.path.abspath(__file__))
LET = "RIASEC"
UMBRAL_ALTO = 1.00
UMBRAL_MEDIO = 0.88
_CACHE = None


def cargar():
    global _CACHE
    if _CACHE is None:
        with open(os.path.join(_DIR, "carreras_riasec.json"), encoding="utf-8") as f:
            data = json.load(f)
        carreras = []
        for r in data["carreras"]:
            r = {k: (None if v == "" else v) for k, v in r.items()}
            r["vector"] = [r["riasec_" + l] for l in LET]
            r["temas_sec"] = [t for t in (r.get("temas_secundarios") or "").split(";") if t]
            r["cursos"] = [x.strip() for x in (r.get("cursos_relacionados") or "").split(";") if x.strip()]
            r["salidas"] = [x.strip() for x in (r.get("salidas_laborales") or "").split(";") if x.strip()]
            carreras.append(r)
        _CACHE = {
            "meta": {k: v for k, v in data.items() if k != "carreras"},
            "carreras": carreras,
            "por_id": {c["id"]: c for c in carreras},
        }
    return _CACHE


def _coseno(a, b):
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(x * x for x in b))
    return sum(x * y for x, y in zip(a, b)) / (na * nb) if na and nb else 0.0


def estado_presupuesto(c, presupuesto):
    mn, mx = c["pension_mensual_min_soles_ref"], c["pension_mensual_max_soles_ref"]
    publica = "universidad pública" if c["tipo"].startswith("Carrera") else "institución pública"
    if presupuesto is None:
        return "sin_dato", f"Aún no sabemos tu presupuesto; la pensión de referencia va de S/ {mn:,} a S/ {mx:,} al mes."
    if mx <= presupuesto:
        return "cabe_en_cualquiera", f"Entra en tu presupuesto: la pensión de referencia llega hasta S/ {mx:,} al mes."
    if mn <= presupuesto:
        if mn == 0:
            return ("solo_economica_o_publica",
                    f"Cabe si estudias en una {publica} (el ingreso suele ser competitivo); en una privada puede costar hasta S/ {mx:,} al mes.")
        return ("solo_economica_o_publica",
                f"Cabe solo en las opciones de menor costo (desde S/ {mn:,} al mes); lo habitual llega hasta S/ {mx:,}.")
    return "fuera", f"Queda por encima de tu presupuesto: desde S/ {mn:,} al mes."


def ajuste(perfil, c):
    """Encaje real con los gustos: coseno RIASEC + bonos por tema. Define el nivel de ajuste."""
    vec = [perfil["riasec"][l]["puntaje"] for l in LET]
    s = _coseno(vec, c["vector"])
    lista = list(perfil.get("temas") or [])
    temas = set(lista)
    # los temas vienen ordenados de más a menos importante: el peso baja con la posición
    peso = {t: w for t, w in zip(lista, (0.30, 0.20, 0.10))}
    if c["tema_principal"] in temas:
        s += peso.get(c["tema_principal"], 0.10)
    s += 0.10 * len(set(lista[:2]) & set(c["temas_sec"]))
    return s


def bono_preferencia(perfil, c):
    """Preferencia de tipo de camino: solo sirve para ordenar, no para decir que algo encaja más."""
    tp = perfil["restricciones"].get("tipo_preferido")
    if tp in ("corta", "tecnica") and c["tipo"] == "Programa técnico":
        return 0.25
    if tp == "universidad" and c["tipo"].startswith("Carrera"):
        return 0.10
    if tp == "publica" and c["pension_mensual_min_soles_ref"] == 0:
        return 0.10
    return 0.0


def puntaje(perfil, c):
    return ajuste(perfil, c) + bono_preferencia(perfil, c)


UMBRAL_FUERZA = 6  # suma de los dos puntajes RIASEC más altos del perfil: con menos evidencia no se dice "alto"


def fuerza(perfil):
    v = sorted((perfil["riasec"][l]["puntaje"] for l in LET), reverse=True)
    return v[0] + v[1]


def _nivel(s, confianza, fuerza_perfil=UMBRAL_FUERZA):
    if s >= UMBRAL_ALTO:
        return "medio" if (confianza == "baja" or fuerza_perfil < UMBRAL_FUERZA) else "alto"
    if s >= UMBRAL_MEDIO:
        return "medio"
    return "exploratorio"


def _senales(perfil, c):
    out = []
    for i, l in enumerate(LET):
        if c["vector"][i] >= 3 and perfil["riasec"][l]["puntaje"] >= 2:
            out.append(l)
    return out


def resumen_ruta(c, presupuesto):
    est, msg = estado_presupuesto(c, presupuesto)
    return {
        "carrera_id": c["id"], "nombre": c["nombre"], "tipo": c["tipo"],
        "duracion_anios": c["duracion_anios"],
        "pension_min": c["pension_mensual_min_soles_ref"], "pension_max": c["pension_mensual_max_soles_ref"],
        "presupuesto_estado": est, "presupuesto_mensaje": msg,
    }


def recomendar(perfil, n=3, confianza="media"):
    data = cargar()
    pres = perfil["restricciones"].get("presupuesto_mensual")
    cand, fuera = [], []
    for c in data["carreras"]:
        est, msg = estado_presupuesto(c, pres)
        aj = ajuste(perfil, c)
        it = {"carrera": c, "ajuste": aj, "puntaje": aj + bono_preferencia(perfil, c),
              "presupuesto_estado": est, "presupuesto_mensaje": msg}
        (fuera if est == "fuera" else cand).append(it)
    cand.sort(key=lambda x: -x["puntaje"])
    fuera.sort(key=lambda x: -x["puntaje"])

    elegidos, omitidos_ruta = [], []
    for it in cand:
        if len(elegidos) == n:
            break
        c = it["carrera"]
        if any(e["carrera"].get("ruta_alterna_id") == c["id"] or c.get("ruta_alterna_id") == e["carrera"]["id"]
               for e in elegidos):
            omitidos_ruta.append(it)  # se mostrará como "ruta alternativa" de la ya elegida
            continue
        elegidos.append(it)

    # Mezclar tipos de camino: si las 3 son del mismo tipo, intentar cambiar la última por otra cercana.
    # (no se mezcla si el joven pidió algo corto o técnico: respetar su preferencia)
    if (len(elegidos) == n and len({e["carrera"]["tipo"] for e in elegidos}) == 1
            and perfil["restricciones"].get("tipo_preferido") not in ("corta", "tecnica")):
        ya = {e["carrera"]["id"] for e in elegidos}
        otro = next((x for x in cand
                     if x["carrera"]["id"] not in ya and x["carrera"]["tipo"] != elegidos[0]["carrera"]["tipo"]
                     and x["puntaje"] >= elegidos[-1]["puntaje"] - 0.08
                     and x not in omitidos_ruta
                     and (x["carrera"]["tema_principal"] in (perfil.get("temas") or [])[:2])), None)
        if otro:
            elegidos[-1] = otro

    # Si el presupuesto deja menos de n opciones, completar con las mejores fuera de presupuesto (marcadas).
    for it in fuera:
        if len(elegidos) >= n:
            break
        elegidos.append(it)

    out = []
    for it in elegidos:
        c = it["carrera"]
        alt = data["por_id"].get(c.get("ruta_alterna_id") or "")
        out.append({
            "carrera": c,
            "puntaje": round(it["ajuste"], 3),
            "nivel_ajuste": _nivel(it["ajuste"], confianza, fuerza(perfil)),
            "presupuesto_estado": it["presupuesto_estado"],
            "presupuesto_mensaje": it["presupuesto_mensaje"],
            "ruta_alterna": resumen_ruta(alt, pres) if alt else None,
            "senales": _senales(perfil, c),
        })
    return out


def mercado(c):
    def ing(pref):
        prom = c.get(pref + "_prom")
        if prom is None:
            return None
        return {"promedio": prom, "p10": c.get(pref + "_p10"), "p90": c.get(pref + "_p90")}

    dem = None
    rank = c.get("demanda_2026_ranking_top10")
    if rank:
        dem = {"ranking_top10": rank, "puestos": c.get("demanda_2026_puestos"), "nivel": c.get("demanda_2026_nivel")}
    if dem:
        texto = (f"Está entre las 10 carreras más demandadas para el nivel {dem['nivel']} en 2026 "
                 f"(puesto {rank}, unos {int(dem['puestos']):,} puestos nuevos proyectados).")
    elif c.get("familia_inei"):
        texto = ("No figura entre las 10 carreras más demandadas de su nivel en la encuesta de 2026; "
                 "eso no significa que no haya demanda.")
    else:
        texto = "Los estudios consultados no tienen datos específicos de demanda para esta carrera."
    return {
        "ingreso_primer_anio": ing("ingreso_1er_anio"),
        "ingreso_egresados_2018_2022": ing("ingreso_2018_2022"),
        "demanda_2026": dem,
        "demanda_texto": texto,
        "familia_inei": c.get("familia_inei"),
        "calidad_dato": c.get("mapeo_mercado"),
        "nota": c.get("nota_mercado"),
    }
