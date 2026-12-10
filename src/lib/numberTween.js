// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

/**
 * A number that rolls to a new value (D-168). Plain JS, no React, so it can be
 * tested with a mocked requestAnimationFrame (scripts/number-tween.test.mjs).
 *
 * - Natural deceleration: easeOutExpo-like curve, most of the travel early.
 * - Interruptible: `to()` mid-roll starts again from the value on screen, so
 *   fast typing never jumps backwards or restarts from the old target.
 * - Runs only while rolling; `instant` (reduced motion) writes the value once.
 * `onUpdate(n)` receives integers.
 */
const decelerate = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))

export function createNumberTween(onUpdate, { from = 0, duration = 560, instant = false, raf, caf, now } = {}) {
    const rAF = raf || ((cb) => requestAnimationFrame(cb))
    const cAF = caf || ((id) => cancelAnimationFrame(id))
    const clock = now || (() => performance.now())

    let shown = Math.round(from)
    let start = shown
    let target = shown
    let t0 = 0
    let frame = 0

    const write = (n) => {
        if (n === shown) return
        shown = n
        onUpdate(n)
    }

    const step = () => {
        const p = Math.min(1, (clock() - t0) / duration)
        write(Math.round(start + (target - start) * decelerate(p)))
        if (p < 1 && shown !== target) frame = rAF(step)
        else {
            frame = 0
            write(target)
        }
    }

    return {
        to(value) {
            const next = Math.round(Number(value) || 0)
            if (frame) cAF(frame)
            frame = 0
            target = next
            if (instant || next === shown) {
                write(next)
                return
            }
            start = shown
            t0 = clock()
            frame = rAF(step)
        },
        get value() { return shown },
        get running() { return frame !== 0 },
        stop() {
            if (frame) cAF(frame)
            frame = 0
        },
    }
}

export default createNumberTween
