# 07 - Components (MINE)

Sizes are taken from REF unless `01-design-tokens.md` overrides them. Types are written in TypeScript because new files should use it.

States key: **R** rest, **H** hover, **F** keyboard focus, **A** active or selected, **D** disabled, **L** loading, **E** error or empty.

## Structure

### `Page`

```ts
{ variant: 'column' | 'post' | 'centered'; children: ReactNode }
```

768 or 1200 container with the outer padding from `02-layout-responsive.md`. Renders `<main id="content">`.

### `Navbar`

No props. Its pages are listed in the file.

| State | Look |
|---|---|
| R | 60px, `--bg`, no rule |
| Scrolled over 8px | 1px `--line` below |
| Item H | `--muted` to `--ink`, 300ms |
| Item A | `--ink` with stitched underline, `aria-current="page"` |

On every page. Contains `Find`, `ThemeToggle`, `Resume` and, when signed in, the account picture.

### `BackRow`

```ts
{ href: string; label: string }
```

A back link under the navbar, on inner pages. The controls are in the navbar.

### `SectionHeader`

```ts
{ id: string; label: string; link?: { label: string; href: string; external?: boolean }; hint?: string }
```

The `h2` and its rule. Link and hint are exclusive. The hint is hidden below 640.

### `Reveal`

```ts
{ order?: number; as?: ElementType; children: ReactNode }
```

Rises once, delay `order x 80ms`, capped at 320ms. Visible without JavaScript and under reduced motion.

### `Footer`

No props. The email sentence, the three link groups, `FooterClock`, `Find`, the legal links, `BackToTop` and the copyright, under `FooterHem` (`stitches.tsx`).

## Controls

### `Button`

```ts
{ kind?: 'solid' | 'outline'; icon?: LucideIcon; external?: boolean; href?: string; onClick?: () => void;
  type?: 'button' | 'submit'; disabled?: boolean; loading?: boolean }   // loading needs an icon, whose place the spinner takes
```

| State | Solid | Outline |
|---|---|---|
| R | `--ink` fill, `--on-ink` text | 1px `--line`, `--muted` text |
| H | 90% ink | `--control` border, `--hover` fill, `--ink` text, arrow +2/-2px |
| F | focus ring | focus ring |
| D | 50%, `aria-disabled` | same |
| L | label stays, width fixed, small spinner replaces the icon | same |

30px tall with a mouse, 44px on phones and touch screens, mono 12px, radius 7.6.

### `TextLink`

```ts
{ href: string; external?: boolean; children: ReactNode }
```

R: solid underline in `--underline`, 4px offset. H and F: stitched underline in the text colour, `--ink` text.

### `CopyButton`

```ts
{ value: string; label: string; copiedLabel?: string }
```

R: copy icon at 50%. H: 100%. A: check plus `copied` for 2s, announced politely. E: selects the text and shows `press Ctrl+C`.

### `ThemeToggle`

No props. R (sun in light, moon in dark), H (it lifts), running (repeat clicks ignored). `aria-label`: `Switch to light theme` or `Switch to dark theme`.

### `FilterBar`

```ts
{ options: { id: string; label: string; count: number }[]; value: string; onChange: (id: string) => void }
```

Rounded 8px chips, not full pills. A: `--selected` fill, `--ink` text, `aria-pressed`. D: a category with zero results is not shown.

### `KeyHint`

```ts
{ keys: string }
```

Mono 10px, 1px border. Shows `⌘K` on Apple platforms, else `Ctrl K`. Hidden on touch.

## Content

### `ProjectRow`

```ts
{ project: Project; detail: 'home' | 'list'; order?: number }   // sets --accent-base from project.accent
```

One link per row.

| State | Look |
|---|---|
| R | Index `--faint`, title `--ink`, arrow hidden with space reserved |
| H | `--hover` background, index `--accent`, arrow slides in |
| F | Same as H plus focus ring inset 4px |
| No year | Index column stays empty |
| No metric | Line starts with the tools |
| Award | Chip under the title |

### `ServiceRow`

```ts
{ service: Service }
```

A native `<details>` with the name, outcome and included items as its summary, and `Book` beside it, outside the control. Used on Home and `/services`. States and data fields: `12-content-audit.md`.

| State | Look |
|---|---|
| R | Plus sign, price in `--muted`, 1px `--line` below |
| H, F | Row tint, name to `--ink` |
| Open | Minus sign, details below, 200ms (at once under reduced motion) |

### `JourneyRow`

```ts
{ date: string; title: string; organization: string; category: string }
```

### `PostRow`

```ts
{ post: PostSummary; detail: 'home' | 'list' }
```

`home`: title and date. `list`: date, tags, title, summary, reading time.

### `ToolChip`

```ts
{ name: string; projects: { slug: string; title: string }[] }
```

With projects: a link plus tooltip. Without: plain text, no hover, not focusable. Touch: shows the count.

### `CommitGraph`

```ts
{ user: string; weeks?: number }
```

| State | Look |
|---|---|
| L | Card at final size, squares at `--heat-0`, one slow pulse |
| Ready | Graph, total, legend, text summary for screen readers |
| Day H or F | Tooltip `{N} commits on {date}` |
| E | Stored total, `GitHub did not respond. See the graph on GitHub.` |

The card height never changes between states.

### `StatRow`

```ts
{ stats: { value: string; label: string }[] }   // 2 or 3
```

A `dl` with value above label. Not rendered with fewer than 2 stats.

### `DiagramFrame`

```ts
{ figure: number; caption: string; label: string; children: ReactNode; play?: () => Promise<{ default: ComponentType }> }
```

| State | Look |
|---|---|
| R | Dot ground, SVG, caption bar |
| Play L | Frame keeps its height, `loading` |
| Play | Controls, live log line, note that it is a simulation |
| Overflowing | Sideways scroll, right-edge fade, focusable region |

Load simulations only when the tab opens.

### `StepList`, `DecisionList`, `DashList`

```ts
{ items: { title: string; text: string }[] }   // steps, decisions
{ items: string[]; tone: 'accent' | 'muted' }  // dashes
```

### `PrevNext`

```ts
{ prev?: LinkCard; next?: LinkCard; look: 'plain' | 'card' }
```

`plain` for projects, `card` for posts.

### `MediaFrame`

```ts
{ src: string; poster: string; caption: string; duration: string; captionsSrc?: string }
```

16:9, `preload="none"`, browser controls.

## Post

| Component | Props | States |
|---|---|---|
| `ReadingProgress` | none | 2px bar in `--text`, `scaleX` follows scroll |
| `ContentsRail` | `{ items: { id, label }[]; minutes: number }` | Current item; faded edges when long |
| `ContentsSheet` | same | Hidden, bar shown, sheet open (focus trapped, Esc closes) |
| `CodeBlock` | `{ language: string; code: string }` | R, copied, overflowing |
| `Figure` | `{ src; darkSrc?; alt; caption; width; height }` | R, enlarged |
| `DataTable` | `{ head: string[]; rows: string[][]; align?: string[] }` | Overflowing |
| `HeadingAnchor` | `{ id: string }` | Hidden, H, F (visible on focus) |

## Search

### `SearchDialog`

```ts
{ onClose: () => void }
```

`App.jsx` mounts it while it is open. Entries come from `commandRegistry.js`, matching from `lib/searchMatch.ts`.

| State | Look |
|---|---|
| Opening | 200ms, 8px rise |
| Row A | `--selected`, stitched left edge |
| E | `Nothing matches "{query}". Try a tool name, such as React.` |
| Action done | Dialog closes; result shown where it happened |

Focus is trapped, returned on close, and page scroll is locked without layout shift.
