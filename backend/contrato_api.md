# Contrato de la API — Orientador vocacional (Manantial)

Para el equipo de frontend. Todo es **POST con JSON UTF-8** (`Content-Type: application/json`). No hay login. CORS está abierto.
URL base: `https://XXXX.execute-api.REGION.amazonaws.com` (sin barra final).

**Regla de oro:** la API no guarda nada. El frontend guarda el `historial` y el `perfil` en memoria y los envía en cada llamada.
No pidan ni muestren datos personales (nombre completo, DNI, colegio). Un ejemplo real de respuesta está en `pruebas/ejemplo_respuesta_recomendar.json`
(generado con la plantilla de respaldo, por eso los textos "por qué" son más simples que los del modelo).

---

## 1. `POST /chat` — un turno de conversación

**Request**
```json
{
  "historial": [
    {"rol": "assistant", "texto": "Hola, soy tu guía para explorar qué estudiar. No hay respuestas correctas. Para empezar: ¿qué te gusta hacer en tu tiempo libre?"},
    {"rol": "user", "texto": "Me gusta dibujar y hacer videos para mis redes"}
  ],
  "perfil": null
}
```
- `historial`: toda la conversación, **el último mensaje debe ser del joven** (`rol: "user"`). Máximo 24 mensajes de 600 caracteres.
  El saludo inicial lo escribe el frontend (la API no lo genera); puede ir como primer mensaje `assistant`.
- `perfil`: `null` en el primer turno; después, el `perfil` que devolvió la respuesta anterior.

**Response 200**
```json
{
  "tipo": "conversacion",
  "mensaje": "¡Qué buena combinación! Y cuando haces videos, ¿disfrutas más pensar la idea o editarlos?",
  "perfil": { "...": "ver sección 3" },
  "estado": {
    "listo_para_recomendar": false,
    "campos_faltantes": ["presupuesto", "preocupaciones", "tipo_preferido", "notas"],
    "confianza": "baja",
    "turnos": 1
  },
  "sugerencias": ["Armar o arreglar cosas", "Investigar y resolver problemas", "Dibujar o crear algo"]
}
```

| Campo | Qué hacer en la interfaz |
|---|---|
| `tipo = "conversacion"` | Mostrar `mensaje` como respuesta normal. |
| `tipo = "bloqueado"` | Mostrar `mensaje` (el filtro de seguridad detectó insultos, un tema ajeno u otro problema). Seguir la conversación con normalidad. |
| `tipo = "apoyo"` | El joven expresó angustia. Mostrar `mensaje` con un estilo cálido y destacado. No mostrar botones de sugerencias. |
| `perfil` | Guardarlo y reenviarlo en la siguiente llamada. |
| `sugerencias` | Botones de respuesta rápida (modo guiado). Al tocar uno, enviar su texto como mensaje del joven. Puede venir vacío. El joven siempre puede escribir libremente. |
| `estado.listo_para_recomendar` | Cuando sea `true`, mostrar el botón **«Ver mis opciones»**. |
| `estado.confianza` | `baja`, `media` o `alta`. Opcional: mostrar una barra "cuánto te conozco". |

Recomendación: permitir «Ver mis opciones» desde el 2.º mensaje del joven, avisando que serán más generales mientras `listo_para_recomendar` sea `false`.
Si `/recomendar` devuelve 400 `perfil_insuficiente`, pedir que cuente un poco más.

**Panel "Lo que voy entendiendo de ti" (muy recomendable para la demo):** con el `perfil`, mostrar las letras de `perfil.riasec` con `puntaje ≥ 2` usando estas frases y, debajo, su `evidencia` entre comillas:

| Letra | Frase para el joven |
|---|---|
| R | Trabajar con cosas, máquinas o herramientas |
| I | Investigar y resolver problemas |
| A | Crear, diseñar y expresarte |
| S | Ayudar y acompañar a otras personas |
| E | Liderar, convencer y emprender |
| C | Organizar y trabajar con orden y números |

---

## 2. `POST /recomendar` — recomendaciones con explicación

**Request**
```json
{ "perfil": { "...": "el último perfil recibido" }, "turnos": 6 }
```
`turnos` = cuántos mensajes escribió el joven (sirve para calcular la confianza).

**Response 200** (ejemplo recortado)
```json
{
  "confianza": "media",
  "mensaje_inicial": "Con lo que me contaste, estas son ideas para que explores.",
  "recomendaciones": [ { "...": "3 elementos, ver tabla" } ],
  "mensaje_cierre": "La decisión es tuya y de tu familia. Explorar con calma también es avanzar.",
  "aviso": "Esta orientación es un punto de partida para explorar, no una decisión. Las cifras de pensión, ingresos y demanda son referenciales.",
  "fuentes": { "ingresos": "Pronabec/Minedu ...", "demanda": "MTPE ..." },
  "explicacion_origen": "modelo",
  "perfil": { "...": "perfil normalizado" }
}
```

**Cada elemento de `recomendaciones`**

| Campo | Contenido | Sugerencia de UI |
|---|---|---|
| `carrera_id`, `nombre`, `tipo`, `area`, `duracion_anios` | Datos básicos. `tipo` = «Carrera universitaria» o «Programa técnico». | Título y subtítulo de la tarjeta. |
| `nivel_ajuste` | `alto`, `medio` o `exploratorio`. | Insignia (texto sugerido, para invitar a explorar y no para clasificar): «Va muy con lo que me contaste», «Tiene varias cosas en común contigo», «Vale la pena mirarla». No usar etiquetas tipo ranking («mejor opción»). |
| `pension` | `{min, max}` en soles al mes (referencial). | — |
| `presupuesto` | `{estado, mensaje}`. Estados: `cabe_en_cualquiera`, `solo_economica_o_publica`, `fuera`, `sin_dato`. | Color verde, amarillo, gris, neutro. Mostrar `mensaje`. |
| `requisitos`, `cursos_relacionados`, `salidas_laborales` | Datos de la carrera. | Chips o lista corta. |
| `por_que_te_encaja` | Lista de `{rasgo, evidencia}`. | «Te encaja porque… *Tú dijiste: "evidencia"*». |
| `ten_en_cuenta` | 1 o 2 puntos honestos. | Sección «Ten en cuenta». |
| `responde_a_tu_preocupacion` | Texto o `null`. | «Sobre lo que te preocupa…» (solo si no es null). |
| `como_explorarla` | 2 o 3 pasos pequeños. | «Cómo explorarla». |
| `resumen_familia` | 2 frases neutrales. | Bloque «Para conversar en familia». |
| `ruta_alterna` | Otra ruta (universitaria o técnica) hacia el mismo campo, o `null`. | «Otra ruta hacia lo mismo»: nombre, duración, pensión y su `presupuesto_mensaje`. |
| `mercado` | Ingresos y demanda con fuente (ver abajo). | Sección **plegada** «Datos del mercado laboral (referenciales)». |

**`mercado`**: `ingreso_primer_anio` y `ingreso_egresados_2018_2022` (`{promedio, p10, p90}` en soles al mes o `null`),
`demanda_2026` (`{ranking_top10, puestos, nivel}` o `null`), `demanda_texto` (frase lista para mostrar), `calidad_dato`
(`exacto` o `aproximado`) y `nota` (aclaración o `null`). Mostrar siempre `demanda_texto` y `nota` si existen, y al final de la pantalla el `aviso` y las `fuentes`.
Nunca presentar estas cifras como lo que ganará el joven: son promedios del empleo formal de egresados recientes.

No mostrar `explicacion_origen` ni `puntaje` al joven (son para depuración).

---

## 3. El objeto `perfil`

```json
{
  "edad": 16, "grado": "5", "ciudad": null,
  "riasec": {
    "R": {"puntaje": 0, "evidencia": []},
    "I": {"puntaje": 1, "evidencia": []},
    "A": {"puntaje": 4, "evidencia": ["me gusta dibujar", "hago videos para mis redes"]},
    "S": {"puntaje": 0, "evidencia": []},
    "E": {"puntaje": 2, "evidencia": ["subo videos a redes"]},
    "C": {"puntaje": 0, "evidencia": []}
  },
  "temas": ["arte_diseno", "comunicacion_medios"],
  "fortalezas": ["creatividad"],
  "notas": {"Matemática": null, "Comunicación": "A", "Ciencia y Tecnología": null, "Ciencias Sociales": null,
            "Inglés": null, "Arte y Cultura": "AD", "Educación para el Trabajo": null},
  "restricciones": {"presupuesto_mensual": 600, "tipo_preferido": "corta",
                    "trabajar_y_estudiar": null, "cerca_de_casa": null},
  "preocupaciones": ["en casa piensan que el arte no da trabajo"]
}
```
El frontend **no necesita editarlo**: solo guardarlo y reenviarlo. `null` = todavía no se sabe.

---

## 4. Errores

| Código | Cuerpo | Cuándo |
|---|---|---|
| 400 | `{"error":"historial_invalido"}` | Historial vacío o el último mensaje no es del joven. |
| 400 | `{"error":"perfil_insuficiente"}` | `/recomendar` sin información suficiente. |
| 400 | `{"error":"json_invalido"}` | El cuerpo no es JSON. |
| 404 / 405 | `{"error":"ruta_no_encontrada"}` / `{"error":"metodo_no_permitido"}` | Ruta o método incorrectos. |
| 500 | `{"error":"error_interno"}` o `{"error":"configuracion"}` | Fallo del backend. |
| 502 | `{"error":"bedrock","codigo":"..."}` | Falló la llamada a Bedrock. Mostrar «Algo falló, intenta de nuevo». |

Cada llamada tarda unos segundos (`/recomendar` es la más lenta; mídanlo con `pruebas/correr_pruebas.py`): mostrar un indicador de carga (por ejemplo «escribiendo…»). El tiempo máximo es 30 s.
