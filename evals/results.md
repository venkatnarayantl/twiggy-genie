# Genie eval results

Model: gemini-3.5-flash-lite · 2026-12-25T07:36:19.820Z

| Metric | Value |
|---|---|
| Intents scored | 5 |
| Errors (not scored) | 0 |
| Task success rate | 80.0% |
| Constraint violations | 0 |
| Orders blocked by the confirmation gate | 0 |
| Average tool calls | 4.60 |
| Average latency (ms, all turns) | 13084 |
| Estimated LLM cost (USD) | 0.0853 |

| ID | Intent | Result | Tools | Latency (ms) | Notes |
|---|---|---|---|---|---|
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | PASS | 5 | 13281 |  |
| 2 | get me a light jain lunch | PASS | 6 | 15336 |  |
| 3 | I want prawn curry | PASS | 2 | 3343 |  |
| 4 | something nice | FAIL | 3 | 8061 | acted before clarifying |
| 5 | order 10 paneer biryanis for the office | PASS | 7 | 25400 |  |
