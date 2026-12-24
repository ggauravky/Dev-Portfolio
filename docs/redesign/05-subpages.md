# 05 - Sub-pages

## Project list, `/projects`

```
← home                                                      (theme)
                                                            40
projects / {COUNT}                          mono 12
                                            16
{TITLE_FIRST_HALF} {italic second half}     title 48, wraps
                                            20
{one sentence}                              body 15, max 576
                                            40
(all 10) (infra 3) (systems 2) ...          filter pills
═══════════════════════════════════════════
01   {title}  {summary}                              {language} (↗)
     {description, up to 3 lines}
     {every tool, dot separated}
───────────────────────────────────────────
```

**Row differences from home:** muted light-weight description, the full tool list, no metric line. An optional award badge sits under the title: accent pill, mono 10px, 12px trophy icon.

**Filters (REF)**

- 26px pills, mono 12px, 6px gap, each with its count. Single choice.
- Buttons with `aria-pressed` inside a labelled group.
- Leaving rows fade out over 350ms. The list closes up at once while they fade, and remaining rows glide to their new place.
- Row numbers and the total in the header do not change.
- The URL does not change, so a filter cannot be shared.
- Each row has an id, so `/projects#{slug}` scrolls to it.

**MINE**

- Title: `Everything I have built`, in the ranked order (D-211). No italic half.
- Keep the text search the page has today (name, stack or description).
- Put the filter in the URL (`?category={category}`, the address used before) so links and the back button work.
- Announce the result count in a polite live region.
- 26 projects is long. Show the 15 featured ones, then a `show {N} smaller projects` button. Filters always search all 26.
- Year index as on home.

## Project detail, `/projects/{slug}`

```
← all projects                                              (theme)
                                                            40
projects / {NN}                             index in accent
{title}                                     title 48
{summary}                                   18 light, muted
{language} · {year} · {tags}                         source ↗  live ↗
                                                            40
┌─ diagram ─────────────────────────────────────────────┐   radius 12
│                 SVG, 560 x 200 view box               │
├───────────────────────────────────────────────────────┤
│ {fig.NN} {caption, one line, truncated}               │   mono 11
└───────────────────────────────────────────────────────┘
                                                            32
{overview paragraph}                        15 light
                                                            32
{value}          │ {value}          │ {value}               optional
{label}          │ {label}          │ {label}
                                                            40
[ demo video 16:9, controls, poster, caption + length ]     optional

{highlights}     dash bullets in accent
{how it works}   numbered steps: 40px index, title 15, text 14
{design decisions}  title 15 medium, text 14 light, 24 apart
{known limitations} dash bullets in grey
{stack}          small chips, mono 11
───────────────────────────────────────────
← prev                                               next →
{title}                                             {title}
{summary}                                         {summary}
```

**Specs (REF)**

- Section heading: same style as the home label, 48px above, 16px to its rule, 24px below.
- Dash bullets: a 12px by 1px line, 12px gap, 14px text.
- Stats: three equal cells between two rules, value mono 18px, label mono 11px. Only some projects have them.
- Video: `preload="none"` with a poster. 2 of 10 projects have one.
- Header, diagram and overview enter in order: 0, 80, 160ms.
- Prev and next wrap around at both ends.
- Known limitations is missing on one project and stats on at least one other. Treat both as optional.

### Diagrams

- Inline SVG with a full-text `aria-label`. Nodes are rounded boxes with a name and a smaller role line. One key node is filled with the accent.
- Four looping effects, all CSS:

| Effect | Look | Timing |
|---|---|---|
| flow | Dashes (4 on, 6 off) travel along a path | 1.2s linear |
| pulse | Opacity 0.35 to 1 | 2.4s ease-in-out |
| caret | Blinking block | 1.1s steps |
| draw | A line draws itself, holds, repeats | 4s ease-out |

- All four stop under reduced motion.

**MINE**

- Index line shows the year instead of `{NN}`.
- `problem`, `solution`, `architecture`, `keyDecisions` and `lessonsLearned` exist for all 26 projects. Map them: problem and solution to the overview, architecture to how it works, key decisions to decisions, lessons to a `what I learned` section.
- `known limitations` needs new content from you.
- Keep `Ask about this`, the screens and `Next project`.
- 8 projects have diagram data. No playable simulations: that is his feature. The rest open with their screenshot in the same frame.
- Keep the team list for collaborative projects, as names with roles below the header.
- `live` and `source` always open in a new tab.

## Blog list, `/blog`

```
← home                                                      (theme)
writing / {COUNT}
{TITLE} {italic half}
{one sentence, max 576}
(rss) rss
═══════════════════════════════════════════
{date}  ·  {tag} · {tag}                    mono 11
{post title}                          (↗)   26, balanced wrap
{summary}                                   15 light, max 576
───────────────────────────────────────────
```

- Row padding 28px. The whole row is a link. The page has no entrance animation or filters.
- Hover: title brightens and a 16px arrow slides in, 300ms.
- No reading time is shown in the list.

MINE: page title `Notes`. Show reading time, which `blogsData.js` already computes. RSS is not in the current site, so add the feed before showing the link.

## Blog post, `/blog/{slug}`

```
══ progress 2px ═══════════════════════════════════════════════════
 ← BACK TO HOME     (theme)     {TAG · TAG}                mono 11
                                {title}                    48, balanced
 CONTENTS     {N} MIN LEFT      {standfirst}               22 italic
 │ {section}                    (img) {author}
 │ {section}  current                 {DATE · N MIN READ}
 │ {section}                    ───────────────────────────
 │ {section}                    {body}
   sticky, 256                    article, 672
```

**Header:** 24px under the tags and title, 32px under the standfirst, 36px author image, 40px then a rule, then 56px.

**Contents rail (REF)**

- Lists H2 headings only, in italic serif 15px, each on a continuous 1px left line.
- The current item gets a bright line and text, 300ms.
- `{N} min left` counts down with scrolling.
- A long list scrolls by itself, with 28px faded edges and arrow buttons that appear when needed.

**Mobile contents (below 1024)**

- A bar appears under the progress line once the first H2 has scrolled past the top. It shows the current section and a chevron, over a blurred background, sliding in over 300ms. It stays visible in both scroll directions.
- Tapping it opens a bottom sheet: up to 75% of the height, 16px top corners, dark scrim. The sheet itself appears without animation.

**Body elements**

| Element | Spec |
|---|---|
| Paragraph | 19 / 33.25, tidy wrapping, old-style numerals |
| H2 | 32, 80 above, 24 below, 96 scroll margin |
| H3 | 23, 48 above, 12 below |
| Heading link | `#` in the left margin on heading hover, 200ms |
| Link | Underline, 4px offset, brightens on hover |
| Inline code | Mono, 90% of the text around it (17.1 in a 19px paragraph), 10% tint, 6 by 2 padding, 7.6 radius |
| Code block | 12 radius, header bar with language and copy button, 12.6 / 21.4, 16 padding, scrolls sideways |
| Table | Mono 10.5 uppercase headers, 14.5 cells, row tint on hover, scrolls below 544 |
| Quote | 2px left line, 2% tint, 24 by 12 padding. From the stylesheet; no quote was found in the post checked, so its look is NOT VERIFIED |
| Figure | 48 above and below, automatic `Figure N.` caption, centred |
| Image | Click opens a full-screen view (95% black, padded plate); Escape or click closes it |

Copy buttons change to a check and `copied`, then revert within about 2.4 seconds.

In dark mode, light diagrams are colour-inverted with a CSS filter instead of using a second file.

**End of post:** author block (48px image, name, one line, links), then two bordered cards for previous and next with title and date, then a small footer with copy link, a social link and back to top.

**MINE**

- Post type as in the reference: Newsreader for titles and body, italic for the standfirst and contents list.
- Keep the existing structured JSON renderer, `ArticleTOC`, `ReadingProgress` and `ArticleShare`. Restyle them; do not rewrite the content format.
- Keep references, the disclaimer and the optional support feature at the end.
- Labels in sentence case, not capitals.
- Code blocks at 14px and inline code at 0.9em. The reference's 12.6px code is small for reading.
- Provide real dark versions of diagrams where the filter looks wrong. Never invert photographs.
- Make the image viewer keyboard operable: the trigger must be a button.
- Add a short 200ms rise to the contents sheet.

## 404

```
(centred in 85% of the height)
error / 404
{TITLE} {italic half}
                                            32
┌──────────────────────────────────────┐    max 576, radius 12
│ $ curl -I {domain}{requested path}   │    mono 12.5 / 1.9
│ HTTP/2 404                           │    red
│ {header}: {value}                    │
│ {header}: {value} ▮                  │    blinking caret
└──────────────────────────────────────┘
                                            40
home →   projects →   writing →   search [Ctrl K]
```

It returns a real 404 status and echoes the requested path. There is no theme button, navbar or footer.

**MINE:** same page frame, different device. A single stitched line runs across the column and stops halfway, with a loose thread end. Under it: `No page at this address.`, the requested path in mono, the closest matching page if one exists (reuse the search index), then `home`, `work`, `notes`, `find`. Include the back row. Keep the real 404 status; the current setup already returns it.

## Resume

A PDF opened in a new tab. MINE keeps `/resume.pdf`.
