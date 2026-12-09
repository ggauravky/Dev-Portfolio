// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The hero's neural field (D-154, owner decision): an ordered dot grid that is
// still at rest and answers a pointer. Near the cursor the dots part outward
// on a soft spring and brighten; the few closest take the accent; when the
// pointer leaves they settle back and the loop stops. Not a particle system:
// nothing drifts, nothing is joined by lines, nothing loops on its own, so it
// is feedback rather than an ambient moment (Home keeps three).
//
// - Desktop (≥ 1024px): the empty right column above the live panel. The
//   whole hero is listened to, so the field wakes as the cursor approaches;
//   the canvas itself never takes the pointer.
// - Narrower screens: a short band under the support line that a finger can
//   drag through (horizontal drags; vertical ones still scroll the page) and
//   that ripples once on a tap.
// - Depth (D-163, desktop with a mouse): the whole grid drifts a few pixels
//   against the cursor on the same per-frame spring as the dots, while the
//   dots part locally, so the field reads as a plane behind the hero text; it
//   returns to rest when the pointer leaves. It is an offset inside the draw
//   the loop already does while the pointer moves: no second loop, no style
//   writes (a separately animated layer measured ~25% more frame time).
// - Drawn only after the page is idle (never part of LCP), redrawn only while
//   something moves; offscreen it does no work, and reduced motion gets the
//   still grid with no listeners. Decorative: aria-hidden.

import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { hasFinePointer, prefersReducedMotion } from '../../lib/motion'

const GAP = 18 // grid pitch, px
const DOT = 1.1 // dot radius, px
const REACH = 120 // pointer influence radius, px
const PUSH = 14 // largest displacement, px
const STIFF = 0.09 // spring pull per 16 ms frame
const DAMP = 0.8 // velocity kept per 16 ms frame
const REST = 0.02 // below this every dot counts as settled
const WIDE = '(min-width: 1024px)'
const DEPTH_X = 10 // layer drift at the hero's edge, px
const DEPTH_Y = 6

const rgbVar = (name, fallback) => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
    return raw ? raw.split(/\s+/).map(Number) : fallback
}

function NeuralField({ heroRef }) {
    const boxRef = useRef(null)
    const canvasRef = useRef(null)

    useEffect(() => {
        const box = boxRef.current
        const canvas = canvasRef.current
        const hero = heroRef?.current
        if (!box || !canvas || !hero) return undefined
        const ctx = canvas.getContext('2d')
        if (!ctx) return undefined

        const still = prefersReducedMotion()
        const paper = rgbVar('--paper', [237, 234, 227])
        const accent = rgbVar('--accent', [198, 244, 50])
        let dots = []
        let width = 0
        let height = 0
        let dpr = 1
        let pointer = null // { x, y } in canvas space, or null
        let pulse = null // a tap's expanding ring: { x, y, t0 }
        let frame = 0
        let last = 0
        let visible = true
        let alive = true
        // The grid's depth offset, its velocity and its target (px).
        let lx = 0
        let ly = 0
        let lvx = 0
        let lvy = 0
        let ltx = 0
        let lty = 0
        const depth = hasFinePointer()

        const layout = () => {
            const wide = window.matchMedia(WIDE).matches
            box.dataset.mode = wide ? 'column' : 'band'
            let h = box.clientHeight
            if (wide) {
                // The column: from the top of the hero's first row down to the
                // live panel, less a 32px breath above the panel's hairline.
                const live = hero.querySelector('.hero-live')
                if (live) h = Math.max(0, live.offsetTop - box.offsetTop - 32)
                canvas.style.height = `${h}px`
            } else {
                canvas.style.height = ''
            }
            width = box.clientWidth
            height = wide ? h : box.clientHeight
            dpr = Math.min(2, window.devicePixelRatio || 1)
            canvas.width = Math.round(width * dpr)
            canvas.height = Math.round(height * dpr)
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            const cols = Math.floor(width / GAP)
            const rows = Math.floor(height / GAP)
            const offX = (width - (cols - 1) * GAP) / 2
            const offY = (height - (rows - 1) * GAP) / 2
            dots = []
            for (let r = 0; r < rows; r += 1) {
                for (let c = 0; c < cols; c += 1) {
                    dots.push({ x: offX + c * GAP, y: offY + r * GAP, ox: 0, oy: 0, vx: 0, vy: 0, glow: 0 })
                }
            }
        }

        const restFill = `rgba(${paper[0]}, ${paper[1]}, ${paper[2]}, 0.13)`
        const draw = () => {
            ctx.clearRect(0, 0, width, height)
            // Dots at rest (nearly all of them) share one path and one fill.
            ctx.fillStyle = restFill
            ctx.beginPath()
            for (const d of dots) {
                if (d.glow > 0.004) continue
                const x = d.x + d.ox + lx
                const y = d.y + d.oy + ly
                ctx.moveTo(x + DOT, y)
                ctx.arc(x, y, DOT, 0, Math.PI * 2)
            }
            ctx.fill()
            for (const d of dots) {
                const g = d.glow
                if (g <= 0.004) continue
                if (g > 0.55) {
                    ctx.fillStyle = `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, ${0.35 + 0.5 * g})`
                } else {
                    ctx.fillStyle = `rgba(${paper[0]}, ${paper[1]}, ${paper[2]}, ${0.13 + 0.45 * g})`
                }
                ctx.beginPath()
                ctx.arc(d.x + d.ox + lx, d.y + d.oy + ly, DOT + g * 0.6, 0, Math.PI * 2)
                ctx.fill()
            }
        }

        const step = (now) => {
            frame = 0
            if (!alive) return
            const k = Math.min(3, last ? (now - last) / 16.67 : 1)
            last = now
            let moving = false
            lvx = (lvx + (ltx - lx) * 0.05 * k) * 0.84 ** k
            lvy = (lvy + (lty - ly) * 0.05 * k) * 0.84 ** k
            lx += lvx * k
            ly += lvy * k
            if (Math.abs(lx - ltx) + Math.abs(ly - lty) + Math.abs(lvx) + Math.abs(lvy) > REST) moving = true
            const ringR = pulse ? ((now - pulse.t0) / 700) * REACH * 1.6 : 0
            if (pulse && ringR > REACH * 1.6) pulse = null
            for (const d of dots) {
                let tx = 0
                let ty = 0
                let glow = 0
                if (pointer) {
                    const dx = d.x - pointer.x
                    const dy = d.y - pointer.y
                    const dist = Math.hypot(dx, dy) || 1
                    if (dist < REACH) {
                        const f = (1 - dist / REACH) ** 2
                        tx = (dx / dist) * PUSH * f
                        ty = (dy / dist) * PUSH * f
                        glow = f
                    }
                }
                if (pulse) {
                    const dx = d.x - pulse.x
                    const dy = d.y - pulse.y
                    const dist = Math.hypot(dx, dy) || 1
                    const band = 1 - Math.min(1, Math.abs(dist - ringR) / 24)
                    if (band > 0) {
                        tx += (dx / dist) * 6 * band
                        ty += (dy / dist) * 6 * band
                        glow = Math.max(glow, band * 0.5)
                    }
                }
                d.vx = (d.vx + (tx - d.ox) * STIFF * k) * DAMP ** k
                d.vy = (d.vy + (ty - d.oy) * STIFF * k) * DAMP ** k
                d.ox += d.vx * k
                d.oy += d.vy * k
                d.glow += (glow - d.glow) * Math.min(1, 0.18 * k)
                if (Math.abs(d.ox - tx) + Math.abs(d.oy - ty) + Math.abs(d.vx) + Math.abs(d.vy) > REST || Math.abs(d.glow - glow) > 0.01) moving = true
            }
            draw()
            if (moving || pointer || pulse) frame = requestAnimationFrame(step)
            else last = 0
        }

        const wake = () => {
            if (!frame && visible && !still) frame = requestAnimationFrame(step)
        }

        const local = (event) => {
            const r = canvas.getBoundingClientRect()
            return { x: event.clientX - r.left, y: event.clientY - r.top }
        }

        // Mouse: the whole hero is the listening area (the canvas never takes
        // the pointer). Touch: the band itself, horizontal drags only.
        const onHeroMove = (event) => {
            if (event.pointerType !== 'mouse') return
            if (depth && box.dataset.mode === 'column') {
                const r = hero.getBoundingClientRect()
                const nx = ((event.clientX - r.left) / r.width) * 2 - 1
                const ny = ((event.clientY - r.top) / r.height) * 2 - 1
                ltx = -nx * DEPTH_X
                lty = -ny * DEPTH_Y
            }
            const p = local(event)
            const near = p.x > -REACH && p.x < width + REACH && p.y > -REACH && p.y < height + REACH
            pointer = near ? p : null
            wake()
        }
        const onHeroLeave = () => { pointer = null; ltx = 0; lty = 0; wake() }
        const onTouchDown = (event) => {
            if (event.pointerType === 'mouse') return
            const p = local(event)
            pointer = p
            pulse = { ...p, t0: performance.now() }
            wake()
        }
        const onTouchMove = (event) => {
            if (event.pointerType === 'mouse' || !pointer) return
            pointer = local(event)
            wake()
        }
        const onTouchEnd = () => { pointer = null; wake() }

        let ro = null
        let io = null
        const start = () => {
            if (!alive) return
            layout()
            draw()
            box.dataset.ready = ''
            ro = new ResizeObserver(() => { layout(); draw() })
            ro.observe(box)
            ro.observe(hero)
            io = new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting
                if (!visible) { pointer = null; pulse = null }
                else wake()
            })
            io.observe(box)
            if (still) return
            hero.addEventListener('pointermove', onHeroMove, { passive: true })
            hero.addEventListener('pointerleave', onHeroLeave)
            canvas.addEventListener('pointerdown', onTouchDown, { passive: true })
            canvas.addEventListener('pointermove', onTouchMove, { passive: true })
            canvas.addEventListener('pointerup', onTouchEnd)
            canvas.addEventListener('pointercancel', onTouchEnd)
            canvas.addEventListener('pointerleave', onTouchEnd)
        }

        // After the page settles: never competes with the first paint or LCP.
        const ric = typeof window.requestIdleCallback === 'function'
        const idle = ric ? window.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 600)

        return () => {
            alive = false
            if (ric) window.cancelIdleCallback(idle)
            else window.clearTimeout(idle)
            cancelAnimationFrame(frame)
            ro?.disconnect()
            io?.disconnect()
            hero.removeEventListener('pointermove', onHeroMove)
            hero.removeEventListener('pointerleave', onHeroLeave)
            canvas.removeEventListener('pointerdown', onTouchDown)
            canvas.removeEventListener('pointermove', onTouchMove)
            canvas.removeEventListener('pointerup', onTouchEnd)
            canvas.removeEventListener('pointercancel', onTouchEnd)
            canvas.removeEventListener('pointerleave', onTouchEnd)
        }
    }, [heroRef])

    return (
        <div ref={boxRef} className="hero-field" aria-hidden="true">
            <canvas ref={canvasRef} className="hero-field__canvas" />
        </div>
    )
}

NeuralField.propTypes = {
    heroRef: PropTypes.shape({ current: PropTypes.instanceOf(typeof Element === 'undefined' ? Object : Element) }),
}

export default NeuralField
