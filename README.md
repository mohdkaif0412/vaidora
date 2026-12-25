# Velmeda

A medical store website for India: a 3D storefront, online ordering with pharmacist-checked prescriptions, and an admin panel.

Next.js 16 (App Router), TypeScript, Tailwind 4, React Three Fiber, GSAP, Supabase, Razorpay.

## Run it locally

You need Node 24 and Docker.

```sh
npm install
npm run db:start              # local Supabase; the first run downloads several GB
cp .env.example .env.local    # fill in the Supabase values from: npm run db:status
npm run db:reset              # applies migrations and loads 40 demo products
npm run owner:create -- --email you@example.com --name "Your Name"
npm run dev                   # http://127.0.0.1:3100
```

- The owner script asks for a password (12+ characters). There is no default. If the owner is also a registered pharmacist, add `--reg-no "..."`.
- `db:reset` erases the local database. It stops if it finds real accounts, unless you add `-- --force`.
- Local emails, including sign-in codes, appear at http://127.0.0.1:54324. The database browser is at http://127.0.0.1:54323.

## Environment variables

| Name | Needed | What it is |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yes | Public address, no trailing slash |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | From Supabase, Project settings, API keys |
| `SUPABASE_SECRET_KEY` | Yes | Server only. Bypasses row level security |
| `NEXT_PUBLIC_PHONE_OTP_ENABLED` | No | `true` once an SMS provider is connected in Supabase Auth |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | For online payment | All three, or "Pay online" stays off |
| `EMAIL_PROVIDER`, `EMAIL_FROM`, `RESEND_API_KEY` | For order emails | `resend` in production, `mailpit` locally, blank keeps messages queued |
| `CRON_SECRET` | In production | Protects `/api/cron` |

## Deploy

**Supabase**
1. Create a project, then `npx supabase login`, `npx supabase link` and `npx supabase db push --remote` (without `--remote` it only touches your local copy). This does not load demo data. To load it on a trial project, run `supabase/seed.sql` in the SQL editor.
2. If you skip the demo data, add one `store_settings` row, your categories and your brands before the first build. The seed file shows the shape.
3. Authentication, URL configuration: set your site address.
4. On Supabase's free email service, customers get a sign-in link, only your own team's addresses receive it, and the wording can't be changed. For real customers, connect your own SMTP server, then paste `supabase/templates/code.html` into both "Magic link" and "Confirm signup" to send 6-digit codes. Set the code length to 6.
5. Authentication, Passwords: minimum length 12.
6. Put the project's keys in `.env.local` and run `npm run owner:create`.

**Vercel**
1. Import the repository and add the environment variables above. The build reads the database, so set them first.
2. `vercel.json` runs `/api/cron` once a day for refill reminders and any email that failed to send.

**Razorpay**
1. Start with test keys. Add a webhook to `https://your-site/api/razorpay/webhook` for `payment.captured`, `payment.failed`, `refund.processed` and `refund.failed`.
2. Make a test payment and a test refund before switching to live keys.

## Replace the placeholders

| What | Where |
|---|---|
| Address, phone, WhatsApp, hours, drug licence, GSTIN, pharmacist | Admin, Store details. Tick "These are the store's real details" to remove the sample marking |
| Demo products, brands and stock | Admin, Products (export, edit, import CSV) and Inventory. Archive every "(Demo)" item |
| Delivery areas, coupons, FAQ, banners | Admin |
| Policy pages | `src/lib/i18n/pages.ts` |
| Hindi wording | `src/lib/i18n/` |
| 3D models | `src/components/three/`. Then, with the site running, `npm run stills` and `npm run packs` refresh the fallback pictures and product photos |
| Colours | `src/app/globals.css` for the site, `src/lib/themes.ts` for each category |

## Before you launch

- Ask your drug inspector or a lawyer to confirm the rules for selling and delivering medicines online in your state.
- Have a pharmacist confirm every product's schedule, and read the Hindi medicine and safety text.
- Have an accountant confirm GST rates, HSN codes, the invoice layout and how to treat delivery charges.
- Have someone review the policy pages. They are plain-language samples.

## How the safety rules are enforced

The rules are database triggers, so they hold for every code path, including the server's own privileged one.

- **Schedule X** can't enter a cart or an order.
- **Schedule H and H1** orders can't reach Confirmed until a registered pharmacist approves each item against a valid prescription for the same customer.
- **Stock** is held in the checkout transaction, earliest expiry first. Expired batches are skipped, and checked again at packing.
- **Prices** come from the database. The checkout total is worked out by the same function that places the order.
- **Prescription medicines** can't be featured, linked to a banner or discounted.
- **Prescription files** are private. Links last 60 seconds and open only for the customer, pharmacists and owners.

A banner's free text can't be checked automatically, so don't name prescription medicines in it.

## Checks

```sh
npm run typecheck && npm run lint
npm run db:test                            # 85 database rule tests
npm run build && npm run test:e2e          # browser tests; local Supabase only
```

The online payment test needs a stand-in for Razorpay. Run `node tests/razorpay-stand-in.mjs`, then start both the site and the tests with
`RAZORPAY_API_URL=http://127.0.0.1:3199 RAZORPAY_KEY_ID=rzp_test_standin RAZORPAY_KEY_SECRET=standin_secret RAZORPAY_STAND_IN=1`.

## Layout

```
supabase/migrations   schema, safety rules, functions, access policies
supabase/tests        database tests
src/app/(store)       storefront, English at / and Hindi at /hi
src/app/admin         admin panel
src/components/three  3D models, scenes and the shared canvas
src/lib               auth, cart, payments, email, translations
tests                 Playwright tests
```
