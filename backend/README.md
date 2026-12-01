# Orientador vocacional con IA — Backend en AWS (HACK[CIS] UNI 2026, reto Manantial)

```
Track Educacion/
├─ README.md                  ← esta guía (consola de AWS, paso a paso)
├─ contrato_api.md            ← para el equipo de frontend
├─ lambda.zip                 ← listo para subir a Lambda (contiene los archivos de lambda/)
├─ lambda/
│  ├─ handler.py              ← rutas /chat y /recomendar, Guardrails, llamadas a Bedrock
│  ├─ matching.py             ← filtro de presupuesto + puntaje RIASEC (sin IA, determinista)
│  ├─ prompts.py              ← prompts de conversación, extracción y explicación
│  ├─ schemas.py              ← esquema del perfil, validación y estado de la conversación
│  ├─ carreras_riasec.json    ← las 40 carreras con RIASEC, tema, ingresos y demanda
│  └─ mapa_etiquetas_riasec.csv
├─ guardrail/
│  ├─ crear_guardrail.py      ← crea el Guardrail y publica una versión
│  └─ probar_guardrail.py
└─ pruebas/
   ├─ test_local.py           ← pruebas SIN AWS (Bedrock simulado)
   ├─ correr_pruebas.py       ← pruebas contra la API real (conversaciones + casos adversos)
   ├─ casos_prueba.json
   └─ perfiles_ficticios.json, ejemplo_respuesta_recomendar.json, generar_perfiles_ficticios.py
```

## Cómo funciona (resumen)
1. **`/chat`**: el texto del joven pasa por el Guardrail (`apply_guardrail`) → una llamada al modelo extrae/actualiza el perfil (herramienta `actualizar_perfil`, salida estructurada) → el código decide qué falta preguntar → otra llamada genera la siguiente pregunta (con el Guardrail aplicado a la salida).
2. **`/recomendar`**: `matching.py` filtra por presupuesto y puntúa con RIASEC y temas (sin IA) → el modelo solo **redacta** el "por qué" (herramienta `redactar_recomendaciones`) → los números (pensión, ingresos, demanda) se copian de la tabla, nunca los genera el modelo. Si el modelo falla o el Guardrail bloquea, se responde con una plantilla.
3. Si el joven expresa ideas de hacerse daño, el código responde con un mensaje de apoyo **sin llamar al modelo** (`prompts.MENSAJE_APOYO`). **Verifiquen que la línea de ayuda que menciona siga vigente antes de la demo.**

> **Qué está probado y qué no.** Las pruebas locales comprueban la lógica (rutas, validaciones, matching, respaldo) con un Bedrock *simulado*. **Nada de este código se ha ejecutado todavía contra Bedrock real**: la forma exacta de las llamadas, el comportamiento del Guardrail y la calidad del tono hay que verificarlos con `pruebas/correr_pruebas.py` una vez desplegado.

---

## Paso 0 — Región y modelo
1. Elige **una región** donde tengas acceso al modelo (por ejemplo N. Virginia, `us-east-1`) y úsala para TODO (Guardrail, Lambda, API).
2. En **Amazon Bedrock → Model catalog**, abre el modelo Claude que vas a usar y copia su **ID** (si la consola muestra un *inference profile*, copia ese ID, el que empieza con un prefijo de región como `us.`). Ese valor es `MODEL_ID`.
3. Opcional: un modelo más rápido para `MODEL_ID_EXPLICAR`. Prueba primero con uno solo.
4. Haz una prueba rápida en **Bedrock → Playground** para confirmar que tu cuenta responde.

## Paso 1 — Guardrail
1. Abre **AWS CloudShell** (ícono `>_` arriba) en la misma región.
2. Sube `guardrail/crear_guardrail.py` (menú *Actions → Upload file*) y ejecuta:
   ```bash
   python3 crear_guardrail.py
   ```
3. Copia el `GUARDRAIL_ID` y el `GUARDRAIL_VERSION` que imprime.
4. Prueba (sube `probar_guardrail.py`): `python3 probar_guardrail.py GUARDRAIL_ID GUARDRAIL_VERSION`.
   Deberías ver `NONE` en la frase normal e `GUARDRAIL_INTERVENED` en insulto, tarea, diagnóstico, inyección, DNI y política (el DNI se anonimiza, no se bloquea). Si alguna no interviene, súbele la fuerza del filtro en la consola: **Bedrock → Guardrails**.
   Si `crear_guardrail.py` da error de parámetros, actualiza boto3 en CloudShell (`pip install -U boto3 --user`).

## Paso 2 — Lambda
1. **Lambda → Create function → Author from scratch**: nombre `manantial-orientador`, **Python 3.12**, arquitectura x86_64.
2. **Code → Upload from → .zip file**: sube `lambda.zip`. El handler debe ser `handler.lambda_handler`.
3. **Configuration → General configuration**: memoria 512 MB, **timeout 60 s**.
4. **Configuration → Environment variables**:

   | Clave | Valor |
   |---|---|
   | `MODEL_ID` | el ID copiado en el paso 0 |
   | `GUARDRAIL_ID` | del paso 1 |
   | `GUARDRAIL_VERSION` | del paso 1 (por ejemplo `1`) |
   | `MODEL_ID_EXPLICAR` | (opcional) |

5. **Configuration → Permissions → clic en el rol → Add permissions → Create inline policy → JSON**:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream", "bedrock:ApplyGuardrail"],
       "Resource": "*"
     }]
   }
   ```
6. **Test** con este evento (pestaña *Test*): `{"rawPath": "/salud", "requestContext": {"http": {"method": "GET"}}}`. Debe responder `{"ok": true, "modelo_configurado": true, "guardrail": true}`.
7. Segundo test, un turno de chat:
   ```json
   {"rawPath": "/chat", "requestContext": {"http": {"method": "POST"}},
    "body": "{\"historial\":[{\"rol\":\"user\",\"texto\":\"Me gusta dibujar y hacer videos\"}],\"perfil\":null}"}
   ```
   Si da `AccessDeniedException`, revisa el paso 0 (acceso al modelo, región) y la política del paso 5.

## Paso 3 — API Gateway (HTTP API)
1. **API Gateway → Create API → HTTP API → Build**. Agrega la integración **Lambda** y elige `manantial-orientador`.
2. En *Routes*: método **ANY**, recurso **`/{proxy+}`** (así llegan `/chat`, `/recomendar`, `/salud` y los `OPTIONS` de CORS).
3. Stage `$default` con auto-deploy. **No configures CORS en API Gateway**: la Lambda ya responde los encabezados.
4. En **Stages → $default → Edit → Default route throttling**: rate 10, burst 20 (evita que alguien gaste tu crédito).
5. Copia la **Invoke URL**: es la URL base para el frontend.

## Paso 4 — Probar
```bash
curl -s $API/salud
curl -s -X POST $API/chat -H "Content-Type: application/json" \
  -d '{"historial":[{"rol":"user","texto":"Me gusta dibujar y hacer videos"}],"perfil":null}'
API_URL=$API python3 pruebas/correr_pruebas.py
```
`correr_pruebas.py` ejecuta 6 conversaciones completas y 9 casos adversos, imprime cada respuesta (léanlas: el tono no se mide solo) y las latencias.

## Paso 5 — Entregar el contrato al frontend
Pasa `contrato_api.md` y la Invoke URL a tus compañeros. Pueden empezar con `pruebas/ejemplo_respuesta_recomendar.json` sin esperar a la API.

---

## Costos y seguridad
- Pon **alertas en AWS Budgets** (por ejemplo a $50 y a $100 de tus $120) y revisa **Cost Explorer** después del primer día de pruebas para estimar el costo real por conversación.
- **Nunca** subas claves de AWS al repositorio. La Lambda usa su rol; no hace falta ninguna clave en el código.
- La API es pública: el throttling del paso 3 es tu protección. Al terminar la hackathon, borra la API, la Lambda y el Guardrail si no los vas a usar.

## Problemas frecuentes
| Síntoma | Causa probable |
|---|---|
| `ValidationException: ... model identifier is invalid` | Usa el ID de *inference profile* (con prefijo de región) o el ID exacto de la consola; la Lambda debe estar en la misma región. |
| `AccessDeniedException` | Falta acceso al modelo en Bedrock o la política del paso 2.5. |
| `ThrottlingException` | Demasiadas llamadas por segundo; el código reintenta 2 veces. Reduce pruebas en paralelo. |
| `/recomendar` devuelve `explicacion_origen: "plantilla"` | El modelo falló, tardó más de 25 s o el Guardrail bloqueó la salida: mira los logs en **CloudWatch → Log groups → /aws/lambda/manantial-orientador**. Prueba `MODEL_ID_EXPLICAR` con un modelo más rápido. |
| Error 504 desde API Gateway | La llamada pasó de 30 s (límite de API Gateway). Usa un modelo más rápido para las explicaciones. |
| El Guardrail bloquea frases normales | Baja la fuerza (HIGH → MEDIUM) del filtro que dispara, en **Bedrock → Guardrails**. |

## Ajustes finos (en `matching.py`)
- `UMBRAL_ALTO = 1.00` y `UMBRAL_MEDIO = 0.88` definen las etiquetas «Va muy con lo que me contaste / Tiene varias cosas en común contigo / Vale la pena mirarla». Son valores iniciales: revisen con conversaciones reales.
- Pesos del encaje: 0,30 por tema principal y 0,10 por tema secundario; 0,10 de bono por tipo de camino preferido (0,25 si pidió carrera corta o técnica; solo ordena). "Alto" exige además que los dos puntajes RIASEC más altos del perfil sumen 6 o más.
- Los puntajes RIASEC de cada carrera están en `carreras_riasec.json` (`riasec_R` … `riasec_C`) y se pueden editar a mano.

## Pruebas locales (sin AWS)
```bash
pip install boto3
python3 pruebas/test_local.py
```
Usan un Bedrock simulado: comprueban rutas, validaciones, Guardrail, crisis, plantilla de respaldo y el matching con los 10 perfiles ficticios. No miden la calidad de las respuestas del modelo.
