# 06 - Animations and interactions

Values come from computed styles, keyframes, `document.getAnimations()` and frame sampling on the live site.

**Library (REF):** Motion for React (formerly Framer Motion) for entrances and the filter list, the View Transitions API with the Web Animations API for the theme change, and plain CSS for everything else. The library name is inferred from its API names in the script; its version is NOT VERIFIED.

**Easing names used below**

| Name | Value |
|---|---|
| enter | `cubic-bezier(0.22, 1, 0.36, 1)` |
| ui | `cubic-bezier(0.4, 0, 0.2, 1)` |

"Same" in the mobile column means no difference was found at 390px. Hover effects need a pointer; on touch the tap simply follows the link.

## Table 1: Load and scroll

| Element | Page | Trigger | Before | After | Property | Duration | Easing | Delay / stagger | Tool | Mobile |
|---|---|---|---|---|---|---|---|---|---|---|
| Navbar | Home | load | hidden, 10px up | visible, 0 | opacity, translateY | 400ms | ease-out | 0 | Motion | Same |
| Hero name row | Home | load | hidden, 10px down | visible, 0 | opacity, translateY | 400ms | enter | 0 | Motion | Same |
| Hero text | Home | load | same | same | same | 400ms | enter | 80ms | Motion | Same |
| Hero facts | Home | load | same | same | same | 400ms | enter | 160ms | Motion | Same |
| Hero buttons | Home | load | same | same | same | 400ms | enter | 320ms | Motion | Same |
| Section header | Home | scroll in | hidden, 10px down | visible, 0 | opacity, translateY | 400ms | enter | 0 | Motion | Same |
| Project rows | Home | scroll in | same | same | same | 400ms | enter | 80ms x row (80 to 320) | Motion | Same |
| Post rows | Home | scroll in | same | same | same | 400ms | enter | 80, 160ms | Motion | Same |
| Tools list, activity card | Home | scroll in | same | same | same | 400ms | enter | 0 | Motion | Same |
| Filter pills | Projects | load | hidden, 10px down | visible, 0 | opacity, translateY | 400ms | enter | 160ms | Motion | Same |
| Header, diagram, overview | Project | load | same | same | same | 400ms | enter | 0, 80, 160ms | Motion | Same |
| Each later section | Project | scroll in | same | same | same | 400ms | enter | 0 | Motion | Same |
| Page content | Blog, post, 404 | - | - | - | none | - | - | - | - | Same |
| Activity squares | Home | while loading | grey | slightly lighter grey | fill | 1750ms loop | ease-in-out | 20ms per square | CSS from the calendar package | Same |
| Page change | All | click | - | - | none, instant swap | - | - | - | - | Same |

**Scroll reveal rule:** each block reveals **once**, when it is 50px inside the viewport (`rootMargin: -50px`, threshold 0). Scrolling away and back does not replay it.

## Table 2: Hover, focus, click

| Element | Page | Trigger | Before | After | Property | Duration | Easing | Delay | Tool | Mobile |
|---|---|---|---|---|---|---|---|---|---|---|
| Navbar link | Home | hover | `#a1a1a1` | `#f5f5f5` | color | 300ms | ui | 0 | CSS | None |
| Navbar search + key hint | Home | hover | muted, 10% border | brighter, 20% border | color, border-color | 150ms | ui | 0 | CSS | Hidden |
| Theme icon | All | hover | 100%, visible | 50%, hidden | scale, opacity | 200ms | ui | 0 | CSS | None |
| Rocket in button | All | hover | 50%, hidden | 100%, visible | scale, opacity | 200ms | ui | 0 | CSS | None |
| Rocket rumble | All | while hovered | 0 | up to 0.6px and 3 degrees | translate, rotate | 120ms loop | linear | 0 | CSS | None |
| Rocket flame | All | always (hidden at rest) | scaleY 1, opacity 1 | scaleY 1.5, opacity 0.7 | transform, opacity | 100ms loop | linear | 0 | CSS | Same |
| Theme change, reveal | All | click | circle radius 0 | covers the page | clip-path | 2200ms, then 1200ms from the third use | linear between 66 precomputed steps | starts within about 0.5-1.6s of the click in headless tests | View Transitions + WAAPI | Same |
| Theme change, rocket | All | click | off-page corner | opposite corner | transform | same | same | same | View Transitions + WAAPI | Same |
| Inline text link | Home | hover | underline 25% | underline 70%, white text | color, decoration | 150ms | ui | 0 | CSS | None |
| Email copy icon | Home | hover | 50% | 100% | opacity | 150ms | ui | 0 | CSS | None |
| Email copy | Home | click | copy icon | check icon, reverts about 2s later | icon swap | instant | - | - | React | Same |
| Outline button | Home | hover | border 5%, no fill | border 10%, 2% fill, brighter text | border, background, color | 300ms | ui | 0 | CSS | None |
| Button arrow | Home | hover | 0, 0 | 2px right, 2px up | translate | 150ms | ui | 0 | CSS | None |
| Resume button | Home | hover | `#f5f5f5` | `#ffffff` | background | 150ms | ui | 0 | CSS | None |
| Section link arrow | Home | hover | 0 | 2px right | translate | 150ms | ui | 0 | CSS | None |
| Project row background | Home, projects | hover | none | white 1.2% | background | 300ms | ui | 0 | CSS | None |
| Project row index | Home, projects | hover, keyboard focus | `#525252` | project accent | color | 300ms | ui | 0 | CSS | None |
| Project row title | Home, projects | hover | `#e5e5e5` | white | color | 150ms | ui | 0 | CSS | None |
| Project row title | Home, projects | keyboard focus | plain | underlined | text-decoration | instant | - | 0 | CSS | Same |
| Project row arrow | Home, projects | hover | 4px left, hidden | 0, visible | translate, opacity | 300ms | ui | 0 | CSS | None |
| Post row | Home | hover | grey | brighter title and date | color | 150ms | ui | 0 | CSS | None |
| Blog list row | Blog | hover | arrow 4px left, hidden | 0, visible; title brightens | translate, opacity, color | 300 / 150ms | ui | 0 | CSS | None |
| Tool chip | Home | hover, focus | border 5% | border 10% (20% on focus), 2% fill | border, background, color | 300ms | ui | 0 | CSS | None |
| Tool tooltip | Home | hover, focus | hidden, 8px down | visible, 0 | opacity, translateY | 600ms | ease-out | 0 | CSS | Tap opens the project |
| Tool chip | Home | click | - | first project using it | navigation | - | - | - | Link | Same |
| Activity card | Home | hover | border 5% | border 10%, 2% fill | border, background | 300ms | ui | 0 | CSS | None |
| Activity day | Home | hover | - | - | none, no tooltip | - | - | - | - | Same |
| Contact link | Footer | hover | underline 20% | underline 60% | decoration | 150ms | ui | 0 | CSS | None |
| Footer email arrow | Footer | hover | 4px left, 4px down, hidden | 0, visible | translate, opacity | 300ms | ui | 0 | CSS | None |
| Back to top | Footer | click | scrolled | top | scroll | about 600ms | browser smooth | 0 | Browser | Same |
| Section anchor | Home | click | current position | section | scroll | about 700ms | browser smooth | 0 | CSS `scroll-behavior` | Same |
| Filter pill | Projects | hover | muted | brighter text and border | color, border | 200ms | ui | 0 | CSS | None |
| Filter, rows leaving | Projects | click | opacity 1 | 0, then removed | opacity | 350ms | enter | 0 | Motion | Same |
| Filter, rows staying | Projects | click | old place | new place | transform (layout) | about 400ms to settle | decelerating; exact curve NOT VERIFIED | 0 | Motion | Same |
| Source link arrow | Project | hover | 0, 0 | 2px right, 2px up | translate | 200ms | ui | 0 | CSS | None |
| Prev / next arrow | Project | hover | 0 | 2px outward | translate | 150ms | ui | 0 | CSS | None |
| Playable tab | Project (2) | click | diagram | simulation | content swap | instant | - | - | React | Same |
| Heading link `#` | Post | hover heading | hidden | visible | opacity | 200ms | ui | 0 | CSS | None |
| Code copy | Post | click | `copy` | check and `copied`, reverts within 2.4s | content swap | instant | - | - | React | Same |
| Copy post link | Post | click | `copy link` | `link copied`, reverts within 2.4s | content swap | instant | - | - | React | Same |
| Post card | Post | hover | border 10% | border 25%, 2% fill | border, background | 150ms | ui | 0 | CSS | None |
| Table row | Post | hover | none | white 1.5% | background | instant | - | 0 | CSS | None |
| Figure image | Post | click | in page | full screen | content swap | instant | - | - | React | Same |
| Avatar, footer clock, page stats | - | hover | - | - | none | - | - | - | - | Same |

## Table 3: Keys, time, scroll position

| Element | Page | Trigger | Before | After | Property | Duration | Easing | Delay | Tool | Mobile |
|---|---|---|---|---|---|---|---|---|---|---|
| Search dialog | All | Ctrl+K, buttons | hidden, 8px down | visible, 0 | opacity, translateY | 600ms | ease-out | 0 | CSS | Button only |
| Search dialog | All | Esc, Ctrl+K, outside click | open | removed | - | instant | - | - | React | Same |
| Active result | Search | arrows, mouse move | row plain | row filled 7% | background, color | 150ms | ui | 0 | CSS | Tap |
| Arrow keys on project pages | Project | key | - | - | none | - | - | - | - | - |
| Reading progress | Post | scroll | scaleX 0 | scaleX 1 | transform | follows scroll | none | 0 | JS | Same |
| Current contents item | Post | scroll | 15% line, grey | bright line and text | border-color, color | 300ms | ui | 0 | CSS + JS | In sheet |
| Minutes left | Post | scroll | full time | counts down | text | instant | - | - | JS | Same |
| Contents bar | Post | first H2 passes top | 100% up, hidden | 0, visible | translate, opacity | 300ms | ui | 0 | CSS + JS | Below 1024 only |
| Contents sheet | Post | tap bar | - | open | - | instant | - | - | React | Below 1024 only |
| Diagram dot (D-253) | Project | time | first box | along each line, path by path, 1.5s rest, repeat | transform, opacity | by length, 0.4 to 1s a line | slow at both ends | 0 | browser animation | Full drawing, still |
| Diagram pulse | Project | time | 0.35 | 1 | opacity | 2.4s loop | ease-in-out | 0 | CSS | Same |
| Caret | Project, 404 | time | visible | hidden | opacity | 1.1s loop | step-end | 0 | CSS | Same |
| Diagram draw | Project | time | undrawn | drawn at 55%, holds | stroke-dashoffset | 4s loop | ease-out | 0 | CSS | Same |

## Reduced motion (REF)

| Behaviour | Under `prefers-reduced-motion` |
|---|---|
| Diagram loops, caret | Stop |
| Rocket rumble and flame | Stop |
| Theme change | Instant |
| Entrances and scroll reveals | **Unchanged**: still fade and rise 10px. A gap |
| Search dialog and tooltip rise | Not in the site's reduced-motion rules. A gap |

## Live data

| Widget | Shows | Source |
|---|---|---|
| Latest commit | Message, repository, date | In the server HTML. Upstream NOT VERIFIED |
| Activity graph | Daily counts for a year | Browser request to `github-contributions-api.jogruber.de/v4/{user}` |
| Clock | Time in the owner's city | Browser clock with a fixed time zone |
| Page stats | TTFB, encoded kB, protocol, network or cache | Browser Navigation Timing entry |
| Minutes left | Reading time remaining | Scroll position |

## MINE: motion rules

1. **Match the feel:** 400ms, 10px, `--ease-enter`, 80ms stagger, once. Hovers 150-300ms.
2. **Page arrival (D-250):** on load and refresh the text on screen rises 8px and fades in from 20% (never from nothing, so it counts as painted on the first frame), 300ms each, 40ms apart, 460ms in all; the title and lede only rise. On a page change the old page fades out in 80ms, then the text comes in, 300ms in all. Back, a returning tab and reduced motion show it at once. The numbers are in `src/lib/pageArrival.js`, because it runs before any bundle.
   **Reveal fewer things.** Rows and section headers reveal on scroll.
3. **Never hide content without script.** Add the hidden state only from JavaScript, with a 1200ms fail-safe. `src/components/Reveal.jsx` and `src/lib/revealGate.js` already follow this idea.
4. **Signature:** the stitch.

| Stitch moment | Trigger | Motion |
|---|---|---|
| Text link | hover, focus | Solid underline becomes dashes that travel 10px, 300ms |
| Navbar line | hover, focus, page opens | Slides to the link and home again, 450ms |
| Navbar thread | scroll | Sews itself along the bar's edge |
| Phone menu | tap | The cloth falls on a spring (95/18.5) while the thread runs, 1150ms; a chosen page pulls it back in 420ms; the cloth lifts (150/24.5) |
| Footer hem | scroll | Swings on a spring (130/9), at most 24px |
| Back to top | click | The thread flies to the bar, 850-1300ms |
| Avatar ring | hover, focus | Dashes go once around, 600ms |
| Diagram | playing | A dot travels the solid lines; the box it reaches brightens, then fades. Hover, focus or tap: that box and its lines stay, the rest dims (D-253) |
| Theme change | click | Sunrise or nightfall, 1700ms (1000ms after two uses) |
| Home's folded services | click, tap, Enter, Space | Unfold to their real height, 450ms, rows 80ms apart; fold in 360ms |
| Open service row | click, tap, Enter, Space | Details open downward, 200ms; the plus becomes a minus |

5. **Reduced motion:** everything above becomes instant. Content and state changes remain.
6. Animate `transform`, `opacity`, `clip-path` (theme only), `stroke-dashoffset` (diagrams only) and `background-position` (the text link stitch only, because it must follow wrapped lines). **Exceptions for the stitched navigation (D-246):** the menu's cloth (`clip-path`), its thread (`stroke-dasharray`), the hems and the flying thread (path `d`), the navbar line (`width`) and the assistant's pill as it shrinks (`right`, `width`). Each is small or happens once on a press, follows real time so a slow phone drops frames, starts from where it is when reversed, and stops its loop at rest. Never measure an SVG path while it moves: work its points out first (`threadPath.ts`). **Home's folded services (D-247):** the fold's `height`, once per press, from where it is; no height is left on it at rest. Blur only the 46px over the peek.
7. Pause diagram loops when they are off screen or the tab is hidden.
