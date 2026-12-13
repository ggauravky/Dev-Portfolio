// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The universal share image (D-186): one 1200×630 cover for every page,
// rendered by scripts/og-image.mjs in local Chrome with the site's own fonts.
// Monograph tokens only (index.css): warm ink, paper, muted, 1px rules; lime
// only on "compiled." and the availability dot; champagne (#D6B793, the
// hero's short-route hue) for the drawn arch. The Lucknow arch geometry is
// src/lib/arch.js. Editing this file changes the image's input hash: re-run
// `npm run og:render`.

import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { ARCH_PATH } from '../../src/lib/arch.js'

/** The arch path scaled to a w×h box, inset by `inset` on every side. */
const archD = (w, h, inset = 0) => ARCH_PATH.replace(/([\d.]+),([\d.]+)/g, (_, x, y) =>
    `${(Number(x) * (w - 2 * inset) + inset).toFixed(2)},${(Number(y) * (h - 2 * inset) + inset).toFixed(2)}`)

/**
 * The drawn doorway: an outer arch, a second line inside it (the double
 * moulding of a Lucknow gateway) and a small finial at the crown.
 * Hairlines only; no fill.
 */
function doorway(w, h, { hue = '214 183 147', alpha = 0.9, moulding = 12, finial = true } = {}) {
    const stroke = `rgb(${hue} / ${alpha})`
    const inner = `rgb(${hue} / ${(alpha * 0.4).toFixed(2)})`
    const cx = (w / 2).toFixed(2)
    const top = finial ? 24 : 0
    return `<svg width="${w}" height="${h + top}" viewBox="0 ${-top} ${w} ${h + top}" aria-hidden="true" fill="none" stroke-linecap="round" style="display:block">
  <path d="${archD(w, h, 0.75)}" stroke="${stroke}" stroke-width="1.5"/>
  ${moulding ? `<path d="${archD(w, h, moulding)}" stroke="${inner}" stroke-width="1"/>` : ''}
  ${finial ? `<path d="M${cx} -1 V-11" stroke="${stroke}" stroke-width="1.25"/><circle cx="${cx}" cy="-16" r="2.5" fill="${stroke}" stroke="none"/>` : ''}
</svg>`
}

const css = (fonts) => `
@font-face { font-family: 'Fraunces'; font-style: normal; font-weight: 100 900; src: url('${fonts.fraunces}') format('woff2'); }
@font-face { font-family: 'Fraunces'; font-style: italic; font-weight: 100 900; src: url('${fonts.frauncesItalic}') format('woff2'); unicode-range: U+002C-002E, U+0063-0065, U+0069, U+006C-006D, U+006F-0070; }
@font-face { font-family: 'Geist'; font-style: normal; font-weight: 100 900; src: url('${fonts.geist}') format('woff2'); }
@font-face { font-family: 'Geist Mono'; font-style: normal; font-weight: 100 900; src: url('${fonts.geistMono}') format('woff2'); }
:root { --ink: 14 13 11; --rule: 42 40 36; --paper: 237 234 227; --muted: 156 151 140; --accent: 198 244 50; --route: 214 183 147; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; background: rgb(var(--ink)); }
body { position: relative; color: rgb(var(--paper)); font-family: 'Geist', sans-serif; -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; }
.serif { font-family: 'Fraunces', serif; font-optical-sizing: auto; }
.mono { font-family: 'Geist Mono', monospace; }
.abs { position: absolute; }
.rule { position: absolute; height: 1px; background: rgb(var(--rule)); }
.label { font: 400 17px/22px 'Geist Mono', monospace; color: rgb(var(--muted)); }
.dot { display: inline-block; width: 9px; height: 9px; margin-right: 10px; border-radius: 50%; background: rgb(var(--accent)); transform: translateY(-1px); }
.lime { color: rgb(var(--accent)); }
.it { font-style: italic; }
`

const shell = (fonts, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${css(fonts)}</style></head><body>${body}</body></html>`

/** A: title page. Motto left, name and discipline under it, three doorways right. */
const variantA = () => `
<div class="abs label" style="left:64px;top:56px">Portfolio · Lucknow, India</div>
<div class="abs label" style="right:64px;top:56px"><i class="dot"></i>Open to work</div>
<div class="rule" style="left:64px;right:64px;top:94px"></div>
<h1 class="abs serif" style="left:58px;top:124px;font-weight:400;font-size:124px;line-height:.92;letter-spacing:-.045em">Curiosity,<span class="it lime" style="display:block;margin-left:.42em;letter-spacing:-.03em">compiled.</span></h1>
<div class="abs serif" style="left:64px;top:408px;font-size:48px;line-height:56px;letter-spacing:-.015em">Gaurav Kumar Yadav</div>
<div class="abs mono" style="left:64px;top:474px;font-size:20px;line-height:26px;color:rgb(var(--paper)/.76)">Full Stack Development · AI &amp; Machine Learning</div>
<div class="abs" style="right:64px;bottom:94px;display:flex;align-items:flex-end;gap:18px">${doorway(92, 156, { hue: '150 170 255', alpha: 0.65, moulding: 9 })}${doorway(116, 214)}${doorway(92, 156, { hue: '216 192 146', alpha: 0.65, moulding: 9 })}</div>
<div class="rule" style="left:64px;right:64px;bottom:72px"></div>
<div class="abs label" style="right:64px;bottom:36px">ggauravky.vercel.app</div>`

/** B: name first. The name is the headline, the motto under it, one doorway right. */
const variantB = () => `
<div class="abs label" style="left:64px;top:56px">Portfolio · Lucknow, India</div>
<div class="abs label" style="right:64px;top:56px"><i class="dot"></i>Open to internships, roles &amp; freelance work</div>
<div class="rule" style="left:64px;right:64px;top:94px"></div>
<div class="abs serif" style="left:58px;top:138px;font-size:108px;line-height:.98;letter-spacing:-.04em;font-weight:380">Gaurav Kumar<br>Yadav</div>
<div class="abs serif" style="left:64px;top:372px;font-size:50px;line-height:56px;letter-spacing:-.02em;color:rgb(var(--paper)/.92)">Curiosity, <span class="it lime">compiled.</span></div>
<div class="abs mono" style="left:64px;top:460px;font-size:20px;line-height:26px;color:rgb(var(--paper)/.76)">Full Stack Development · AI &amp; Machine Learning</div>
<div class="abs" style="right:92px;top:142px">${doorway(208, 370)}</div>
<div class="rule" style="left:64px;right:64px;bottom:72px"></div>
<div class="abs label" style="left:64px;bottom:36px">ggauravky.vercel.app</div>`

/**
 * C: the gateway. One doorway at the centre (what survives a square crop),
 * the motto inside it, the name and discipline under the threshold.
 */
const variantC = () => `
<div class="abs label" style="left:64px;top:44px">Lucknow, India</div>
<div class="abs label" style="right:64px;top:44px"><i class="dot"></i>Open to work</div>
<div class="rule" style="left:64px;right:64px;top:80px"></div>
<div class="abs" style="left:430px;top:98px">${doorway(340, 294)}</div>
<h1 class="abs serif" style="left:0;right:0;top:252px;text-align:center;font-weight:400;font-size:60px;line-height:.98;letter-spacing:-.035em">Curiosity,<span class="it lime" style="display:block;letter-spacing:-.025em">compiled.</span></h1>
<div class="rule" style="left:64px;right:64px;top:416px"></div>
<div class="abs serif" style="left:0;right:0;top:436px;text-align:center;font-size:54px;line-height:60px;letter-spacing:-.02em">Gaurav Kumar Yadav</div>
<div class="abs" style="left:0;right:0;top:505px;text-align:center;font-size:26px;font-weight:500;line-height:32px;color:rgb(var(--paper)/.9)">Full-stack Developer · AI &amp; Machine Learning</div>
<div class="rule" style="left:64px;right:64px;top:558px"></div>
<div class="abs label" style="left:64px;top:576px">Portfolio</div>
<div class="abs label" style="right:64px;top:576px">ggauravky.vercel.app</div>`

export const VARIANTS = { a: variantA, b: variantB, c: variantC }
export const CHOSEN = 'c'

export const ALT = 'Gaurav Kumar Yadav - Full-stack Developer · AI & Machine Learning. “Curiosity, compiled.” set inside a drawn Lucknow arch on a dark page, with the address ggauravky.vercel.app.'

/** Full HTML for the cover (or one exploration variant). */
export function coverHtml(publicDir, variant = CHOSEN) {
    const file = (p) => pathToFileURL(path.join(publicDir, p)).href
    const fonts = {
        fraunces: file('fonts/fraunces-var.woff2'),
        frauncesItalic: file('fonts/fraunces-italic-sub.woff2'),
        geist: file('fonts/geist-var.woff2'),
        geistMono: file('fonts/geist-mono-var.woff2'),
    }
    return shell(fonts, VARIANTS[variant]())
}
