// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The universal share image (D-186, redrawn in D-222): one 1200×630 cover for
// every page, rendered by scripts/og-image.mjs in local Chrome with the site's
// own fonts. It is the top of Home at poster size: the photo with its running
// stitch, the name and the role, in the dark theme (src/styles/tokens.css).
// Editing this file changes the image's input hash: re-run `npm run og:render`.

import { pathToFileURL } from 'node:url'
import path from 'node:path'

export const PHOTO = 'images/profile-168.webp'
export const FONTS = { Newsreader: 'newsreader-var.woff2', Inter: 'inter-var.woff2', 'JetBrains Mono': 'jetbrains-mono-var.woff2' }

export const ALT = 'Gaurav Kumar Yadav. Full-stack developer working with AI and machine learning. His photo in a dashed frame beside his name on a dark page, with the address ggauravky.vercel.app.'

/** Full HTML for the cover. */
export function coverHtml(publicDir) {
    const file = (p) => pathToFileURL(path.join(publicDir, p)).href
    const faces = Object.entries(FONTS)
        .map(([family, name]) => `@font-face { font-family: '${family}'; font-weight: 100 900; src: url('${file(`fonts/${name}`)}') format('woff2'); }`)
        .join('\n')
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
${faces}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; background: #0C0C0C; }
body { display: flex; flex-direction: column; justify-content: space-between; padding: 72px 80px 64px; color: #F5F5F5; font-family: 'Inter', sans-serif; -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; }
.photo { position: relative; width: 184px; height: 184px; }
.photo img { position: absolute; inset: 12px; width: 160px; height: 160px; border-radius: 40px; }
.photo svg { position: absolute; inset: 0; width: 184px; height: 184px; }
h1 { margin-top: 36px; font: 400 104px/1.04 'Newsreader', serif; letter-spacing: -.03em; }
.role { margin-top: 20px; color: #D4D4D4; font-size: 34px; line-height: 46px; }
.foot { display: flex; justify-content: space-between; padding-top: 28px; border-top: 1px solid rgb(255 255 255 / .14); color: #A1A1A1; font: 400 22px/28px 'JetBrains Mono', monospace; }
</style></head><body>
<div>
  <div class="photo"><img src="${file(PHOTO)}" alt=""><svg viewBox="0 0 184 184" fill="none" stroke="#A1A1A1" stroke-width="2.5"><rect x="1.5" y="1.5" width="181" height="181" rx="51" pathLength="400" stroke-dasharray="6 4"/></svg></div>
  <h1>Gaurav Kumar Yadav</h1>
  <p class="role">Full-stack developer working with AI and machine learning.</p>
</div>
<div class="foot"><span>Lucknow, India</span><span>ggauravky.vercel.app</span></div>
</body></html>`
}
