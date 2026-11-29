# Guía para el equipo: Rumbo (HACK[CIS] UNI 2026, track Manantial)

Rumbo es una app móvil (PWA) donde **Rumbi**, un guía animado que habla, hace preguntas al estudiante de 4.º y 5.º de secundaria y le muestra **3 caminos** (carreras o programas técnicos). Para cada uno explica por qué encaja, cuánto paga, cuánto cuesta, dónde estudiarlo y qué becas hay. **Orienta, no decide.**

Entrega: hasta el **miércoles 2 de diciembre de 2026, 4:00 p. m. (hora Lima)**.

---

## 1. Cómo correrlo (5 minutos)

Requisitos: Node 24 o más reciente y npm.

```bash
npm install
npm run data       # convierte los CSV de data/ en JSON para el motor
npm run dev:api    # API en http://localhost:8787
npm run dev        # app en http://localhost:5173 (en otra terminal)
```

Abran `http://localhost:5173` con el navegador en vista de celular (F12 → modo dispositivo, 360×800).

**Sin claves también funciona.** Rumbi responde con los datos en "modo determinista" y habla con la voz gratis del navegador.

Para activar la IA y la voz de ElevenLabs:
1. Copien `.env.example` a `.env` (este archivo NO se sube ni se comparte).
2. Completen:
   - `ANTHROPIC_API_KEY`: activa el chat libre con Claude.
   - `ELEVENLABS_API_KEY` y `ELEVENLABS_VOICE_ID`: activan la voz de ElevenLabs. Elijan una voz en español en su cuenta y copien su ID.
3. Reinicien `npm run dev:api`.

Pruebas:

```bash
npm test                    # motor de recomendación
npm run evals               # los 10 perfiles ficticios + prueba anti-alucinación → evals/reporte.md
node scripts/screens.mjs    # capturas automáticas a 360 y 390 px (con la app corriendo; requiere Playwright)
```

---

## 2. Qué está hecho

| Parte | Qué hace |
|---|---|
| **Guía conversacional** | Una pregunta por pantalla, estilo Duolingo: grado, ciudad, gustos (swipe de 18 tarjetas), libreta con AD/A/B/C por curso, universidad o instituto, nacional o particular, presupuesto y preocupaciones |
| **Rumbi** | Personaje SVG propio que parpadea, reacciona (feliz, pensando, sorprendido) y mueve la boca mientras habla |
| **Voz** | ElevenLabs a través de la API (la clave solo vive en el servidor). Si no hay clave, usa la voz del navegador |
| **Resultados** | Top 3 + plan B + otras opciones. Cada carrera muestra un semáforo con **¿Paga bien?**, **¿Vale la pena?** (meses de sueldo que cuesta estudiarla) y **¿Tiene futuro?**, además de qué harás, qué manejarás y un botón **Ver videos** (búsqueda en YouTube) |
| **Detalle** | Pestañas *¿Es para mí?*, *¿Vale la pena?* (gráfico costo vs. sueldo, rango de ingresos, becas) y *¿Dónde?* (universidades e institutos filtrados por ciudad, nacional o particular, presupuesto y notas) |
| **Un día en la vida** | Simulador de 2 situaciones por área; lo que sientes reordena las recomendaciones |
| **Familia** | Gráfico simple, semáforos en palabras, preguntas para conversar en casa y botón de WhatsApp |
| **Becas** | Beca 18, Beca Permanencia, Crédito Pro, primeros puestos UNMSM y becas UDEP 2026, ordenadas según notas y presupuesto |
| **Ruta de 12 meses**, **Perfil**, **«Cómo calcula Rumbo»** | Transparencia del puntaje, insignias y favoritas |
| **Multiagentes del chat** | Router → especialista (explicador, analista de mercado, asesor de becas e instituciones, puente con la familia, bienestar) → **verificador** que bloquea cualquier cifra sin fuente |
| **Bienestar** | Si el estudiante menciona hacerse daño, responde con calidez y sugiere un adulto de confianza o la Línea 113, opción 5 (Minsa). **Confirmen el número antes de la demo.** |

### Cómo recomienda el motor

El puntaje va de 0 a 99 y combina gustos (45 %), notas (20 %), presupuesto (20 %) y tipo de estudio (15 %). Las preocupaciones cambian estos pesos. El Top 3 prioriza las carreras que coinciden con los gustos, con máximo 2 por área cuando se puede. Todo el motor es TypeScript puro y tiene pruebas.

---

## 3. Estructura

```
apps/web          React 19 + Vite + Tailwind 4 + Motion (PWA)
  src/screens/    onboarding.tsx (bienvenida y guía), results.tsx (resultados, detalle, simulador),
                  family.tsx (familia, becas, ruta, perfil)
  src/Mascot.tsx  personaje Rumbi    src/voice.ts  voz    src/Rumbi.tsx  chat
apps/api          Hono: POST /api/chat, POST /api/tts, GET /api/health
packages/engine   motor, señales, instituciones, becas, contenido («qué harás»)
packages/agents   orquestador multiagente + verificador de cifras
data/             CSV oficiales del reto + data/curated/ (mercado, universidades, financiamiento) + sources.json
docs/benchmark.md comparación con sistemas similares (Perú, Chile, Colombia, EE. UU., Duolingo)
evals/            evaluación de los 10 perfiles
scripts/          build-data.mjs (ETL), screens.mjs (capturas)
```

Si editan un CSV de `data/`, corran `npm run data` para regenerar el JSON.

---

## 4. Datos y reglas (no negociables)

- **Cero cifras inventadas.** Cada dato lleva fuente y fecha. Si no hay dato, la app dice «Sin dato» y manda a la fuente oficial.
- **Sueldos:** informe Minedu–Pronabec (dic. 2024, ingresos 2023). La columna `ingreso_mediano_soles` guarda el **promedio**, no la mediana. Hay dato para 31 de las 40 carreras; varias usan una «familia de carreras» parecida (confianza media o baja).
- **Demanda:** casi todo está «sin dato». Solo 2 carreras tienen un valor, tomado de prensa que cita la EDO 2025 del MTPE.
- **Universidades:** 31 instituciones en las 9 ciudades de los perfiles. La mayoría **no tiene sus carreras verificadas**, así que la app muestra «Confirma en su web que ofrece esta carrera». Las pensiones son aproximadas (promedios publicados en prensa).
- Solo se usan los **10 perfiles ficticios**. Los testimonios son inventados y están marcados como tales.
- Solo herramientas gratuitas o con crédito educativo. **Nunca suban el `.env`.**

---

## 5. Mejoras pendientes (en orden de prioridad)

1. **Desplegar** la web en Vercel o Cloudflare Pages y la API como función serverless, para tener una URL pública para la demo.
2. **Verificar carreras por universidad**: completar `carreras_ids` en `data/curated/universidades.csv` revisando la web de cada una.
3. **Datos de demanda oficiales**: descargar los informes de la Encuesta de Demanda Ocupacional del MTPE y llenar `demanda` en `mercado.csv`.
4. **Confirmar Beca 18** directamente en las bases de pronabec.gob.pe (hoy se tomó de Andina porque gob.pe bloqueó la lectura automática).
5. **Configurar la voz de ElevenLabs** (elegir una voz cálida en español) y probarla en un celular real.
6. **Lighthouse móvil ≥ 90** en rendimiento y accesibilidad; dividir el JS en partes si hace falta.
7. Revisar que el botón flotante de Rumbi no tape el botón «Ver videos» en pantallas pequeñas.
8. Agregar el **comparador** de hasta 3 carreras.
9. Usar **REA** para analizar sitios similares (necesita Node 24.22.1 o más reciente).
10. Ensayar la **demo de 2 minutos** y grabar un video de respaldo.

### Guion sugerido de demo (2 minutos)

1. Bienvenida: Rumbi saluda con voz.
2. Responder la guía rápido o usar el perfil de ejemplo **P03** (diseño y redes; su familia piensa que el arte no da trabajo).
3. Resultados: mostrar el semáforo y explicar el porqué.
4. *¿Vale la pena?*: gráfico costo vs. sueldo, con su fuente.
5. *¿Dónde?*: universidades de su ciudad.
6. Vista Familia: compartir por WhatsApp.
7. Preguntarle a Rumbi «¿cuánto gana un abogado?». Derecho no tiene dato, así que Rumbi se niega a inventar y manda a la fuente oficial.
