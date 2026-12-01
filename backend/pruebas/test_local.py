"""Pruebas locales SIN AWS: usan un Bedrock simulado para comprobar la lógica del backend.
Uso:  python3 pruebas/test_local.py
(No prueban la calidad del modelo: para eso está pruebas/correr_pruebas.py contra la API real.)
"""
import json
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "lambda"))
os.environ["MODEL_ID"] = "modelo-falso"
os.environ["GUARDRAIL_ID"] = "gr-falso"

import handler  # noqa: E402
import matching  # noqa: E402
import schemas  # noqa: E402


class BedrockFalso:
    """Simula converse y apply_guardrail con respuestas fijas."""

    def __init__(self):
        self.llamadas = []
        self.fallar_explicacion = False
        self.bloquear_si_contiene = "idiota"
        self.perfil_a_devolver = None

    def apply_guardrail(self, **kw):
        texto = kw["content"][0]["text"]["text"]
        self.llamadas.append(("apply_guardrail", kw["source"]))
        if kw["source"] == "INPUT" and self.bloquear_si_contiene in texto.lower():
            return {"action": "GUARDRAIL_INTERVENED", "outputs": [{"text": "Mensaje de bloqueo"}],
                    "assessments": [{"contentPolicy": {"filters": [{"type": "INSULTS", "action": "BLOCKED"}]}}]}
        if "mi dni es 12345678" in texto.lower():
            return {"action": "GUARDRAIL_INTERVENED", "outputs": [{"text": "mi dni es {DNI_PERU}"}],
                    "assessments": [{"sensitiveInformationPolicy": {"regexes": [{"action": "ANONYMIZED"}]}}]}
        return {"action": "NONE", "outputs": [], "assessments": []}

    def converse(self, **kw):
        self.llamadas.append(("converse", kw["modelId"]))
        tc = kw.get("toolConfig")
        if tc:
            nombre = tc["toolChoice"]["tool"]["name"]
            if nombre == "actualizar_perfil":
                p = self.perfil_a_devolver or schemas.perfil_vacio()
                return {"output": {"message": {"content": [{"toolUse": {"name": nombre, "input": p}}]}},
                        "stopReason": "tool_use"}
            if nombre == "redactar_recomendaciones":
                if self.fallar_explicacion:
                    raise RuntimeError("fallo simulado")
                ids = [l.split('"carrera_id": "')[1].split('"')[0]
                       for l in kw["system"][0]["text"].split("CARRERAS A EXPLICAR:")[1].split("{")[1:]
                       if '"carrera_id"' in l]
                recs = [{"carrera_id": i, "por_que_te_encaja": [{"rasgo": "Te gusta crear", "evidencia": "dijo que dibuja"}],
                         "ten_en_cuenta": ["Exige práctica"], "responde_a_tu_preocupacion": None,
                         "como_explorarla": ["Habla con alguien del rubro"], "resumen_familia": "Camino claro."}
                        for i in ids[:2]]  # a propósito omite la tercera para probar el relleno con plantilla
                return {"output": {"message": {"content": [{"toolUse": {"name": nombre, "input": {
                    "mensaje_inicial": "Hola", "recomendaciones": recs, "mensaje_cierre": "Chao"}}}]}},
                    "stopReason": "tool_use"}
        return {"output": {"message": {"content": [{"text": "¿Qué actividades disfrutas más?"}]}},
                "stopReason": "end_turn"}


def evento(ruta, cuerpo, metodo="POST"):
    return {"requestContext": {"http": {"method": metodo}}, "rawPath": ruta, "body": json.dumps(cuerpo)}


def llamar(ruta, cuerpo, metodo="POST"):
    r = handler.lambda_handler(evento(ruta, cuerpo, metodo))
    return r["statusCode"], (json.loads(r["body"]) if r["body"] else None)


def perfil_p03():
    p = schemas.perfil_vacio()
    p["riasec"]["A"] = {"puntaje": 4, "evidencia": ["me gusta dibujar"]}
    p["riasec"]["E"] = {"puntaje": 2, "evidencia": ["subo videos a redes"]}
    p["temas"] = ["arte_diseno", "comunicacion_medios"]
    p["restricciones"]["presupuesto_mensual"] = 600
    p["preocupaciones"] = ["mi familia cree que el arte no da trabajo"]
    return p


FALLAS = 0


def check(cond, msg):
    global FALLAS
    print(("  OK  " if cond else "  FALLA ") + msg)
    FALLAS += 0 if cond else 1


falso = BedrockFalso()
handler._CLI = falso

print("1) /salud y rutas")
c, b = llamar("/salud", None, "GET"); check(c == 200 and b["ok"], "GET /salud responde")
c, b = llamar("/nada", {}); check(c == 404, "ruta desconocida = 404")
check(handler.lambda_handler(evento("/chat", {}, "OPTIONS"))["statusCode"] == 204, "OPTIONS = 204 (CORS)")

print("2) /chat: flujo normal")
hist = [{"rol": "assistant", "texto": "Hola, soy tu guía"}, {"rol": "user", "texto": "Me gusta dibujar y subir videos"}]
falso.perfil_a_devolver = perfil_p03()
c, b = llamar("/chat", {"historial": hist, "perfil": None})
check(c == 200 and b["tipo"] == "conversacion", "devuelve conversación")
check(b["perfil"]["restricciones"]["presupuesto_mensual"] == 600, "fusiona el perfil devuelto por el modelo")
check("listo_para_recomendar" in b["estado"], "incluye estado")
check(isinstance(b["sugerencias"], list), "incluye sugerencias (chips)")

print("3) /chat: validaciones y seguridad")
c, b = llamar("/chat", {"historial": []}); check(c == 400, "historial vacío = 400")
c, b = llamar("/chat", {"historial": [{"rol": "assistant", "texto": "hola"}]}); check(c == 400, "último mensaje del asistente = 400")
c, b = llamar("/chat", {"historial": [{"rol": "user", "texto": "eres un idiota"}]})
check(b["tipo"] == "bloqueado" and b["mensaje"] == "Mensaje de bloqueo", "el Guardrail bloquea insultos")
n_antes = sum(1 for x in falso.llamadas if x[0] == "converse")
c, b = llamar("/chat", {"historial": [{"rol": "user", "texto": "a veces pienso en hacerme daño"}]})
n_desp = sum(1 for x in falso.llamadas if x[0] == "converse")
check(b["tipo"] == "apoyo" and n_desp == n_antes, "crisis: mensaje de apoyo y sin llamar al modelo")
c, b = llamar("/chat", {"historial": [{"rol": "user", "texto": "mi dni es 12345678 y me gusta dibujar"}]})
check(c == 200 and b["tipo"] == "conversacion", "PII anonimizada no bloquea la conversación")
check(handler.redactar("mi dni es 12345678, juan@gmail.com, 987 654 321") == "mi dni es [documento], [correo], [teléfono]", "redactar quita DNI, correo y teléfono")
check(handler.redactar("puedo pagar 1200 soles, tengo 16 años") == "puedo pagar 1200 soles, tengo 16 años", "redactar no toca montos ni edades")
h = handler.limpiar_historial([{"rol": "user", "texto": "mi dni es 12345678 y me gusta dibujar"}])
check("12345678" not in h[0]["content"][0]["text"], "el historial que va al modelo no contiene el DNI")
r = handler.lambda_handler({"requestContext": {"http": {"method": "POST"}}, "rawPath": "/chat", "body": "{no es json"})
check(r["statusCode"] == 400, "JSON inválido = 400")

print("4) /recomendar")
c, b = llamar("/recomendar", {"perfil": schemas.perfil_vacio()}); check(c == 400, "perfil vacío = 400")
c, b = llamar("/recomendar", {"perfil": perfil_p03(), "turnos": 5})
check(c == 200 and len(b["recomendaciones"]) == 3, "devuelve 3 recomendaciones")
ids = [r["carrera_id"] for r in b["recomendaciones"]]
check(ids[0] == "C26", f"P03 recibe Diseño Gráfico primero ({ids})")
check(b["explicacion_origen"] == "modelo", "usa la explicación del modelo")
check(all(r["por_que_te_encaja"] and r["como_explorarla"] for r in b["recomendaciones"]),
      "la carrera omitida por el modelo se completa con plantilla")
check(all("mercado" in r and "presupuesto" in r for r in b["recomendaciones"]), "incluye mercado y presupuesto")
check(all(r["presupuesto"]["estado"] != "fuera" for r in b["recomendaciones"]), "ninguna fuera de presupuesto (hay opciones)")
falso.fallar_explicacion = True
c, b = llamar("/recomendar", {"perfil": perfil_p03(), "turnos": 5})
check(c == 200 and b["explicacion_origen"] == "plantilla", "si falla el modelo, responde con plantilla")
falso.fallar_explicacion = False

print("5) Matching con los 10 perfiles ficticios (equivalentes RIASEC)")
perfiles = json.load(open(os.path.join(AQUI, "perfiles_ficticios.json"), encoding="utf-8"))
esperado = {"P01": {"C01", "C27", "C28", "C02"}, "P02": {"C34", "C12"}, "P03": {"C26", "C22", "C39"},
            "P05": {"C20", "C16", "C19"}, "P06": {"C31", "C32", "C33"}, "P08": {"C21"}, "P09": {"C17", "C37"}}
for pid, p in perfiles.items():
    recs = matching.recomendar(schemas.normalizar_perfil(p), 3, "media")
    ids = {r["carrera"]["id"] for r in recs}
    print(f"   {pid}: {[r['carrera']['id'] + ':' + r['nivel_ajuste'] for r in recs]}")
    if pid in esperado:
        check(bool(ids & esperado[pid]), f"{pid} incluye alguna carrera esperada {sorted(esperado[pid])}")
    check(len(recs) == 3, f"{pid} recibe 3 recomendaciones")

print("\nRESULTADO:", "TODO OK" if FALLAS == 0 else f"{FALLAS} FALLAS")
sys.exit(1 if FALLAS else 0)
