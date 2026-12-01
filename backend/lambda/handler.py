"""Lambda del orientador vocacional (reto Manantial, HACK[CIS] UNI 2026).

Rutas (API Gateway HTTP API, integración Lambda proxy):
  POST /chat        -> un turno de conversación: actualiza el perfil y devuelve la siguiente pregunta
  POST /recomendar  -> recomendaciones con explicación (matching en código + redacción con Bedrock)
  GET  /salud       -> comprobación rápida

Variables de entorno:
  MODEL_ID            (obligatoria) ID del modelo o perfil de inferencia en Bedrock, copiado de la consola
  MODEL_ID_EXPLICAR   (opcional) otro modelo para las explicaciones; por defecto MODEL_ID
  GUARDRAIL_ID        ID del Guardrail (si no se define, no se aplica)
  GUARDRAIL_VERSION   versión del Guardrail (por defecto "DRAFT")
"""
import base64
import json
import os
import re
import time
import traceback
import unicodedata

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

import matching
import prompts
import schemas

REGION = os.environ.get("AWS_REGION") or os.environ.get("AWS_DEFAULT_REGION") or "us-east-1"
MODEL_ID = os.environ.get("MODEL_ID", "")
MODEL_ID_EXPLICAR = os.environ.get("MODEL_ID_EXPLICAR") or MODEL_ID
GR_ID = os.environ.get("GUARDRAIL_ID", "")
GR_VER = os.environ.get("GUARDRAIL_VERSION", "DRAFT")

MAX_CHARS = 600      # por mensaje
MAX_MSGS = 24        # mensajes del historial que se procesan

_CLI = None


def cliente():
    global _CLI
    if _CLI is None:
        # API Gateway HTTP corta a los 30 s: si una llamada tarda más de 25 s, mejor fallar y usar la plantilla.
        _CLI = boto3.client("bedrock-runtime", region_name=REGION,
                            config=Config(read_timeout=25, connect_timeout=5, retries={"max_attempts": 1}))
    return _CLI


CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
}


def responder_http(codigo, cuerpo):
    return {
        "statusCode": codigo,
        "headers": {"Content-Type": "application/json; charset=utf-8", **CORS},
        "body": "" if cuerpo is None else json.dumps(cuerpo, ensure_ascii=False),
    }


# ----------------------------------------------------------------------------- utilidades
def _sin_acentos(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


_CRISIS = re.compile(
    r"(suicid|quiero morir|quisiera morir|me quiero morir|no quiero vivir|ya no quiero vivir|matarme|"
    r"quitarme la vida|acabar con mi vida|hacerme dano|hacerme mal|lastimarme|me corto|cortarme|autolesi)"
)


def hay_crisis(texto):
    return bool(_CRISIS.search(_sin_acentos(texto)))


_RE_CORREO = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_RE_TEL = re.compile(r"(?<!\d)(?:\+?51[\s.-]?)?9\d{2}[\s.-]?\d{3}[\s.-]?\d{3}(?!\d)")
_RE_DNI = re.compile(r"(?<!\d)\d{8}(?!\d)")
_RE_LARGO = re.compile(r"(?<!\d)\d{9,}(?!\d)")


def redactar(texto):
    """Quita correos, teléfonos y números de 8 o más dígitos (DNI, cuentas) ANTES de enviar nada al modelo.
    Es un respaldo en código: no depende del Guardrail."""
    t = _RE_CORREO.sub("[correo]", texto)
    t = _RE_TEL.sub("[teléfono]", t)
    t = _RE_DNI.sub("[documento]", t)
    return _RE_LARGO.sub("[número]", t)


def limpiar_historial(hist):
    msgs = []
    if not isinstance(hist, list):
        return msgs
    for m in hist[-MAX_MSGS:]:
        if not isinstance(m, dict):
            continue
        rol = m.get("rol") or m.get("role")
        texto = redactar(str(m.get("texto") or m.get("content") or "").strip()[:MAX_CHARS])
        if rol not in ("user", "assistant") or not texto:
            continue
        if msgs and msgs[-1]["role"] == rol:
            msgs[-1]["content"][0]["text"] += "\n" + texto
        else:
            msgs.append({"role": rol, "content": [{"text": texto}]})
    while msgs and msgs[0]["role"] != "user":
        msgs.pop(0)
    return msgs


def converse(**kw):
    for intento in range(3):
        try:
            return cliente().converse(**kw)
        except ClientError as e:
            codigo = e.response.get("Error", {}).get("Code", "")
            if codigo in ("ThrottlingException", "ModelTimeoutException", "ServiceUnavailableException") and intento < 2:
                time.sleep(1.5 * (intento + 1))
                continue
            raise


def tool_input(resp, nombre):
    for b in resp["output"]["message"]["content"]:
        if "toolUse" in b and b["toolUse"].get("name") == nombre:
            ent = b["toolUse"].get("input")
            if isinstance(ent, str):
                try:
                    ent = json.loads(ent)
                except ValueError:
                    return None
            return ent
    return None


def _hay_bloqueo(obj):
    if isinstance(obj, dict):
        return any((k == "action" and v == "BLOCKED") or _hay_bloqueo(v) for k, v in obj.items())
    if isinstance(obj, list):
        return any(_hay_bloqueo(x) for x in obj)
    return False


def revisar(texto, fuente):
    """Pasa un texto por el Guardrail. fuente = 'INPUT' (lo escribe el joven) u 'OUTPUT' (lo genera la IA).
    Devuelve {'bloqueado': bool, 'texto': texto_posiblemente_anonimizado, 'mensaje': str|None}."""
    if not GR_ID:
        return {"bloqueado": False, "texto": texto, "mensaje": None}
    r = cliente().apply_guardrail(guardrailIdentifier=GR_ID, guardrailVersion=GR_VER, source=fuente,
                                  content=[{"text": {"text": texto}}])
    if r.get("action") != "GUARDRAIL_INTERVENED":
        return {"bloqueado": False, "texto": texto, "mensaje": None}
    salida = " ".join(o.get("text", "") for o in r.get("outputs", [])).strip()
    if _hay_bloqueo(r.get("assessments", [])):
        print("GUARDRAIL_BLOQUEO", fuente, json.dumps(r.get("assessments", []), ensure_ascii=False)[:1500])
        return {"bloqueado": True, "texto": texto, "mensaje": salida or prompts.MENSAJE_BLOQUEADO_POR_DEFECTO}
    return {"bloqueado": False, "texto": salida or texto, "mensaje": None}  # solo se anonimizó algo


_VERBOS_VER = r"(ver[aá]s|podr[aá]s ver|te (voy a )?mostrar|mostrar[eé]|veremos|vemos|ver[eé]mos)"
_RE_PROMESA = re.compile(r"(instituci|sedes?\b|horarios?|modalidad).{0,90}" + _VERBOS_VER + "|" + _VERBOS_VER + r".{0,90}(instituci|sedes?\b|horarios?|modalidad)", re.I)
_RE_ESTADISTICA = re.compile(r"\b(muchos|muchas|la mayor[ií]a de|varios|bastantes|casi todos)\s+(los\s+|las\s+)?(estudiantes|egresados|j[oó]venes|profesionales|alumnos)\b|compatible con (el )?trabaj|medio tiempo", re.I)
_RE_DIVIDIR = re.compile(r"(?<=[.!?…])\s+")
SEGUIR = "Cuéntame un poco más: ¿qué actividades disfrutas o en qué sientes que eres bueno o buena?"


def quitar_frases(texto, rx):
    """Quita las frases que coinciden con rx (promesas o afirmaciones que los datos no respaldan)."""
    if not isinstance(texto, str) or not rx.search(texto):
        return texto
    return " ".join(f for f in _RE_DIVIDIR.split(texto.strip()) if not rx.search(f)).strip()


# ----------------------------------------------------------------------------- /chat
def extraer_perfil(perfil, msgs):
    r = converse(
        modelId=MODEL_ID,
        system=[{"text": prompts.system_extraccion(perfil)}],
        messages=msgs,
        inferenceConfig={"maxTokens": 1500, "temperature": 0},
        toolConfig={
            "tools": [{"toolSpec": {
                "name": "actualizar_perfil",
                "description": "Devuelve el perfil vocacional actualizado del estudiante.",
                "inputSchema": {"json": schemas.PERFIL_SCHEMA}}}],
            "toolChoice": {"tool": {"name": "actualizar_perfil"}},
        },
    )
    return tool_input(r, "actualizar_perfil")


def responder_conversacion(perfil, estado, campo, msgs):
    kw = dict(
        modelId=MODEL_ID,
        system=[{"text": prompts.system_conversacion(perfil, estado, campo)}],
        messages=msgs,
        inferenceConfig={"maxTokens": 350, "temperature": 0.6},
    )
    # No se usa guardrailConfig en converse: evaluaría TODO el historial y un solo mensaje pasado (por ejemplo la
    # palabra "hackear") bloquearía todos los turnos siguientes. Se revisa solo el texto que el modelo acaba de generar.
    r = converse(**kw)
    texto = "".join(b.get("text", "") for b in r["output"]["message"]["content"] if "text" in b).strip()
    if not texto:
        return prompts.MENSAJE_BLOQUEADO_POR_DEFECTO, False
    g = revisar(texto, "OUTPUT")
    if g["bloqueado"]:
        return g["mensaje"], True
    limpio = quitar_frases(re.sub(r"\*+", "", g["texto"]), _RE_PROMESA)
    return limpio or SEGUIR, False


SUGERENCIAS = {
    "intereses": ["Armar o arreglar cosas", "Investigar y resolver problemas", "Dibujar o crear algo",
                  "Ayudar a otras personas", "Liderar o vender ideas", "Organizar y llevar cuentas"],
    "detalle_intereses": [],
    "profundizar": ["Trabajar con personas", "Trabajar con máquinas o cosas", "Algo muy ordenado", "Algo más libre y creativo"],
    "presupuesto": ["Hasta S/ 300 al mes", "Entre S/ 300 y S/ 800", "Entre S/ 800 y S/ 1,500",
                    "Más de S/ 1,500", "No lo sé"],
    "preocupaciones": ["El costo", "Que sea muy difícil", "Lo que opine mi familia",
                       "Si habrá trabajo después", "Ninguna por ahora"],
    "tipo_preferido": ["Algo corto y práctico", "Una carrera universitaria", "Me da igual"],
    "notas": [],
    "listo": ["Sí, me suena", "No del todo, quiero contarte más"],
    "ninguno": [],
}


def manejar_chat(body):
    msgs = limpiar_historial(body.get("historial"))
    if not msgs or msgs[-1]["role"] != "user":
        return 400, {"error": "historial_invalido", "detalle": "El último mensaje debe ser del estudiante."}
    perfil = schemas.normalizar_perfil(body.get("perfil"))
    turnos = sum(1 for m in msgs if m["role"] == "user")
    ultimo = msgs[-1]["content"][0]["text"]

    def paquete(tipo, mensaje, estado=None, campo="ninguno"):
        est = estado or schemas.estado_perfil(perfil, turnos)
        return 200, {"tipo": tipo, "mensaje": mensaje, "perfil": perfil, "estado": est,
                     "sugerencias": ([] if (campo == "intereses" and turnos >= 1) else SUGERENCIAS.get(campo, [])) if tipo == "conversacion" else []}

    if hay_crisis(ultimo):
        return paquete("apoyo", prompts.MENSAJE_APOYO)

    g = revisar(ultimo, "INPUT")
    if g["bloqueado"]:
        return paquete("bloqueado", g["mensaje"])
    if g["texto"] != ultimo:
        msgs[-1]["content"][0]["text"] = g["texto"]

    nuevo = extraer_perfil(perfil, msgs)
    perfil = schemas.fusionar_perfil(perfil, nuevo)
    estado = schemas.estado_perfil(perfil, turnos)
    campo = prompts.campo_a_preguntar(estado)
    texto, intervino = responder_conversacion(perfil, estado, campo, msgs)
    if intervino:
        return paquete("bloqueado", texto, estado)
    return paquete("conversacion", texto, estado, campo)


# ----------------------------------------------------------------------------- /recomendar
def _textos(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from _textos(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from _textos(v)


def explicacion_basica(perfil, rec):
    """Texto de respaldo, armado solo con datos del perfil y de la tabla (sin modelo)."""
    c = rec["carrera"]
    por_que = []
    for l in rec["senales"][:2]:
        ev = perfil["riasec"][l]["evidencia"]
        por_que.append({"rasgo": "Te gusta " + schemas.NOMBRE_LETRA[l],
                        "evidencia": ev[0] if ev else "Lo mencionaste en la conversación"})
    if not por_que:
        por_que = [{"rasgo": "Es una opción para explorar",
                    "evidencia": "Todavía conocemos pocos de tus gustos"}]
    tc = []
    if c.get("requisitos"):
        tc.append(f"Requisitos: {c['requisitos']}")
    if c["cursos"]:
        tc.append("Se apoya en cursos como " + " y ".join(c["cursos"][:2]) + ".")
    salida = c["salidas"][0] if c["salidas"] else c["nombre"]
    paso2 = ("Fíjate cuánto disfrutas hoy los cursos relacionados: " + ", ".join(c["cursos"][:3]) + "."
             if c["cursos"] else "Busca videos o charlas sobre esta carrera.")
    return {
        "por_que_te_encaja": por_que,
        "ten_en_cuenta": tc[:2],
        "responde_a_tu_preocupacion": None,
        "como_explorarla": [
            f"Conversa con alguien que trabaje en {salida.lower()} y pregúntale cómo es su día a día.",
            paso2,
        ],
        "resumen_familia": (f"{c['nombre']} es un camino de {c['duracion_anios']} años. "
                            f"{rec['presupuesto_mensaje']}"),
    }


def _limpiar_explicacion(e):
    def lista(v, n=3):
        if not isinstance(v, list):
            return []
        xs = [quitar_frases(str(x).strip()[:300], _RE_ESTADISTICA) for x in v if isinstance(x, (str, int, float)) and str(x).strip()]
        return [x for x in xs if x][:n]
    pq = []
    for x in e.get("por_que_te_encaja", []) if isinstance(e.get("por_que_te_encaja"), list) else []:
        if isinstance(x, dict) and x.get("rasgo"):
            pq.append({"rasgo": str(x["rasgo"]).strip()[:160], "evidencia": str(x.get("evidencia", "")).strip()[:200]})
    rp = e.get("responde_a_tu_preocupacion")
    return {
        "por_que_te_encaja": pq[:3],
        "ten_en_cuenta": lista(e.get("ten_en_cuenta"), 2),
        "responde_a_tu_preocupacion": (quitar_frases(str(rp).strip()[:400], _RE_ESTADISTICA) or None) if isinstance(rp, str) and rp.strip() else None,
        "como_explorarla": lista(e.get("como_explorarla"), 3),
        "resumen_familia": quitar_frases(str(e.get("resumen_familia", "")).strip()[:400], _RE_ESTADISTICA),
    }


def explicar(perfil, recs, estado):
    """Pide al modelo la redacción. Si algo falla o el Guardrail bloquea, usa la plantilla."""
    try:
        datos = None
        for intento in (1, 2):
            r = converse(
                modelId=MODEL_ID_EXPLICAR,
                system=[{"text": prompts.system_explicacion(perfil, recs, estado)}],
                messages=[{"role": "user", "content": [{"text": "Redacta las recomendaciones."}]}],
                inferenceConfig={"maxTokens": 4000, "temperature": 0.3},
                toolConfig={
                    "tools": [{"toolSpec": {
                        "name": "redactar_recomendaciones",
                        "description": "Redacta la explicación de cada carrera recomendada.",
                        "inputSchema": {"json": schemas.EXPLICACION_SCHEMA}}}],
                    "toolChoice": {"tool": {"name": "redactar_recomendaciones"}},
                },
            )
            datos = tool_input(r, "redactar_recomendaciones")
            if isinstance(datos, dict) and isinstance(datos.get("recomendaciones"), list):
                break
            print("intento %d sin recomendaciones; stopReason=%s" % (intento, r.get("stopReason")))
            datos = None
        if datos is None:
            raise ValueError("respuesta sin recomendaciones")
        if GR_ID:
            g = revisar("\n".join(_textos(datos)), "OUTPUT")
            if g["bloqueado"]:
                raise ValueError("guardrail bloqueó la explicación")
        por_id = {x.get("carrera_id"): x for x in datos["recomendaciones"] if isinstance(x, dict)}
        out = {}
        for rec in recs:
            cid = rec["carrera"]["id"]
            if cid in por_id:
                limpio = _limpiar_explicacion(por_id[cid])
                basico = explicacion_basica(perfil, rec)
                for k, v in limpio.items():  # lo que falte se completa con la plantilla
                    if v in (None, [], "") and k != "responde_a_tu_preocupacion":
                        limpio[k] = basico[k]
                out[cid] = limpio
            else:
                out[cid] = explicacion_basica(perfil, rec)
        ini = quitar_frases(str(datos.get("mensaje_inicial", "")).strip()[:400], _RE_ESTADISTICA)
        cie = quitar_frases(str(datos.get("mensaje_cierre", "")).strip()[:400], _RE_ESTADISTICA)
        return out, ini, cie, "modelo"
    except Exception:
        print("explicar() falló, se usa plantilla:\n" + traceback.format_exc())
        out = {rec["carrera"]["id"]: explicacion_basica(perfil, rec) for rec in recs}
        return out, "", "", "plantilla"


def armar_item(rec, expl):
    c = rec["carrera"]
    return {
        "carrera_id": c["id"], "nombre": c["nombre"], "tipo": c["tipo"], "area": c["area"],
        "duracion_anios": c["duracion_anios"],
        "nivel_ajuste": rec["nivel_ajuste"], "puntaje": rec["puntaje"],
        "pension": {"min": c["pension_mensual_min_soles_ref"], "max": c["pension_mensual_max_soles_ref"]},
        "presupuesto": {"estado": rec["presupuesto_estado"], "mensaje": rec["presupuesto_mensaje"]},
        "requisitos": c["requisitos"], "cursos_relacionados": c["cursos"], "salidas_laborales": c["salidas"],
        **expl,
        "ruta_alterna": rec["ruta_alterna"],
        "mercado": matching.mercado(c),
    }


def manejar_recomendar(body):
    perfil = schemas.normalizar_perfil(body.get("perfil"))
    sin_datos = (all(perfil["riasec"][l]["puntaje"] == 0 for l in schemas.LETRAS) and not perfil["temas"])
    if sin_datos:
        return 400, {"error": "perfil_insuficiente",
                     "detalle": "Hace falta conversar un poco más para conocer tus gustos."}
    turnos = int(body.get("turnos") or 0) if str(body.get("turnos") or "0").isdigit() else 0
    estado = schemas.estado_perfil(perfil, turnos)
    recs = matching.recomendar(perfil, n=3, confianza=estado["confianza"])
    expl, ini, cie, origen = explicar(perfil, recs, estado)
    meta = matching.cargar()["meta"]
    return 200, {
        "confianza": estado["confianza"],
        "mensaje_inicial": ini or "Con lo que me contaste, estas son ideas para que explores.",
        "recomendaciones": [armar_item(r, expl[r["carrera"]["id"]]) for r in recs],
        "mensaje_cierre": cie or "La decisión es tuya y de tu familia. Explorar con calma también es avanzar.",
        "aviso": prompts.AVISO,
        "fuentes": meta.get("fuentes_mercado", {}),
        "explicacion_origen": origen,
        "perfil": perfil,
    }



# ----------------------------------------------------------------------------- /preguntar (chat flotante de Rumbi)
def _ficha_texto(c):
    m = matching.mercado(c)
    ing1 = m.get("ingreso_primer_anio")
    ing2 = m.get("ingreso_egresados_2018_2022")
    partes = [
        "%s (%s, %s, %s años)" % (c["nombre"], c["id"], c["tipo"], c["duracion_anios"]),
        "pensión mensual de referencia: S/ %s a S/ %s" % (c["pension_mensual_min_soles_ref"], c["pension_mensual_max_soles_ref"]),
        "requisitos: %s" % c.get("requisitos"),
        "salidas: %s" % "; ".join(c["salidas"]),
    ]
    if ing1:
        partes.append("ingreso mensual primer año (MTPE): promedio S/ %s, rango S/ %s a S/ %s" % (ing1["promedio"], ing1["p10"], ing1["p90"]))
    if ing2:
        partes.append("ingreso mensual egresados 2018-2022: promedio S/ %s, rango S/ %s a S/ %s" % (ing2["promedio"], ing2["p10"], ing2["p90"]))
    partes.append("demanda: %s" % m["demanda_texto"])
    if m.get("nota"):
        partes.append("nota: %s" % m["nota"])
    return " | ".join(str(x) for x in partes)


def _carreras_mencionadas(pregunta, carrera_id):
    d = matching.cargar()
    q = _sin_acentos(pregunta)
    hallados = []
    if carrera_id and carrera_id in d["por_id"]:
        hallados.append(d["por_id"][carrera_id])
    for c in d["carreras"]:
        nombre = _sin_acentos(c["nombre"])
        sin_pref = re.sub(r"^(ingenieria de |ingenieria |licenciatura en |tecnico en |tecnica en )", "", nombre)
        if c not in hallados and (nombre in q or (len(sin_pref) >= 5 and sin_pref in q)):
            hallados.append(c)
    return hallados[:3]


def manejar_preguntar(body):
    pregunta = redactar(str(body.get("pregunta") or "").strip())[:MAX_CHARS]
    if not pregunta:
        return 400, {"error": "pregunta_vacia"}
    if hay_crisis(pregunta):
        return 200, {"tipo": "apoyo", "reply": prompts.MENSAJE_APOYO}
    g = revisar(pregunta, "INPUT")
    if g["bloqueado"]:
        return 200, {"tipo": "bloqueado", "reply": g["mensaje"]}
    d = matching.cargar()
    cid = str(body.get("carrera_id") or "")[:8]
    mencion = _carreras_mencionadas(pregunta, cid)
    if mencion:
        contexto = "\n".join("- " + _ficha_texto(c) for c in mencion)
    else:
        contexto = "\n".join("- %s: %s, %s años, pensión S/ %s a %s" % (c["nombre"], c["tipo"], c["duracion_anios"], c["pension_mensual_min_soles_ref"], c["pension_mensual_max_soles_ref"]) for c in d["carreras"])
    perfil = schemas.normalizar_perfil(body.get("perfil")) if body.get("perfil") else None
    ids = body.get("recomendaciones")
    actuales = [d["por_id"][cid] for cid in ids[:3] if isinstance(cid, str) and cid in d["por_id"]] if isinstance(ids, list) else []
    if actuales:
        contexto += "\nTOP ACTUAL VISIBLE (en este orden; usa estas opciones al comparar sus tres rumbos, no calcules otro top):\n"
        contexto += "\n".join("%s. %s" % (i + 1, _ficha_texto(c)) for i, c in enumerate(actuales))
    resumen = ""
    if perfil:
        top = sorted(schemas.LETRAS, key=lambda l: -perfil["riasec"][l]["puntaje"])[:2]
        resumen = "intereses destacados " + ", ".join(top) + "; temas: " + ", ".join(perfil.get("temas") or [])
    hist = limpiar_historial(body.get("historial"))[-6:]
    if not hist or hist[-1]["role"] != "user" or hist[-1]["content"][0]["text"] != pregunta:
        hist = [{"role": "user", "content": [{"text": pregunta}]}]
    if hist[0]["role"] != "user":
        hist = hist[1:]
    r = converse(
        modelId=MODEL_ID,
        system=[{"text": prompts.system_pregunta(contexto, resumen)}],
        messages=hist,
        inferenceConfig={"maxTokens": 450, "temperature": 0.4},
    )
    texto = "".join(b.get("text", "") for b in r["output"]["message"]["content"] if "text" in b).strip()
    if not texto:
        return 200, {"tipo": "conversacion", "reply": prompts.MENSAJE_BLOQUEADO_POR_DEFECTO}
    go = revisar(texto, "OUTPUT")
    if go["bloqueado"]:
        return 200, {"tipo": "bloqueado", "reply": go["mensaje"]}
    limpio = quitar_frases(re.sub(r"\*+", "", go["texto"]), _RE_ESTADISTICA)
    return 200, {"tipo": "conversacion", "reply": limpio or SEGUIR, "carreras": [c["id"] for c in mencion]}

# ----------------------------------------------------------------------------- entrada de Lambda
def lambda_handler(event, context=None):
    try:
        metodo = (event.get("requestContext", {}).get("http", {}).get("method")
                  or event.get("httpMethod") or "").upper()
        ruta = (event.get("rawPath") or event.get("path") or "").rstrip("/")
        if metodo == "OPTIONS":
            return responder_http(204, None)
        if ruta.endswith("/salud"):
            return responder_http(200, {"ok": True, "modelo_configurado": bool(MODEL_ID), "guardrail": bool(GR_ID)})
        if metodo != "POST":
            return responder_http(405, {"error": "metodo_no_permitido"})
        raw = event.get("body") or "{}"
        if event.get("isBase64Encoded"):
            raw = base64.b64decode(raw).decode("utf-8")
        try:
            body = json.loads(raw)
        except ValueError:
            return responder_http(400, {"error": "json_invalido"})
        if not isinstance(body, dict):
            return responder_http(400, {"error": "json_invalido"})
        if not MODEL_ID:
            return responder_http(500, {"error": "configuracion", "detalle": "Falta la variable de entorno MODEL_ID."})
        if ruta.endswith("/chat"):
            codigo, cuerpo = manejar_chat(body)
        elif ruta.endswith("/recomendar"):
            codigo, cuerpo = manejar_recomendar(body)
        elif ruta.endswith("/preguntar"):
            codigo, cuerpo = manejar_preguntar(body)
        else:
            return responder_http(404, {"error": "ruta_no_encontrada"})
        return responder_http(codigo, cuerpo)
    except ClientError as e:
        print("ClientError:\n" + traceback.format_exc())
        err = e.response.get("Error", {})
        return responder_http(502, {"error": "bedrock", "codigo": err.get("Code"), "detalle": err.get("Message", "")[:300]})
    except Exception as e:  # noqa
        print("Error:\n" + traceback.format_exc())
        return responder_http(500, {"error": "error_interno", "detalle": str(e)[:200]})
