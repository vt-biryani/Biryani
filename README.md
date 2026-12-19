# MRK Biryani POS

A responsive point-of-sale starter for MRK Biryani, built with React, TypeScript and Vite.

## Current starter features

- POS layout with dark sidebar, white workspace and orange accents
- Menu search and category filters
- Cart quantity controls and order summary
- Dine-in / takeaway selection
- Table selection for dine-in
- Cash, UPI and card method selection
- INR formatting using Indian locale
- Demo checkout flow (does not save orders or process payments)

## Run locally

```bash
npm install
npm run dev
```

## Next integration steps

1. Connect the Supabase project URL and publishable key through environment variables.
2. Create database tables and Row Level Security policies.
3. Add authentication and staff roles.
4. Persist menu items, orders, order lines and payments.
5. Add kitchen display, GST invoice rules and reporting.

Never put a Supabase service-role key in frontend code.