# 09 - Build plan

## Stack choice

**Stay on the current stack:** Vite, React 18, React Router, Tailwind, `framer-motion`, `cmdk`, `lucide-react`.

| Option | Verdict |
|---|---|
| Keep Vite | **Chosen.** Payments, sign-in, the assistant, per-route heads, the CSP check and all tests depend on it. Every reference feature can be built here |
| Move to Next.js | The reference uses it, but a visitor would see no difference. It would mean re-testing payments and sign-in for a visual redesign |

What the reference gets from its framework, and the replacement here:

| Reference | Here |
|---|---|
| Server HTML | The build already writes one HTML file per route. Paint the hero immediately |
| Terminal response by user agent | A rewrite rule in `vercel.json` with a `user-agent` condition |
| Server-rendered commit | A cached serverless endpoint |
| Self-hosted fonts | Already done in `public/fonts` |

**No new runtime dependency.** Build the activity graph as a small SVG component. TypeScript for new files works in Vite, but the build does not type-check; adding `typescript` as a dev dependency for a check script is a decision for you.

## Folder structure

```
src/
  styles/tokens.css            the block from doc 01
  data/
    profile.ts
    servicesData.js  journeyData.js  skillsData.js   keep as they are
    projectsData.js            keep, add fields
    blogs/  blogsData.js       keep
  components/
    layout/    Page Navbar BackRow SectionHeader Footer Reveal
    controls/  Button TextLink CopyButton ThemeToggle FilterBar KeyHint
    home/      Hero About SelectedWork Services Journey Notebook Skills GitHubActivity Contact
    services/  ServiceRow (Home and /services)
    project/   ProjectRow StatRow DiagramFrame StepList PrevNext MediaFrame
      diagrams/   one file per project
    post/      ReadingProgress ContentsRail ContentsSheet CodeBlock Figure
    search/    SearchDialog
  lib/  theme.ts  motion.js  skillUsage.ts
api/
  github-activity.js           extend
```

## Tasks

The owner approved `12-content-audit.md` on 23 December 2026. Its last two answers (price and examples) came the same day. D-207 later removed the contact and recruiter pages.

Branch: `feat/redesign`. Do them in order. Each ends with its checks passing and nothing half-converted. **After each one, show the owner the result and wait.** Commit only when asked.

| # | Task | Done when |
|---|---|---|
| 1 | **Rules.** Update the redesign section of `CLAUDE.md` and mark `DESIGN.md` as replaced (see doc 10) | A new session cannot find two conflicting rule sets |
| 2 | **Tokens and fonts.** Add `tokens.css`, map Tailwind to the variables, add Newsreader, Inter and JetBrains Mono, set the theme class before first paint | Both themes show on `/_kit`. No flash on reload in either. CSP check passes with the inline script's hash. Computed colours equal doc 01 |
| 3 | **Layout parts.** Page, SectionHeader, Reveal, BackRow, Button, TextLink, CopyButton | Rule and text edges match doc 02 at 390, 768, 1440 and 1920, within 1px. Content shows with JavaScript off for Reveal |
| 4 | **Navbar, footer, theme toggle.** My pages in the bar, on every page | Sign in, sign out and every current link are still reachable. Keyboard reaches everything. Theme change works, is ignored while running, and is instant under reduced motion |
| 5 | **Search** | Open, close, wrap, hover, Enter, empty state, focus trap and focus return all work. A skill finds its projects. "price" and "book" find the services |
| 6 | **Home: hero, about, work, services** | Service rows open by mouse, touch and keyboard. `Book` reaches the current booking page. Prices match the server file. Hero visible on the first frame. Row hover and focus match doc 06. No layout shift |
| 7 | **Home: journey, notebook, skills, GitHub activity, contact** | Skill usage comes from project data. Graph has loading, ready and error states at one height |
| 8 | **Project list** | Filter is in the URL, survives reload and back. `/projects#{slug}` still works |
| 9 | **Project detail** | All 26 pages render with no empty section. Prev and next wrap |
| 10 | **Diagrams** for the 8 projects that have them | Loops stop under reduced motion and off screen |
| 11 | **Blog list and post** | All 3 posts and the archived ones render. Contents rail, sheet, progress, copy and enlarge work. Add `rss.xml` |
| 12 | **404** | Unknown paths return a real 404 |
| 13 | **Remaining pages.** Services, booking, support, login, activity, journey, about, updates, legal | Each uses the new layout parts. All payment and sign-in tests pass unchanged |
| 14 | **Delete the old layer** (doc 10) | No unused component, font or old colour token remains |
| 15 | **Final check** | Targets below met. Report saved |


## Commands for every task

```powershell
npm run build
```

Then the tests for what was touched: `test:blog`, `test:chat`, `test:auth`, `test:checkout`, `test:resilience`, `test:botid`, and `test:seo:rendered` after a build.

## Accessibility targets

- WCAG 2.2 AA. Text 4.5:1.
- One `h1` per page, no skipped heading levels.
- Skip link, visible focus on everything, focus trapped in dialogs and returned.
- Touch targets 44px.
- Row links have a short accessible name: the title and summary, not the whole row.
- Diagrams and the graph have text alternatives.
- Reduced motion covers **every** animation, including entrances and dialogs.
- Works at 200% zoom and at 320px wide.

Improvements over the reference: its small grey text fails AA in places, entrances ignore reduced motion, search does not hold or return focus, and there is no skip link or current-page state.

## Performance targets

| Measure | Target |
|---|---|
| Lighthouse mobile performance, home | 95 or more |
| Largest Contentful Paint, mobile | under 1.8s |
| Cumulative Layout Shift | under 0.02 |
| Interaction to Next Paint | under 150ms |
| Home script, compressed | under 130 kB |
| Fonts on first load | 3 files, under 150 kB; italic only on posts |
| Search, assistant | loaded on demand |

These are goals I set, not measurements of the reference.
