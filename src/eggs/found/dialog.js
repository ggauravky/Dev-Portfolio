// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The 404 note (D-164). Framework-free, so the same code serves the SPA's
// NotFound page and the static public/404.html (which loads no React and no
// site CSS); its styles are injected once. Loaded only when a trigger fires.
//
// A small place to come back to (D-165): warm sheet, a heart that draws itself,
// the heading, then the letter one paragraph at a time, and a handwritten name
// that writes itself in. Motion uses the motion.js tokens. Content is visible by default; the animations only start it from
// hidden (fill: backwards). Closing is allowed at any moment and leaves from
// wherever the entrance had got to. Reduced motion: no animation at all.

import {
    DURATION, EASE_CSS, EASE_ENTER_CSS, EASE_EXIT_CSS, MOTION, REVEAL_Y, STAGGER, AMBIENT,
    prefersReducedMotion, revealKeyframes,
} from '../../lib/motion.js'
import { FOUND_NOTE } from '../../lib/easterEggs/notes.js'

const STYLE_ID = 'found-style'

// Literal Monograph values: the static 404 declares its tokens as hex, the SPA
// as RGB channels, so this sheet carries its own copies (index.css is the source).
const CSS = `
@font-face{font-family:'Letter Signature';font-style:normal;font-weight:400;font-display:swap;src:url('/fonts/letter-signature.woff2') format('woff2')}
.found{--f-ink:#0E0D0B;--f-raised:#161512;--f-rule:#2A2824;--f-paper:#EDEAE3;--f-muted:#9C978C;--f-accent:#C6F432;--f-rose:#E3A3AD;
position:fixed;inset:0;z-index:300;display:grid;place-items:center;padding:16px;color:var(--f-paper)}
.found__scrim{position:absolute;inset:0;background:rgb(14 13 11/.76);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)} /* design-allow: owner-requested scrim blur; the panel stays solid (D-164) */
.found__panel{position:relative;box-sizing:border-box;width:min(600px,100%);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--f-rule) transparent;
padding:56px 56px 40px;background:var(--f-raised);border:1px solid var(--f-rule);border-top-color:rgb(227 163 173/.55);border-radius:8px;box-shadow:0 16px 48px rgb(0 0 0/.5);outline:none}
.found__close{position:absolute;top:8px;right:8px;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:4px;
background:transparent;color:var(--f-muted);cursor:pointer;transition:color 160ms cubic-bezier(.22,1,.36,1)}
.found__close:hover{color:var(--f-paper)}
.found__close:focus-visible{outline:2px solid var(--f-accent);outline-offset:-4px}
.found__close svg{width:16px;height:16px;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;fill:none}
.found__heart{display:block;width:40px;height:36px;overflow:visible}
.found__heart-beat{transform-box:fill-box;transform-origin:50% 55%}
.found__heart-line{fill:none;stroke:var(--f-rose);stroke-width:1.25;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:0}
.found__heart-fill{fill:var(--f-rose);opacity:.16}
.found__eyebrow{margin:24px 0 0;color:var(--f-muted);font:400 13px/1.6 'Geist Mono','Courier New',monospace}
.found__title{margin:12px 0 0;font:400 clamp(34px,7vw,50px)/1.05 'Fraunces',Georgia,serif;letter-spacing:-.02em;color:var(--f-paper)}
.found__title-heart{color:var(--f-rose);font-size:.62em;vertical-align:.18em;margin-left:.12em}
.found__lede{margin:16px 0 0;max-width:40ch;color:var(--f-muted);font:400 19px/1.5 'Fraunces',Georgia,serif}
.found__body{margin:40px 0 0;padding:32px 0 0;border-top:1px solid var(--f-rule)}
.found__body p{margin:0;max-width:54ch;font:400 17px/1.75 'Geist',Arial,sans-serif;color:rgb(237 234 227/.94)}
.found__body p+p{margin-top:20px}
.found__body .found__accent{margin:24px 0;font:400 26px/1.3 'Fraunces',Georgia,serif;color:var(--f-rose);letter-spacing:-.01em}
.found__finale{margin:40px 0 0;padding-top:28px;border-top:1px solid var(--f-rule);font:400 23px/1.4 'Fraunces',Georgia,serif;color:var(--f-paper)}
.found__closing{margin:32px 0 0;color:var(--f-muted);font:400 15px/1.4 'Geist',Arial,sans-serif}
.found__name{display:flex;align-items:baseline;gap:12px;margin:2px 0 0}
.found__script{padding:0 8px 0 2px;font:400 50px/1.1 'Letter Signature','Fraunces',Georgia,serif;color:var(--f-rose)}
.found__love{color:var(--f-rose);font:400 22px/1 'Fraunces',Georgia,serif}
.found__foot{margin:40px 0 0;color:var(--f-muted);font:400 12px/1.6 'Geist Mono','Courier New',monospace}
@media (max-width:640px){.found__panel{padding:48px 24px 32px}.found__lede{font-size:17px}.found__body p{font-size:16px;line-height:1.7}
.found__body .found__accent{font-size:23px}.found__finale{font-size:20px}.found__script{font-size:44px}}
`

const HEART = 'M24 40.5c-.6 0-1.1-.2-1.6-.6C14.3 33.4 5 26 5 16.8 5 10.8 9.6 6 15.3 6c3.6 0 6.7 1.9 8.7 4.8C26 7.9 29.1 6 32.7 6 38.4 6 43 10.8 43 16.8c0 9.2-9.3 16.6-17.4 23.1-.5.4-1 .6-1.6.6Z'

function ensureStyle(doc) {
    if (doc.getElementById(STYLE_ID)) return
    const style = doc.createElement('style')
    style.id = STYLE_ID
    style.textContent = CSS
    doc.head.appendChild(style)
}

function el(doc, tag, className, text) {
    const node = doc.createElement(tag)
    if (className) node.className = className
    if (text) node.textContent = text
    return node
}

function svg(doc, tag, attrs) {
    const node = doc.createElementNS('http://www.w3.org/2000/svg', tag)
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value))
    return node
}

function build(doc) {
    const root = el(doc, 'div', 'found')
    const scrim = el(doc, 'div', 'found__scrim')
    const panel = el(doc, 'div', 'found__panel')
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-modal', 'true')
    panel.setAttribute('aria-labelledby', 'found-title')
    panel.setAttribute('aria-describedby', 'found-lede')
    panel.tabIndex = -1

    const close = el(doc, 'button', 'found__close')
    close.type = 'button'
    close.setAttribute('aria-label', 'Close')
    const cross = svg(doc, 'svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' })
    cross.appendChild(svg(doc, 'path', { d: 'M3 3l10 10M13 3L3 13' }))
    close.appendChild(cross)

    const heart = svg(doc, 'svg', { class: 'found__heart', viewBox: '0 0 48 44', 'aria-hidden': 'true', focusable: 'false' })
    const beat = svg(doc, 'g', { class: 'found__heart-beat' })
    const fill = svg(doc, 'path', { class: 'found__heart-fill', d: HEART })
    const line = svg(doc, 'path', { class: 'found__heart-line', d: HEART, pathLength: '1' })
    beat.append(fill, line)
    heart.appendChild(beat)

    const eyebrow = el(doc, 'p', 'found__eyebrow', FOUND_NOTE.eyebrow)
    const title = el(doc, 'h2', 'found__title', FOUND_NOTE.title)
    title.id = 'found-title'
    const titleHeart = el(doc, 'span', 'found__title-heart', '♡')
    titleHeart.setAttribute('aria-hidden', 'true')
    title.appendChild(titleHeart)
    const lede = el(doc, 'p', 'found__lede', FOUND_NOTE.subtitle)
    lede.id = 'found-lede'
    const body = el(doc, 'div', 'found__body')
    const paragraphs = FOUND_NOTE.paragraphs.map(({ text, accent }) => el(doc, 'p', accent ? 'found__accent' : '', text))
    body.append(...paragraphs)
    const finale = el(doc, 'p', 'found__finale', FOUND_NOTE.finale)
    const closing = el(doc, 'p', 'found__closing', FOUND_NOTE.closing)
    const name = el(doc, 'p', 'found__name')
    const script = el(doc, 'span', 'found__script', FOUND_NOTE.name)
    const love = el(doc, 'span', 'found__love', '♡')
    love.setAttribute('aria-hidden', 'true')
    name.append(script, love)
    const foot = el(doc, 'p', 'found__foot', FOUND_NOTE.footnote)

    panel.append(close, heart, eyebrow, title, lede, body, finale, closing, name, foot)
    root.append(scrim, panel)
    return { root, scrim, panel, close, beat, fill, line, eyebrow, title, lede, paragraphs, finale, closing, script, love, foot }
}

function playEntrance(parts) {
    const { scrim, panel, line, fill, beat, eyebrow, title, lede, paragraphs, finale, closing, script, love, foot } = parts
    const backwards = (duration, delay, easing = EASE_ENTER_CSS) => ({ duration, delay, easing, fill: 'backwards' })
    const fade = (node, delay, duration = MOTION.reveal) => node.animate([{ opacity: 0 }, { opacity: 1 }], backwards(duration, delay))
    const reveal = (node, delay) => node.animate(revealKeyframes(REVEAL_Y), backwards(MOTION.reveal, delay))

    // 1. The room dims, the sheet arrives.
    scrim.animate([{ opacity: 0 }, { opacity: 1 }], backwards(DURATION.base, 0, EASE_CSS))
    panel.animate(
        [{ opacity: 0, transform: 'translate3d(0, 16px, 0) scale(.985)' }, { opacity: 1, transform: 'none' }],
        backwards(MOTION.enter, 40),
    )
    // 2. The heart draws itself, then fills softly.
    const draw = 1100
    line.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], backwards(draw, 220))
    fill.animate([{ opacity: 0 }, { opacity: 0.16 }], backwards(MOTION.reveal, 220 + draw - 200))
    // 3. Who it is for, then the heading.
    reveal(eyebrow, 380)
    reveal(title, 560)
    reveal(lede, 560 + STAGGER.base * 1.5)
    // 4. The letter, one paragraph at a time, slower than reading speed.
    const step = STAGGER.base * 2
    let at = 900
    paragraphs.forEach((p) => { reveal(p, at); at += step })
    reveal(finale, at + 120)
    at += 120 + step
    // 5. The name writes itself in, then the heart beside it, then the footnote.
    fade(closing, at)
    script.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], {
        duration: 1300, delay: at + 200, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'backwards',
    })
    fade(love, at + 1300)
    fade(foot, at + 1500)
    // Then a slow, small heartbeat, the same lub-dub as the cursor.
    beat.animate(
        [
            { transform: 'scale(1)', offset: 0 },
            { transform: 'scale(1.06)', offset: 0.14 },
            { transform: 'scale(1)', offset: 0.28 },
            { transform: 'scale(1.035)', offset: 0.4 },
            { transform: 'scale(1)', offset: 0.56 },
            { transform: 'scale(1)', offset: 1 },
        ],
        { duration: 1700, delay: 220 + draw + 200, iterations: Infinity, easing: AMBIENT.ease },
    )
}

/**
 * Opens the note. `onClose` runs once, as soon as closing starts (any way).
 * Returns { close(immediate?) }.
 */
export function openFoundDialog({ onClose, doc = document } = {}) {
    ensureStyle(doc)
    const parts = build(doc)
    const { root, scrim, panel, close: closeButton } = parts
    const win = doc.defaultView || window
    const reduced = prefersReducedMotion()
    const opener = doc.activeElement instanceof HTMLElement ? doc.activeElement : null

    // Page underneath: inert, not scrollable, and no layout shift from the scrollbar.
    const html = doc.documentElement
    const body = doc.body
    const main = doc.querySelector('main')
    const saved = {
        htmlOverflow: html.style.overflow,
        bodyOverflow: body.style.overflow,
        bodyPadding: body.style.paddingRight,
        mainInert: main ? main.inert : false,
    }
    const scrollbar = win.innerWidth - html.clientWidth
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`
    if (main) main.inert = true

    body.appendChild(root)
    panel.focus({ preventScroll: true })
    if (!reduced && typeof panel.animate === 'function') playEntrance(parts)

    let closing = false
    let downOnScrim = false

    function onKeyDown(event) {
        if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            close()
            return
        }
        if (event.key === 'Tab') {
            // The close button is the only stop; focus never leaves the note.
            event.preventDefault()
            closeButton.focus()
        }
    }
    const onScrimDown = (event) => { downOnScrim = event.target === scrim }
    const onScrimUp = (event) => {
        if (downOnScrim && event.target === scrim) close()
        downOnScrim = false
    }

    doc.addEventListener('keydown', onKeyDown, true)
    scrim.addEventListener('pointerdown', onScrimDown)
    scrim.addEventListener('pointerup', onScrimUp)
    closeButton.addEventListener('click', () => close())

    function restorePage() {
        doc.removeEventListener('keydown', onKeyDown, true)
        html.style.overflow = saved.htmlOverflow
        body.style.overflow = saved.bodyOverflow
        body.style.paddingRight = saved.bodyPadding
        if (main) main.inert = saved.mainInert
        if (opener && opener.isConnected) opener.focus({ preventScroll: true })
    }

    function close(immediate = false) {
        if (closing) {
            if (immediate) root.remove()
            return
        }
        closing = true
        restorePage()
        onClose?.()
        if (immediate || reduced || typeof panel.animate !== 'function') {
            root.remove()
            return
        }
        // Leave from wherever the entrance is: read the live values first.
        root.style.pointerEvents = 'none'
        const panelStyle = win.getComputedStyle(panel)
        const from = { opacity: panelStyle.opacity, transform: panelStyle.transform === 'none' ? 'none' : panelStyle.transform }
        const scrimFrom = win.getComputedStyle(scrim).opacity
        panel.getAnimations().forEach((a) => a.cancel())
        scrim.getAnimations().forEach((a) => a.cancel())
        const exit = { duration: MOTION.pageOut, easing: EASE_EXIT_CSS, fill: 'forwards' }
        scrim.animate([{ opacity: scrimFrom }, { opacity: 0 }], exit)
        const leaving = panel.animate([from, { opacity: 0, transform: 'translate3d(0, 8px, 0) scale(.99)' }], exit)
        leaving.finished.catch(() => {}).then(() => root.remove())
    }

    return { close }
}
