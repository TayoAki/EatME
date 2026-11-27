---
path: /ai-assistants
title: Weight Class for AI assistants
description: Add Weight Class to Claude, ChatGPT or Le Chat to look up restaurant nutrition from each chain's own numbers, and everyday foods from USDA FoodData Central. Free, read-only, no account.
updated: 2026-11-27
eyebrow: AI assistants
---

**In short:** Weight Class has a free, read-only MCP server that AI assistants such as Claude, ChatGPT and Le Chat can use to answer nutrition questions with published numbers: restaurant items from each chain's own nutrition information, and everyday foods from USDA FoodData Central. It needs no account and doesn't keep what you ask.

The server's address: **`{{site}}/api/mcp`**

## What you can ask

- "What are the highest-protein things at Chick-fil-A under 400 calories?"
- "Which Starbucks drinks have the most protein per calorie?"
- "Find me a grilled chicken sandwich under 500 calories at a fast-food chain."
- "How many calories and how much protein are in 170 g of plain nonfat Greek yogurt?"

## The tools

| Tool | What it does |
| --- | --- |
| `list_restaurants` | The chains Weight Class has, with how many items each and the guide they come from |
| `find_restaurant_items` | One chain's items, filtered by calories, protein and kind (meal, side, drink, dessert or extra) and sorted by protein per calorie, most protein or fewest calories |
| `search_restaurant_dishes` | A dish by name across every chain, with the same filters |
| `lookup_food` | A USDA food per 100 g, per household measure and for a weight you give |
| `search` and `fetch` | The same data in the two-tool form ChatGPT's connectors and deep research use: `search` returns results with a page to cite, `fetch` the full numbers of one |

All six only read: none of them changes anything. Every restaurant result carries the page its numbers come from and the day they were checked.

## Add it to Claude

1. In Claude, open **Customize → Connectors**, choose **+ Add**, then **Add custom connector**.
2. Name it "Weight Class", paste `{{site}}/api/mcp` as the URL, choose **Continue**, then **Add**.

On Team and Enterprise plans, an owner adds it first (Organization settings → Connectors → Add → Custom → Web), and members then connect it from Customize → Connectors. The Free plan can have one custom connector. ([Claude's help](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp))

## Add it to ChatGPT

1. On chatgpt.com, open **Plugins**, choose **+**, then **Add custom MCP server**.
2. Name it "Weight Class", paste `{{site}}/api/mcp` as the connection URL, set authentication to none, read the warning and choose **Create as a plugin**.

Custom MCP servers work on the web on ChatGPT's Pro, Business, Enterprise and Edu plans. ([OpenAI's help](https://help.openai.com/en/articles/12584461-developer-mode-apps-and-full-mcp-connectors-in-chatgpt-beta))

## Add it to Le Chat

1. In Le Chat, open **Connectors**, choose **+ Add Connector**, then the **Custom MCP Connector** tab.
2. Name it "Weight Class", paste `{{site}}/api/mcp` as the server URL and choose **Connect**.

Only the account's administrator can add one; on the Free, Pro and Student plans, that's the account owner. ([Mistral's docs](https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors))

Other assistants and apps that connect to remote MCP servers by URL (Streamable HTTP, no sign-in) can use the same address.

## What the server receives and keeps

The assistant sends the words the tools need: a chain's name, a dish, a food and the limits you set. Weight Class uses them only to answer, doesn't store them and can't link them to you. The server's log keeps the tool that was used, how many results it returned and the name the assistant's app gives itself, and the IP address a request comes from (usually the assistant's own server) is held briefly in memory to limit how often requests can be made. Your conversation stays with your assistant, under its own privacy policy. The details are in the [Privacy Policy](/privacy#ai-assistants).

## Where the numbers come from

Restaurant items: [how we get the restaurant numbers](/restaurants/how-we-get-the-numbers). Foods: USDA FoodData Central (FNDDS), which is in the public domain. They are general nutrition facts, not medical advice.

## Help

Questions, or a number that looks wrong: [support@ugcmediakits.com](mailto:support@ugcmediakits.com).
