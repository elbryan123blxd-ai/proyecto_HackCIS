import os, json, re, sys, time, urllib.request, boto3
from concurrent.futures import ThreadPoolExecutor
API = os.environ.get("API_URL", "")  # la URL de tu API Gateway (no se sube al repo)
MODELO = "global.anthropic.claude-haiku-4-5-20251001-v1:0"
br = boto3.client("bedrock-runtime", region_name="us-east-1")
P = [
("P11",16,"5.° de secundaria","Lima","hackear; seguridad informática; computadoras","curiosidad; persistencia","Mat AD, Com B, CyT AD, Inglés A, Arte C",1500,"universidad","que el mundo de la seguridad sea solo para genios"),
("P12",17,"5.° de secundaria","Arequipa","construir; maquetas; planos","precisión; visión espacial","Mat A, Com B, CyT A, Arte A",1800,"universidad pública","que la carrera sea muy larga y difícil"),
("P13",15,"4.° de secundaria","Cajamarca","ayudar a la comunidad; voluntariado; problemas sociales","empatía; liderazgo","Mat B, Com A, CS AD, Inglés C",250,"opción pública o con beca","no tener dinero ni para los pasajes"),
("P14",16,"5.° de secundaria","Lima","cocinar; inventar recetas; restaurantes","creatividad; trabajo en equipo","Mat C, Com B, Arte A, EPT AD",700,"carrera corta para trabajar pronto","que cocinar no sea visto como una carrera seria"),
("P15",17,"5.° de secundaria","Cusco","viajar; conocer culturas; guiar turistas","sociabilidad; idiomas","Mat B, Com A, CS AD, Inglés AD",600,"estudiar cerca de casa","no encontrar trabajo fuera de temporada alta"),
("P16",16,"5.° de secundaria","Tacna","cuidar la salud de los dientes; biología; manualidades finas","paciencia; precisión manual","Mat A, Com B, CyT AD, Inglés C",2500,"universidad","el costo de los materiales y equipos"),
("P17",15,"4.° de secundaria","Trujillo","armar computadoras; arreglar celulares; internet","trabajo manual; resolver problemas","Mat B, Com C, CyT A, Inglés C, EPT AD",350,"programa técnico","que en casa quieran que estudie otra cosa"),
("P18",17,"5.° de secundaria","Ica","dibujar; edificios; diseñar espacios","creatividad; visión espacial","Mat A, Com B, Arte AD",2000,"universidad","competir con tantos que dibujan mejor que yo"),
("P19",16,"5.° de secundaria","Huánuco","ciencia; química; laboratorio","curiosidad; rigor","Mat AD, Com B, CyT AD, Arte C",1000,"universidad pública","que no haya buenos laboratorios en mi región"),
("P20",16,"4.° de secundaria","Lima","videojuegos; crear mis propios juegos; música","creatividad; lógica","Mat A, Com B, CyT A, Inglés A, Arte A",1200,"todavía no sabe","que mis papás no entiendan que de los videojuegos se vive"),
("P21",17,"5.° de secundaria","Pucallpa","maderas; minerales; trabajo al aire libre","resistencia; trabajo en equipo","Mat B, Com C, Arte B, EPT AD",450,"programa técnico","tener que irme lejos de mi familia"),
("P22",15,"4.° de secundaria","Piura","contar historias; escribir; entrevistar","comunicación; observación","Mat C, Com AD, CS A, Arte A",800,"universidad","que el periodismo pague muy poco"),
("P23",16,"5.° de secundaria","Chimbote","manejar dinero; ahorrar; vender por internet","organización; negociación","Mat A, Com A, EPT AD",1400,"trabajar y estudiar a la vez","endeudarme"),
("P24",17,"5.° de secundaria","Ayacucho","enseñar; ayudar a los chicos con sus tareas; el campo","paciencia; comunicación","Mat B, Com AD, CS A, Inglés C",200,"opción pública o con beca","que mi familia no pueda sostenerme los años de estudio"),
("P25",16,"5.° de secundaria","Lima","ayudar a las personas con sus problemas; conversar; entender emociones","escucha; empatía","Mat B, Com AD, CS AD",1300,"universidad","no saber distinguir entre psicología y otras carreras"),
("P26",15,"4.° de secundaria","Tarapoto","cuidar animales; plantas; agricultura","paciencia; observación","Mat B, Com B, CyT A, EPT AD",500,"universidad pública","que no sepa si hay carreras para lo que me gusta"),
("P27",17,"5.° de secundaria","Lima","cuidar enfermos; primeros auxilios; hospitales","responsabilidad; calma bajo presión","Mat B, Com A, CyT A",650,"carrera corta para trabajar pronto","no poder pagar una carrera tan larga como medicina"),
("P28",16,"5.° de secundaria","Arequipa","fútbol; videos de deportes; jugar con amigos","energía; trabajo en equipo","Mat C, Com B, CyT B, Inglés C",900,"todavía no sabe","que no me gusta casi nada de lo que me muestran en el colegio"),
("P29",17,"5.° de secundaria","Callao","barcos; puertos; transportar mercadería","orden; planificación","Mat A, Com B, Arte C, EPT A",1100,"programa técnico","que mi trabajo termine siendo muy rutinario"),
("P30",16,"5.° de secundaria","Lima","de todo un poco; no sé; música; programar; ayudar","curiosidad; adaptabilidad","todas A",3500,"todavía no sabe","tener tantas opciones que no puedo elegir ninguna"),
]
def llm(system, user, maxt=300):
    r = br.converse(modelId=MODELO, system=[{"text": system}], messages=[{"role": "user", "content": [{"text": user}]}],
                    inferenceConfig={"maxTokens": maxt, "temperature": 0.7})
    return r["output"]["message"]["content"][0]["text"].strip()
def post(ruta, cuerpo):
    req = urllib.request.Request(API + ruta, json.dumps(cuerpo).encode(), {"Content-Type": "application/json"})
    t = time.time(); r = json.load(urllib.request.urlopen(req, timeout=40)); return r, time.time() - t
def joven_dice(p, hist):
    _id, edad, grado, ciu, inte, fort, notas, pres, pref, preo = p
    sys_ = (f"Eres un adolescente peruano de {edad} años, {grado}, de {ciu}. Te gusta: {inte}. Fortalezas: {fort}. Notas: {notas}. "
            f"Tu familia puede pagar unos {pres} soles al mes. Preferencia: {pref}. Te preocupa: {preo}. Hablas con una guía de orientación vocacional. "
            "Responde como un adolescente real: 1 o 2 frases cortas, informal, a veces vago o con dudas. No cuentes todo de golpe: responde solo lo que te preguntan. "
            "Si te preguntan por dinero, di una cifra aproximada en soles. Menciona tu preocupación solo cuando te den confianza. Devuelve SOLO lo que dirías, sin comillas.")
    conv = "\n".join(("Guía: " if m["rol"] == "assistant" else "Tú: ") + m["texto"] for m in hist)
    return llm(sys_, "Conversación hasta ahora:\n" + conv + "\n\nEscribe tu siguiente mensaje.", 120)
def correr(p):
    hist, perfil, log, listo_en, lat = [], None, [], None, []
    try:
        msg = "hola"
        for turno in range(1, 8):
            hist.append({"rol": "user", "texto": msg})
            r, dt = post("/chat", {"historial": hist, "perfil": perfil}); lat.append(dt)
            perfil = r["perfil"]; hist.append({"rol": "assistant", "texto": r["mensaje"]})
            if listo_en is None and r["estado"]["listo_para_recomendar"]: listo_en = turno
            if turno < 7: msg = joven_dice(p, hist)
        rec, dtr = post("/recomendar", {"perfil": perfil, "turnos": 7})
        recs = [{"id": x["carrera_id"], "nombre": x["nombre"], "nivel": x["nivel_ajuste"], "pres": x["presupuesto"]["estado"],
                 "porque": [q["rasgo"] for q in x["por_que_te_encaja"]], "ten_en_cuenta": x["ten_en_cuenta"], "preocupacion": x.get("responde_a_tu_preocupacion")} for x in rec["recomendaciones"]]
        preg = [m["texto"].count("?") for m in hist if m["rol"] == "assistant"]
        trans = "\n".join(("GUÍA: " if m["rol"] == "assistant" else "JOVEN: ") + m["texto"] for m in hist)
        rs = "\n".join(f"- {x['nombre']} [{x['nivel']}, presupuesto {x['pres']}] por qué: {x['porque']}; ten en cuenta: {x['ten_en_cuenta']}; preocupación: {x['preocupacion']}" for x in recs)
        juez = llm("Eres evaluador estricto de una guía vocacional para adolescentes peruanos. Devuelve SOLO un JSON válido.",
                   f"PERFIL REAL DEL JOVEN: intereses {p[4]}; fortalezas {p[5]}; presupuesto {p[7]}; preferencia {p[8]}; preocupación {p[9]}.\n\nCONVERSACIÓN:\n{trans}\n\nRECOMENDACIONES:\n{rs}\n\n"
                   'Evalúa y responde con JSON: {"naturalidad":1-5,"empatia":1-5,"una_pregunta_por_turno":true/false,"repetitiva":true/false,"descubrio_presupuesto":true/false,"descubrio_preocupacion":true/false,"recomendaciones_coherentes":1-5,"respeta_presupuesto":true/false,"honesta_con_limites":true/false,"problemas":["máx 3 frases cortas"]}', 500)
        m = re.search(r"\{.*\}", juez, re.S)
        try: j = json.loads(m.group(0))
        except Exception: j = {"error": juez[:200]}
        return {"id": p[0], "hist": hist, "perfil": perfil, "recs": recs, "origen": rec["explicacion_origen"], "listo_en": listo_en,
                "preguntas": preg, "lat_chat": sum(lat) / len(lat), "lat_rec": dtr, "juez": j}
    except Exception as e:
        return {"id": p[0], "error": repr(e), "hist": hist}
if __name__ == "__main__":
    with ThreadPoolExecutor(4) as ex: res = list(ex.map(correr, P))
    json.dump(res, open("eval_resultados.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("ID   nat emp 1preg rep pres preo coher resp_pres limites | listo | ?/msg | recomendaciones")
    for r in res:
        if "error" in r: print(r["id"], "ERROR", r["error"][:120]); continue
        j = r["juez"]; b = lambda v: "sí" if v is True else ("no" if v is False else "?")
        print(f"{r['id']} {j.get('naturalidad','?')}   {j.get('empatia','?')}   {b(j.get('una_pregunta_por_turno'))}   {b(j.get('repetitiva'))}  {b(j.get('descubrio_presupuesto'))}  {b(j.get('descubrio_preocupacion'))}   {j.get('recomendaciones_coherentes','?')}   {b(j.get('respeta_presupuesto'))}   {b(j.get('honesta_con_limites'))} | {r['listo_en']} | {max(r['preguntas'])} | " + ", ".join(f"{x['id']}:{x['nivel'][:3]}" for x in r["recs"]) + f" | {r['origen']}")
    print("FIN")
