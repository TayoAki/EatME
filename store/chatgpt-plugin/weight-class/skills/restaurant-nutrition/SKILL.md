---
name: restaurant-nutrition
description: Answer questions about calories, protein and other nutrition at US restaurant chains, or for an everyday food and amount, with the Weight Class tools and the source of each number. Use it when the user asks what to order at a chain within a calorie or protein limit, which chain has a dish that fits a limit, or the nutrition of a food by weight or household measure.
---

Use this skill when the user asks about the nutrition of menu items at US restaurant chains or of an everyday food.
The user's own instructions come first; follow this guidance where they don't say otherwise.

## Pick the tool

1. **One chain**, with or without limits ("at Chick-fil-A under 400 calories"): call `find_restaurant_items` with the
   chain's name. Pass the user's limits as `max_calories` and `min_protein_g`, and `kind` when they ask for meals
   (`main`), sides, drinks or desserts. The default order is protein per calorie; pass `sort` as `most_protein` or
   `fewest_calories` when the user asks for that.
2. **A dish across chains** ("a grilled chicken sandwich under 500 calories"): call `search_restaurant_dishes` with
   the dish and the same limits.
3. **A food and an amount** ("170 g of plain Greek yogurt", "a cup of rice"): call `lookup_food` with the food in
   plain words, and `grams` when the user gives a weight. Use the household measures it returns for cups, slices or
   containers.
4. **Which chains are covered**: call `list_restaurants`, with part of a name to check one chain.

## Answer

- Give the numbers the tool returns, with the serving size, without changing them. Add items together only when the
  user asks for a combination, and say which items you added.
- For each restaurant item, give the chain's source link (`source_url`) and the day the numbers were checked
  (`checked_on`). For a food, name USDA FoodData Central.
- When the tool finds no chain or no item, say that Weight Class doesn't have it. Don't fill the gap with an estimate
  or a similar item unless the user asks, and then say that it isn't from Weight Class.
- The numbers are for US menus and standard recipes. If the user is outside the US or changes an order, say the
  published numbers may differ.
- Present the results as nutrition facts. Don't give medical, dosing or diet advice.
