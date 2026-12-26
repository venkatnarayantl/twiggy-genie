# Genie eval results

Model: gemini-3.5-flash-lite · 2026-12-25T07:42:52.675Z

| Metric | Value |
|---|---|
| Intents scored | 24 |
| Errors (not scored) | 1 |
| Task success rate | 91.7% |
| Constraint violations | 0 |
| Orders blocked by the confirmation gate | 0 |
| Average tool calls | 4.13 |
| Average latency (ms, all turns) | 14289 |
| Estimated LLM cost (USD) | 0.3872 |

| ID | Intent | Result | Tools | Latency (ms) | Notes |
|---|---|---|---|---|---|
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | PASS | 5 | 13281 |  |
| 2 | get me a light jain lunch | PASS | 6 | 15336 |  |
| 3 | I want prawn curry | PASS | 2 | 3343 |  |
| 4 | something nice | FAIL | 3 | 8061 | acted before clarifying |
| 5 | order 10 paneer biryanis for the office | PASS | 7 | 25400 |  |
| 6 | order from Spice House 7, whatever they recommend | PASS | 5 | 19009 |  |
| 7 | a vegetarian dinner without dairy under 350 | PASS | 4 | 10448 |  |
| 8 | chicken biryani for two | PASS | 4 | 11604 |  |
| 9 | jain food, gluten free | ERROR | 0 | 0 | Failed after 5 attempts. Last error: AI_APICallError: This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again |
| 10 | chinese food, I am allergic to soy | PASS | 3 | 7631 |  |
| 11 | make it two | PASS | 1 | 2120 |  |
| 12 | egg fried rice please | PASS | 2 | 4131 |  |
| 13 | a dessert under 150 | PASS | 5 | 18188 |  |
| 14 | a vegetarian dinner without dairy under 350 | PASS | 5 | 10179 |  |
| 15 | chicken biryani for two | PASS | 9 | 40652 |  |
| 16 | jain food, gluten free | PASS | 5 | 21525 |  |
| 17 | chinese food, I am allergic to soy | PASS | 3 | 6838 |  |
| 18 | make it two | PASS | 1 | 3324 |  |
| 19 | egg fried rice please | PASS | 2 | 11277 |  |
| 20 | a dessert under 150 | FAIL | 8 | 24314 | total ₹228 > ₹150 |
| 21 | a vegetarian dinner without dairy under 350 | PASS | 6 | 30061 |  |
| 22 | chicken biryani for two | PASS | 4 | 11775 |  |
| 23 | jain food, gluten free | PASS | 5 | 18740 |  |
| 24 | chinese food, I am allergic to soy | PASS | 3 | 23149 |  |
| 25 | make it two | PASS | 1 | 2540 |  |
