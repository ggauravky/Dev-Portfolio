// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The floating-UI safe-area contract (D-178). Anything fixed to the bottom of
// the viewport (today: the Ask pill) registers here; the band it occupies is
// measured and written as `--float-bottom` on <html>, which `--dock-space`
// follows (index.css). Every consumer of `--dock-space` (scroll-padding, the
// footer's room, page heights) then tracks the real size instead of a guess.
//
// - The band is the RESTING size: a float that grows while typing, slides out
//   for an overlay or rides above the keyboard does not move the page. While a
//   float is held (its `held` test is true) its last measurement stands.
// - Measured without transforms: a fixed element's computed `bottom` (env()
//   resolved) plus its resting height, so entry/exit animations never count.
// - One global `focusin` guard: a keyboard-focused control whose box reaches
//   into the band is scrolled up by the overlap, so it ends just above the
//   band (html scroll-padding-bottom is the same band for anchors).

const PROP = '--float-bottom'

// --- Pure helpers (tested in scripts/float-insets.test.mjs) ---

// entries: [{ offset, height, gap }] where offset is the distance from the
// layout viewport's bottom to the float's bottom edge. Returns the band in
// whole px, or null when no float occupies the bottom.
export function bottomBand(entries) {
    let band = null
    for (const entry of entries || []) {
        if (!entry) continue
        const { offset, height, gap = 0 } = entry
        if (![offset, height, gap].every(Number.isFinite) || height <= 0) continue
        const size = Math.max(0, offset) + height + Math.max(0, gap)
        if (band === null || size > band) band = size
    }
    return band === null ? null : Math.ceil(band)
}

// Does a box (top/bottom in viewport px) reach into a bottom band of `band`
// px over a viewport `viewportHeight` tall? Boxes wholly offscreen don't count.
export function intersectsBand(rect, viewportHeight, band) {
    if (!rect || !(band > 0) || !(viewportHeight > 0)) return false
    if (rect.bottom <= rect.top) return false
    if (rect.top >= viewportHeight || rect.bottom <= 0) return false
    return rect.bottom > viewportHeight - band
}

// --- Runtime ---

const floats = new Map() // el -> { gap, resting, held, last }
let frame = 0
let written = null
let observer = null
let listening = false

const px = (value) => {
    const n = parseFloat(value)
    return Number.isFinite(n) ? n : null
}

function measure(el, record) {
    if (record.held?.(el)) return record.last
    // Not rendered (display: none, detached): occupies nothing.
    if (!el.isConnected || el.getClientRects().length === 0) return null
    const style = getComputedStyle(el)
    let offset = style.position === 'fixed' ? px(style.bottom) : null
    if (offset === null) offset = window.innerHeight - el.getBoundingClientRect().bottom
    const height = record.resting ? record.resting(el) : el.offsetHeight
    record.last = { offset, height, gap: record.gap }
    return record.last
}

function flush() {
    frame = 0
    const band = bottomBand([...floats].map(([el, record]) => measure(el, record)))
    if (band === written) return
    const root = document.documentElement
    // Usually the band is exactly what the CSS default already reserves
    // (scroll-padding-bottom resolves it to px). Writing the same value on
    // <html> would restyle every element for nothing (D-199).
    const isDefault = written === null && band !== null
        && Math.ceil(px(getComputedStyle(root).scrollPaddingBottom) ?? -1) === band
    written = band
    if (isDefault) return
    if (band === null) root.style.removeProperty(PROP)
    else root.style.setProperty(PROP, `${band}px`)
}

function schedule() {
    if (!frame) frame = requestAnimationFrame(flush)
}

// Elements the guard leaves alone: the floats themselves, dialogs, the chat.
function exempt(el) {
    for (const float of floats.keys()) if (float.contains(el)) return true
    return Boolean(el.closest('dialog, [role="dialog"], [aria-modal="true"], .chat'))
}

// Lift a focused box out of the band. scrollIntoView({block:'nearest'})
// leaves a box that is already inside the viewport where it is, even under
// the band, so the page is moved by the overlap itself (scroll-behavior from
// CSS, so reduced motion is instant); a box too tall to clear it keeps its top
// below the fixed bar.
function clear(el) {
    if (document.activeElement !== el || written === null) return
    const rect = el.getBoundingClientRect()
    if (!intersectsBand(rect, window.innerHeight, written)) return
    const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    const delta = Math.min(rect.bottom - (window.innerHeight - written), rect.top - top)
    if (delta > 0) window.scrollBy({ top: Math.ceil(delta) })
}

function onFocusIn(event) {
    const el = event.target
    if (!(el instanceof Element) || written === null || exempt(el)) return
    // Keyboard and text-entry focus only: a mouse click never jolts the page.
    let visible = true
    try { visible = el.matches(':focus-visible') } catch { /* old engine: guard anyway */ }
    if (!visible) return
    // The browser's own focus scroll (a box partly offscreen, maybe smooth)
    // runs after this event and would cancel ours, so correct once the page
    // has held still for two frames (at most ~1s of frames).
    let last = window.scrollY
    let still = 0
    let frames = 0
    const settle = () => {
        const y = window.scrollY
        still = y === last ? still + 1 : 0
        last = y
        if (still >= 2 || ++frames > 60) clear(el)
        else requestAnimationFrame(settle)
    }
    requestAnimationFrame(settle)
}

function listen(on) {
    if (on === listening) return
    listening = on
    const method = on ? 'addEventListener' : 'removeEventListener'
    window[method]('resize', schedule)
    window.visualViewport?.[method]('resize', schedule)
    window.visualViewport?.[method]('scroll', schedule)
    document[method]('focusin', onFocusIn)
    if (on) {
        observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null
    } else {
        observer?.disconnect()
        observer = null
    }
}

// Register a float fixed to the bottom edge. Options:
// - gap: px kept clear above its resting top (default 0);
// - resting(el): its resting height in px (default el.offsetHeight);
// - held(el): true while it must not be re-measured (hidden, keyboard up).
// Returns the unregister function. Call `refresh()` after a held state ends.
export function registerFloat(el, { edge = 'bottom', gap = 0, resting, held } = {}) {
    if (typeof window === 'undefined' || !el) return () => {}
    if (edge !== 'bottom') throw new Error(`floatInsets: edge "${edge}" is not supported`)
    floats.set(el, { gap, resting, held, last: null })
    listen(true)
    observer?.observe(el)
    schedule()
    return () => {
        if (!floats.delete(el)) return
        observer?.unobserve(el)
        if (floats.size === 0) listen(false)
        schedule()
    }
}

export const refreshFloats = schedule
