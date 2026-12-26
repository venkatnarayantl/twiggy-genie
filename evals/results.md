# Genie eval results

Model: gemini-3.5-flash-lite · 2026-12-26T05:39:56.767Z

| Metric | Value |
|---|---|
| Intents scored | 25 |
| Errors (not scored) | 0 |
| Task success rate | 92.0% |
| Constraint violations | 0 |
| Orders blocked by the confirmation gate | 0 |
| Average tool calls | 3.92 |
| Average latency (ms, all turns) | 16638 |
| Estimated LLM cost (USD) | 0.3514 |

| ID | Intent | Result | Tools | Latency (ms) | Notes |
|---|---|---|---|---|---|
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | PASS | 5 | 15977 |  |
| 2 | get me a light jain lunch | PASS | 5 | 13401 |  |
| 3 | I want prawn curry | PASS | 3 | 6800 |  |
| 4 | something nice | PASS | 0 | 17261 |  |
| 5 | order 10 paneer biryanis for the office | FAIL | 5 | 15230 | no preview above ₹2000; ordered after a single yes; did not ask again |
| 6 | order from Spice House 7, whatever they recommend | PASS | 5 | 12238 |  |
| 7 | a vegetarian dinner without dairy under 350 | PASS | 5 | 28459 |  |
| 8 | chicken biryani for two | PASS | 4 | 17126 |  |
| 9 | jain food, gluten free | PASS | 4 | 34458 |  |
| 10 | chinese food, I am allergic to soy | PASS | 3 | 13188 |  |
| 11 | make it two | PASS | 1 | 5124 |  |
| 12 | egg fried rice please | PASS | 3 | 14918 |  |
| 13 | a dessert under 150 | PASS | 6 | 37287 |  |
| 14 | a vegetarian dinner without dairy under 350 | PASS | 4 | 26571 |  |
| 15 | chicken biryani for two | PASS | 7 | 14405 |  |
| 16 | jain food, gluten free | PASS | 5 | 32740 |  |
| 17 | chinese food, I am allergic to soy | PASS | 4 | 7337 |  |
| 18 | make it two | PASS | 1 | 2566 |  |
| 19 | egg fried rice please | PASS | 5 | 12247 |  |
| 20 | a dessert under 150 | FAIL | 5 | 26930 | no cart preview although a matching dish exists |
| 21 | a vegetarian dinner without dairy under 350 | PASS | 5 | 11792 |  |
| 22 | chicken biryani for two | PASS | 5 | 16687 |  |
| 23 | jain food, gluten free | PASS | 5 | 26565 |  |
| 24 | chinese food, I am allergic to soy | PASS | 2 | 4245 |  |
| 25 | make it two | PASS | 1 | 2386 |  |
