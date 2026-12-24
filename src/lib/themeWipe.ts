// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The theme change: day comes in from the left with a rising sun, night from
// the right with a rising moon (docs/redesign/03). View Transitions API; without
// it, or with reduced motion, the theme changes at once.
//
// The drawing is in themeSky.ts, loaded when the button is first reached for.

import { flushSync } from 'react-dom'
import { prefersReducedMotion } from './motion'
import { getTheme, setThemeChoice } from './theme'
import type { Theme } from './theme'

const FULL_MS = 1700
const SHORT_MS = 1000
const FULL_RUNS = 2
const DIP_MS = 110 // the icon settles before it leaves: --t in controls.css
const LOAD_MS = 800 // a slower network than this gets the plain switch

type Sky = typeof import('./themeSky')

let sky: Promise<Sky | null> | null = null
let running = false
let runs = 0
let clearLast = () => {}

const canAnimate = () => typeof document.startViewTransition === 'function'
    && !prefersReducedMotion()
    && document.visibilityState === 'visible'

function loadSky(): Promise<Sky | null> {
    sky ??= import('./themeSky').catch(() => {
        sky = null // offline or a new deploy: try again next time
        return null
    })
    return sky
}

/** Hover or focus: the drawing is ready by the time of the click. */
export function preloadSky(): void {
    if (canAnimate()) void loadSky()
}

const wait = (ms: number) => new Promise<null>((resolve) => { setTimeout(() => resolve(null), ms) })

/**
 * While a transition runs the browser gives every click to <html>. A click on
 * the page ends the change at once and goes to what was pressed; another one on
 * the theme button is ignored.
 */
function passClicksOn(transition: ViewTransition, button: HTMLElement | null): () => void {
    const root = document.documentElement
    const onClick = (event: MouseEvent) => {
        if (event.target !== root || !event.isTrusted) return
        const { clientX: x, clientY: y } = event
        const box = button?.getBoundingClientRect()
        if (box && x >= box.left - 8 && x <= box.right + 8 && y >= box.top - 8 && y <= box.bottom + 8) return
        transition.skipTransition()
        void transition.finished.then(() => {
            const pressed = document.elementFromPoint(x, y)?.closest<HTMLElement>('a, button, input, textarea, select, summary, label')
            pressed?.focus({ preventScroll: true })
            pressed?.click()
        })
    }
    root.addEventListener('click', onClick)
    return () => root.removeEventListener('click', onClick)
}

export async function toggleTheme(): Promise<void> {
    if (running) return
    const next: Theme = getTheme() === 'dark' ? 'light' : 'dark'
    if (!canAnimate()) {
        setThemeChoice(next)
        return
    }

    running = true
    const root = document.documentElement
    const button = document.querySelector<HTMLElement>('.ds-theme-toggle')
    // Capturing both themes takes a slow phone most of a second. The icon dips
    // first, so the tap is answered at once.
    button?.setAttribute('data-sky', 'dip')
    const [drawing] = await Promise.all([Promise.race([loadSky(), wait(LOAD_MS)]), wait(DIP_MS)])

    clearLast()
    let scene: ReturnType<Sky['createScene']> | undefined
    let stop = () => {}
    let release = () => {}
    try {
        scene = drawing?.createScene(next, button)
        if (!scene || !canAnimate()) {
            setThemeChoice(next)
            return
        }
        const { canvas, draw, clipFrames } = scene
        const duration = runs < FULL_RUNS ? FULL_MS : SHORT_MS
        draw(0)
        root.classList.add('theme-wipe')
        button?.setAttribute('data-sky', 'away')
        document.body.append(canvas)
        const transition = document.startViewTransition(() => flushSync(() => setThemeChoice(next)))
        release = passClicksOn(transition, button)
        await transition.ready
        runs += 1

        // On a phone the snapshot also covers the address bar, so the page can
        // start lower down in it than the canvas does.
        const { transform } = getComputedStyle(root, '::view-transition-group(theme-sky)')
        const top = transform.startsWith('matrix') ? new DOMMatrixReadOnly(transform).f : 0
        const reveal = root.animate(
            { clipPath: clipFrames(top) },
            { duration, fill: 'both', pseudoElement: '::view-transition-new(root)' },
        )
        let frame = 0
        const tick = () => {
            const progress = Math.min(1, Number(reveal.currentTime ?? 0) / duration)
            draw(progress)
            if (progress < 1) frame = requestAnimationFrame(tick)
        }
        stop = () => cancelAnimationFrame(frame)
        tick()
        await transition.finished
        stop()
        // A resize, a hidden tab or a page change ends it early: no ring then.
        if (reveal.playState === 'finished') clearLast = scene.land()
        else canvas.remove()
    } catch {
        // Skipped before it began. The browser still applied the new theme.
        stop()
        scene?.canvas.remove()
        if (getTheme() !== next) setThemeChoice(next)
    } finally {
        release()
        button?.removeAttribute('data-sky')
        root.classList.remove('theme-wipe')
        running = false
    }
}
