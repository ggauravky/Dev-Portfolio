// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Home About: a Figma-style selection over chosen words (D-175).
//
// - One shared, decorative layer (aria-hidden, pointer-events: none): four 1px
//   edges, four square handles and a W × H label. Every move is a direct style
//   write on refs (transforms only), never React state, so hovering re-renders
//   nothing. The edges are 1px lines scaled to length, so the whole box glides
//   between targets on the compositor.
// - Targets are marked with <Sel> (plain words) or data-sel (links). A phrase
//   that wraps draws its box on the fragment nearest the pointer and thin
//   outlines on the rest (getClientRects).
// - Coordinates are relative to the wrapper, so scrolling needs no work; a
//   ResizeObserver and font loading re-measure the current target.
// - Mouse/pen: hover. Touch: a tap selects; a tap on a link still follows it
//   in that same tap. Keyboard: focusing a link selects it. A native text
//   selection hides the box and is never blocked.
// - A handwritten hint ("hover/tap to explore") draws once, the first time the
//   section is on screen. After that it follows the selection: it fades out
//   while anything is selected and back in when the selection clears, every
//   time. Moving between words keeps it hidden (the box's short hide delay
//   bridges the gap), so it never flickers.
// - Reduced motion: the same box and hint, placed and shown without movement.

import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { hasFinePointer, prefersReducedMotion } from '../../lib/motion'
import './FigmaSelect.css'

const HIDE_DELAY = 90
const GHOSTS = 2
// Edges are 100px lines scaled to length (a 1px one would be rasterised at
// one device pixel and scaled up short on fractional pixel ratios).
const EDGE = 100

/** A plain selectable word or phrase. `wrap`: long enough that it may wrap. */
export function Sel({ children, wrap = false }) {
    return <span className={wrap ? 'sel' : 'sel sel--nowrap'} data-sel="">{children}</span>
}

Sel.propTypes = { children: PropTypes.node.isRequired, wrap: PropTypes.bool }

// The visible text of a target: a link's label, not its 44px tap box.
const measured = (target) => target.querySelector('.text-link__label') || target

const rectsOf = (el) => [...el.getClientRects()].filter((r) => r.width > 0 && r.height > 0)

function nearest(rects, x, y) {
    if (x === null || rects.length < 2) return 0
    let best = 0
    let bestD = Infinity
    rects.forEach((r, i) => {
        const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0
        const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0
        const d = dx * dx + dy * dy
        if (d < bestD) { bestD = d; best = i }
    })
    return best
}

function FigmaSelect({ children, className = '' }) {
    const rootRef = useRef(null)
    const layerRef = useRef(null)
    const hintRef = useRef(null)

    useEffect(() => {
        const root = rootRef.current
        const layer = layerRef.current
        const hint = hintRef.current
        if (!root || !layer) return undefined

        const [top, right, bottom, left] = ['t', 'r', 'b', 'l'].map((k) => layer.querySelector(`[data-edge="${k}"]`))
        const handles = [...layer.querySelectorAll('[data-handle]')]
        const ghosts = [...layer.querySelectorAll('[data-ghost]')]
        const size = layer.querySelector('[data-size]')
        const sizeText = size.firstElementChild

        let current = null // the selected target element
        let point = { x: null, y: null }
        let hideTimer = 0
        let hovering = false
        let selecting = false
        let visible = false

        const place = (instant) => {
            if (!current || !current.isConnected) { hide(true); return }
            const rects = rectsOf(measured(current))
            if (!rects.length) { hide(true); return }
            const base = root.getBoundingClientRect()
            const main = rects[nearest(rects, point.x, point.y)]
            const x = Math.round(main.left - base.left)
            const y = Math.round(main.top - base.top)
            const w = Math.round(main.width)
            const h = Math.round(main.height)

            if (instant || !visible) layer.setAttribute('data-jump', '')
            top.style.transform = `translate(${x}px, ${y}px) scaleX(${w / EDGE})`
            bottom.style.transform = `translate(${x}px, ${y + h}px) scaleX(${(w + 1) / EDGE})`
            left.style.transform = `translate(${x}px, ${y}px) scaleY(${h / EDGE})`
            right.style.transform = `translate(${x + w}px, ${y}px) scaleY(${h / EDGE})`
            const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]
            handles.forEach((el, i) => { el.style.transform = `translate(${corners[i][0]}px, ${corners[i][1]}px)` })

            sizeText.textContent = `${w} × ${h}`
            // Kept inside the wrapper so it is never clipped at the page edge.
            const half = size.offsetWidth / 2
            const cx = Math.min(Math.max(x + w / 2, half), Math.max(half, base.width - half))
            size.style.transform = `translate(${Math.round(cx - half)}px, ${y + h + 6}px)`

            const others = rects.filter((r) => r !== main)
            ghosts.forEach((el, i) => {
                const r = others[i]
                if (!r) { el.hidden = true; return }
                el.hidden = false
                el.style.transform = `translate(${Math.round(r.left - base.left)}px, ${Math.round(r.top - base.top)}px)`
                el.style.width = `${Math.round(r.width)}px`
                el.style.height = `${Math.round(r.height)}px`
            })

            if (layer.hasAttribute('data-jump')) {
                void layer.offsetWidth // commit the jump before transitions return
                layer.removeAttribute('data-jump')
            }
            if (!visible) {
                visible = true
                layer.setAttribute('data-on', '')
                muteHint(true)
            }
        }

        function hide(now = false) {
            window.clearTimeout(hideTimer)
            const go = () => {
                current = null
                visible = false
                layer.removeAttribute('data-on')
                muteHint(false)
            }
            if (now) go()
            else hideTimer = window.setTimeout(go, HIDE_DELAY)
        }

        const select = (target, x = null, y = null) => {
            window.clearTimeout(hideTimer)
            if (selecting) return
            point = { x, y }
            const moved = current !== target
            current = target
            if (moved || !visible) place(false)
        }

        // ── Hint ────────────────────────────────────────────────────────────
        let hintShown = false
        let hintObserver = null
        const coarse = !hasFinePointer()

        // The hint is out of the way while a selection is showing.
        function muteHint(on) {
            hint?.toggleAttribute('data-muted', on)
        }

        const layoutHint = () => {
            if (!hint) return false
            const first = root.querySelector('[data-sel]')
            const heading = root.parentElement?.querySelector('h2')
            if (!first || !heading) return false
            const base = root.getBoundingClientRect()
            const word = rectsOf(measured(first))[0]
            if (!word) return false
            // The heading's ink, not its block: union of its text nodes' boxes.
            const range = document.createRange()
            const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
            const head = { right: -Infinity, bottom: -Infinity }
            for (let n = walker.nextNode(); n; n = walker.nextNode()) {
                if (!n.textContent.trim()) continue
                range.selectNodeContents(n)
                const r = range.getBoundingClientRect()
                head.right = Math.max(head.right, r.right)
                head.bottom = Math.max(head.bottom, r.bottom)
            }
            if (!Number.isFinite(head.right)) return false

            // Tip just above the word; tail out to the right of the heading.
            const tipX = word.left - base.left + Math.min(word.width * 0.55, 48)
            const tipY = word.top - base.top - 6
            const tailX = Math.max(tipX + 56, head.right - base.left + 28)
            const tailY = Math.min(tipY - 30, head.bottom - base.top - 18)
            const path = hint.querySelector('[data-hint-path]')
            const head1 = hint.querySelector('[data-hint-head]')
            // A loose hand-drawn curve: out to the left, then down onto the word.
            const c1x = tailX - (tailX - tipX) * 0.55
            const c1y = tailY - 10
            const c2x = tipX + 6
            const c2y = tipY - (tipY - tailY) * 0.7
            path.setAttribute('d', `M ${tailX} ${tailY} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tipX} ${tipY}`)
            // Arrowhead along the end tangent.
            const a = Math.atan2(tipY - c2y, tipX - c2x)
            const len = 8
            const p1 = [tipX - len * Math.cos(a - 0.5), tipY - len * Math.sin(a - 0.5)]
            const p2 = [tipX - len * Math.cos(a + 0.5), tipY - len * Math.sin(a + 0.5)]
            head1.setAttribute('d', `M ${p1[0]} ${p1[1]} L ${tipX} ${tipY} L ${p2[0]} ${p2[1]}`)
            const label = hint.querySelector('[data-hint-text]')
            label.textContent = coarse ? 'tap to explore' : 'hover to explore'
            label.style.transform = `translate(${Math.round(tailX + 6)}px, ${Math.round(tailY - 16)}px)`
            // Never wider than the wrapper: drop the hint rather than clip it.
            return tailX + 6 + label.offsetWidth <= base.width + 8
        }

        const showHint = () => {
            if (hintShown || !layoutHint()) return
            hintShown = true
            hint.setAttribute('data-in', '')
        }

        if (hint && 'IntersectionObserver' in window) {
            hintObserver = new IntersectionObserver((entries) => {
                if (!entries.some((e) => e.isIntersecting)) return
                hintObserver.disconnect()
                hintObserver = null
                document.fonts?.ready.then(showHint) ?? showHint()
            }, { threshold: 0.6 })
            hintObserver.observe(root)
        }

        // ── Input ───────────────────────────────────────────────────────────
        const targetOf = (node) => {
            const t = node instanceof Element ? node.closest('[data-sel]') : null
            return t && root.contains(t) ? t : null
        }

        const onOver = (event) => {
            if (event.pointerType === 'touch') return
            const t = targetOf(event.target)
            if (!t) return
            hovering = true
            select(t, event.clientX, event.clientY)
        }
        const onMove = (event) => {
            if (event.pointerType === 'touch' || !current || !hovering) return
            // Wrapped phrases follow the pointer between their fragments.
            const rects = rectsOf(measured(current))
            if (rects.length > 1) {
                const before = nearest(rects, point.x, point.y)
                point = { x: event.clientX, y: event.clientY }
                if (nearest(rects, point.x, point.y) !== before) place(false)
            }
        }
        const onOut = (event) => {
            if (event.pointerType === 'touch') return
            const from = targetOf(event.target)
            if (!from || targetOf(event.relatedTarget) === from) return
            hovering = false
            if (!root.contains(document.activeElement) || targetOf(document.activeElement) !== from) hide()
        }
        // Touch: a tap selects. Links are never prevented, so they still
        // open in that same tap; tapping elsewhere clears.
        const onClick = (event) => {
            if (event.pointerType && event.pointerType !== 'touch') return
            if (!event.pointerType && !coarse) return
            const t = targetOf(event.target)
            if (t) select(t, event.clientX, event.clientY)
            else hide(true)
        }
        const onDocDown = (event) => {
            if (event.pointerType === 'touch' && current && !root.contains(event.target)) hide(true)
        }
        const onFocusIn = (event) => {
            const t = targetOf(event.target)
            if (t && event.target.matches(':focus-visible')) select(t)
        }
        const onFocusOut = (event) => {
            if (targetOf(event.target) && !hovering) hide()
        }
        // A real text selection wins: the box steps aside while one exists.
        const onSelection = () => {
            const sel = document.getSelection()
            const active = Boolean(sel && !sel.isCollapsed && sel.rangeCount && root.contains(sel.getRangeAt(0).commonAncestorContainer))
            if (active === selecting) return
            selecting = active
            if (active) hide(true)
        }

        const relayout = () => {
            if (current && visible) place(true)
            // Too narrow for the hint after a resize: step aside until it fits.
            if (hintShown) hint.toggleAttribute('data-out', !layoutHint())
        }
        const ro = 'ResizeObserver' in window ? new ResizeObserver(relayout) : null
        ro?.observe(root)
        let alive = true
        document.fonts?.ready.then(() => { if (alive) relayout() })
        document.fonts?.addEventListener?.('loadingdone', relayout)

        root.addEventListener('pointerover', onOver)
        root.addEventListener('pointermove', onMove, { passive: true })
        root.addEventListener('pointerout', onOut)
        root.addEventListener('click', onClick)
        root.addEventListener('focusin', onFocusIn)
        root.addEventListener('focusout', onFocusOut)
        document.addEventListener('pointerdown', onDocDown, { passive: true })
        document.addEventListener('selectionchange', onSelection)

        if (prefersReducedMotion()) layer.setAttribute('data-still', '')

        return () => {
            alive = false
            window.clearTimeout(hideTimer)
            hintObserver?.disconnect()
            ro?.disconnect()
            document.fonts?.removeEventListener?.('loadingdone', relayout)
            root.removeEventListener('pointerover', onOver)
            root.removeEventListener('pointermove', onMove)
            root.removeEventListener('pointerout', onOut)
            root.removeEventListener('click', onClick)
            root.removeEventListener('focusin', onFocusIn)
            root.removeEventListener('focusout', onFocusOut)
            document.removeEventListener('pointerdown', onDocDown)
            document.removeEventListener('selectionchange', onSelection)
        }
    }, [])

    return (
        <div ref={rootRef} className={`fsel ${className}`.trim()}>
            {children}
            <div ref={layerRef} className="fsel-layer" aria-hidden="true">
                {Array.from({ length: GHOSTS }, (_, i) => <span key={`g${i}`} className="fsel-ghost" data-ghost="" hidden />)}
                <span className="fsel-edge fsel-edge--h" data-edge="t" />
                <span className="fsel-edge fsel-edge--v" data-edge="r" />
                <span className="fsel-edge fsel-edge--h" data-edge="b" />
                <span className="fsel-edge fsel-edge--v" data-edge="l" />
                {[0, 1, 2, 3].map((i) => <span key={`h${i}`} className="fsel-handle" data-handle=""><span /></span>)}
                <span className="fsel-size" data-size=""><span /></span>
            </div>
            <div ref={hintRef} className="fsel-hint" aria-hidden="true">
                <svg className="fsel-hint__arrow" width="100%" height="100%">
                    <path data-hint-path="" pathLength="1" />
                    <path data-hint-head="" pathLength="1" />
                </svg>
                <span className="fsel-hint__text" data-hint-text="" />
            </div>
        </div>
    )
}

FigmaSelect.propTypes = {
    children: PropTypes.node.isRequired,
    className: PropTypes.string,
}

export default FigmaSelect
