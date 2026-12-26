# Leadership integrity tools

Nomad Consulting tools for helping nonprofit boards identify and address Machiavellian leadership conditions. Published with the site at `/mach-iv/` (Mach IV self-reflection) and `/mach-iv/board-assessment.html`. Both pages are static HTML, run entirely in the browser, and save or send nothing.

| File | What it is |
| --- | --- |
| `index.html` | Mach IV self-reflection: the 20 published items, 7-point scale, correct reverse scoring, score range 20 to 140, no categories. For personal insight only. |
| `board-assessment.html` | Board governance risk assessment: Module A (20 governance safeguards), Module B (360 summary), Module C (10 people-data signals), critical overrides, and a risk tier from 1 to 4 with next steps. |
| `scoring.js` | All scoring rules in one place, shared by both pages and the tests. |
| `PLAN.md` | The full Machiavellianism Risk Assessment and Intervention Plan: research basis, guardrails, modules, thresholds, tiered interventions, SMART timeline, and sources. |
| `../../tests/mach-iv-scoring.test.mjs` | Automated tests for the scoring rules (kept outside the published site folder). |
| `styles.css`, `assets/` | Nomad Consulting brand styles (Navy #003766, Midnight #00172C, Gold #FFB300, Sand #F4F1EA) and logo. |

## Ground rules

- Never use the Mach IV page, or any personality scale, to hire, promote, discipline, or remove anyone.
- The board, not the executive, owns the assessment and its results.
- Describe structures and behavior, never character.
- Signs of fraud, diversion of assets, harassment, or retaliation go to outside counsel.
- Thresholds are provisional. Recalibrate after 20 completed assessments.

## Run the tests

Requires Node 18 or newer.

```
node --test tests/mach-iv-scoring.test.mjs
```

## Licensing note

The Mach IV items come from Christie and Geis (1970), *Studies in Machiavellianism*. They are widely treated as free for non-commercial research and self-reflection. Get permission before any commercial or high-stakes use.
