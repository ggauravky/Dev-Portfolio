// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// The timings JavaScript needs. CSS reads the same values from
// src/styles/tokens.css (--t-fast, --t-base, --t-enter, --ease-enter): change
// both together. Animate transform and opacity only; the stitched navigation's
// cloth and thread are the exception (docs/redesign/06).

import { useEffect, useState } from 'react'

/** Milliseconds. */
export const DURATION = { fast: 150, base: 300, enter: 400 }

export const EASE = [0.22, 1, 0.36, 1]
export const EASE_CSS = 'cubic-bezier(.22,1,.36,1)'

/** useCopy: how long "Copied" stays. */
export const COPY = { hold: 2000 }

/** The project preview that follows the pointer (createSpring2D below). */
export const SPRING = {
    soft: { type: 'spring', stiffness: 260, damping: 30, mass: 1 },
}

/** The stitched header, menu and footer (D-246): springs, and the thread's runs in ms. */
export const STITCH_MOTION = {
    fall: { stiffness: 95, damping: 18.5 },
    lift: { stiffness: 150, damping: 24.5 },
    swing: { stiffness: 130, damping: 9 },
    sew: 1150,
    pick: 420,
    unpick: 380,
}

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)'
const FINE_QUERY = '(hover: hover) and (pointer: fine)'

const canMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'

const matches = (query) => canMatchMedia() && window.matchMedia(query).matches

export const prefersReducedMotion = () => matches(REDUCED_QUERY)

function useMediaQuery(query) {
    const [value, setValue] = useState(() => matches(query))
    useEffect(() => {
        if (!canMatchMedia()) return undefined
        const mql = window.matchMedia(query)
        const update = () => setValue(mql.matches)
        update()
        mql.addEventListener('change', update)
        return () => mql.removeEventListener('change', update)
    }, [query])
    return value
}

/** Live `prefers-reduced-motion: reduce`. */
export const useReducedMotion = () => useMediaQuery(REDUCED_QUERY)

/** Live "mouse or trackpad" (hover + fine pointer). */
export const useFinePointer = () => useMediaQuery(FINE_QUERY)

// Longest single integration step (a hair over 1/60 s so rAF jitter at 60 fps
// stays one step), and the offset from target treated as a blow-up.
const SPRING_MAX_STEP = 1 / 56
const SPRING_MAX_OFFSET = 1e5

/**
 * Longest stable step for these physics. Semi-implicit Euler on a damped spring
 * is stable while k·h²/m + 2·c·h/m < 4; keep 10% inside that edge. Stiff springs
 * (the cursor's 900/56/0.6 → ~1/60 s) get shorter steps, soft ones keep 1/56.
 */
function maxStepFor({ stiffness: k, damping: c, mass: m }) {
    const edge = (-c + Math.sqrt(c * c + 4 * k * m)) / k
    return Number.isFinite(edge) && edge > 0 ? Math.min(SPRING_MAX_STEP, 0.9 * edge) : SPRING_MAX_STEP
}

/**
 * A tiny 2D spring integrator for pointer-driven transforms (the
 * project preview).
 * `onUpdate(x, y)` runs inside rAF; the loop stops itself once settled.
 * Slow frames are split into stable sub-steps, so a throttled tab or 30 Hz rAF
 * can't make it diverge.
 */
export function createSpring2D(onUpdate, params = SPRING.soft) {
    let { stiffness, damping, mass } = params
    let maxStep = maxStepFor(params)
    let x = 0
    let y = 0
    let vx = 0
    let vy = 0
    let tx = 0
    let ty = 0
    let frame = 0
    let last = 0

    const step = (now) => {
        const dt = Math.max(0, Math.min(0.032, (now - (last || now)) / 1000)) || 1 / 60
        last = now
        // Semi-implicit Euler is only stable for small steps with stiff springs
        // (the cursor's 900/56/0.6 diverges at dt = 0.032). Split slow frames
        // into stable sub-steps; a normal 60 fps frame stays a single step, so
        // the feel there is unchanged.
        const n = Math.max(1, Math.ceil(dt / maxStep))
        const h = dt / n
        for (let i = 0; i < n; i++) {
            const ax = (-stiffness * (x - tx) - damping * vx) / mass
            const ay = (-stiffness * (y - ty) - damping * vy) / mass
            vx += ax * h
            vy += ay * h
            x += vx * h
            y += vy * h
        }
        // Last-resort guard: never let a blown-up state reach the DOM.
        if (!Number.isFinite(x + y + vx + vy) || Math.abs(x - tx) + Math.abs(y - ty) > SPRING_MAX_OFFSET) {
            x = tx
            y = ty
            vx = 0
            vy = 0
        }
        const settled = Math.abs(x - tx) < 0.05 && Math.abs(y - ty) < 0.05 && Math.abs(vx) < 0.05 && Math.abs(vy) < 0.05
        if (settled) {
            x = tx
            y = ty
            vx = 0
            vy = 0
        }
        onUpdate(x, y)
        frame = settled ? 0 : requestAnimationFrame(step)
    }

    return {
        set(nx, ny) {
            // A NaN/Infinity target (e.g. a zero-size rect) would never settle.
            if (!Number.isFinite(nx) || !Number.isFinite(ny)) return
            tx = nx
            ty = ny
            if (!frame) {
                last = 0
                frame = requestAnimationFrame(step)
            }
        },
        jump(nx, ny) {
            if (!Number.isFinite(nx) || !Number.isFinite(ny)) return
            x = tx = nx
            y = ty = ny
            vx = vy = 0
            onUpdate(x, y)
        },
        stop() {
            cancelAnimationFrame(frame)
            frame = 0
        },
        /** Swap the spring's physics mid-flight (e.g. a softer release, D-148). */
        configure(next) {
            ({ stiffness, damping, mass } = next)
            maxStep = maxStepFor(next)
        },
    }
}
