# Medium export (local only)

Turns one Engineering Notes article into a bundle you can paste into Medium.
The tool lives in `scripts/medium-export/`, uses only what the repo already has
(local Chrome over the DevTools protocol, as `test:seo:rendered` does, plus `sharp`),
and is never imported by `src/`, so it is not part of the production bundle.

```powershell
npm run export:medium -- irctc-tatkal-system-design
```

```powershell
npm run verify:medium -- irctc-tatkal-system-design
```

Add `--scale=3` to the export for 3x images (the default is 2x). If Chrome is not in a
standard location, set `CHROME_PATH`.

## What it writes (`exports/medium/<slug>/`, gitignored)

| File | What it is |
| --- | --- |
| `preview.html` | Standalone page with every image embedded. **Copy for Medium** puts rich text (`text/html` + `text/plain`) on the clipboard. **Copy with image markers** swaps each image for a bold `[Upload images/NN-….png here]` line. |
| `article.html` | The same Medium-compatible HTML, with relative image paths. |
| `article.md` | Markdown backup. Tables are real GFM tables. |
| `metadata.json` | SEO title and description (from `blogSeo` in `src/lib/seo.js`), canonical URL, tags, the first 5 tags as Medium topics, and every image with its alt text, caption, credit and size. |
| `upload-checklist.md` | Every image in reading order, with the alt text and caption to set in Medium. |
| `images/` | Every image as its own file. SVG diagrams are PNGs rendered as-is in Chrome. Tables are PNGs in the diagram palette. Photographs are the original JPEGs. |

The source is `src/data/blogs/<slug>.json`. Every block type that
`StructuredArticleContent.jsx` renders is handled, and an unknown block type stops the
export. How each block maps:

- `paragraph`, `list` and `subheading` become `p`, `ul`/`ol` and `h3`. Sections are `h2`.
- `note` and `metric` become a blockquote with a bold title or label.
- `table` becomes a PNG figure, followed by a list that holds the full data as text,
  because Medium has no tables. Each row reads `Column: **row**. Column: value; …`.
- `image` becomes a figure whose caption ends with `Source: <credit link>`, as on the
  site. The cover is placed first.
- References, with links and publishers, and the disclaimer come at the end.

`verify:medium` loads the export in headless Chrome and diffs it against the JSON. It
checks every text fragment, image, alt text, link and element count, plus the Markdown,
the metadata and the image files. It exits 1 if anything is missing.

## Steps to do by hand in Medium

1. Open `preview.html` in Chrome, click **Copy for Medium**, and paste into a new story.
2. **Images.** Photographs are pasted as URLs on the live site, so Medium can import
   them. Diagrams and tables are embedded as data URIs, which Medium may drop. If any
   image is missing, upload it from `images/` at the same spot, or paste with
   **Copy with image markers** and upload one image at each marker. Then set each
   image's alt text from `upload-checklist.md`, because Medium does not keep alt text
   on paste.
3. **Title and subtitle.** The `h1` becomes the title. The subtitle is pasted as an
   italic paragraph, so restyle it as Medium's subtitle if you want.
4. **Headings.** Medium has two heading sizes. Section headings (`h2`) and subheadings
   (`h3`) may both land as the large size, so check them.
5. **Story settings.** Set the canonical link under Advanced settings > "This story
   was originally published elsewhere". Add up to 5 topics, the SEO title and the
   description, all from `metadata.json`.
6. Check that the figure captions kept their source links.
