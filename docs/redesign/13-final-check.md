# Final check (step 15)

Checked 2026-12-24 on a local copy of the built site that follows `vercel.json`: same rewrites, redirects, security headers, compression and HTTP/2. Nothing here was measured on the live site.

## Speed

| Measure | Target | Result | Met |
|---|---|---|---|
| Lighthouse mobile, Home | 95 or more | 97 to 99, was 85 | Yes |
| Largest Contentful Paint, mobile | under 1.8s | Home 1.7s in a real slowed load; Lighthouse estimates 1.8 to 2.4s. One post of the two measured: 5.1s | Partly |
| Cumulative Layout Shift | under 0.02 | 0 | Yes |
| Response to a tap or key | under 150ms | 88ms or less at normal speed; 110 to 880ms with the processor slowed four times | Partly |
| Home script, compressed | under 130 kB | 147 kB, was about 230 kB | No |
| Fonts on first load | 3 files, under 150 kB, italic only on posts | 3 files, 104 kB; a fourth on posts | Yes |
| Search and assistant | loaded on demand | Yes | Yes |

Lighthouse also gave 100 for accessibility, best practices and search on every page it measured. Its scores were taken before the last small fixes: it stopped working reliably on this computer (see "Still open"), so the final build has the side-by-side timings below instead.

### Slowed phone, side by side

A 412px phone, 1.6 Mbps, 150ms delay, processor slowed four times, middle of five loads. "Usable" is when the page answers to taps.

| Page | | First paint | Main text visible | Largest paint | Usable | Script |
|---|---|---|---|---|---|---|
| Home | before | 1.64s | 1.64s | 1.64s | 5.9s | 271 kB |
| | now | 1.70s | 1.70s | 1.70s | 5.5s | 212 kB |
| Post, What is MCP | before | 1.33s | 5.03s | 5.03s | 6.6s | 288 kB |
| | now | 1.63s | 1.63s | 5.12s | 7.0s | 268 kB |
| Post, IRCTC Tatkal | before | 1.36s | not measured | 1.36s | 6.5s | 288 kB |
| | now | 1.71s | not measured | 1.71s | 7.5s | 268 kB |

"Before" is step 14. "Script" counts everything loaded by the time the page is usable. Posts now show their text at once instead of after the scripts, and pay for it with 0.3s on the first paint and 0.4 to 1s on "usable". On What is MCP, Chrome still counts the same paragraph again when the scripts take over, so its largest paint has not improved.

### What missed, and why

- **Largest paint on a post.** The text is readable at 1.6s, but the recorded number is the later repaint.
- **Script size.** Most of what is left is React and the router, start-up code and sign-in. Every file of ours is scrambled at build time to protect the code, which makes it larger. Turning that off is the owner's choice.
- **Tap response on a weak phone.** Changing the theme or the page uses a browser animation that first takes a picture of the page. That picture is slow on a weak processor.

## Accessibility

All 49 pages were checked in light and dark with axe-core (WCAG 2.0 to 2.2, A and AA, and best practice).

| Check | Result |
|---|---|
| Rule check | No problems, except one kept on purpose (D-225): project rows and skill chips have a short spoken name |
| One `h1`, no skipped heading levels | All pages |
| Works at 320px wide | All pages, no sideways scroll. A 1280px window at 400% zoom is this width |
| Touch targets of 44px | No target under 44px on the pages checked. Links inside sentences are smaller, which the standard allows |
| Skip link, theme kept, dialogs hold and return focus | Pass |

Not tested: a real screen reader, and a real phone.

## Search

- 44 sitemap addresses pass the build check: title, description, canonical, structured data, links.
- 56 pages keep their head, one heading and working links after scripts run.
- Unknown addresses return a real 404.

## Payment and sign-in

62 of 62 browser checks pass on the final build, twice in a row, with a stand-in Razorpay and an empty test database. No real charge, no live data. Nothing changed in `backend/`, the booking page, prices or content.

One gap was found, older than this step: a changed name after a refresh could open a second order while the first payment was unconfirmed. It is fixed on its own in `28e4fae` (D-226), with 66 of 66 browser checks and all 303 backend tests passing after it.

## Fixed in this step

- Home downloaded every project, post and journey entry to show a few titles.
- The text of a post waited for all scripts; it is now in the page itself.
- Privacy, Terms, Refund and Updates went blank for a moment while loading.
- The selected filter's count was too light to read easily.
- Text links were too small to tap on phones.
- The activity graph could not be scrolled from the keyboard.
- In light mode the phone's browser bar started dark.

## Still open

- Before going live: one real test-mode payment and one Google sign-in by the owner.
- After going live: `npm run check:seo:live`, and Lighthouse on the live site.
- The test browser sometimes crashed, and Lighthouse then failed on this site, on the step 14 copy too. In a longer count, 24 loads of each version had no crash, and the final timing runs had none. The computer was very low on memory, which is the likely cause but not proven.
