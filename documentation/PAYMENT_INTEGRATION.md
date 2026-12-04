# OUR PEOPLE — Payment Integration

> **Status:** the system runs in **sandbox mode**. No live provider has been connected or tested. The live adapters must be matched to the documentation your approved provider gives you, then tested in that provider's own sandbox before going live.

## Principles

- Card details are entered only on the **provider-hosted checkout**. This system never receives, logs or stores card numbers or CVV codes (only brand and last four digits, if the provider reports them).
- A browser redirect never marks a donation successful. Only a **signed webhook** or a **server-to-server status query** does.
- Every webhook event ID is processed once (`payment_webhooks` unique key).
- The confirmed amount and currency must match the donation, otherwise it is marked failed and logged for review.
- The donation row is locked (`SELECT … FOR UPDATE`) during every state change, inside a PostgreSQL transaction.

## PayHere (Sri Lanka) — `PayHereGateway` (preferred for LKR)

Implemented from PayHere's official documentation (support.payhere.lk: *Checkout API*, *Retrieval API*, *Refund API*). Set `PAYMENT_GATEWAY=payhere`.

| Step | What happens |
|---|---|
| 1 | `POST /donations/create` stores a `pending` donation. PayHere requires phone, address and city, so the form asks for them. Campaign gifts must be in the campaign's currency. |
| 2 | The browser goes to `GET /payments/payhere-checkout?reference=…&token=…`. This page builds the official form and POSTs it to `https://sandbox.payhere.lk/pay/checkout` (sandbox) or `https://www.payhere.lk/pay/checkout` (live). Our donation reference is PayHere's `order_id`. |
| 3 | `hash = UPPER(md5(merchant_id + order_id + amount + currency + UPPER(md5(merchant_secret))))`, amount with 2 decimals and no thousands separator. It is computed on the server; the merchant secret never reaches the browser. The `token` (HMAC of the reference) stops anyone else from opening a donor's checkout page. |
| 4 | PayHere POSTs `application/x-www-form-urlencoded` to the notify URL `POST /payments/payhere-notify`. We check `merchant_id`, then `md5sig = UPPER(md5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + UPPER(md5(merchant_secret))))`. |
| 5 | `status_code` 2 → successful, 0 → pending, -1 → cancelled, -2 → failed, -3 (chargeback) → refunded. Each `(payment_id, status_code)` is processed once. Amount and currency must equal the donation or it is marked failed for review. |
| 6 | On success: `verified_at` and `paid_at` are set, the receipt number is assigned, the PDF receipt is emailed, and campaign totals (SQL aggregation of verified donations) change immediately. |
| 7 | PayHere sends no status to `return_url`. The success page polls `GET /payments/verify-payment`, which reads our database and, if `PAYHERE_APP_ID`/`PAYHERE_APP_SECRET` are set, asks PayHere's **Retrieval API** (`/merchant/v1/payment/search?order_id=`). It shows "confirming" until a verified result exists. |

**Refunds** use PayHere's **Refund API** (`POST /merchant/v1/payment/refund` with `payment_id`, `description`, optional `amount`). The database changes only when PayHere answers `status: 1`. Without API credentials the refund button returns an error and nothing changes. Admins can never mark a payment successful by hand.

### What you must supply (never commit these)

| Variable | Where to get it |
|---|---|
| `PAYHERE_MERCHANT_ID` | PayHere portal → Settings → Domains & Credentials (sandbox account for testing, live account for production) |
| `PAYHERE_MERCHANT_SECRET` | Integrations → *Add Domain/App* → register the domain that serves `/payments/payhere-checkout` (the API domain). Approval can take up to 24 hours. Each domain has its own secret. |
| `PAYHERE_APP_ID`, `PAYHERE_APP_SECRET` | Optional: Settings → API Keys (Retrieval + Refund APIs). Live use needs your server IP whitelisted by PayHere. |
| `PAYHERE_NOTIFY_URL` | Optional override. PayHere **cannot reach localhost**: for local sandbox tests expose the API with a tunnel and put its public `…/api/payments/payhere-notify` URL here. In production leave empty (uses `API_URL`). |
| `PAYHERE_CURRENCIES` | `LKR` (add `USD` only if enabled on the merchant account). |

### Testing PayHere

1. Create a PayHere **sandbox** merchant account and register your domain to get the sandbox secret.
2. Set `PAYMENT_GATEWAY=payhere`, `PAYMENT_MODE=sandbox` and the sandbox credentials.
3. Make a donation, pay with a PayHere sandbox test card, and confirm the notify call arrives (row in `payment_webhooks`, donation `successful`).
4. Also test cancel, a declined card, a duplicate notification, and a refund.
5. Switch to the live merchant ID/secret and `PAYMENT_MODE=live` only after that.

## Flow

1. `POST /donations/create` validates input and stores a `pending` donation.
2. The server calls the gateway's `createCheckoutSession`; status becomes `processing`.
3. The donor pays on the hosted page.
4. The provider calls `POST /payments/webhook` with a signature.
5. On success: status `successful`, receipt number assigned, recurring plan recorded (monthly), receipt emailed with PDF.
6. The success page calls `GET /payments/verify-payment`, which also queries the provider if the webhook has not arrived.

## Status transitions

| From | Allowed to |
|---|---|
| pending | processing, successful, failed, cancelled |
| processing | successful, failed, cancelled |
| failed / cancelled | processing (retry), successful |
| successful | refunded, partially_refunded |
| partially_refunded | refunded, partially_refunded |
| refunded | none |

Late or out-of-order events that would break these rules are recorded as `ignored_transition` and change nothing.

## Built-in sandbox

With `PAYMENT_MODE=sandbox`, `/payments/sandbox-checkout` acts as the provider. It keeps its own session files (`backend/storage/sandbox`), offers success / decline / cancel, and reports results only through a signed webhook. Receipts and the admin panel label these as sandbox. **The endpoint is disabled in live mode.** Anyone who can reach a sandbox server can "pay" without paying, so never present a sandbox deployment as a real donation site.

## Webhook signature (approved_provider adapter)

Header: `X-CP-Signature: t=<unix time>,v1=<hex HMAC-SHA256(PAYMENT_WEBHOOK_SECRET, "<t>.<raw body>")>`. Timestamps older than `PAYMENT_WEBHOOK_TOLERANCE` seconds (default 300) are rejected.

```json
{
  "id": "evt_123",
  "type": "payment.succeeded",
  "data": {
    "reference": "CP-261127-ABCDEFGHJK",
    "session_id": "cs_...",
    "transaction_id": "txn_...",
    "amount": "50.00",
    "currency": "GBP",
    "payment_method": "card",
    "card_brand": "visa",
    "card_last4": "4242"
  }
}
```

Event types: `payment.succeeded`, `payment.failed`, `payment.cancelled`, `refund.succeeded` (with `refunded_amount`, the cumulative total refunded).

## Generic live contract (`ApprovedGateway`)

This is a placeholder contract. **Change the paths, fields and signature scheme in `ApprovedGateway.php` to match your provider.**

| Call | Request |
|---|---|
| `POST {PAYMENT_API_BASE_URL}/checkout/sessions` | merchant_id, reference, amount, currency, customer, recurring, success_url, cancel_url, notify_url → `{id, url}` |
| `GET /checkout/sessions/{id}` | → `{status, reference, transaction_id, amount, currency}` |
| `POST /refunds` | transaction_id, amount, currency, reason → `{id, status}` |

Authentication: `Authorization: Bearer PAYMENT_SECRET`.

## OnePay (`OnePayGateway`)

Select with `PAYMENT_GATEWAY=onepay`. In sandbox mode it uses the built-in sandbox. For live use, **the request fields, hash formula, callback signature header and status codes in the code are assumptions** that must be confirmed against OnePay's merchant documentation. Still to do before go-live:

- Confirm the session request and hash composition.
- Confirm callback verification and status values.
- Implement `retrievePayment` with OnePay's transaction status API (it currently returns nothing in live mode, so only callbacks confirm payments).
- Refunds are recorded as `manual`: process them in the OnePay portal.

Webhook URL: `https://your-domain/.../backend/api/payments/webhook?gateway=onepay`.

## Monthly donations

The system records a `recurring_donations` row after the first verified monthly payment. **Charging the later months is the provider's job**, and handling the provider's renewal webhooks (creating a new donation record per charge) is **not yet implemented** because the event format depends on the provider. Before enabling monthly giving live, implement that handler, or set `PAYMENT_RECURRING_ENABLED=false`. Cancelling a plan must also be done at the provider.

## Currencies

`PAYMENT_CURRENCIES` (or `ONEPAY_CURRENCIES`) controls the dropdown; list only currencies your merchant account supports. The original amount and currency are always stored. Dashboard totals use `BASE_CURRENCY` with the rate from **Settings → Exchange rates** captured at donation time. The seeded rates are placeholders: update them. These are reporting estimates, not settlement amounts.

## Go-live checklist

- [ ] PayHere live merchant approved; live domain registered and its merchant secret in `backend/.env`
- [ ] Notify URL reachable over HTTPS; one real LKR donation verified through the notify call, then refunded
- [ ] Organization payment details entered and published by an authorised administrator (Admin → Payment Details)
- [ ] Merchant account approved; supported currencies and card brands confirmed
- [ ] Adapter fields and signature verification matched to provider docs
- [ ] Provider sandbox: success, decline, cancel, duplicate webhook, refund all tested
- [ ] HTTPS webhook URL registered with the provider
- [ ] Recurring handling implemented or disabled
- [ ] `PAYMENT_MODE=live`, strong secrets, `APP_DEBUG=false`
- [ ] A small real donation made and refunded
