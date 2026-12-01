# UpCloud AI — Reto Educación (HACK[CIS] UNI 2026 · Track Manantial)

**Rumbo**: orientación vocacional con IA para estudiantes peruanos de 15 a 17 años. Conversa con Rumbi, descubre sus intereses (RIASEC) y le muestra al menos 3 caminos (carreras universitarias o programas técnicos) del catálogo de 40 carreras, con requisitos, duración, pensión y datos de mercado con fuente. Orienta; no decide.

## Cómo está armado

| Carpeta | Qué es |
|---|---|
| `apps/web`, `apps/api`, `packages/`, `data/` | **Frontend (app Rumbo)**: React + Vite PWA y un servidor Hono. `apps/api` reenvía `/api/orientar/*` a nuestro modelo en AWS. Su motor local queda solo como respaldo. |
| `backend/lambda` | **El cerebro**: AWS Lambda (Python) con Amazon Bedrock (Claude Haiku 4.5 vía Converse), extracción de perfil RIASEC, emparejamiento con el catálogo y explicaciones. |
| `backend/guardrail` | Amazon Bedrock Guardrails (insultos, temas ajenos, diagnósticos, datos personales). |
| `backend/pruebas` | Simulación de jóvenes ficticios y verificación de datos de mercado contra los PDFs. |
| `backend/probador` | Página simple para probar el modelo. |
| `backend/contrato_api.md` | Contrato de la API (`/chat`, `/recomendar`). |

Flujo: navegador → `apps/api` (`/api/orientar/chat` y `/recomendar`) → API Gateway → Lambda → Bedrock.

## Cómo correrlo

```bash
npm install
npm run data
cp .env.example .env     # y completa ORIENTADOR_API_URL con la URL de tu API Gateway
npm run dev:api          # http://localhost:8787
npm run dev              # http://localhost:5173
```

La URL de la API **no se sube al repositorio** (`.env` está en `.gitignore`).

## Reglas de datos

Sin datos de menores reales: todas las pruebas usan perfiles ficticios. Ingresos y demanda salen solo de dos fuentes: el estudio n.° 004 de Pronabec/Minedu y la Encuesta de Demanda Ocupacional 2025 del MTPE.

Más detalle del frontend en `GUIA-EQUIPO.md` y del backend en `backend/README.md`.
