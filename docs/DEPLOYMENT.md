# Deployment Guide & Production Playbook

This playbook covers local environment setup, frontend deployment on **Vercel**, and backend deployment on **Render**.

---

## 1. Local Development Setup

### Prerequisites
- **Node.js**: $\ge 22.12$. The backend needs it for passkeys (D-256), Vite 7 also runs on $\ge 20.19$
- **npm**: $\ge 10.0.0$

### Environment Configuration
Create a `.env.local` file in the root directory:

```env
VITE_API_URL=http://localhost:5000
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

Create a `.env` file in the `backend/` directory:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/dev-portfolio
FRONTEND_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your_google_oauth_web_client_id.apps.googleusercontent.com
AUTH_JWT_SECRET=replace_with_at_least_32_random_characters
AUTH_SESSION_TTL_SECONDS=604800
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
SITE_PROXY_SECRET=
GOOGLE_ONE_TAP_ENABLED=false
PASSKEYS_ENABLED=false
ADMIN_KEY=replace_with_at_least_32_random_characters
RAZORPAY_ENABLED=false
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_api_key_secret
RAZORPAY_WEBHOOK_SECRET=your_separate_webhook_secret
EMAIL_ENABLED=true
BREVO_SMTP_HOST=smtp-relay.brevo.com
BREVO_SMTP_PORT=587
BREVO_SMTP_USER=your_brevo_smtp_login
BREVO_SMTP_PASS=your_brevo_smtp_key
BREVO_SENDER_EMAIL=your_verified_sender_email
BREVO_SENDER_NAME=Gaurav Kumar Yadav
BREVO_REPLY_TO_EMAIL=
BREVO_REPLY_TO_NAME=
PAYMENT_EMAIL_NOTIFICATIONS_ENABLED=true
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_AVATAR_FOLDER=dev-portfolio/user-avatars
```

### Installation & Launch
```bash
# Terminal 1 - Frontend
npm install
npm run dev

# Terminal 2 - Backend
cd backend
npm install
npm run dev
```

---

## 2. Vercel Deployment (Frontend)

1. Connect your GitHub repository to Vercel.
2. Select **Vite** preset framework.
3. Configure Environment Variables:
   - `VITE_API_URL`: Render backend origin, without a trailing `/api` path. The `/backend` function (D-194) reads it too.
   - `SITE_PROXY_SECRET`: 32+ random characters, the same value as on Render. Server only.
4. Deployment Output: Built to `dist/` automatically.

### Bot protection (Vercel BotID, D-200)
Free Basic level; no key, and no rewrite in `vercel.json`.

1. Vercel > Settings > Security: Secure Backend Access with OIDC Federation is on (the default). Leave BotID Deep Analysis off.
2. `SITE_PROXY_SECRET` is set on Vercel **and** Render with the same value. If they differ, Render cannot trust the visitor's address for its rate limits.
3. Optional first deployment: `BOTID_MODE=report` on Vercel logs verdicts and refuses nobody. Remove it and redeploy to enforce. `off` turns the check off.
4. After deploying, send one chat question, then look for `"event":"botid"` in the Vercel logs. Only refusals and outages are logged; `unavailable` with an OIDC reason means step 1.
5. `curl -X POST https://<render-host>/api/contact` must answer 404 (the form was removed, D-207).


### Site assistant (`POST /api/chat`, Vercel function)
Server-only variables, set in Vercel for Production and Preview. None of them is a `VITE_*` variable.

| Variable | Required | Notes |
|---|---|---|
| `GROQ_API_KEY` | for LLM answers | Groq console. Turn on **Zero Data Retention** under Data Controls. |
| `GEMINI_API_KEY` | for embeddings and the fallback model | Google AI Studio. Also put it in a local, gitignored `.env.local` to run `npm run chat:index`. **Use a key from a project without billing:** a key from a billed project is charged, and the API can't tell the chat which kind it is. |
| `CHAT_IP_HASH_SALT` | yes | 32+ random bytes (e.g. `openssl rand -hex 32`). It salts the stored IP hash and is the root of the keys for the anonymous visitor cookie and the conversation-owner binding (HKDF, one label per purpose; D-113, D-134). **In production the chat refuses to serve (503) when it is missing or shorter than 16 characters**, rather than fall back to a random per-instance key. Rotating it gives every visitor a new id and makes earlier conversations unreadable to their owners (the stored turns stay for the Admin). |
| `CHAT_TYPE_STEP` | no | `1` lets the small model sort a question no rule matched (D-244). Off by default; measure with `scripts/chat-type-step.mjs` first. |
| `CHAT_PROVIDER_ORDER` | no | Which free-tier models answer, in order: `groq,gemini` (default), `gemini,groq`, `groq`, `gemini`, or `none` (answers without a model only). Only models in `PROVIDERS` in `lib/chat/config.js` can be named. |
| `CHAT_MONGODB_URI` | for logging and shared limits | Use a separate Atlas user with `readWrite` on the `portfolio_chat` database only. Atlas Network Access must allow Vercel's dynamic IPs. |
| `CHAT_ALLOWED_ORIGINS` | no | A comma-separated list of exact origins. It defaults to `https://ggauravky.vercel.app`. On Vercel the deployment's own preview, branch and production addresses are accepted too (needs "Automatically expose System Environment Variables", on by default); a custom domain that is not the production address goes here. |
| `CHAT_ENABLED` | no | `0` makes the API reply with a "resting" message (kill switch). |

When a variable is missing, the chat degrades instead of failing:
- With no Groq key, Gemini answers.
- With no LLM key at all, the answer is a template built from the matching pages.
- With no Gemini key, retrieval is keyword-only.
- With no Mongo URI, or while Atlas is unreachable, counters are per instance and turns are not logged. Model calls then drop to an emergency allowance of 3 per minute per instance (D-113); FAQ answers, fixed replies and the grounded fallback continue.

**Free-tier quotas (D-113).** Each model call reserves its estimated tokens and a request against shared per-minute and per-day counters in Atlas, then settles with the usage the provider reports. A 429 sets a shared cooldown from the provider's retry hint. At most 6 generations start in any 10 seconds site-wide. Past a limit the next provider answers, then the grounded fallback. Limits are in `PROVIDERS` in `lib/chat/config.js`; Groq's were read from its own response headers (1,000 requests/day, 8,000 tokens/min for `openai/gpt-oss-20b`), Gemini's are estimates ⚠ (AI Studio shows the real ones per project).

**Index freshness.** `npm run build` runs `node scripts/build-chat-index.mjs --check` and **fails** when `lib/chat/corpus-index.json` doesn't match the site data and `lib/chat/knowledge-base.json`, or when the knowledge base is malformed. Fix: run `npm run chat:index` locally (only changed texts are re-embedded) and commit the index.

To run it locally: `npm run chat:dev` starts a harness on `:8787`. Send it a JSON body with `curl -N` and `Origin: http://localhost:5173`.

---

## 3. Production Build Verification

Verify that production build and image variants generate cleanly before deploying:

```bash
npm run build
```

After promotion, run `npm run check:seo:live -- --expect-local` from the deployed revision. It fetches the production sitemap and its HTML, checks canonical metadata and link reachability, and follows the referenced same-origin JavaScript, CSS, and static files. The Googlebot probes simulate the user agent only. Use `npm run test:seo:rendered` against the local build for React parity, and Search Console's Live Test for Google's own fetch and rendering results.

Existing hashed bundles keep their one-year immutable cache header. Missing JS/CSS paths fall through to a plain 404 with `no-store` for the browser and CDN. The `--expect-local` smoke test checks both policies and verifies that `/booknow` and `/support` serve HTML with `noindex`.

The project is on Hobby. [Vercel Skew Protection](https://vercel.com/docs/skew-protection) requires Pro or Enterprise, and Vite would need explicit deployment-ID propagation through the HTML and its asset graph. The 404 fix does not make an old bundle available. If rollout gaps recur, evaluate retaining the exact public JS/CSS graph of one previous production release, including transitive chunks, with a fixed size cap and expiration. Avoid rewriting an old name to a new bundle. Verify the old graph against the new deployment before promotion. Retention and deployment pinning are not enabled.

---

## 4. Google Identity Services Setup

Create one OAuth 2.0 client with application type **Web application** in Google Cloud. Configure the consent-screen branding and keep only the default authentication scopes (`openid`, `email`, and `profile`). The popup button needs only the client ID. `/login` (below) also needs the client secret and a redirect URI.

Add these exact **Authorized JavaScript origins**:

- `http://localhost:5173`
- `https://ggauravky.vercel.app`
- Any additional production custom origin that actually hosts the frontend

Set the same public web client ID as `GOOGLE_CLIENT_ID` on the Render backend. The frontend fetches it from `GET /api/auth/config`; do not create `VITE_GOOGLE_CLIENT_ID`.

For Render, set `FRONTEND_URL` to the exact Vercel production origin. Add preview/custom origins only as exact comma-separated values in `AUTH_ALLOWED_ORIGINS`; wildcard Vercel origins are intentionally rejected. The browser reaches signed-in API routes through `/backend` on the site's own origin, so the session cookie is always `SameSite=Lax`; `AUTH_COOKIE_SAME_SITE` is no longer read.

### The /login page (D-194)

1. In the same OAuth client, add these **Authorized redirect URIs**:
   - `https://ggauravky.vercel.app/backend/api/auth/google/callback`
   - `http://localhost:5173/backend/api/auth/google/callback`
2. On Render set `GOOGLE_CLIENT_SECRET` and `SITE_PROXY_SECRET`. `FRONTEND_URL` must be exactly the site origin, because the redirect URI is built from it. On Vercel set the same `SITE_PROXY_SECRET`.
3. Deploy the backend and the frontend from the same commit. Everyone is signed out once, because the old cookie belongs to the Render origin.

Without `SITE_PROXY_SECRET` sign-in still works, but every visitor shares one per-IP rate limit, since Render then sees only Vercel's address.

**Login email.** It goes through the same Brevo account as receipts, so it needs no variable of its own. Render's free plan blocks outbound SMTP on ports 25, 465 and 587, so set `BREVO_SMTP_PORT=2525` there. A failed email never affects sign-in.

**Local.** `npm run dev` proxies `/backend` to `http://127.0.0.1:5000`; `BACKEND_DEV_URL` changes that.

### One Tap (D-190)

1. Deploy the backend and the frontend from the same commit. Sign-in needs a nonce that both sides know about, so sign-in fails while only one of them is updated, and in tabs opened before the release until they are reloaded.
2. Check that the normal Sign in button works in production.
3. Set `GOOGLE_ONE_TAP_ENABLED=true` on Render. Set it to `false` to turn One Tap off again; the button is unaffected and the frontend needs no redeploy.

One Tap uses the same client ID and the same Authorized JavaScript origins. For local testing Google asks for both `http://localhost` and `http://localhost:5173`. MongoDB creates the `spentauthtokens` collection and its TTL index by itself on first use. No CSP change is needed: `vercel.json` already allows Google's `/gsi/` script, style, frame and connect URLs.

To see the prompt again after closing it, delete `pf_one_tap` from local storage and reset the site's permission from the lock icon in Chrome.

### Passkeys (D-256)

1. Check that Render runs Node 22.12 or newer (the deploy log says which; set `NODE_VERSION` if it doesn't). `FRONTEND_URL` must be exactly the site address: it decides who the passkeys belong to.
2. Deploy the backend first, with `PASSKEYS_ENABLED` unset or `false`. Check that Google sign-in still works.
3. Deploy the frontend. The passkey button and section stay hidden.
4. Set `PASSKEYS_ENABLED=true` on Render and try it on real devices. MongoDB creates the `passkeys` collection and its indexes on first use.

**Turn it off:** set `PASSKEYS_ENABLED=false`. Nothing needs a redeploy of the frontend. Sessions that a passkey opened end, saved passkeys stay, and Google sign-in is unaffected. Do this instead of going back to older backend code: that code does not know which sessions a passkey opened and would keep them after a removal.

Passkeys work on the production address and on `http://localhost:5173`, not on Vercel preview addresses. Changing the site address ends every saved passkey; people then sign in with Google and add a new one.

## 5. Razorpay Setup

1. Create API keys in Razorpay Dashboard and configure test keys first.
2. Enable automatic capture so fulfilment occurs only for captured payments.
3. Add `<BACKEND_URL>/api/payment/webhook/razorpay` as the webhook endpoint.
4. Select `payment.captured`, `payment.failed`, `order.paid`, and `refund.processed` events. Without the last one, refunds are only noticed by `npm run payments:reconcile`.
5. Set a webhook secret and store it as `RAZORPAY_WEBHOOK_SECRET`. It is different from `RAZORPAY_KEY_SECRET`.
6. Keep `RAZORPAY_ENABLED=false` until MongoDB, keys, webhook, and Brevo settings are verified; then change it to `true` and redeploy.

Test and live modes use the same code. Switching modes requires the matching Razorpay key ID, key secret, dashboard webhook, and webhook secret. Never place either secret in `VITE_*` variables.

### Credential Exposure

If a credential is pasted into chat, source control, logs, screenshots, an issue tracker, or any other external system, treat it as compromised and rotate it with the provider. Never copy exposed values into source files or commit local `.env` files.

## 6. Brevo SMTP Receipt Email Setup

Create a Brevo SMTP key and copy the SMTP Login from the Brevo SMTP settings. Set the login as `BREVO_SMTP_USER` and the SMTP key as `BREVO_SMTP_PASS`; do not use a Brevo API key or normal account password. Configure `BREVO_SENDER_EMAIL` with an individual sender address already verified in Brevo. A custom domain is not required.

The backend uses one reusable NodeMailer SMTP transporter. Port `587` uses `secure=false`. If Render blocks that port, try port `2525` with `secure=false`, or port `465` with `secure=true`, by changing only `BREVO_SMTP_PORT`. Receipt PDFs remain in memory and are attached directly as buffers.

Set `TEST_EMAIL_TO` locally and run `npm run test:email` inside `backend/` for one controlled delivery test. This command is not exposed as an HTTP endpoint.

## 7. Payment Verification

Run `npm test` inside `backend/`, then `npm run build` at the repository root. In Razorpay test mode, verify a successful payment, checkout dismissal, failed payment, duplicate verification, webhook retry, owned receipt download, activity history, and receipt email attachment before enabling live keys.

### Transactional email diagnostics

Startup and `npm run preflight` report only structural email readiness booleans. They never connect to SMTP or print SMTP credentials. Use `npm run test:email` for an explicit SMTP connection and delivery check.

If a safe email log reports `BREVO_IP_NOT_AUTHORIZED`, authorize the Render service's outbound IP in Brevo or update the applicable Brevo SMTP security policy. Do not disable TLS or bypass SMTP authentication. `SMTP_AUTH_FAILED` requires a valid Brevo SMTP Login and SMTP Key, while `SMTP_SENDER_REJECTED` requires a verified sender address.

Already-paid transactions with a missing customer or admin email can be inspected safely with `npm run email:reconcile`. The command is dry-run by default. After reviewing the listed transaction IDs, use `npm run email:reconcile -- --send` to retry through the same atomic email claims used by payment verification and webhooks. Optional `--days=N` and `--limit=N` arguments bound the scan.
