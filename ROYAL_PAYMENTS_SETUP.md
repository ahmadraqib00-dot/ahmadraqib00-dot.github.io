# ROYAL GAME KURDISTAN — Coins and payments setup

## What this adds
Run `supabase/royal_store.sql` AFTER `supabase/schema.sql` in the dedicated ROYAL GAME Supabase project. It creates:
- One secure coin wallet per signed-in player.
- An immutable coin ledger.
- Coin package and cosmetic catalog tables.
- Pending payment orders.
- Atomic one-time cosmetic purchases using `royal_buy_store_item(item_id)`.
- A service-role-only, idempotent `royal_finalize_coin_order(order_id, provider_transaction_id)` function for trusted payment webhooks.

## Important: not live payments yet
The SQL does not connect a payment provider and does not itself charge a card or credit coins from a browser. A server-side Edge Function must create the provider transaction, verify the provider callback/status, and then call `royal_finalize_coin_order`. Never put a Supabase service-role key, merchant password, signing secret, or API secret in website JavaScript.

## Recommended Iraqi payment onboarding
1. Apply for a merchant account with a local provider first. FastPay's official website says merchant registration and API credentials are required; its integration guidance requires server-side transaction validation and IPN notifications: https://www.fast-pay.iq/integrate-web
2. Qi Card offers an online gateway for Visa/Mastercard and SuperQi with hosted/SDK payment flows: https://developers-gate.qi.iq/docs/getting-started/payment-gateway-intro
3. ZainCash is another wallet option with official gateway documentation: https://docs.zaincash.iq/

Do not assume Google Pay / Apple Pay are enabled just because the site has a card gateway. Google lists Iraq for online/app payments with participating merchants, but availability depends on the gateway and issuer: https://support.google.com/googlepay/answer/12429287. Apple Pay's published supported-country list does not currently include Iraq: https://support.apple.com/en-ae/102775. For native mobile apps, virtual coin sales must also follow Google Play Billing and Apple In-App Purchase rules.

## Required project connection
A dedicated Supabase project for ROYAL GAME KURDISTAN is required. Do not reuse the separate KRDCinama project.
After creating it and running both SQL files, provide only:
- Project URL
- Public publishable/anon key

Never send:
- service_role key
- database password
- merchant API secret
- OTP or login password

## Launch checklist
- Configure Supabase Auth (email or supported sign-in).
- Deploy server-side payment Edge Functions and set secrets in Supabase, not GitHub.
- Complete merchant onboarding and obtain sandbox/live credentials.
- Verify webhooks and payment status server-side before crediting coins.
- Connect wallet/catalog UI to authenticated Supabase reads and RPC.
- Test duplicate callbacks, failed payments, refunds, insufficient balance, and account ownership before launch.

 
## QiCard integration plan (ROYAL GAME)
QiCard's official gateway uses a hosted payment page. The merchant backend creates a payment with `POST /api/v1/payment`, receives a `formUrl`, and redirects the customer there. The browser redirect is not proof of payment: only a verified QiCard webhook plus a server-side status check may call `royal_finalize_coin_order`.

Official developer references:
- Introduction and requirements: https://developers-gate.qi.iq/docs/getting-started/payment-gateway-intro
- Create Payment: https://developers-gate.qi.iq/docs/api-endpoints/create-payment
- Webhook setup and signature verification: https://developers-gate.qi.iq/docs/webhook-guide/webhook-setup

The QiCard backend requires a Merchant Terminal ID and API credentials from the acquirer. Webhook signature verification requires QiCard's RSA public key. Store all of these as Supabase Edge Function secrets only; never in `index.html` or `app.js`.

### Order creation
After applying this SQL update, an authenticated player can call `royal_create_coin_order(package_id)`. The database selects the package's active coin quantity and IQD price and creates a pending QiCard order. The client cannot set its own amount or coin count. A trusted Edge Function must then create the QiCard payment and associate the returned `paymentId` with that order.

### Still required before real purchases
1. A dedicated ROYAL GAME Supabase project, with `schema.sql` and `royal_store.sql` executed.
2. Supabase project URL and public anon/publishable key for the website.
3. QiCard merchant onboarding and sandbox credentials (Terminal ID, API username/password).
4. QiCard RSA public key for webhook verification.
5. Deployed Edge Functions for create-payment and webhook handling, followed by sandbox tests and live approval.

Until these are supplied and tested, the store must continue to show that payments are not active. Do not accept transfers or credit coins manually based only on screenshots or customer-submitted transaction IDs.
