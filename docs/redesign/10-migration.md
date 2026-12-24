# 10 - Migration from the current portfolio

Based on reading this repository on 23 December 2026. Only documentation has changed so far.

## The short version

The current site is a working product with payments, sign-in and an AI assistant. The reference is a simple personal site. So: **replace the look and the page layouts; keep the systems, the sections and the content.** What happens to each page and feature is in `12-content-audit.md`.

## Rules that changed

This spec replaces the Monograph direction. `CLAUDE.md` and `DESIGN.md` were updated on 23 December 2026 (task 1).

| Old rule | Where | New rule |
|---|---|---|
| Lime accent `#C6F432` | DESIGN, CLAUDE | Neutral page, one accent per project |
| Dark only | DESIGN | Light and dark, following the OS |
| Warm near-black `#0E0D0B` | DESIGN | `#0C0C0C` and `#FBFAF9` |
| Fraunces, Geist, Geist Mono; Inter banned | DESIGN, CLAUDE | Newsreader, Inter, JetBrains Mono |
| Radius 0 / 4 / 8 | CLAUDE | 7.6 / 9.6 / 12 / 16 |
| 8px spacing only | CLAUDE | 4px base, steps in doc 01 |
| Signature layer S1-S8 mandatory | CLAUDE, DESIGN | One signature: the running stitch |
| Lucknow arch (S3) | DESIGN | Removed |
| Custom cursor, magnetic buttons (S5) | DESIGN | Removed |
| Name reacts to cursor (S6) | DESIGN | Removed |
| Arrivals of 720 / 680ms | CLAUDE, `motion.js` | 400ms, 10px, 80ms stagger |

**Rules that stay:** English only, facts from the repo only, no invented numbers, content visible without script, hero painted on the first frame, no gradients or glows, no emoji icons, reduced motion respected, and the note about not reformatting `projectsData.js`.

## Keep unchanged

| Item | Reason |
|---|---|
| `backend/`, all payment and sign-in code | Working and tested; not a design concern |
| `api/backend.js`, `api/chat.js`, `api/content.js`, `lib/chat/` | Same |
| `src/services/`, `src/lib/request.js`, `checkoutKey.js`, `botCheck.js`, `loginFlow.js`, `validate.js` | Behaviour only |
| `scripts/route-heads.js`, sitemap, CSP and SEO checks | Search ranking depends on them |
| `src/data/blogs/`, `blogsData.js`, `archivedBlogsData.js` | Content and its selectors |
| All current URLs | No redirect is needed for this redesign |
| All existing tests | The safety net for tasks 4 to 14 |

## Keep and restyle

| Current | Becomes |
|---|---|
| `CommandPalette` and `commandRegistry.js` | `search/SearchDialog`; keep the data and recent searches. Done |
| `useFocusTrap`, `clipboard.js`, `dates.js`, `format.js` | Used by the new dialog, copy buttons and dates |
| `Reveal.jsx`, `revealGate.js`, `motion.js` | Same approach with the new values |
| `viewTransition.js` | Base of the theme change |
| `ArticleTOC`, `ReadingProgress`, `ArticleShare`, `StructuredArticleContent` | Contents rail, progress, post footer, post body |
| `FooterClock`, `GitHubPulse`, `api/github-activity.js` | City clock, commit graph (extend to 53 weeks) |
| `CopyEmail`, `TextLink`, `RowArrow`, `Tag`, `Button` | New control styles |
| Pages for services, booking, support, login, activity, legal | New layout parts around the same forms and logic |
| `src/lib/easterEggs/console.js` | Kept as is |

## Replace

| Current | With |
|---|---|
| `Home.jsx` and `components/home/hero` | Sections in doc 04 |
| `TopChrome`, `NavPill`, `MobileMenu` | `Navbar` and `BackRow` |
| `Footer` | Footer in doc 03 |
| `Projects.jsx`, `ProjectDetail.jsx` | Doc 05 |
| `BlogPost` page layout | Doc 05 |
| `NotFound.jsx` | Doc 05 |
| `src/index.css` colour and type tokens | `tokens.css` |

## Delete

Approved by the owner on 23 December 2026 (`12-content-audit.md`). Each goes when the task that replaces it is done.

Check for remaining imports before each deletion.

- `chrome/Cursor`, `useMagnetic`, `chrome/ScrollProgress`, `chrome/RouteEnter`
- `home/FigmaSelect`, `home/WorkPeek`, `ui/HoverPreview`
- `Arch.jsx`, `lib/arch.js`, `lib/ambient.js`, `lib/atlas.js`, `LineMask.jsx`
- `ui/Card` and `ui/AnimatedNumber`, if nothing uses them
- Fraunces, Geist, Caveat and signature font files, with their licence files
- `useAutoScroll`, `App.css` and page CSS files that end up empty

## Pages the reference does not have

| Page | Suggestion |
|---|---|
| `/about`, `/journey`, `/skills` | Keep the URLs. Journey and About are in the navbar; Skills is on Home, in search and the footer |
| `/services` | Keep. In the navbar, on Home, in search and the footer |
| `/booknow`, `/support` and payment pages | Keep. Reached from Services, search and the footer |
| `/recruiter` | Removed (D-207). Permanent redirect to `/about` |
| `/contact` | Removed (D-207). Permanent redirect to `/about#contact`; every link is now an email link |
| `/updates` | Keep |
| `/login`, `/my-activity`, `/my-supports` | Keep. Account picture in the navbar when signed in; `Sign in` in the footer and search |
| AI assistant | Move from the floating button into search as an action, `Ask about my work`, plus one footer link |

Removing the always-visible assistant button and account control from the top bar is the largest change for existing users.

## Content I still need from you

### Must have before building the home page

| # | What | Why |
|---|---|---|
| 1 | ~~One-line role~~ | Answered: `Full-stack developer working with AI and machine learning.` |
| 2 | ~~LinkedIn~~ | Answered: `https://www.linkedin.com/in/gauravky/`. **The resume still has `ggauravky`; please fix the PDF** |
| 3 | ~~Email~~ | Answered: `gaurav.ky.work@gmail.com`. The resume still shows a personal address |
| 4 | ~~Home projects~~ | Answered; see doc 04 |
| 5 | Check the drafted summaries, years and languages | `11-project-facts.md` |
| 6 | Avatar image | `public/images/profile.jpg` exists; confirm it or send another |

### Needed for the project pages

| # | What |
|---|---|
| 7 | Real metrics with their source, for at least the 4 home projects. None is fine; invented is not |
| 8 | 2-5 known limitations for each featured project |
| 9 | 3-5 highlights for each featured project |
| 10 | Year for each award or placement, if any |
| 11 | Demo videos, if you want them (16:9, under 3 minutes, with a poster image) |

### Optional

| # | What |
|---|---|
| 14 | An X profile, if you want it linked |
| 15 | Custom domain |

### Things to check in the resume

- It says "Shipped 1 React/Node/Express/MongoDB feature modules". The number and the plural disagree.
- It claims a 30% reduction in manual work. Be ready to say how that was measured before the site repeats it.
- It shows a phone number, and it is a public file. Decide whether you want that.
- It lists 2 internships; `journeyData.js` has 3.

## Risks

| Risk | Guard |
|---|---|
| Search ranking drops | Same URLs, titles and structured data; run `test:seo:rendered` and compare before release |
| Theme script blocked by the CSP | Add its hash through the existing build check in task 2 |
| Payment or sign-in breaks during restyling | Task 13 changes markup only; run every related test |
| Two designs live at once | Everything happens on `feat/redesign`. Merge when all pages are converted |
| Looks too close to the reference | Compare the finished home page side by side; colours and fonts match by choice, so the avatar, wording, year index, theme change, 404 and content must clearly differ |
