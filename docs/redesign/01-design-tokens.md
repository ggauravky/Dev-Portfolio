# 01 - Design tokens

## Part A: What the reference uses (REF)

### Colour

Theme is a `light` or `dark` class on `<html>` plus an inline `color-scheme`. The first visit follows the OS. A choice is saved in `localStorage.theme`.

Components are written once with dark-theme neutrals. In light mode the site **reverses the neutral scale** and swaps black with white, so one set of classes serves both themes.

| Role | Dark | Light |
|---|---|---|
| Page background | `#0c0c0c` | `#fbfaf9` |
| Dialog and video panel | `#111111` | `#ffffff` |
| Image plate (lightbox) | `#151515` | `#ffffff` |
| Heading | `#f5f5f5` | `#171717` |
| Lead paragraph | `#e5e5e5` | `#262626` |
| Row description | `#d4d4d4` | `#404040` |
| Body, nav | `#a1a1a1` | `#525252` |
| Meta, section label | `#737373` | `#6b6b6b` |
| Row index, faint text | `#525252` | `#8a8a8a` |
| Hairline | white 5% | black 5% |
| `kbd` border | white 5% / 10% | black 5% / 10% |
| Button (D-255) | `#1A1A1A`, border white 14%, lit top edge | `#FFFFFF`, border black 14%, soft shadow |
| Primary button | `#f5f5f5`, black text | `#171717`, white text |

Contrast weaknesses to avoid copying: on dark, meta text is 4.13:1 and the row index is 2.50:1. On light, the row index is 3.31:1. AA for small text is 4.5:1.

**Project accents.** Each project sets one CSS variable inline. Values seen: `#fca5a5`, `#7dd3fc`, `#5eead4`, `#a5b4fc`, `#fcd34d`, `#bef264`, `#fdba74`, `#c4b5fd`, `#f9a8d4`, `#6ee7b7`. In light mode it is mixed as `color-mix(in oklab, accent 55%, #000)`.

**Activity graph**, levels 0-4. Dark: `#161b22 #0e4429 #006d32 #26a641 #39d353`. Light: `#ebedf0 #9be9a8 #40c463 #30a14e #216e39`.

### Typography

Four families are loaded, self-hosted by the framework: Newsreader (titles, post body), Inter (interface), JetBrains Mono (facts), Caveat (declared; no element used it on the four pages checked).

| Role | Family | Size / line height | Weight | Tracking |
|---|---|---|---|---|
| Page title, 640px and up | serif | 48 / 52.8 | 400 | -1.2px |
| Page title, below 640px | serif | 36 / 39.6 | 400 | -0.9px |
| Post title, below 640px | serif | 38 / 41.8 | 400 | -0.95px |
| Post list title | serif | 26 (24 mobile) / 1.375 | 400 | normal |
| Hero lead | sans | 18 / 24.75 | 400 | normal |
| Body | sans | 15 / 1.625 | 400 | normal |
| Row title | sans | 16 / 24 | 500 | normal |
| Row description | sans | 14.5 / 1.625 | 400 home, 300 list | normal |
| Navbar link | sans | 15 / 22.5 | 500 | normal |
| Section label | mono | 14 / 20 | 400 | normal |
| Button, meta | mono | 12 / 16 | 400 | normal |
| Fact line, captions | mono | 11 / 16.5 | 400 | normal |
| `kbd`, dialog group label | mono | 10 | 400 | group label 0.1em, uppercase |
| Post paragraph | serif | 19 / 33.25 (18 / 31.5 mobile) | 400 | normal |
| Post H2 | serif | 32 / 38.4 (28 / 33.6 mobile) | 400 | -0.025em |
| Post H3 | serif | 23 / 29.9 (21 / 27.3 mobile) | 400 | -0.025em |
| Code block | mono | 12.6 / 21.4 | 400 | normal |
| Inline code in a post | mono | 17.1 (16.2 mobile) | 400 | normal |

### Spacing, radius, lines, shadow

- Base unit 4px. Common steps: 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64.
- Radii: base 9.6px. Buttons and chips 7.6px, dialog rows 9.6px, cards and figures 12px, dialogs 16px, filter pills full.
- Borders: 1px everywhere.
- Shadow: only on the search dialog and lightbox, `0 25px 50px -12px`. The search dialog uses black at 70%.
- Dot grid behind diagrams: 1px dots, 16px pitch, foreground at 7%.
- Icons: Lucide, stroke 2, at 12, 14 or 16px.

## Part B: My version (MINE)

**Decision, 23 December 2026:** use the reference's colours and fonts as they are. This replaces the magenta accent and Bricolage Grotesque proposed first. What stays mine is the content, avatar, wording, year index, theme change, 404 and the running stitch.

### Palette

Same values as Part A. Colour appears only as data: each project has one accent, and the rest of the page is neutral.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#FBFAF9` | `#0C0C0C` | Page |
| `--panel` | `#FFFFFF` | `#111111` | Dialogs, video frame |
| `--plate` | `#FFFFFF` | `#151515` | Enlarged images |
| `--ink` | `#171717` | `#F5F5F5` | Headings, filled button |
| `--strong` | `#262626` | `#E5E5E5` | Lead, row titles |
| `--text` | `#404040` | `#D4D4D4` | Descriptions, post body |
| `--muted` | `#525252` | `#A1A1A1` | Body, navbar |
| `--meta` | `#6B6B6B` | `#858585` | Labels, dates, tools |
| `--faint` | `#707070` | `#7F7F7F` | Row index, separators |
| `--line` | black 5% | white 5% | Hairlines |
| `--control` | black 10% | white 10% | Control borders on hover, `kbd` |

**Accent rules**

- `--accent` is neutral by default. A project row or page sets `--accent-base`, and `--accent` follows it.
- Use it for the metric line, hovered row index, dash bullets, step numbers and diagrams.
- The navbar, search, buttons, focus ring and posts stay neutral. **One exception (D-246):** the navigation's thread and knots are rose, `--thread` (`#D6455D` / `#F0647A`), with `--thread-text` (`#B5314A` / `#F0647A`) for words. Use it for nothing else but the stitched edge of Home's folded services (D-247). The cloth is `--cloth` (`#F2F0ED` / `#121212`), its quiet stitches `--seam`.
- The ten accents are listed in Part A. Doc 11 assigns the home page ones.

**Adjusted greys (settled 23 December 2026).** Three of the reference's greys fail AA (4.5:1) for small text, so these are slightly stronger. They pass on the page, on dialogs and on hovered rows.

| Token | Theme | Reference | Here | On page | Lowest, hovered row in a dialog |
|---|---|---|---|---|---|
| `--meta` | Dark | `#737373` (4.13) | `#858585` | 5.30 | 4.91 |
| `--faint` | Dark | `#525252` (2.50) | `#7F7F7F` | 4.89 | 4.53 |
| `--faint` | Light | `#8A8A8A` (3.31) | `#707070` | 4.75 | 4.74 |

On a selected row (`--selected`), use `--muted` or stronger, not these two.

### Typefaces

| Role | Face | Files |
|---|---|---|
| Name, page titles, post titles and body | **Newsreader**, weight 400 | Variable, upright and italic |
| Interface, descriptions | **Inter**, weights 300, 400, 500 | Variable |
| Dates, tools, metrics, labels, buttons, code | **JetBrains Mono**, weights 400, 500 | Variable |

- Get them from their official releases, not from the reference site. Subset to Latin, self-host as `woff2` in `public/fonts`, and commit each licence file.
- Sizes, weights, line heights and tracking follow the Part A table.
- Italic Newsreader is for the post standfirst and contents list. Do **not** set half of a page title in italic; that is the reference's signature.
- Caveat is not needed. Remove Fraunces, Geist, Geist Mono and the signature faces once nothing uses them.

### Signature: the running stitch

A dashed line, 6px on and 4px off, in the current text colour. It means *this is live or under your hand*: a hovered text link, the current navbar item, the avatar ring and active diagram paths. Resting dividers stay solid. It refers to the hand embroidery Lucknow is known for.

### Avatar

- My own photo or illustration. The reference uses an illustrated figure on red; do not echo it.
- **Rounded square**, 56px desktop and 48px mobile, radius 14px. The reference uses a 48px circle.
- A 1px stitched ring sits 3px outside the image in `--meta`.
- On hover or focus of the hero name row, the dashes travel once around (600ms). Static under reduced motion.

### Microcopy

Plain, first person, sentence case, English only. State what happens.

| Place | Text |
|---|---|
| Hero role | `Full-stack developer working with AI and machine learning.` |
| Short role, for page titles and search results | `Full-Stack and AI/ML Developer` |
| Email | `gaurav.ky.work@gmail.com` |
| Navbar | `work` `notes` `tools` / `find` / `resume` |
| Section labels | `selected work`, `notes`, `reading`, `tools`, `experience`, `commits` |
| Projects link | `see all {N}` |
| Tools hint | `point at a tool to see the project` |
| Email copy | `copied` for 2 seconds |
| Search placeholder | `Find a project, note or page` |
| Search, no result | `Nothing matches "{query}". Try a tool name, such as React.` |
| Contact line | `Have a role or a project in mind? Write to me.` |
| 404 title | `No page at this address.` |
| Activity error | `GitHub did not respond. See the graph on GitHub.` |

### Paste-ready CSS

```css
:root {
  color-scheme: light;

  --bg: #FBFAF9;
  --panel: #FFFFFF;
  --plate: #FFFFFF;
  --ink: #171717;
  --strong: #262626;
  --text: #404040;
  --muted: #525252;
  --meta: #6B6B6B;
  --faint: #707070;
  --on-ink: #FFFFFF;
  --line: rgb(0 0 0 / 0.05);
  --control: rgb(0 0 0 / 0.10);
  --underline: rgb(0 0 0 / 0.25);
  --hover-row: rgb(0 0 0 / 0.012);
  --hover: rgb(0 0 0 / 0.02);
  --selected: rgb(0 0 0 / 0.07);
  --dot: rgb(23 23 23 / 0.07);
  --scrim: rgb(0 0 0 / 0.7);
  --accent: var(--strong);

  --heat-0: #EBEDF0;
  --heat-1: #9BE9A8;
  --heat-2: #40C463;
  --heat-3: #30A14E;
  --heat-4: #216E39;

  --font-serif: "Newsreader", Georgia, serif;
  --font-text: "Inter", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  --fs-title: 2.25rem;
  --fs-lead: 1.125rem;
  --fs-body: 0.9375rem;
  --fs-row: 1rem;
  --fs-desc: 0.90625rem;
  --fs-label: 0.875rem;
  --fs-meta: 0.75rem;
  --fs-fact: 0.6875rem;
  --fs-post: 1.125rem;
  --fs-post-h2: 1.75rem;
  --fs-post-h3: 1.3125rem;
  --lh-title: 1.1;
  --lh-body: 1.625;
  --lh-post: 1.75;
  --track-title: -0.025em;

  --s-1: 4px;  --s-2: 8px;  --s-3: 12px; --s-4: 16px;
  --s-5: 24px; --s-6: 32px; --s-7: 48px; --s-8: 64px;

  --column: 768px;
  --inset: 8px;
  --column-post: 1200px;
  --measure: 576px;
  --measure-post: 672px;

  --r-control: 7.6px;
  --r-row: 9.6px;
  --r-card: 12px;
  --r-dialog: 16px;
  --shadow-dialog: 0 25px 50px -12px rgb(0 0 0 / 0.7);

  --t-fast: 150ms;
  --t-base: 300ms;
  --t-enter: 400ms;
  --t-theme: 900ms;
  --ease-ui: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-enter: cubic-bezier(0.22, 1, 0.36, 1);
  --rise: 10px;
  --stagger: 80ms;

  --stitch: repeating-linear-gradient(90deg, currentColor 0 6px, transparent 6px 10px);
}

.dark {
  color-scheme: dark;

  --bg: #0C0C0C;
  --panel: #111111;
  --plate: #151515;
  --ink: #F5F5F5;
  --strong: #E5E5E5;
  --text: #D4D4D4;
  --muted: #A1A1A1;
  --meta: #858585;
  --faint: #7F7F7F;
  --on-ink: #000000;
  --line: rgb(255 255 255 / 0.05);
  --control: rgb(255 255 255 / 0.10);
  --underline: rgb(255 255 255 / 0.25);
  --hover-row: rgb(255 255 255 / 0.012);
  --hover: rgb(255 255 255 / 0.02);
  --selected: rgb(255 255 255 / 0.07);
  --dot: rgb(255 255 255 / 0.07);

  --heat-0: #161B22;
  --heat-1: #0E4429;
  --heat-2: #006D32;
  --heat-3: #26A641;
  --heat-4: #39D353;
}

/* Set style="--accent-base: #7dd3fc" on a project row or page. */
[style*="--accent-base"] { --accent: color-mix(in oklab, var(--accent-base) 55%, #000); }
.dark [style*="--accent-base"] { --accent: var(--accent-base); }

@media (min-width: 640px) {
  :root {
    --inset: 24px;
    --fs-title: 3rem;
    --fs-post: 1.1875rem;
    --fs-post-h2: 2rem;
    --fs-post-h3: 1.4375rem;
  }
}

:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; border-radius: 4px; }

@media (prefers-reduced-motion: reduce) {
  :root { --t-fast: 0ms; --t-base: 0ms; --t-enter: 0ms; --t-theme: 0ms; --rise: 0px; --stagger: 0ms; }
}
```

The `repeating-linear-gradient` only draws hard-edged dashes. It is not a colour gradient.
