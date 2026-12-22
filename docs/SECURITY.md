# Security status

Review of 2026-12-22, covering this repository and Dev-Portfolio-Admin-Panel. It records what was checked and how. It is not a guarantee: nothing here was tested against production, real Razorpay, Brevo, Cloudinary or Google. Design details are in `ARCHITECTURE.md` sections 5 and 6.

## Status of each finding

"Before" was reproduced on the old code, by a test or a probe, unless the row says otherwise.

| Item | Status | Before | After | Main code | Tests |
|---|---|---|---|---|---|
| P0-01 Payment state races | Confirmed, fixed | A captured payment could end as `failed`; a refunded one could return to `paid` | One conditional update per change | `services/payment/paymentState.js`, `paymentFinalizationService.js` | `payment-integrity.mongo` |
| P0-02 Duplicate checkouts | Confirmed, fixed | 6 parallel requests made 6 gateway orders | 1 order | `checkoutIdempotency.js`, `src/lib/checkoutKey.js` | `payment-integrity.mongo`, `test:checkout`, browser run with a fake gateway |
| P0-03 Webhook claims and refunds | Confirmed, fixed | Several workers could reclaim one event; refunds were not recorded | One leased claim; full and partial refunds recorded; reconciliation script | `paymentController.js`, `paymentReconciliationService.js` | `payment-integrity.mongo` |
| P0-04 Activity ownership | Confirmed, fixed | A record without an owner was shown to whoever held its email address; a bad cursor gave a 500 | Matched by account ID only; 400 | `activityService.js`, `activityController.js` | `access-control.mongo` |
| P1-05 Shared rate limits | Confirmed, fixed | 40 of 40 requests allowed if the process restarts between them | 20 per hour, shared by processes and restarts | `sharedLimitService.js`, `sharedRateLimit.js` | `access-control.mongo` (two processes) |
| P1-06 Sign-out | Partly confirmed, fixed | With a failed write, the answer was "Logged out successfully" and a copied cookie still worked | Refused at once in this process, retried, and reported honestly | `sessionRevocationService.js`, `AuthContext.jsx` | `access-control.mongo`, browser run |
| P1-07 CSRF parity | Hardening (CORS already refused foreign origins) | A payment POST without an `Origin` reached validation | 403 in production; JSON only | `browserMutation.js` | `access-control.mongo`, 10 routes |
| P1-08 Admin sign-in | Gap confirmed, partly fixed | Password only; a copied cookie outlived sign-out | Optional one-time code (off until configured); copied cookie refused until the process restarts | Admin `server/auth/service.js`, `totp.js` | Admin `authentication.test.js` |
| P1-09 Avatars | Confirmed, fixed | HTML labelled as PNG was sent to Cloudinary | Format, size and animation read from the bytes | `services/auth/avatarImage.js` | `access-control.mongo` |
| P1-10 Article support | Confirmed, fixed | Any slug was accepted and the first supporter chose the title | Unknown slug 404; title from the registry | `blogSupportController.js`, `data/blogRegistry.json` | `access-control.mongo`, `hardening` |
| P1-11 Newsletter | Confirmed, fixed | Anyone could subscribe or unsubscribe any address | Signed emailed link needed; same answer for every address | `newsletterController.js`, `newsletterTokens.js` | `access-control.mongo`, `email` |
| P2-12 Output and links | No exploitable sink found (code review, Semgrep) | One raw-HTML sink, fed only by repository articles | Unchanged, annotated | `ArticleContent.jsx` | Semgrep |
| P2-13 Input validation | Mostly already fixed | Arrays passed the email check; a contact filter took any value | Text only; fixed list | `middleware/validator.js`, `contactController.js` | `access-control.mongo` |
| P2-14 Chat assistant | Already in place | Shared, fail-closed limits and owner binding existed | Unchanged | `lib/chat/` | `test:chat` (197) |
| P2-15 Secrets and cloud settings | Secrets: none found. Cloud settings: needs evidence | - | See the manual list | - | Gitleaks, full history |
| P2-16 CI | Confirmed, fixed (workflow not run yet) | CI ran no backend or sign-in tests | Backend suite with MongoDB, audits, Gitleaks, Semgrep, read-only token | `.github/workflows/ci.yml` | - |

Found in addition, and fixed:

- The contact form stored a client-chosen IP address and logged the sender's email.
- Parallel upserts could fail with a duplicate-key error (`utils/upsertOnce.js`).
- Activity paging lost milliseconds in its cursor.
- Offline sign-out showed the visitor as signed out while the cookie remained.
- Dependencies: `sharp` 0.35.6 and `semver` here; Mongoose 9.13.6 (from 7.x) and `cross-spawn` in the Admin API.

## Checks run

| Tool | Version | Result |
|---|---|---|
| Backend `npm test` with `REQUIRE_TEST_MONGO=1` | Node 24, MongoDB 8.2.6 | 285 pass, 0 skipped |
| Frontend and chat suites (`test:*`) | - | 304 pass |
| `npm run build`, `test:seo:rendered` | - | Pass; 62 routes |
| Admin server with `RUN_ADMIN_MONGO_TEST=1`, build, UI checks | - | 39 pass; all pass |
| `npm audit` | - | 0 production advisories in all four packages. 2 moderate in the backend's `nodemon` (development only; the offered fix is a downgrade) |
| `gitleaks git . --redact` | 8.30.1 | No leaks. 5 fake test credentials are listed in `.gitleaksignore` |
| `semgrep scan --config p/javascript …` (see CI) | 1.190.0 | 0 findings in both repositories |
| OWASP ZAP active scan of an isolated API, rate limits off for the scan | 2.17.1 | About 4,600 requests, no 500s, no injection findings. "HTTP Only Site" is the local test address |
| OWASP ZAP passive scan of `dist/` with the `vercel.json` headers | 2.17.1 | `style-src 'unsafe-inline'` and open CORS on public `.well-known` files; both accepted |

Not run: `test:email`, `test:razorpay`, `test:email:templates`, `email:reconcile`, `payments:reconcile`, the new CI workflow, and any scan of production or of the Admin with ZAP.

## Remaining risks

- **Admin:** signed-out sessions and used codes are remembered in memory only, so a restart forgets them. Lasting revocation needs storage, and the Admin API writes nothing by design. A stranger can also use up the shared sign-in limit and delay the owner by up to 5 minutes.
- **Sign-out during a database outage:** only the process that handled it refuses the session until the write succeeds.
- **Shared limits** let requests through to the in-memory limits if MongoDB can't answer.
- **Razorpay orders:** a timeout can leave an unused order at Razorpay. No checkout is opened for it. Two browser tabs count as two checkouts.
- **Old activity** without a provable owner stays hidden.
- **Newsletter** sign-up answers 503 when email is not configured.

## Manual steps for the owner

1. **Razorpay:** add `refund.processed` to the webhook events. Test one payment and one refund in test mode.
2. **Render:** confirm `NODE_ENV=production` (it enforces the `Origin` check) and `FRONTEND_URL` (newsletter links use it). Check that a new contact message stores your real IP address; if not, set `TRUST_PROXY_HOPS`.
3. **Old records:** after a backup, dry-run `node scripts/backfillActivityOwners.js` and `npm run payments:reconcile` in `backend/`. Add `--apply` only if the counts look right.
4. **Admin:** set `ADMIN_PASSWORD_HASH` if it still uses `ADMIN_PASSWORD`, and set up `ADMIN_TOTP_SECRET` (see its release runbook).
5. **MongoDB Atlas:** least-privilege users (read-only for the Admin), a narrow IP access list, and a tested backup.
6. **Accounts:** two-step sign-in on GitHub, Vercel, Render, Atlas, Razorpay, Brevo, Cloudinary and Google. Turn off unsigned Cloudinary uploads. Check the Google OAuth origins.
7. **GitHub:** protect `main` and require the three CI jobs once they have passed.

## Deploying and rolling back

Deploy the backend first or together with the frontend; either order works with the previous version of the other. New fields and indexes are additive, and no migration is needed. The first start builds a unique index on `(userId, checkoutKey)`, which existing records don't have.

To roll back, revert the commit in each repository and redeploy. The added fields and the `ratelimitcounters` collection are ignored by the old code. Rolling back brings the old behaviour back, including open newsletter changes. The Admin's second factor can be turned off by removing `ADMIN_TOTP_SECRET`.
