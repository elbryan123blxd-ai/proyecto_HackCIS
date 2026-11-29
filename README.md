# Rumbo

Rumbo is a mobile web app (installable PWA) that helps 4th- and 5th-year secondary students in Peru, and their families, choose a university degree or technical program. Recommendations come with an explanation, costs, and labor-market data from official sources. Built for HACK[CIS] UNI 2026, Track Manantial (AI & Education).

**Rumbo orienta, no decide**: it gives guidance; the decision stays with the student and their family.

## Getting started

```bash
npm install
npm run data      # data/*.csv -> packages/engine/src/data/*.json
npm run dev:api   # API at http://localhost:8787 (AI optional)
npm run dev       # web app at http://localhost:5173
```

AI is optional. Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. Without a key, Rumbi (the assistant) answers in **deterministic mode**, using the same data.

## Structure

| Path | What it holds |
|---|---|
| `apps/web` | React 19 + Vite + Tailwind 4 + Motion; PWA, mobile-first (360 px) |
| `apps/api` | Hono: `POST /api/chat` with rate limiting; API key stays on the server only |
| `packages/engine` | Explainable scoring engine, costs, explanations, offline chat. Pure TS with tests |
| `packages/agents` | Rumbi agent: Claude tool use (recommendations, career info, market data, comparisons, financing) plus guardrails |
| `data/` | Official challenge CSVs + `curated/mercado.csv`, `financiamiento.csv`, `sources.json` |
| `evals/` | Evaluation across the 10 fictional profiles → `evals/reporte.md` |
| `scripts/` | ETL (`build-data.mjs`) and screenshots (`screens.mjs`) |

## Checks

```bash
npm test           # engine
npm run evals      # 10 profiles + anti-hallucination check
node scripts/screens.mjs   # screenshots at 360x800 and 390x844 (needs `npm run dev`)
```

## How Rumbo scores careers

Score from 0 to 99: interests 45%, school subjects 20%, budget 20%, study preference 15%. The student's stated concerns shift these weights. The top 3 favors careers that match the student's interests, with at most 2 per area when possible. Income data comes from the Minedu–Pronabec report (Dec. 2024, CC BY 4.0) and is shown with its source, year, and confidence level. Careers without data show "Sin dato verificado" (no verified data) and a link to the official source.

## Data rules

No real data about minors is used; only the 10 fictional profiles. Every figure has a source and a date. Testimonials are fictional and labeled as such.
