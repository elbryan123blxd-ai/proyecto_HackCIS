"""Esquemas y utilidades del perfil del estudiante."""

LETRAS = "RIASEC"

TEMAS = [
    "tecnologia", "ingenieria_construccion", "industria_energia", "salud",
    "negocios_gestion", "finanzas_numeros", "comunicacion_medios", "arte_diseno",
    "educacion_comunidad", "derecho_sociedad", "ambiente_naturaleza", "servicios_hospitalidad",
]

AREAS = ["Matemática", "Comunicación", "Ciencia y Tecnología", "Ciencias Sociales",
         "Inglés", "Arte y Cultura", "Educación para el Trabajo"]

NOTAS_VALIDAS = ["AD", "A", "B", "C"]
TIPOS_PREF = ["corta", "tecnica", "universidad", "publica", "sin_preferencia"]

NOMBRE_LETRA = {
    "R": "trabajar con cosas, máquinas o herramientas",
    "I": "investigar y resolver problemas",
    "A": "crear, diseñar y expresarte",
    "S": "ayudar y acompañar a otras personas",
    "E": "liderar, convencer y emprender",
    "C": "organizar y trabajar con orden y números",
}

_RIASEC_ITEM = {
    "type": "object",
    "properties": {
        "puntaje": {"type": "integer", "minimum": 0, "maximum": 5},
        "evidencia": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["puntaje", "evidencia"],
}

PERFIL_SCHEMA = {
    "type": "object",
    "properties": {
        "edad": {"type": ["integer", "null"]},
        "grado": {"type": ["string", "null"]},
        "ciudad": {"type": ["string", "null"]},
        "riasec": {"type": "object", "properties": {l: _RIASEC_ITEM for l in LETRAS}, "required": list(LETRAS)},
        "temas": {"type": "array", "items": {"type": "string", "enum": TEMAS}},
        "fortalezas": {"type": "array", "items": {"type": "string"}},
        "notas": {"type": "object",
                  "properties": {a: {"type": ["string", "null"], "enum": NOTAS_VALIDAS + [None]} for a in AREAS}},
        "restricciones": {
            "type": "object",
            "properties": {
                "presupuesto_mensual": {"type": ["integer", "null"]},
                "tipo_preferido": {"type": ["string", "null"], "enum": TIPOS_PREF + [None]},
                "trabajar_y_estudiar": {"type": ["boolean", "null"]},
                "cerca_de_casa": {"type": ["boolean", "null"]},
            },
        },
        "preocupaciones": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["riasec", "temas", "restricciones", "preocupaciones"],
}

EXPLICACION_SCHEMA = {
    "type": "object",
    "properties": {
        "mensaje_inicial": {"type": "string"},
        "recomendaciones": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "carrera_id": {"type": "string"},
                    "por_que_te_encaja": {"type": "array", "items": {
                        "type": "object",
                        "properties": {"rasgo": {"type": "string"}, "evidencia": {"type": "string"}},
                        "required": ["rasgo", "evidencia"]}},
                    "ten_en_cuenta": {"type": "array", "items": {"type": "string"}},
                    "responde_a_tu_preocupacion": {"type": ["string", "null"]},
                    "como_explorarla": {"type": "array", "items": {"type": "string"}},
                    "resumen_familia": {"type": "string"},
                },
                "required": ["carrera_id", "por_que_te_encaja", "ten_en_cuenta",
                             "como_explorarla", "resumen_familia"],
            },
        },
        "mensaje_cierre": {"type": "string"},
    },
    "required": ["mensaje_inicial", "recomendaciones", "mensaje_cierre"],
}


def perfil_vacio():
    return {
        "edad": None, "grado": None, "ciudad": None,
        "riasec": {l: {"puntaje": 0, "evidencia": []} for l in LETRAS},
        "temas": [], "fortalezas": [],
        "notas": {a: None for a in AREAS},
        "restricciones": {"presupuesto_mensual": None, "tipo_preferido": None,
                          "trabajar_y_estudiar": None, "cerca_de_casa": None},
        "preocupaciones": [],
    }


def _entero(v, lo=None, hi=None):
    if isinstance(v, bool):
        return None
    try:
        v = int(v)
    except (TypeError, ValueError):
        return None
    if lo is not None and v < lo:
        return lo
    if hi is not None and v > hi:
        return hi
    return v


def _lista_texto(v, maxn=6, maxlen=160):
    if not isinstance(v, list):
        return []
    out = []
    for x in v:
        if isinstance(x, str) and x.strip() and x.strip()[:maxlen] not in out:
            out.append(x.strip()[:maxlen])
    return out[:maxn]


def normalizar_perfil(p):
    """Devuelve siempre un perfil con la estructura completa y valores válidos."""
    base = perfil_vacio()
    if not isinstance(p, dict):
        return base
    base["edad"] = _entero(p.get("edad"), 10, 25)
    g = p.get("grado")
    base["grado"] = str(g) if str(g) in ("4", "5") else None
    c = p.get("ciudad")
    base["ciudad"] = c.strip()[:60] if isinstance(c, str) and c.strip() else None
    ri = p.get("riasec") if isinstance(p.get("riasec"), dict) else {}
    for l in LETRAS:
        item = ri.get(l) if isinstance(ri.get(l), dict) else {}
        pt = _entero(item.get("puntaje"), 0, 5)
        base["riasec"][l] = {"puntaje": pt if pt is not None else 0,
                             "evidencia": _lista_texto(item.get("evidencia"), 4)}
    base["temas"] = [t for t in _lista_texto(p.get("temas"), 12) if t in TEMAS]
    base["fortalezas"] = _lista_texto(p.get("fortalezas"), 8, 60)
    notas = p.get("notas") if isinstance(p.get("notas"), dict) else {}
    for a in AREAS:
        v = notas.get(a)
        base["notas"][a] = v if v in NOTAS_VALIDAS else None
    r = p.get("restricciones") if isinstance(p.get("restricciones"), dict) else {}
    base["restricciones"]["presupuesto_mensual"] = _entero(r.get("presupuesto_mensual"), 0, 20000)
    tp = r.get("tipo_preferido")
    base["restricciones"]["tipo_preferido"] = tp if tp in TIPOS_PREF else None
    for k in ("trabajar_y_estudiar", "cerca_de_casa"):
        base["restricciones"][k] = r.get(k) if isinstance(r.get(k), bool) else None
    base["preocupaciones"] = _lista_texto(p.get("preocupaciones"), 5)
    return base


def fusionar_perfil(actual, nuevo):
    """Combina el perfil anterior con el que devolvió el modelo, sin perder lo ya conocido."""
    a = normalizar_perfil(actual)
    if not isinstance(nuevo, dict):
        return a
    n = normalizar_perfil(nuevo)
    out = perfil_vacio()
    for k in ("edad", "grado", "ciudad"):
        out[k] = n[k] if n[k] is not None else a[k]
    for l in LETRAS:
        ev = []
        for e in a["riasec"][l]["evidencia"] + n["riasec"][l]["evidencia"]:
            if e not in ev:
                ev.append(e)
        raw = nuevo.get("riasec")
        item = raw.get(l) if isinstance(raw, dict) else None
        valid = isinstance(item, dict) and _entero(item.get("puntaje"), 0, 5) is not None
        out["riasec"][l] = {"puntaje": n["riasec"][l]["puntaje"] if valid else a["riasec"][l]["puntaje"], "evidencia": ev[:4]}
    out["temas"] = n["temas"] or a["temas"]
    out["fortalezas"] = n["fortalezas"] or a["fortalezas"]
    for ar in AREAS:
        out["notas"][ar] = n["notas"][ar] or a["notas"][ar]
    for k in out["restricciones"]:
        nv = n["restricciones"][k]
        out["restricciones"][k] = nv if nv is not None else a["restricciones"][k]
    pre = []
    for x in a["preocupaciones"] + n["preocupaciones"]:
        if x not in pre:
            pre.append(x)
    out["preocupaciones"] = pre[:5]
    return out


def estado_perfil(perfil, turnos_usuario):
    """Qué falta, si ya se puede recomendar y con qué confianza. Lo decide el código, no el modelo."""
    p = normalizar_perfil(perfil)
    pts = [p["riasec"][l]["puntaje"] for l in LETRAS]
    n2 = sum(1 for x in pts if x >= 2)
    n3 = sum(1 for x in pts if x >= 3)
    intereses_ok = n2 >= 2
    # Interés "preciso": algo que le gusta mucho, o varias señales distintas. Un "me gustan las matemáticas" suelto no basta.
    intereses_precisos = n3 >= 1 or n2 >= 3
    falta = []
    if not intereses_ok:
        falta.append("intereses")
    elif not intereses_precisos:
        falta.append("detalle_intereses")
    if p["restricciones"]["presupuesto_mensual"] is None:
        falta.append("presupuesto")
    if not p["preocupaciones"]:
        falta.append("preocupaciones")
    if p["restricciones"]["tipo_preferido"] is None:
        falta.append("tipo_preferido")
    if all(v is None for v in p["notas"].values()):
        falta.append("notas")
    base = (intereses_ok and intereses_precisos and p["restricciones"]["presupuesto_mensual"] is not None)
    # Con tipo de camino y preocupaciones ya conocidos basta desde el turno 5/6; si el estudiante no los precisó
    # (por ejemplo "me da igual", "nada en especial"), no se le insiste: desde el turno 7 ya se puede.
    listo = (base and turnos_usuario >= 5
             and p["restricciones"]["tipo_preferido"] is not None
             and (bool(p["preocupaciones"]) or turnos_usuario >= 6)) or (base and turnos_usuario >= 7) or turnos_usuario >= 12
    if n3 >= 2 and turnos_usuario >= 4:
        conf = "alta"
    elif n2 >= 2:
        conf = "media"
    else:
        conf = "baja"
    return {"listo_para_recomendar": bool(listo), "campos_faltantes": falta,
            "confianza": conf, "turnos": turnos_usuario}
