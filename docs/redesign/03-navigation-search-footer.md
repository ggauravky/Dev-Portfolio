# 03 - Navigation, search, theme toggle, footer

## Navbar (REF)

Home page only. Sub-pages use a **back row** instead.

```
|projects  writings  stack                    search [Ctrl K]   (theme)   resume ↗|
 x352                                                                         x1088
```

| Item | Target | Notes |
|---|---|---|
| 1 | `/projects` | Route |
| 2 | `#writings` | Same-page anchor |
| 3 | `#stack` | Same-page anchor |
| Search | opens dialog | Hidden below 640 |
| Theme | toggles theme | 28x28 button |
| Resume | `/resume.pdf` | New tab, 14px arrow icon |

**Specs**

- Sticky, 60px tall (16px vertical padding), solid page background, no border, no shadow, no blur.
- Links 15px, weight 500. 24px gap.
- Hover: muted to near-ink colour over 300ms.
- Search label is mono 12px. Its `kbd` is mono 10px, 1px border, 4px radius, 6px by 1px padding.
- **Scrolling changes nothing** in the bar.
- **No active state.** The current section is not marked, and there is no `aria-current`.
- Anchor clicks scroll smoothly (`scroll-behavior: smooth`), about 700ms for 1500px.
- Focus: browser default outline (`1px auto`, muted colour).
- No skip link.
- Mobile: the same row at 390px, without search.

**Back row on sub-pages:** left, a 12px arrow plus a mono 12px link (`home`, `all projects` or `back to home`). Right, the theme button. 40px margin below. Not sticky, except inside the post's contents rail.

### MINE

The bar is on **every page**, with my pages in it (`12-content-audit.md`).

- 720px and up: `Gaurav` (home), `Projects`, `Services`, `Journey`, `Blog`, `About`, then `Find`, theme, `Resume` and, signed in, the account picture.
- Below 720: `Gaurav`, search, theme and the menu button. The pages, `Resume` and `Sign in` (or `My activity`) are in the menu.
- The current page has `aria-current`, `--ink` text and a stitched underline, which slides to the link under the pointer and back.
- **The thread:** the bar's bottom edge is a hairline that is sewn as the page scrolls. Its last stitch is the **stitch cursor**: it lies flat and stretches while it moves, and stands up as a text cursor when it stops. It blinks three times, then stays. The menu and Back to top use the same one.
- **The menu** (`PhoneMenu.tsx`, `menuMotion.ts`): a cloth on a spring drops from the bar with a bending hem, and the thread sews the names on, one knot each. Choosing a page underlines the name, runs the thread back to its knot, changes the page behind the cloth and lifts it. The page's file is asked for on the first touch; after 600ms the page's own loading state shows instead.
- It closes with its button, `Esc`, the back button, a page change, search, the assistant, or a screen that becomes 720px wide. Tab stays in the bar and the menu. The page behind is `inert` once nothing moves; until then a clear shield covers it, because `inert` restyles the whole page.
- Skip link: `Skip to content`.
- Inner pages have a back link to their parent page under the bar. It scrolls away.

## Search dialog (REF)

### Open and close

| Action | Result |
|---|---|
| `Ctrl+K` (or navbar, footer, 404 button) | Opens, input focused, page scroll locked |
| `Ctrl+K` again | Closes |
| `Escape` | Closes |
| Click outside | Closes |
| `/` | Nothing |

The `Cmd+K` binding on macOS: NOT VERIFIED.

### Layout at 1440

```
        scrim: black 70%, 8px blur, dialog starts at 12vh
        ┌──────────────────────────────────────────────┐  576 wide, radius 16
        │ (q)  {placeholder}                     [esc] │  input row 48 + 1px rule
        ├──────────────────────────────────────────────┤
        │ GROUP LABEL                                  │
        │ ▓ (icon) Item                                │  row 41, active row filled
        │   (icon) Item                     hint     ↗ │
        │   ...                      max 60vh or 420px │
        ├──────────────────────────────────────────────┤
        │ ↑↓ to move, ↵ to open               [Ctrl K] │  36
        └──────────────────────────────────────────────┘
```

- Row: 10px by 12px padding, 12px gap, 16px icon, 14px label, 9.6px radius.
- Hint: mono 11px, right aligned, at most 40% width, hidden below 640.
- External items get a 14px diagonal arrow.
- At 390 the dialog is 358 wide with 16px side margins.

### Groups and content

| Group | Contents | Hint |
|---|---|---|
| Pages | home, projects, writing, resume | file type for resume |
| Projects | all projects | one-line summary |
| Writing | all posts | none |
| Elsewhere | GitHub, X, LinkedIn, RSS | handle |
| Actions | copy email, toggle theme, send email | email address |

### Matching and keys

- Projects match on hidden keywords too: typing a tool name lists every project that uses it.
- Matching is not fuzzy. A query with a missing letter returned nothing.
- First result is active on open. Arrows move it and **wrap** at both ends. Mouse hover also moves it. Enter opens it.
- Empty state: one centred mono line repeating the query; the dialog shrinks to fit.
- Result ranking rules: NOT VERIFIED.

### Motion

The panel fades in and rises 8px over 600ms `ease-out`. Closing is instant.

### Accessibility

Good: `role="dialog"`, `aria-modal`, a listbox with `aria-activedescendant`, `aria-selected` rows.

Gaps: Tab leaves the dialog, and focus is not returned to the opener on close.

### MINE

- Reuse `cmdk`, already a dependency, and the data in `src/data/commandRegistry.js`.
- Groups: Pages, Projects, Services, Blog, Skills, Profiles, Actions (copy email, change theme, ask the assistant, sign in or out). Keep recent searches and the category filter.
- Services rank first for `price`, `book`, `hire` and `cost`. Each opens its service page.
- Trap focus, return focus on close, support `Cmd+K` and `Ctrl+K`, show the correct key per platform.
- Tolerate one typo, only when nothing matches exactly.
- Dark scrim without blur. With nothing typed: recent searches, pages, services, actions.
- Open in 200ms, not 600ms. People use this for speed. Keep the 8px rise.
- Mark the active row with `--selected` and a 2px stitched left edge.

## Theme toggle

### REF

- Rest: 16px sun (dark) or moon (light) in a 28px button.
- Hover: the icon shrinks to 50% and fades, and a small rocket scales in, both 200ms. The rocket rumbles on a 120ms loop.
- Click: a rocket flies across the page while the new theme is revealed behind it as a growing circle. It uses the View Transitions API.

| Direction | Path | Reveal | Duration |
|---|---|---|---|
| Dark to light | Curves from bottom left to top right | Circle grows from the rocket | 2200ms for the first two uses, then 1200ms |
| Light to dark | Drops from top right to bottom left | Circle grows from top right | Same |

- The path varies each time, and about 40% of flights include a small trick.
- With reduced motion, or without View Transitions, the theme switches at once.

### MINE: sunrise and nightfall

Same idea, a delightful theme change, with a different object. **Do not use a rocket.** This replaced the needle and thread (D-239).

1. Rest: a horizon with the light that is in the sky now, the sun in light and the moon in dark. 28px button, 44px to a finger.
2. Hover or focus: it lifts 2px; the rays or two stars open.
3. Click: a glowing, wavy edge crosses the page, bottom leading, and shows the new theme behind it. The old light leaves the button and sets ahead of the edge. The new one rises behind the edge and lands in the button with one ring.
4. To light runs from the left, with birds and sun glints. To dark is its mirror image from the right, with stars, one shooting star and fireflies. Both have two ranges of hills, clouds, dust along the edge and a comet's tail.
5. 1700ms for the first two, then 1000ms.
6. Repeat clicks on the button are ignored. A click anywhere else ends the change at once and still does its job.
7. Reduced motion, no View Transitions, or a drawing file that does not arrive in 800ms: instant switch.

Files: `themeWipe.ts` (the switch), `themeMotion.ts` (timing and paths), `themeSky.ts` (the canvas, loaded on hover, focus or first click), `themeIcon.ts` (the shapes both use).

`src/lib/viewTransition.js` already exists. Read it before adding a second helper.

## Footer (REF)

Shared by home, lists and project pages. Posts have their own (see `05-subpages.md`). The 404 has none.

```
────────────────────────────────────────────────────────── rule edge
{contact question} {link}.

{h:mm AM/PM} in {CITY}, {TZ}        ping me ↗  ·  search [Ctrl K]  ·  back to top

this page · {ttfb} · {kB} · {protocol} · {source}            try: curl -L {domain}
```

| Part | Behaviour |
|---|---|
| Contact line | 15px, light weight. The link is a `mailto:`, underlined at 20% opacity, 60% on hover |
| Clock | 12-hour time in the owner's time zone, not the visitor's. No seconds. Update interval NOT VERIFIED |
| Email link | Arrow icon hidden at rest, slides in from 4px left and below on hover, 300ms |
| Search | Opens the dialog |
| Back to top | Smooth scroll to 0, about 600ms from 1556px |
| Page stats | Read from the browser's Navigation Timing entry: time to first byte, encoded size, protocol, and network or cache |
| Terminal hint | Text only, not a button |

Sizes: controls are mono 12px, the last row mono 11px. Below 640 both rows stack and centre.

### MINE

Across the whole screen, beneath the page: the page ends in a stitched hem that swings a little on scroll (D-246).

```
~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~  hem
Internships, freelance     Site - - -   Profiles - -  Help - - -
projects and               Home         GitHub        Ask the assistant
collaborations, by email.  Projects     LinkedIn      Support my work
[Email me | copy]          ...          ...           Sign in

{time} in Lucknow, India IST                          Find [Ctrl K]
© {year} Gaurav Kumar Yadav.   Privacy Terms Refunds  Back to top  (Ask)
```

- Below 960 the groups go under the sentence; below 720 they stack, two links a row, and the copyright is the last row.
- The last row ends 16px above the bottom (plus the safe area). In the footer the assistant's pill shrinks to a round button at that row's right end, centred on it. Pages without the assistant keep no room for it.
- Back to top scrolls up while the thread flies to the bar. The visitor's own scroll, touch or key, or the menu, ends it at once.
- When signed in, `Sign in` becomes `My activity` and `Sign out`.
- The clock is the one the site already has (`FooterClock`).

## Small touches

| Touch | REF | MINE |
|---|---|---|
| `curl` response | Yes | No |
| Theme toggle spectacle | Rocket | Thread |
| 404 as a terminal reply | Yes | Different layout, see `05-subpages.md` |
| Page load stats | Yes | No |
| Console message, Konami code | None found | Keep the existing console note |
| Extra shortcuts (`/`, arrows for prev/next) | None | None |
| Cursor effects | None | None; remove the custom cursor |
