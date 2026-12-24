# 00 - Overview

Research date: 23 December 2026. Reference: `https://avichal.me/` (Next.js on Vercel), inspected with Chrome through Playwright.

These docs describe the reference's **structure, measurements and behaviour**. They hold none of its text, images or code. Content appears as `{PLACEHOLDER}`.

**How to read the docs**

- **REF** = measured on the reference.
- **MINE** = the decision for this portfolio. Build from MINE; use REF to understand the intent.
- **NOT VERIFIED** = could not be observed. The full list is in [Verification](#verification).

| Doc | Use it for |
|---|---|
| `01-design-tokens.md` | Colours, type, spacing, paste-ready CSS |
| `02-layout-responsive.md` | Container, grids, breakpoints |
| `03-navigation-search-footer.md` | Navbar, Ctrl+K, theme toggle, footer |
| `04-home-sections.md` | Each home section, with wireframes |
| `05-subpages.md` | Project list and detail, blog list and post, 404 |
| `06-animations-interactions.md` | The full interaction table |
| `07-components.md` | Components, props, states |
| `08-content-model.md` | Data schemas |
| `09-build-plan.md` | Stack, folders, tasks, targets |
| `10-migration.md` | Keep, replace, delete, content still needed |
| `11-project-facts.md` | Draft summary, year and language for all 26 projects |
| `12-content-audit.md` | What the site has, what happens to each part, Home and Services wireframes, open questions |

## Sitemap (REF)

| Route | Status | Page type |
|---|---|---|
| `/` | 200 | Home |
| `/projects` | 200 | Project list with filters |
| `/projects/{slug}` x10 | 200 | Project detail |
| `/blog` | 200 | Blog list |
| `/blog/{slug}` x5 | 200 | Blog post |
| `/resume.pdf` | 200 | Static file, opens in a new tab |
| `/rss.xml` | 200 | Feed |
| `/sitemap.xml`, `/robots.txt` | 200 | Crawler files |
| `/curl` | rewrite target | Plain-text card for terminals, disallowed in robots |
| any other path | 404 | Custom 404 |

No other internal route was linked. Two project pages also link to an MP4 demo.

### Browser versus `curl -L`

Same URL, different response based on the user agent:

| | `curl` | Browser |
|---|---|---|
| Content type | `text/plain; charset=utf-8` | `text/html; charset=utf-8` |
| Size | 1,889 bytes | 65,167 bytes uncompressed |
| `X-Matched-Path` | `/curl` | `/` |
| Body | Box-drawn card: name, one-line role, location and email, then a `projects` table (name, summary, URL), then `links`, then a closing one-liner | Full page |

The site footer advertises it with a `curl -L {domain}` hint.

## Design character (REF)

A quiet, single-column reading page that rewards closer attention.

1. **One narrow column.** 768px maximum on every page except posts. Nothing goes full-bleed.
2. **Hairlines, not cards.** Sections and rows are separated by 1px lines at 5% opacity. The only boxes are diagrams, the activity graph, code and dialogs.
3. **Three voices of type.** Serif for names and titles, sans for sentences, mono for facts (dates, stack, labels, controls).
4. **Neutral base, colour as data.** The page is grey. Each project owns one pastel accent, seen on its metric line, its index on hover, its bullets and its diagram.
5. **Short, small motion.** 10px rises over 400ms, 2px arrow nudges, colour fades. One extravagance: the theme toggle.
6. **Proof over claims.** Metrics on rows, trade-offs and limitations on detail pages, playable diagrams, live commit, live graph.
7. **Written for engineers.** Ctrl+K, a terminal response, page-load stats, a 404 shaped like a terminal reply.

## Page types

| Type | Container | Distinct features |
|---|---|---|
| Home | 768 | Only page with the sticky navbar |
| List (projects, blog) | 768 | Back link + theme toggle row, large serif title with an italic second half |
| Project detail | 768 | Diagram, stats, numbered steps, decisions, limitations, prev/next |
| Blog post | 1200 | Sticky contents rail, progress bar, own footer |
| 404 | 768 | Vertically centred, terminal block, ways back |

## My version in one paragraph

The reference is used for layout, spacing, motion and interaction quality only. **Sections, names, order, content and features come from this website** (`12-content-audit.md`). MINE keeps the column, hairline rows, motion timing, **colours and fonts**. It has its own sections (about, services, journey, notebook, skills, contact), avatar, wording, year index and 404, and a **running stitch** as the signature line in place of the rocket. The stitch refers to the hand embroidery Lucknow is known for. See `01-design-tokens.md`.

## Verification

Every doc was checked against the live site on 23 December 2026. See the tables below.

### Spot-check

42 documented values were compared with live computed styles by script. **41 matched.** The miss was code block text size: the class says 13px, but a global rule wins and the real size is 12.6px. All code sizes were then re-measured and corrected.

Values covered: page colours in both themes, navbar box, position, type and transition, title size and tracking, avatar, project row padding, grid and type, tool chips, graph card, search dialog size, radius, colour, timing and row height, filter pills, diagram view box and flow timing, project accent, section padding, article and rail widths, post type, 404 block and caret. The theme change duration was tested over six clicks in a row: 2200, 2200, then 1200ms.

### Coverage

"Full" = screenshots plus structure, measurements and interactions. "Layout" = loaded in both themes and checked for the right theme, title size and sideways overflow, with structure counted at 1440.

| Page | 390 | 768 | 1440 | 1920 | Themes |
|---|---|---|---|---|---|
| Home | Full | Full | Full | Full | Both |
| Project list | Full | Full | Full | Full | Both |
| Project detail: weft | Full | Full | Full | Full | Both |
| Project detail: dploy, basalt | Layout | Layout | Full, playable tab used | Layout | Both |
| Project detail: cue, distill-lab, gobox, notify, linklytics, drawx, tinker | Layout | Layout | Layout | Layout | Both |
| Blog list | Full | Full | Full | Full | Both |
| Blog post: newest | Full, top screen captured | Full, top screen captured | Full, top screen captured | Full, top screen captured | Both |
| Blog post: the gRPC one | Full, contents bar and sheet | Layout | Full, copy, contents and image viewer | Layout | Both; interactions in dark |
| Blog post: the other 3 | Layout | Layout | Layout | Layout | Both |
| 404 | Full | Full | Full | Full | Both |
| Resume PDF | - | - | Link only | - | - |
| `curl` response | - | - | Read in full | - | - |

Interactions were recorded mainly at 1440 in dark. Search, theme change, contents bar and touch taps were also tested at 390.

### NOT VERIFIED

| Item | Why |
|---|---|
| Where the latest commit comes from and how often it refreshes | Rendered on the server |
| How often the footer clock updates | No change seen in a 3 second watch |
| Search result ranking | Only matching was tested |
| `Cmd+K` on macOS | Tested on Windows |
| Exact curve for rows that move after filtering | Sampled only |
| Quote styling as rendered | None in the post checked |
| Safari, Firefox, and real phones | Tested in desktop Chrome, with touch emulation |
| Theme change without View Transitions | Read in the script, not run |
| Version of the animation library | Not exposed |
| Screen reader output | Roles and labels were read, not listened to |
| Demo video playback and resume contents | Not opened |
| Real loading speed for visitors | Not measured; headless timings are not comparable |
