# Benchmark: sistemas similares y decisiones para Rumbo

Fecha: 29-11-2026. Solo revisamos páginas públicas, sin login ni scraping agresivo. Tomamos **patrones** de diseño; no copiamos código ni assets de terceros.

## Sobre REA (github.com/morluto/rea)

- Es una herramienta "Reverse Engineer Anything" (MCP + CLI `rea-agents`). Analiza binarios, apps JS/Electron, .NET, Android y sitios web, siempre de forma local y con evidencia.
- **No la pudimos ejecutar.** `npx rea-agents@latest` exige Node `>=24.22.1` (o 22.23.4+ / 26.12.1+) y esta máquina tiene **24.14.0**. Para usarla hay que actualizar Node y luego correr `npx rea-agents setup`. Ese comando modifica la configuración del agente, así que requiere aprobación del usuario. A propósito, **no** lo ejecutamos.
- Incluso funcionando, REA está pensada para apps locales y grabaciones de sesión. Para portales del Estado (Minedu, MTPE, Mineduc), lo correcto es leer sus páginas y PDF públicos, que es lo que hicimos aquí.

## Tabla comparativa

| Sistema | Qué hace bien | Qué copiamos (patrón, no código) | Evidencia |
|---|---|---|---|
| **Ponte en Carrera** (Minedu, Perú) | En "¿Dónde estudio?" muestra costo, duración e ingreso promedio por institución y carrera. Indica si la universidad tiene licencia Sunedu. Los rangos de ingreso usan los percentiles 10 y 90. | Ficha por carrera con **costo + duración + ingreso**. Rango p10–p90 en lugar de una sola cifra. Sello "licenciada" al filtrar universidades. | ponteencarrera.minedu.gob.pe · PDF "cuánto ganan" (técnicos y universitarios) · repositorio Minedu 20.500.12799/10820 |
| **Mi Carrera** (MTPE, Perú) | Cruza empleo e ingresos por carrera con datos de planilla. | Usar la fuente oficial como enlace "verifícalo aquí" cuando no tengamos el dato. | micarrera.trabajo.gob.pe (el certificado del sitio estaba vencido al revisarlo: lo enlazamos sin depender de él) |
| **Mi Futuro** (Mineduc, Chile) | Separa las herramientas por pregunta: buscador de carreras, de instituciones, de empleabilidad e ingresos, aranceles y financiamiento. | **Una pregunta = una sección**: ¿Es rentable? ¿Tiene futuro? ¿Cuánto cuesta? ¿Hay beca? Financiamiento como paso propio, no como nota al pie. | mifuturo.cl |
| **Observatorio Laboral para la Educación** (Colombia) | Pocos indicadores, siempre los mismos: ingreso promedio y **% de vinculación al empleo formal**. Diferencia acreditadas de no acreditadas. | Mostrar 2–3 indicadores fijos por carrera, con el año del dato visible. Aclarar que el dato es de enganche (primer sueldo). | mineducacion.gov.co/sistemasdeinformacion/1735 · boletines SINIDEL (DANE) |
| **College Scorecard** (EE. UU.) | Compara cada institución con la **mediana nacional** en costo, graduación e ingresos. Filtros por público/privado. | Barra "esta carrera vs. promedio de todas", más fácil de leer para los padres que la cifra sola. Filtro de **gestión pública/privada**. | collegescorecard.ed.gov |
| **Duolingo** (onboarding y mascota) | Una pregunta por pantalla. Feedback inmediato. Mascota con estados (reposo, alegría, error). Personajes con voz TTS y labios sincronizados mediante **Rive State Machine** y visemas (más de 20 bocas por personaje). Separa la pose del cuerpo de la boca. | Mascota "Rumbi" con **estados** (idle, habla, celebra, piensa), parpadeo en reposo y boca que se mueve mientras suena el audio. Una pregunta grande con opciones-botón. Celebración corta al avanzar. Para el hackathon basta con **SVG + Motion** (Rive sería la versión pro). | blog.duolingo.com/world-character-visemes |
| **Oscar AI** (Cal Poly) | Chatbot que descubre intereses con preguntas abiertas y de baja presión. | Tono sin presión: "no hay respuestas malas". Preguntas cortas. | dxhub.calpoly.edu/oscar |
| **Proyecto multiagente, 2.º lugar AWS Agentic AI Hackathon 2025** (UT Dallas) | Varios agentes especializados para decisiones académicas y de carrera. | Agentes por tema (perfil, mercado, costo, becas, familia) con un verificador de datos que impide cifras inventadas. | techcommunity.microsoft.com (artículo del equipo) |
| **EduGenAI / MajorDecisions / StudySync** (Devpost) | Chat más una **hoja de ruta** generada (cursos, pasos), que se actualiza con las respuestas. | Ruta de 12 meses accionable y personalizada según la carrera elegida. | devpost.com/software/edugenai · /majordecisions · /studysyncai-3skufi |
| **CGC-bot** (U. Illinois) y bots RIASEC académicos | Miden intereses vocacionales (modelo Holland/RIASEC) dentro de una conversación. | Agrupar los gustos del swipe en 6 "estilos" tipo RIASEC para explicar el porqué ("eres más Investigador + Social"). | sciety.org (CGC-bot) · ideals.illinois.edu |

**Lo que no encontramos:** un proyecto open source maduro que combine chatbot, RIASEC y datos laborales locales. Ese hueco es la oportunidad de Rumbo.

## Top 10 decisiones para Rumbo

1. **Una pregunta por pantalla, al estilo Duolingo.** Rumbi pregunta y el estudiante toca botones grandes. Nada de formularios largos. Máximo unas 8 pantallas antes de ver resultados, con barra de progreso.
2. **Cuatro señales directas por carrera**, con ícono y semáforo, antes de cualquier detalle:
   - **¿Es rentable?** Costo total frente a sueldo: "se paga en ≈ X meses de sueldo".
   - **¿Tiene futuro?** Demanda alta, media, baja o "sin dato".
   - **¿Paga bien?** Ingreso promedio frente al promedio de todas las carreras.
   - **¿Qué harás?** Tres verbos concretos y las herramientas que vas a manejar.
3. **Mostrar los detalles por capas.** Primero la tarjeta con las 4 señales; el porqué, los requisitos y las fuentes van en el detalle. No abrumar a un chico de 16 años.
4. **Gráficos para padres:**
   - una barra horizontal "esta carrera vs. promedio" (patrón College Scorecard);
   - el rango p10–p90 con el punto del promedio (patrón Ponte en Carrera);
   - un gráfico de costo total frente a meses de sueldo.
   Colores con semáforo accesible: siempre texto además del color.
5. **El año y la fuente siempre visibles** (patrón OLE). Si falta el dato, decir "sin dato" y enlazar a Ponte en Carrera o Mi Carrera. Nunca inventar.
6. **Mascota con voz y estados:**
   - estados idle, habla, celebra y piensa;
   - la boca se anima mientras suena el audio (ElevenLabs en el servidor, con la voz del navegador como respaldo);
   - botón para silenciar, visible y recordado.
   La voz es un plus: todo se lee también en texto.
7. **Filtro de universidades** por gestión (pública/particular), ciudad, presupuesto y carrera ofrecida. Sello de licenciamiento Sunedu. Si las notas son altas, mencionar las vías de "primeros puestos o tercio superior" con el texto "verifica en la institución".
8. **Becas cruzadas con el perfil.** Mostrar Beca 18 cuando aplique (rendimiento y presupuesto bajo), siempre con enlace a las bases oficiales y la fecha de revisión.
9. **Botón "Míralo en video".** Abre una búsqueda de YouTube como "un día estudiando {carrera} en {universidad} Perú". Es contenido real, sin alojar videos ni scraping.
10. **Modo Familia y explicación del "por qué":**
    - un resumen de 1 pantalla, con un botón para compartir por WhatsApp;
    - preguntas para conversar en casa;
    - la explicación del porqué en una frase basada en los estilos RIASEC;
    - siempre cerrar con "tú decides, Rumbi orienta".

## Fuentes

- [REA](https://github.com/morluto/rea)
- [Duolingo: World character visemes](https://blog.duolingo.com/world-character-visemes)
- [Mi Futuro (Chile)](https://www.mifuturo.cl/)
- [College Scorecard](https://collegescorecard.ed.gov/)
- [Observatorio Laboral para la Educación (Colombia)](https://www.mineducacion.gov.co/sistemasdeinformacion/1735/article-212301.html)
- [Ponte en Carrera: cuánto ganan, universitarios (PDF)](https://ponteencarrera.minedu.gob.pe/pec-portal-web/assets/archivos/cuanto-ganan-profesionales-universitarios.pdf)
- [Informe Minedu de ingresos esperados por familia de carrera](https://repositorio.minedu.gob.pe/handle/20.500.12799/10820)
- [Oscar AI (Cal Poly)](https://dxhub.calpoly.edu/oscar/)
- [EduGenAI (Devpost)](https://devpost.com/software/edugenai)
- [MajorDecisions (Devpost)](https://devpost.com/software/majordecisions)
- [StudySync AI (Devpost)](https://devpost.com/software/studysyncai-3skufi)
- [CGC-bot](https://sciety.org/articles/activity/10.31234/osf.io/upx5q)
