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

const urlOf = (publicDir) => (p) => pathToFileURL(path.join(publicDir, p)).href
const fontFaces = (file) => Object.entries(FONTS)
    .map(([family, name]) => `@font-face { font-family: '${family}'; font-weight: 100 900; src: url('${file(`fonts/${name}`)}') format('woff2'); }`)
    .join('\n')

/** Full HTML for the cover. */
export function coverHtml(publicDir) {
    const file = urlOf(publicDir)
    const faces = fontFaces(file)
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
${faces}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; background: #0C0C0C; }
body { display: flex; flex-direction: column; justify-content: space-between; padding: 52px 76px 44px; color: #F5F5F5; font-family: 'Inter', sans-serif; -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; }
.photo { position: relative; width: 184px; height: 184px; }
.photo img { position: absolute; inset: 12px; width: 160px; height: 160px; border-radius: 40px; }
.photo svg { position: absolute; inset: 0; width: 184px; height: 184px; }
h1 { margin-top: 24px; font: 400 118px/1.04 'Newsreader', serif; letter-spacing: -.03em; }
.role { margin-top: 14px; color: #E5E5E5; font-size: 46px; line-height: 56px; text-wrap: balance; }
.foot { display: flex; justify-content: space-between; padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .14); color: #E5E5E5; font: 400 28px/34px 'JetBrains Mono', monospace; }
</style></head><body>
<div>
  <div class="photo"><img src="${file(PHOTO)}" alt=""><svg viewBox="0 0 184 184" fill="none" stroke="#A1A1A1" stroke-width="2.5"><rect x="1.5" y="1.5" width="181" height="181" rx="51" pathLength="400" stroke-dasharray="6 4"/></svg></div>
  <h1>Gaurav Kumar Yadav</h1>
  <p class="role">Full-stack developer working with AI and machine learning.</p>
</div>
<div class="foot"><span>Lucknow, India</span><span>ggauravky.vercel.app</span></div>
</body></html>`
}

const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;')

/**
 * The cover of one page (D-234): its title at poster size, what it is, and who
 * made it. A project's accent colours the running stitch. People see it about
 * 300px wide, so the text is large: the title takes the largest size that keeps
 * it to two lines, and scripts/og-image.mjs fails if any text does not fit (D-252).
 */
export function pageCoverHtml(publicDir, { kind, title, line, accent = '#A1A1A1', url }) {
    const file = urlOf(publicDir)
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
${fontFaces(file)}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; background: #0C0C0C; }
body { display: flex; flex-direction: column; padding: 52px 76px 44px; color: #F5F5F5; font-family: 'Inter', sans-serif; -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; }
.who { display: flex; align-items: center; gap: 24px; font-size: 30px; line-height: 40px; color: #D4D4D4; }
.photo { position: relative; width: 84px; height: 84px; flex: none; }
.photo img { position: absolute; inset: 7px; width: 70px; height: 70px; border-radius: 18px; }
.photo svg { position: absolute; inset: 0; width: 84px; height: 84px; }
.kind { margin-left: auto; color: #A1A1A1; }
main { margin: auto 0; }
h1 { font: 400 128px/1.05 'Newsreader', serif; letter-spacing: -.025em; text-wrap: balance; }
.line { margin-top: 20px; color: #E5E5E5; font-size: 46px; line-height: 56px; text-wrap: balance; }
.foot { padding-top: 20px; border-top: 1px solid rgb(255 255 255 / .14); color: #E5E5E5; font: 400 28px/34px 'JetBrains Mono', monospace; white-space: nowrap; }
</style></head><body>
<div class="who"><div class="photo"><img src="${file(PHOTO)}" alt=""><svg viewBox="0 0 84 84" fill="none" stroke="${esc(accent)}" stroke-width="2"><rect x="1" y="1" width="82" height="82" rx="24" pathLength="400" stroke-dasharray="12 8"/></svg></div><span>Gaurav Kumar Yadav</span>${kind ? `<span class="kind">${esc(kind)}</span>` : ''}</div>
<main><h1>${esc(title)}</h1>${line ? `<p class="line">${esc(line)}</p>` : ''}</main>
<div class="foot">${esc(url)}</div>
<script>
const h1 = document.querySelector('h1')
const lines = () => Math.round(h1.offsetHeight / parseFloat(getComputedStyle(h1).lineHeight))
const fit = () => { for (const size of [128, 112, 104, 96, 88, 80, 74, 70, 66, 62, 58, 54, 51]) { h1.style.fontSize = size + 'px'; if (lines() === 1 || (lines() === 2 && size <= 96)) break } }
const foot = document.querySelector('.foot')
const fitAddress = () => { for (const size of [28, 26, 24]) { foot.style.fontSize = size + 'px'; if (foot.scrollWidth <= foot.clientWidth) break } }
document.fonts.ready.then(() => { fit(); fitAddress() })
</script>
</body></html>`
}
