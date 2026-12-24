# 02 - Layout and responsive behaviour

All numbers are measured on the reference (REF). MINE keeps them unless a line says otherwise.

## The column

| Page | Outer max width | Outer padding | Inner padding | Text column at 1440 |
|---|---|---|---|---|
| Home, lists, project, 404 | 768 | 16 | 8 below 640, 24 from 640 | x376, width 688 |
| Post | 1200 | 16 below 640, 24 from 640 | none | article x496, width 672 |

Two alignment edges exist on purpose:

- **Rule edge** (x352, width 736): navbar, hairlines and row hover backgrounds.
- **Text edge** (x376, width 688): everything readable. It sits 24px inside the rules.

The result is that lines overhang the text slightly on both sides. Keep this; it is the main structural detail of the site.

```
 336      352     376                                      1064    1088     1104
  |  16   |  24   |                                          |  24   |  16   |
  |       |-------------------- rule edge 736 ---------------|-------|       |
  |       |       |------------- text edge 688 --------------|       |       |
  |       |       |------ measure 576 ------|                                |
  |<---------------------------- 768 --------------------------------------->|
```

Paragraphs stop at 576px even though the column is 688px wide.

## Breakpoints

| Name | Width | What changes |
|---|---|---|
| base | below 640 | One column, 8px inner padding, 36px titles |
| `sm` | 640 | 24px inner padding, 48px titles, two-column tools grid, side-by-side footers, search shown in navbar |
| `md` | 768 | Post vertical padding 48 to 80 |
| `lg` | 1024 | Post contents rail appears; mobile contents bar goes away |

There is no change from 1024 upward. At 1920 the column is simply centred (x592 rule edge).

## Measured per width

| Item | 390 | 768 | 1440 | 1920 |
|---|---|---|---|---|
| Rule edge x / width | 16 / 358 | 16 / 736 | 352 / 736 | 592 / 736 |
| Text edge x / width | 24 / 342 | 40 / 688 | 376 / 688 | 616 / 688 |
| Navbar height | 60 | 60 | 60 | 60 |
| Page title | 36 | 48 | 48 | 48 |
| Hero lead width | 342 | 576 | 576 | 576 |
| Tools label width | 342 (stacked) | 136 | 136 | 136 |
| Diagram SVG width | 520, scrolls sideways | 662 | 662 | 662 |
| Post contents rail | hidden | hidden | x144, 256 | x384, 256 |
| Post article x / width | 16 / 358 | 24 / 672 | 496 / 672 | 736 / 672 |

No route overflowed horizontally at any of the four widths in either theme.

## Repeating grids

| Grid | Columns | Gap |
|---|---|---|
| Project row, numbered step | 28px + 1fr below 640; 40px + 1fr from 640 | none |
| Tools group | 1 column below 640; 136px + 1fr from 640 | 8, then 16 |
| Project stats | 3 equal, with vertical dividers | cell padding 12 |
| Project prev/next | 2 equal | none |
| Post layout | flex column below 1024; 256px rail + article from 1024 | 48, then 96 |
| Post prev/next cards | 1, then 2 from 640 | 16 |

## Vertical rhythm

| Between | Space |
|---|---|
| Navbar bottom to hero content | 40 mobile, 64 desktop, plus 8 margin |
| Section top padding | 24 mobile, 32 desktop (tools and activity stay at 24) |
| Section bottom padding | 48 |
| Section label to its hairline | 16 |
| Hairline to content | projects 8, writings 24, tools and activity 32 |
| Project row padding | 24 top and bottom |
| Blog list row padding | 28 top and bottom |
| Project page section | 48 top |
| Sub-page top padding | 40 mobile, 64 desktop |
| Footer | 32 margin above the rule, 32 padding above and below |

Page heights at 1440 with the reference's content: home 2545, projects 2256, blog 1628, project detail 2546-3715.

## Sticky and fixed elements

| Element | Page | Position | Layer |
|---|---|---|---|
| Navbar | Home only | sticky, top 0, solid page background | 50 |
| Contents rail | Post, 1024+ | sticky, top 96 | - |
| Reading progress | Post | fixed, top 0, 2px tall | 50 |
| Mobile contents bar | Post, below 1024 | fixed, top 2 | 40 |
| Mobile contents sheet | Post, below 1024 | fixed, bottom sheet | 60 |
| Search dialog, lightbox | All / post | fixed, full screen | 100 |

## Mobile rules

- The navbar keeps all links in one row. There is no menu button. (REF. Mine has one below 720px, D-246.)
- Row metrics and stack go on separate lines.
- Blog dates move under the title.
- Diagrams keep a 520px minimum and scroll inside their frame with the scrollbar hidden.
- Tables keep 544px and scroll the same way.
- Footer groups stack and centre.

MINE adds: a visible search button in the mobile navbar (the reference hides it there and only offers search in the footer), a fade on the right edge of any scrolling diagram so people know there is more, and 44px touch targets for navbar, chips and footer controls.
