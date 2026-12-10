# Client Roadmap

Public staging acceptance is the next client milestone. The [project roadmap](../ROADMAP.md#next-milestone-public-staging-acceptance) covers deployment and shared acceptance criteria. The [design guide](DESIGN.md) describes the storefront layouts and interaction patterns.

## Next milestone

- [ ] Open `/admin/login`, `/orders/:id`, and `/reset-password` directly on the staging frontend. Confirm that deep links load the app and that protected screens require the correct session.
- [ ] On desktop and mobile, add a menu pizza and a custom pizza to the same cart. Verify that back navigation preserves the recipe in the builder and that the cart can recover from a stock change.
- [ ] Register, open the email verification link, and resume checkout with the same session. Complete password recovery through the emailed link.
- [ ] Complete a PayU sandbox payment and return to tracking. Verify that the displayed total matches checkout and that the page shows pending confirmation, the fulfilment timeline after payment, and an expired reservation on a separate canceled order.
- [ ] Update an order in the admin dashboard and verify that the customer sees the change on the tracking page. Repeat with Socket.IO blocked and check that order history also refreshes.
- [ ] Use a keyboard to open and dismiss the menu details dialog, complete the pizza builder, and reach the cart controls. Check visible focus, readable status labels, and narrow-screen layouts. [Interaction guidance](DESIGN.md#customer-journey)

## Implemented and exercised locally

The recorded browser checks cover a mixed cart, builder back navigation, stock conflict recovery, email verification, password reset, and the admin sign-in flow. The PayU return and live and polling-based order tracking were also exercised locally. [Acceptance results from 2026-11-30](../IMPLEMENTATION_PLAN.md#acceptance-checks-on-2026-11-30)
