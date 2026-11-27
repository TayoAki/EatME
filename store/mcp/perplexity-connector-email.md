# Perplexity connector proposal (draft to send)

Perplexity takes connector proposals through a Google Form that needs a Google sign-in
(pplx.ai/connector-form-submission). Its help article (perplexity.ai/help-center, "Submit a connector proposal",
read 27 November 2026) asks for the company and website, the product, a short description of the connector, the
customer problem or use case, links to API, developer or security docs, and a contact. This email has the same
facts for connectors@perplexity.ai. Send it from the support inbox, or paste the answers into the form, changing any
wording you like. Then log it in `submissions-log.json`.

A listing isn't guaranteed: Perplexity says it reviews proposals and picks connectors. Until then, Pro, Max and
Enterprise users can add the server themselves (`/ai-assistants`, Perplexity section).

---

**To:** connectors@perplexity.ai
**Subject:** Connector proposal: Weight Class, restaurant nutrition (remote MCP server, no sign-in)

Hello,

We'd like to propose Weight Class as a Perplexity connector.

**Company and website:** Weight Class, https://api-production-174d.up.railway.app

**Product:** Weight Class is a calorie counter for iPhone. Its MCP server is free and read-only, and it needs no
account.

**The connector:** a remote MCP server at https://api-production-174d.up.railway.app/api/mcp (Streamable HTTP, no
authentication), listed in the official MCP Registry as `io.github.TayoAki/weight-class`. It has six read-only tools:
`list_restaurants`, `find_restaurant_items`, `search_restaurant_dishes`, `lookup_food`, and `search` and `fetch`.

**Use case:** people ask what to order at a chain within a calorie or protein limit ("the highest-protein things at
Chick-fil-A under 400 calories"), which chains have a dish that fits ("a grilled chicken sandwich under 500
calories"), or the numbers for a food and an amount. The server answers with each chain's own published nutrition
numbers (15,171 items at 100 US chains), with the page they come from and the day they were checked, and with USDA
FoodData Central for everyday foods. When it doesn't have a chain or an item, it says so instead of estimating.

**Docs:**
- Setup for every assistant and the tools: https://api-production-174d.up.railway.app/ai-assistants
- How the restaurant numbers are collected and checked: https://api-production-174d.up.railway.app/restaurants/how-we-get-the-numbers
- What the server receives and keeps: https://api-production-174d.up.railway.app/privacy#ai-assistants
- Terms: https://api-production-174d.up.railway.app/terms

**Security and data:** there is no sign-in and no user data. The server doesn't store questions; its log keeps the
tool used, the number of results and the name the client gives itself. It limits requests per IP address, held
briefly in memory, and caps request bodies at 64 KB.

**Contact for partnership and technical questions:** Weight Class support, support@ugcmediakits.com

Thank you,
Weight Class
