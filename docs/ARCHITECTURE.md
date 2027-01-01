# System Architecture & Technical Specification

This document provides a comprehensive technical overview of the **Dev-Portfolio** software architecture, component tree, data flow, state management, and build optimization pipeline.

---

## 1. High-Level Architecture Overview

```
                      ┌────────────────────────────────────────┐
                      │              USER BROWSER              │
                      │  (Vite + React 18 SPA / Tailwind CSS) │
                      └───────────────────┬────────────────────┘
                                          │
                                HTTP / HTTPS (REST API)
                                          │
                      ┌───────────────────▼────────────────────┐
                      │           NODE.JS BACKEND              │
                      │   (Express, Helmet, Cors, Pino Logs)   │
                      └──────┬──────────┬──────────┬─────────┘
                             │          │          │
                    ┌────────▼───┐ ┌────▼─────┐ ┌──▼──────────┐
                    │  MONGODB   │ │ RAZORPAY │ │BREVO EMAIL  │
                    │Transactions│ │ Checkout │ │SMTP + PDF   │
                    └────────────┘ └──────────┘ └─────────────┘
```

---

## 2. Frontend Architecture Stack

- **Core Library**: React 18 (Concurrent rendering, `useMemo`, `useCallback`, lazy route splitting).
- **Build System**: Vite 7 with Rollup code-splitting, manual vendor chunking, and obfuscation.
- **Styling Engine**: Tailwind CSS 3.4 with custom Obsidian design system tokens (`#070708` background, `#c5f82a` toxic accent).
- **Animation Framework**: Framer Motion 12 (`AnimatePresence`, layout animations, spring physics).
- **Command Center**: `cmdk` library powering the `⌘K` Universal Command Center.

---

## 3. Directory Structure

```
src/
├── components/          # Reusable UI components (Navbar, Footer, CommandPalette, LazyImage, TechIcon)
├── context/             # React Context Providers (OpeningContext for splash sequence)
├── data/                # Authoritative Data Stores (projectsData, blogsData, journeyData, servicesData)
├── hooks/               # Custom React Hooks (useAuth, useSEO, use3DTilt, useHeaderHeight)
├── pages/               # Route Page Components (Home, About, Journey, Skills, Projects, Services, Blog)
└── utils/               # Helper utilities (searchEngine, backendPing, analytics)
```

---

## 4. Performance & Image Optimization

- **Multi-Format Image Pipeline**: Responsive AVIF, WebP, and PNG variants generated automatically during build (`scripts/generate-image-variants.js`).
- **Lazy Loading**: Route-based code splitting via `React.lazy()` and `<Suspense>` loaders prevents large bundle payloads.
- **SEO & Metadata**: Dynamic Open Graph, Twitter Cards, and canonical URL management via custom `useSEO()` hook.

---

## 5. Payment Architecture

Paid service pricing is resolved from `backend/data/servicePricing.json`; browser-supplied amounts are ignored. The authenticated API creates a local `PaymentTransaction` before requesting a Razorpay order and returns only safe checkout fields, including the public key ID.

The checkout callback is not treated as proof of payment. `/api/payment/verify` uses the order ID stored in MongoDB for HMAC-SHA256 verification, fetches the payment from Razorpay, and confirms order, paise amount, INR currency, and captured status. `/api/payment/webhook/razorpay` verifies the signature against the exact raw body and records `x-razorpay-event-id` for persistent idempotency.

Both verification paths call one finalizer. It marks the payment paid, upserts one `Booking`, records one activity event, creates a stable receipt identity, and claims email delivery atomically. NodeMailer sends the in-memory PDF through Brevo SMTP; SMTP failure never changes the paid state. Receipt PDFs are generated from trusted MongoDB data and the download endpoint requires authenticated ownership.

**State changes (D-191).** Every status change is one conditional MongoDB update in `services/payment/paymentState.js` or the finalizer, never read-then-save. A late failure can't undo a capture, and a refunded payment never becomes paid again. `refund.processed` updates `amountRefundedPaise` with `$max`; a partial refund stays `paid`, a full one becomes `refunded`.

**One checkout, one order (D-191).** The browser sends a random `checkoutKey` (`src/lib/checkoutKey.js`). A unique index on `(userId, checkoutKey)` gives one Razorpay order per checkout, across double clicks, retries and reloads. For support payments a fingerprint of the server-built details must also match.

**One unpaid order per service (D-226).** A second unique index, on `(userId, openSlot)`, allows each user one unpaid order per service, across refreshes, tabs and changed details; the order takes the latest details. Before it is opened again the server asks Razorpay for its payments. A captured one is finalized and the checkout answers `CHECKOUT_ALREADY_PAID`; an authorized one answers `CHECKOUT_PAYMENT_PENDING`; no answer from Razorpay means no checkout. A confirmed order frees the slot, so the same service can be booked again.

**Webhooks (D-191).** An event is claimed with a lease (`claimId`), so a crashed worker's event is retried. An event still being processed gets a 503 with `Retry-After`, because Razorpay treats any 2xx as delivered. `npm run payments:reconcile` compares unsettled and refundable transactions with Razorpay; it is a dry run unless given `--apply`.

---

## 6. Authentication Architecture

**Same-site API (D-194).** The browser calls signed-in routes at `/backend/*` on the site's own origin. `api/backend.js` forwards an allowlist of paths, methods, headers and `portfolio_*` cookies to Render, so the cookies are first-party and `SameSite=Lax`. It proves itself with `SITE_PROXY_SECRET`; only then does `middleware/siteProxy.js` trust the visitor IP it passes on for rate limits. Unsubscribe links in newsletter emails still call Render directly.

**Bot check (D-200, D-207).** Vercel BotID, Basic level, runs before `api/chat.js` touches the database or a model. The policy lives in `lib/botid/verify.js`: chat continues when BotID is down. The contact and newsletter forms it also covered are gone. A new protected route needs three edits: `PROTECTED` in `src/lib/botCheck.js`, the server call to `refuseBots`, and `fetchImpl: protectedFetch` in the browser call.

**/login (D-194).** An authorization code flow with PKCE, run by the server. `POST /api/auth/google/start` sets a 10-minute HttpOnly attempt cookie and returns Google's URL. State, nonce and the PKCE verifier are HMACs of that cookie, so nothing is stored until the callback, which spends the attempt once through `SpentAuthToken`. `GET /api/auth/google/callback` swaps the code, verifies the ID token (signature, audience, issuer, expiry, nonce, `email_verified`), opens the session and always redirects to `/login?status=success|cancelled|error`. The status is only a hint: the page asks `/api/auth/me` before it shows success. Google's tokens are discarded and the code is kept out of logs.

**In-page sign-in.** Checkout, support and other pages keep the popup. The React application exposes one global Google authentication dialog through `AuthContext`. A single loader fetches `https://accounts.google.com/gsi/client`, initializes Google Identity Services for the backend-provided client ID and the current nonce, and renders Google's official responsive button with FedCM button support. Automatic account selection is off everywhere.

`POST /api/auth/google` sends the short-lived Google ID-token credential directly to the backend. The backend verifies signature, issuer, expiration, and the configured audience using `google-auth-library`, then identifies accounts only by the verified Google `sub` stored in the existing `User.googleId` field. The credential is discarded and is never stored or returned.

**Nonce (D-190).** Every credential, from the button or One Tap, must carry a nonce from `POST /api/auth/google/nonce`. It is `<random>.<expiry>.<hmac>`, lasts 10 minutes, and its HMAC covers a random secret in an HttpOnly cookie (`__Host-portfolio_auth`), so it works only in the browser that asked for it. Issuing one writes nothing to MongoDB. After the token is verified, the nonce's hash is inserted into `SpentAuthToken` as the `_id`, so a second use fails atomically. If that write fails, sign-in fails. The frontend gets a new nonce after every attempt and shortly before one expires.

**One Tap.** `GoogleOneTap` runs on Home only. It waits for load, idle and 2.5 s, then needs all of these: no local pause, `googleOneTapEnabled` from `/api/auth/config` (`GOOGLE_ONE_TAP_ENABLED`, off by default), and a `/api/auth/me` answer that nobody is signed in. It asks at most once per page load and never over an open dialog or a focused field. `src/lib/oneTapPolicy.js` pauses it for 1, 7, then 30 days after it goes unanswered, and for 1 day after logout. Google reports "no Google account in this browser" the same way as a dismissal, so that also starts the pause. The browser or Google draws the prompt; we never restyle it.

After reconciliation, the backend issues its own short-lived JWT in the `portfolio_session` HttpOnly cookie. The JWT has a fixed algorithm, issuer, audience, expiration, and unique `jti`; browser JavaScript never receives it. Logout, and a new sign-in over an existing session, record the old `jti` in `SpentAuthToken`, and every session check refuses a recorded one. State-changing auth routes require an exact trusted `Origin` and, except avatar uploads, a JSON body, protected application routes resolve `req.authUser` only from the cookie, and payment/activity records retain their existing MongoDB `userId` relationships.

**Passkeys (D-256).** A second way in to an account that Google created; a passkey never creates one. Off unless `PASSKEYS_ENABLED=true`. SimpleWebAuthn does the cryptography; the code is in `services/auth/passkeyService.js`, `passkeyChallengeService.js` and, in the browser, `src/lib/passkeyFlow.js`.

- **Who it belongs to:** the rpID and the expected origin come from `FRONTEND_URL` only, never from the request. User verification and a discoverable passkey are required, so no email is typed. An unknown passkey, a bad signature and a deleted account get the same answer.
- **Challenge:** `<random>.<expiry>.<hmac>`, 5 minutes, bound to its purpose, to the user when saving, and to a secret in an HttpOnly cookie (`__Host-portfolio_passkey`). Using one inserts its hash in `SpentAuthToken`, so of two racing requests one wins.
- **Session:** the same `portfolio_session` cookie. Its JWT carries either `gat` (when Google last vouched) or `pid` (the passkey that opened it). Every session check looks the `pid` up, so removing the passkey, or switching passkeys off, ends those sessions.
- **Changes:** adding, renaming and removing need a `gat` from the last ten minutes (`middleware/recentGoogle.js`). `POST /api/auth/google/confirm` renews it while signed in, for the same Google account only. Google may not ask for a password at that point.
- **Limits:** ten per user, held by a unique index on user and `slot`; credential IDs are unique. Every query names the owner.
- **Late answers:** the request is fetched before the tap, because Safari refuses a prompt that opens long after one. After a 504 the page reads the real state before it reports a failure.

**Sign-out (D-192).** `endSession` refuses the session in this process at once, tries to record it for 2.5 s, then retries in the background. The response says `revoked: false` while it isn't recorded.

### Access and abuse controls (D-191 to D-193)

- **Ownership:** activity is matched by `userId` only, never by email. `scripts/backfillActivityOwners.js` (dry run by default) assigns old records only where a payment or booking proves the owner.
- **Browser requests:** `middleware/browserMutation.js` requires an exact trusted `Origin` and a JSON body on every public POST except the signed Razorpay webhook. A missing `Origin` is allowed only outside production.
- **Limits:** the in-memory limiters run first; `middleware/sharedRateLimit.js` then counts in MongoDB (`RateLimitCounter`, hashed client, TTL), so limits survive restarts and cover several instances. If MongoDB can't answer, only the in-memory limits apply. IPv6 clients are grouped by /64.
- **Avatars:** `services/auth/avatarImage.js` reads the real format and size from the bytes. Only still JPEG, PNG and WebP up to 40 megapixels go to Cloudinary.
- **Article support:** only slugs in `backend/data/blogRegistry.json` are accepted, with the title from that file. It is generated by `npm run sync:blog-registry`, and the build fails if it is out of date.
- **Newsletter (D-207):** closed to new sign-ups. Saved subscribers stay in the `Newsletter` collection. Unsubscribing needs the signed link from an old email; it opens `/blog#newsletter-unsubscribe=…` and waits for a click.

---

## 7. Site Assistant (chat)

The assistant answers questions about Gaurav using only this site's data and the owner's knowledge base (`lib/chat/knowledge-base.json`, D-109). It is a Vercel function, not part of the Render backend: Render's free instance sleeps after 15 idle minutes and takes about a minute to wake. Decisions D-097–D-113; D-113 is the reliability and grounding review.

```mermaid
flowchart TD
  A[POST /api/chat] --> B[Boundary: origin, fetch metadata, body]
  B --> C[Visitor: signed HttpOnly cookie]
  C --> D[Limits: conversation, visitor, network; one request per visitor]
  D --> E[Router: staged detectors with reasons]
  E -->|small talk, contact, pay, attack, spam| F[Fixed reply, no model]
  E -->|question| G[Planner: entities, parts, comparison]
  G --> H[Retriever: one embedding, hybrid rank, per-entity evidence]
  H --> I{FAQ decision}
  I -->|equivalent| J[Owner's FAQ answer]
  I -->|supporting or none| K[Quota manager: free models, tokens, cooldowns, start cap]
  K -->|quota or outage| L[Grounded fallback]
  K --> M[Stream with source markers]
  M --> N[Citation check]
  N --> O[done: cited sources, quota, flags]
  D -. Mongo down .-> P[Emergency: 3 model calls a minute per instance]
```

**Order of answering (D-237):** fixed reply or exact answer from the records → cache → retrieval → model → check → plain record, FAQ answer or page links when no model is available. `handler.js` runs admission and logging; each kind of answer is a file in `lib/chat/operations/`. The help entries (`siteHelp.js`) are built from `src/data/bookingHelp.js`, services and prices. Score it with `node scripts/chat-score.mjs` (`--plain` without a model, `--live` with the real keys, `--cases scripts/chat-eval/holdout.mjs` for the untuned set).

**Request path** (`POST /api/chat` → `api/chat.js` → `lib/chat/handler.js`)
1. **Validation** (not a public API, D-108):
   - exact `Origin` allow-list (`CHAT_ALLOWED_ORIGINS`, default the production origin)
   - JSON only, body ≤ 4 KB
   - UUID `sessionId`, question ≤ 500 characters
   - at most 2 earlier questions as history; earlier answers are never sent back
2. **Conversation layer** (`intents.js`, D-107): small talk, unsafe input, gibberish and other scripts get fixed replies with no model call; replies change when repeated. The server reads the session's recent turns, so follow-ups ("tell me more", "what stack did it use?", "the hackathon before that") are resolved against the previous answer, and dates are compared in code.
3. **Cleaning:** control characters and chat-template tokens are stripped; emails and phone numbers become `[email]`/`[phone]` (`redact.js`).
4. **Visitor and limits** (`visitor.js`, `store.js`, D-113): a signed HttpOnly cookie identifies an anonymous visitor (not a person: scripts can drop it). Fixed windows in `chat_rate`, all atomic `$inc`:
   - per conversation 18 per 10 minutes and 80 per day; per visitor 30 and 120; per network (salted IP hash, Vercel's own header) 300 per 10 minutes, plus 120 *model calls*;
   - new visitor ids per network capped at 30 an hour, past which they get no model calls;
   - one request at a time per visitor (`chat_locks`, TTL); a parallel one gets a `busy` event.
   Over a limit the stream carries one `limit` event with a retry time.
5. **Retrieval** (`retrieve.js`, `knowledge.js`, D-109):
   - Corpus (`lib/chat/corpus-index.json`, 364 chunks): the site's projects, journey, skills, services, blog sections, status and four overviews, plus the knowledge base's project records, roadmaps, 68 FAQ pairs and profile sections. Every knowledge-base chunk carries its status (documented, planned, user reported, historical), which goes to the model.
   - Hybrid `0.7·cosine + 0.3·BM25`; a project the question names gets a boost; at most 2 chunks per project or section in the context (3 for a named project).
   - FAQ: every FAQ question and alternate phrasing (108 keys) is embedded as a query and matched question-to-question. The owner's answer is sent as written (no model call) only for an equivalent question: exact wording, or cosine ≥ 0.92 with a 0.03 lead over the next FAQ, the same names, the same question type and no extra time or duty cue. Otherwise a match ≥ 0.78 leads the context (D-113).
   - Planner (`plan.js`): a question naming several projects, with several parts, or comparing, gets 2 chunks per named entity and 1 per part, up to 8 chunks and 7,000 characters, sources tagged with their entity. Simple questions use 5 chunks.
   - Vectors are `gemini-embedding-001`, 768 dims, stored as int8. Brute force in memory; there is no vector database.
   - If the query can't be embedded, BM25 and word-overlap FAQ matching run alone behind a rarity-weighted coverage gate.
6. **Generation** (`providers.js`, `prompt.js`):
   - Free-tier models only, in `CHAT_PROVIDER_ORDER` (default Groq `openai/gpt-oss-20b`, then Gemini `gemini-3.5-flash-lite`), then a grounded fallback: the closest FAQ answer, labelled with its question, or else the matched pages.
   - Quota manager (`quota.js`, D-113): requests and tokens per minute and per day are reserved before a call and settled with the provider's reported usage; a 429/503 sets a shared cooldown from the retry hint; at most 6 generations start per 10 seconds site-wide. If MongoDB is unreachable, each instance may make 3 model calls a minute.
   - A provider is skipped on no key, a refused quota, a cooldown, a non-2xx, no first token within 8 s, or a malformed or empty stream; it never switches after the first token, and a cut answer carries `cut` so the client offers a retry.
   - The model cites `[n]`; `cite.js` drops markers that point nowhere, builds the links from the cited sources, and flags numbers or a project's technologies missing from the evidence (a lexical check, not proof).
   - The system prompt fences context and question as data and has fixed decline phrases. A decline drops sources and follow-ups.
7. **Response:** NDJSON: a `status` event when an answer is checked before it is shown, `delta` events, then one `done` with its `id`, `entities`, `cards` and `actions` (`enrich.js`) with at most 3 sources, 3 follow-ups, the visitor's quota (`left`, `limit`, `scope`, `resetAt`), `citations` (marker → source), and `unverified`/`cut` when they apply; a `limit` event says whether the 10-minute or the daily cap was hit; `busy` means a request is already running. Follow-ups are the owner's FAQ questions closest to the answer, picked with maximal marginal relevance and never one already asked; no extra model call.
8. **Storage:**
   - `chat_turns`: redacted question, answer, chunk ids, provider, latency, salted IP hash; TTL 180 days.
   - `chat_misses`: unanswered questions without names, emails or phone numbers; page, type, date; no visitor or conversation id; TTL 180 days. Read with `npm run chat:misses`.
   - `chat_cache`: repeated first questions, 24 h, keyed by `CACHE_SCHEMA` and the corpus version.
   - `chat_locks`: per-visitor locks and shared provider cooldowns, TTL.
   - Nothing stored is returned to the client. If MongoDB is unreachable, counters fall back to per-instance memory marked `shared: false` (emergency mode for model calls) and turns are not logged.
   - Freshness: the index version covers every text and name the runtime reads; `npm run build` fails while `corpus-index.json` is stale or the knowledge base is malformed.

**Client** (`src/components/chat/`)
- "Ask" (`ChatTrigger`) sits beside the dock. `ChatSurface` is a lazy chunk fetched on hover, focus or touch, and it injects its own CSS so the global stylesheet doesn't grow.
- Layout (D-114): a start screen with one question, the ask box centred and suggested questions under it; after the first question the ask box glides to the bottom and the thread reads as flowing text (question bubble, plain answer, source chips, "Ask next" rows).
- Opening it wipes the site into the chat state: the chrome and dock recede, `#main-content` becomes `inert`, and a focus trap applies. Esc stops a stream, then closes; the browser Back closes it.
- The thread is kept in `sessionStorage`, and so is the quota: from 5 questions left a hairline meter shows the count, and once a limit is hit the composer is locked with a countdown until it resets (D-109).
- Answers use a small format (`answerFormat.js`): paragraphs, lists, bold names and links only to site paths and the owner's known profile hosts, parsed to data and rendered without `innerHTML`. Text is revealed at an even pace while it streams.

**Configuration:** every limit and model name is in `lib/chat/config.js`. Environment variables are listed in `docs/DEPLOYMENT.md` ("Site assistant"). Kill switches: `CHAT_ENABLED=0` (API) and `VITE_CHAT_ENABLED=false` (hides the trigger).

**Tests:** `npm run test:chat` runs unit tests, the evaluation datasets in `scripts/chat-eval/` (routing, typos, recruiter, security, multi-part) and reliability tests with a fake MongoDB (providers, the embedder and MongoDB are mocked). `npm run chat:dev` runs the real handler locally on `:8787`; Vite proxies `/api/chat` to it in dev and preview.
