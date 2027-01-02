# Project memory

## Product intent & audience

- DEVITEX: e-commerce storefront for sarees and fashion apparel.
- Target audience: shoppers browsing/buying ethnic wear (sarees) and fashion items online.
- Has an admin-side flow: an admin dashboard accessible only to signed-in admin accounts (entry via account/profile menu after sign-in; option hidden for non-admin users).

## Brand personality & voice

- Inferred retail tone: inviting, product-forward; emphasize fabric, craftsmanship, and style.

## Visual design & UX direction

- Built with Vite + React.
- Expected storefront patterns: product grid/catalog, product detail views, cart, and navigation suited to category browsing (sarees, fashion).
- Header includes an account/profile button that serves as entry point to account and admin dashboard flows.

## Decisions, constraints & rationale

- No `.bolt/prompt` present; no explicit global user instructions stored.
- Admin dashboard access is gated behind authentication and admin role; secure storage/credentials referenced but no values stored.

## Open questions & assumptions

- Backend/checkout specifics unknown — assume client-side or placeholder until clarified.
- Brand assets, exact color palette, and typography not yet established.
- Scope of features (payments, auth details, admin capabilities) not yet confirmed.