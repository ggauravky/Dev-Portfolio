// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Motion tokens - the single source (DESIGN.md "Buttons and micro-interactions",
// D-030). CSS mirrors these as --dur-fast/--dur-base/--dur-slow and --ease-out in
// src/index.css; keep both in sync. Animate transform and opacity only (the S6
// hero-name axis is the one exception, D-031) and honour reduced motion.

import { useEffect, useState } from 'react'

/** Durations in ms. */
export const DURATION = { fast: 160, base: 280, slow: 520 }

/** Durations in seconds, for framer-motion `transition.duration`. */
export const DURATION_S = { fast: 0.16, base: 0.28, slow: 0.52 }

/** The one easing curve. */
export const EASE = [0.22, 1, 0.36, 1]
export const EASE_CSS = 'cubic-bezier(.22,1,.36,1)'

/**
 * Entrances, page transitions and scroll reveals (D-146, slowed in D-147).
 * One vocabulary for everything that appears: the opening sequence on every
 * load (CSS, index.css), the navbar mount, page transitions (ViewTransitionRouter
 * and its RouteEnter fallback) and scroll reveals (Reveal).
 * Slow and calm on purpose: long decelerating arrivals, short exits.
 * CSS mirrors these as --dur-enter / --dur-reveal / --dur-page-out / --dur-page-in,
 * --ease-enter / --ease-exit, --stagger / --stagger-tight and --enter-y.
 * UI feedback (hover, press, menus) keeps DURATION / EASE above.
 */
export const MOTION = { enter: 720, reveal: 680, pageOut: 220, pageIn: 460 }
export const EASE_ENTER = [0.16, 1, 0.3, 1]
export const EASE_ENTER_CSS = 'cubic-bezier(.16,1,.3,1)'
export const EASE_EXIT_CSS = 'cubic-bezier(.4,0,.2,1)'
export const STAGGER = { tight: 40, base: 80 }
export const ENTER_Y = 12
export const REVEAL_Y = 16

/**
 * Interaction states (D-148, Living UI): deliberate, asymmetric feedback.
 * Hover/focus arrive in `in` on the quick --ease-out; leaving settles over
 * `out` on the long --ease-enter, so an interrupted hover retargets from where
 * it is and never jumps. Press goes down in `press`, comes back in `release`.
 * CSS mirrors these as --dur-hover-in / --dur-hover-out / --dur-press-in /
 * --dur-release (src/index.css). The chrome keeps its own D-145 tokens.
 */
export const INTERACT = { in: 320, out: 480, press: 120, release: 360 }

/**
 * Living UI V3 (D-168), event-driven only:
 * - NUMBER: a count that changes (palette results, filtered lists) rolls to
 *   its new value and decelerates; interruptible (src/lib/numberTween.js).
 * - TRACE: the drawn edge on the few traced CTAs (.trace in ui.css), drawn
 *   on hover-in, retracted the other way on hover-out.
 * - KEY: how long a keycap stays down when its shortcut fires.
 * CSS mirrors: --dur-number, --dur-trace-in, --dur-trace-out, --dur-key.
 */
export const NUMBER = { duration: 560 }
export const TRACE = { in: 520, out: 360 }
export const KEY = { down: 120 }

/** CopyEmail (D-188): how long the result stays before the control resets. */
export const COPY = { hold: 2000, failHold: 4400 }

/**
 * Recruiter view (D-158), used only on /recruiter: the section-nav indicator
 * slide, the project details open/close, the share/copy confirmation and the
 * intro stagger. Mirrored in CSS on `.rv` only (src/pages/Recruiter.css):
 * --dur-rv-indicator, --dur-rv-open, --dur-rv-close, --dur-rv-confirm.
 */
// Recruiter view V2 (D-161): deliberate, tactile, never sluggish. `button`
// is hover-in/out for its control surfaces, `press` the compression,
// `indicator` the index mark's travel, `open`/`close` the disclosures.
export const RECRUITER_MOTION = { button: 360, press: 120, indicator: 480, open: 420, close: 360, confirm: 320, confirmHold: 2400, stagger: 90 }

/**
 * Motion V2 (D-163): physical accents on top of the existing curves.
 * - SPRING_CSS: a damped spring (ζ 0.72) sampled into CSS linear(): one 3.8%
 *   overshoot, then settles. For things that arrive at a place: active
 *   indicators, a selected filter's mark, a released press. CSS transitions
 *   retarget from where they are, so it stays interruptible. Browsers without
 *   linear() get the overshooting cubic in --ease-spring's fallback.
 * - ANTICIPATE_CSS: dips ~4% backwards before travelling, no overshoot. Only
 *   for small directional marks on hover-in (arrows). Never delays an action.
 * - MOUNT_STAGGER: rows already on screen when a page is reached by in-app
 *   navigation arrive in reading order (Reveal.jsx); first loads and
 *   back/forward restores stay instant.
 * CSS mirrors these as --ease-spring, --dur-spring, --ease-anticipate.
 */
export const SPRING_CSS = 'linear(0, 0.036, 0.123, 0.24, 0.368, 0.494, 0.612, 0.716, 0.804, 0.875, 0.93, 0.972, 1.001, 1.02, 1.032, 1.037, 1.038, 1.037, 1.033, 1.028, 1.023, 1.019, 1.014, 1.01, 1.007, 1.004, 1.002, 1.001, 1, 0.999, 1)'
export const SPRING_FALLBACK_CSS = 'cubic-bezier(.34,1.3,.64,1)'
export const SPRING_DURATION = 600
export const ANTICIPATE_CSS = 'cubic-bezier(.45,-0.45,.3,1)'
export const MOUNT_STAGGER = { start: 90, step: 36, max: 6 }

/**
 * Ambient loops (D-148): the live-dot breath. CSS mirrors it as --dur-breath.
 * Every ambient loop carries [data-ambient] and pauses offscreen and in hidden
 * tabs (src/lib/ambient.js).
 */
export const AMBIENT = { breath: 4800, ease: 'cubic-bezier(.45,0,.55,1)' }

/** Web Animations keyframes for an entrance (composited: opacity + transform). */
export const ENTER_KEYFRAMES = [
    { opacity: 0, transform: `translate3d(0, ${ENTER_Y}px, 0)` },
    { opacity: 1, transform: 'translate3d(0, 0, 0)' },
]

/** Rise only, no fade: for an h1 (the LCP element stays at full opacity). */
export const RISE_KEYFRAMES = [
    { transform: `translate3d(0, ${ENTER_Y}px, 0)` },
    { transform: 'translate3d(0, 0, 0)' },
]

/** Reveal keyframes; `from` is the signed travel (negative = arriving from above). */
export const revealKeyframes = (from = REVEAL_Y) => [
    { opacity: 0, transform: `translate3d(0, ${from}px, 0)` },
    { opacity: 1, transform: 'translate3d(0, 0, 0)' },
]

/**
 * framer-motion variants with the same numbers, for any component that already
 * uses framer. Plain objects: importing them does not pull framer-motion in.
 */
export const VARIANTS = {
    fadeUp: {
        hidden: { opacity: 0, y: ENTER_Y },
        visible: { opacity: 1, y: 0, transition: { duration: MOTION.enter / 1000, ease: EASE_ENTER } },
    },
    fade: {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { duration: MOTION.enter / 1000, ease: EASE_ENTER } },
    },
    reveal: {
        hidden: { opacity: 0, y: REVEAL_Y },
        visible: { opacity: 1, y: 0, transition: { duration: MOTION.reveal / 1000, ease: EASE_ENTER } },
    },
    stagger: {
        hidden: {},
        visible: { transition: { staggerChildren: STAGGER.base / 1000 } },
    },
}

/**
 * Play an entrance with the Web Animations API: no re-render, no lingering
 * styles (the element ends with no transform or opacity set). `keyframes`
 * defaults to fade + rise. Returns the Animation, or null when skipped (no
 * WAAPI or reduced motion).
 */
export function playEnter(el, { delay = 0, duration = MOTION.enter, keyframes = ENTER_KEYFRAMES } = {}) {
    if (!el || typeof el.animate !== 'function' || prefersReducedMotion()) return null
    return el.animate(keyframes, { duration, delay, easing: EASE_ENTER_CSS, fill: 'backwards' })
}

/**
 * Spring presets. framer-motion objects plus the same numbers for the tiny
 * rAF spring below (stiffness / damping / mass).
 * - snappy: active indicators (the S1 nav uses DOCK_MOTION in CSS instead)
 * - soft: hover previews, followers
 * - magnetic: buttons / cursor pull, settles fast with a little give
 */
export const SPRING = {
    snappy: { type: 'spring', stiffness: 520, damping: 42, mass: 0.9 },
    soft: { type: 'spring', stiffness: 260, damping: 30, mass: 1 },
    magnetic: { type: 'spring', stiffness: 340, damping: 22, mass: 0.6 },
}

/** Mirrors a cubic-bezier through the centre point: an ease-out becomes its ease-in. */
const mirrorBezier = ([x1, y1, x2, y2]) => [1 - x2, 1 - y2, 1 - x1, 1 - y1]
const bezierCss = (b) => `cubic-bezier(${b.join(',')})`
const DOCK_EASE_OUT = [0.16, 1, 0.3, 1]

/**
 * DOCK ONLY: the system's one dock-specific motion token (D-132, DESIGN.md
 * "Motion tokens"). Nothing else may use it.
 * One curve, defined once: an expo-like ease-out for opening (fast start, long
 * gentle settle) and its exact mirror, an ease-in, for closing (accelerates away).
 * Opening is slower than the global tokens on purpose so it reads as one
 * continuous motion; the menu items follow 24 ms apart. The sliding hover
 * indicator uses the same ease-out (no overshoot) at 320 ms.
 * CSS mirrors this as --ease-dock-out/-in, --dur-dock-open/-close/-item/-slide
 * and --dock-stagger, scoped to `.chrome` in src/components/chrome/TopChrome.css
 * (since D-140: the pill's sliding current mark and the mobile menu sheet).
 */
export const DOCK_MOTION = {
    easeOut: bezierCss(DOCK_EASE_OUT), // cubic-bezier(0.16,1,0.3,1)
    easeIn: bezierCss(mirrorBezier(DOCK_EASE_OUT)), // cubic-bezier(0.7,0,0.84,0)
    open: 560,
    close: 440,
    item: 360,
    slide: 320,
    stagger: 24,
}

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)'
const FINE_QUERY = '(hover: hover) and (pointer: fine)'

const canMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'

const matches = (query) => canMatchMedia() && window.matchMedia(query).matches

export const prefersReducedMotion = () => matches(REDUCED_QUERY)
export const hasFinePointer = () => matches(FINE_QUERY)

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
 * A tiny 2D spring integrator for pointer-driven transforms (magnetic buttons,
 * cursor). Framer-free, so components on every page don't pull framer-motion in.
 * `onUpdate(x, y)` runs inside rAF; the loop stops itself once settled.
 * Slow frames are split into stable sub-steps, so a throttled tab or 30 Hz rAF
 * can't make it diverge.
 */
export function createSpring2D(onUpdate, params = SPRING.magnetic) {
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
