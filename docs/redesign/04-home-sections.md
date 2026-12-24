# 04 - Home sections

My order: hero, about, selected work, GitHub activity, **services**, journey, notebook, skills, contact, footer. The wireframe and the reasons are in `12-content-audit.md`. "REF" blocks below are measurements to borrow, not content to copy.

## Shared section header

```
{label}                                              {link} →
═══════════════════════════════════════════════════════════════  rule edge, 1px
```

- Label: mono 14px, muted, lower case, an `h2`.
- Link: mono 12px, 12px arrow that moves 2px on hover.
- Label and link share a baseline, with 16px to the rule.
- Reveals once on scroll (see `06-animations-interactions.md`).

## 1. Hero

```
[avatar 48]  {MY_NAME}                          title 48/52.8, 16px gap
                                                24
{ONE_LINE_ROLE_AND_VALUE}                       lead 18/24.75, max 576
                                                12
{SECOND_SENTENCE with 2-4 inline project links} body 15/1.625, muted
                                                20
{CITY}  ·  {EMAIL} [copy]                       mono 12
(commit) {message} in {repo} · {date}           mono 12, 6px below
                                                32
[Resume] [GitHub ↗] [LinkedIn ↗] [X ↗] [Email ↗]  30px buttons, 10px gap
```

| Part | REF behaviour |
|---|---|
| Avatar | 48px circle (44 mobile), 1px border. No hover effect |
| Inline links | Underlined at 25% opacity, 4px offset; 70% on hover. They go to project pages |
| Email | Click copies it. The icon turns into a check, then reverts 1.7-2.4 seconds later |
| Latest commit | Message truncates; links to GitHub; opens in a new tab. Rendered on the server. Its data source and refresh rate are NOT VERIFIED |
| Resume button | The only filled button |
| Other buttons | 1px border at 5%, muted text; border and text brighten on hover; the arrow moves 2px up and right |

**MINE**

- Avatar as specified in `01-design-tokens.md`.
- Buttons: `Resume` (filled with `--ink`), `GitHub`, `LinkedIn`. Filled buttons use ink, not the accent.
- Add availability to the location line only when it is true, from `src/data/siteStatus.js`.
- No latest commit line: that is his feature.
- The heading and lead must be visible on the first frame. The reference server-renders them at `opacity: 0`, which leaves the page blank until its script runs. Do not copy that.

## 2. About

The two paragraphs on today's home page, body 15/1.625, max 576px, with a link to `/about`. "Open to" comes from `OPEN_TO` in `aboutData.js` and shows only while `siteStatus.availability` is set.

## 3. Selected work

REF shows 4 rows out of 10.

```
01   {title}  {short summary}                                {language} (↗)
     {description, up to 2 lines, max 576}
     {metric} · {metric} / {tool} · {tool} · {tool} · {tool}
─────────────────────────────────────────────────────────────── 1px
02   ...
```

- The whole row is one link. 24px vertical padding, 40px index column (28 mobile).
- Title 16px medium, summary 14px light, on one baseline. Language is mono 11px, right aligned.
- The metric line is in the project's accent. At 390 the tools wrap to their own line.
- Hover, all 300ms: a barely visible row tint (1.2%), index takes the accent, title brightens, and an arrow slides in from 4px left. Keyboard focus does the same and underlines the title.
- Before hover, the arrow's space is reserved, so nothing shifts.

**MINE**

- Replace the `01` index with the **year** (`'26`). Order is not information here; date is.
- Each row has its own accent, as in the reference. The four values are in `11-project-facts.md`.
- Show 4 rows, in this order: InsightAudio, RAG-Based AI Teaching Assistant, Real-Time Chat App, InstaX.
- A metric must come from real evidence. If a project has none, start the line with the tools.

## 4. Services

Specified in `12-content-audit.md`: rows, data fields, behaviour and states, with all but the first service folded (D-247). The link in the header goes to `/services#booking`.

## 5. Journey

```
{date}   {title}
         {organisation}, {type}
```

The 3 newest entries of `journeyData.js`, with a link to `/journey`. Same row rhythm as the notebook. Internships are entries here, so there is no separate experience section.

## 6. Notebook (REF: writings)

```
{post title}                                         {Mon D, YYYY}
                                                     54px per row, no dividers
{post title}                                         {Mon D, YYYY}
```

- 2 newest posts. Title 15px medium; date mono 13px.
- Hover: title and date brighten, 300ms.
- Below 640 the date goes under the title with a 12px gap.

MINE: show 3, all three are published. Use `getPublishedBlogs()`, not the raw array.

## 7. Skills (REF: stack)

```
{label}                                   {hover hint, 640+ only}
═══════════════════════════════════════════════════════════════
{group}      [tool] [tool] [tool] [tool]
{group}      [tool] [tool] [tool] [tool] [tool] [tool]
             [tool]
```

- A definition list. Group label mono 11px in a 136px column; 20px between groups.
- Chips: mono 13px, 34px tall, 12px side padding, 1px border, 8px gap.
- A tool used in a project is a **link to the first project that uses it**. A tool with no project is plain text with no hover.
- Hover or keyboard focus shows a tooltip under the chip listing the projects: panel background, 11px, 6px below, at most 224px wide. It rises 8px over 600ms.
- The chip's accessible name already includes the project list.
- On touch, tapping follows the link. The tooltip does not appear first.

MINE: groups and names from `skillsData.js`; all 7 groups (a group over 8 shows 6, then "Show more", D-249), only on Home (`/skills` redirects to `/#skills`, D-227). No sentences or legend: the section fits one screen (D-228). Chips are 30px, mono 12px, 6px gap. Each skill shows its project count and opens a preview card (`SkillCard.tsx`). Build the usage list from `projectsData.js`. On touch, show the project count in the chip (`React 14`), since there is no hover. Tooltip at 200ms.

## 8. GitHub activity (REF: activity)

```
┌───────────────────────────────────────────────────────────┐ radius 12
│ Mar     Apr    May     Jun    Jul ...              Dec    │ month labels 12
│ ▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪▪   │ 7 rows
│ {N} contributions in the last year      Less ▪▪▪▪▪ More   │
└───────────────────────────────────────────────────────────┘
```

- 11px squares, 4px gap, 2px radius, 20px card padding (16 mobile).
- The full year is 791px wide and the card shows 646px, so the oldest weeks are cut off on the left and the newest are always visible. At 390 about 5 months show. The area scrolls sideways with a hidden scrollbar.
- Hovering the card lifts its border and tint, 300ms. Hovering a day shows no tooltip.
- Data: the browser calls the public API `github-contributions-api.jogruber.de` for the user's name. While loading, grey squares pulse in a 1750ms loop, 20ms apart.
- If that request fails, the card shows the calendar package's raw error sentence, including the user name. A gap.

MINE: use the existing `/api/github-activity` endpoint, which is cached and hides the upstream service. It currently returns 26 weeks of days, so extend it to 53 for this graph. Colours are `--heat-0` to `--heat-4`. Give the graph a text summary and add a day tooltip (`{N} commits on {date}`). On failure, show the stored count and the error line from the microcopy table.

## 9. Contact

The sentence on today's home page, `Email me` (a `mailto:` link) and the email with its copy button. Google One Tap stays on Home.

## 10. Footer

See `03-navigation-search-footer.md`.
