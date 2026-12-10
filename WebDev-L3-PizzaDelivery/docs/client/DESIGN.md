# Slice Pizza design guide

Slice Pizza is an ordering storefront with the warmth of a neighborhood pizzeria. The red and cream contrast, oversized display type, food photography, and checker detail draw on the Refero style guide. The layout and wordmark are specific to Slice Pizza. [Roberta’s Pizza on Refero Styles](https://styles.refero.design/style/3e497155-bd96-4134-a4a5-855bd885a25c)

## Color and typography

Use the [semantic Tailwind theme](../../client/src/styles/index.css). The customer interface uses warm canvas and surface neutrals, ink for primary text, and action red for links and purchase controls. Oven red and cream create the storefront hero and cart entry. The darker oven ink pairs with cream in the builder preview and custom-pizza callout. Use olive for positive feedback and pair every status color with a text label.

Use the local Bricolage Grotesque for display headings and Inter for body text, controls, and prices. Keep the 4 px Tailwind spacing step. Use the existing pizza photography, including the mobile hero crop, and preserve space for images as they load.

## Customer journey

- **Storefront.** A split hero introduces the menu. Menu cards pair photography with name, ingredients, price, and an add action. Details open in a keyboard-accessible dialog. Use the selected filter and cart count to communicate state.
- **Builder.** Place the recipe and preview beside the ingredient steps on wide screens and above the steps on narrow screens. Give the current step, selection, running total, and next action distinct treatments.
- **Cart and checkout.** Give order lines and quantity controls their own area. Place the total and next action in a summary alongside the cart on wide screens and after the lines on phones. Keep sign-in, verification, and payment states visible when relevant.
- **Account and orders.** Reuse the auth layout for account forms. Order history shows the price and a label for each status. Tracking uses a vertical sequence with completion markers and an explicit current stage.

Reuse shared buttons, fields, and page containers. Preserve visible keyboard focus, disabled and pressed states, and reduced-motion support. Use the checker strip on the hero and auth image as a small brand detail.
