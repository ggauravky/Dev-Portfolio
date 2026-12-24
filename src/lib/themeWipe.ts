// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The theme change: a needle pulls a stitched thread across the screen, and the
// new theme shows behind it (docs/redesign/03). View Transitions API; without
// it, or with reduced motion, the theme changes at once.

import { flushSync } from 'react-dom'
import { EASE_CSS, prefersReducedMotion } from './motion'
import { getTheme, setThemeChoice } from './theme'
import type { Theme } from './theme'

const FULL_MS = 900
const SHORT_MS = 450
const FULL_RUNS = 2
const MARGIN = 32 // room around the thread for the needle

let running = false
let runs = 0

/** The thread lies along the edge of the wipe, just inside the new theme. */
function makeThread(lean: number, height: number, toRight: boolean): HTMLElement {
    const thread = document.createElement('div')
    thread.className = 'theme-thread'
    thread.setAttribute('aria-hidden', 'true')
    const width = lean + MARGIN * 2
    const top = toRight ? MARGIN + lean : MARGIN
    const bottom = toRight ? MARGIN : MARGIN + lean
    const angle = (Math.atan2(top - bottom, height) * 180) / Math.PI
    // The needle points up the line and leads it.
    thread.innerHTML = `
        <svg width="${width}" height="${height}" fill="none">
            <path d="M${top} 0L${bottom} ${height}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4"/>
            <g transform="translate(${top + (bottom - top) * 0.3} ${height * 0.3}) rotate(${angle})">
                <path d="M0 -36L2.5 -6V14A2.5 2.5 0 0 1 -2.5 14V-6Z" fill="currentColor" stroke="var(--bg)" stroke-width="2" paint-order="stroke"/>
                <path d="M0 5V12" stroke="var(--bg)" stroke-width="1.5" stroke-linecap="round"/>
            </g>
        </svg>`
    return thread
}

/** The next painted frame, or 100ms where no frames come (a hidden tab). */
const painted = () => new Promise<void>((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve))
    setTimeout(resolve, 100)
})

export async function toggleTheme(): Promise<void> {
    if (running) return
    const next: Theme = getTheme() === 'dark' ? 'light' : 'dark'
    if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) {
        setThemeChoice(next)
        return
    }

    running = true
    const root = document.documentElement
    const { innerWidth: width, innerHeight: height } = window
    const lean = Math.min(height * 0.35, width * 0.6)
    const toRight = next === 'light'
    const thread = makeThread(lean, height, toRight)
    const timing: KeyframeAnimationOptions = {
        duration: runs < FULL_RUNS ? FULL_MS : SHORT_MS,
        easing: EASE_CSS,
        fill: 'both',
    }
    runs += 1

    // Capturing both themes takes a slow phone most of a second. The button's
    // pressed state shows first, so the tap is answered at once.
    await painted()
    root.classList.add('theme-wipe')
    try {
        const transition = document.startViewTransition(() => {
            flushSync(() => setThemeChoice(next))
            document.body.append(thread)
        })
        await transition.ready

        // x is where the edge meets the bottom of the screen; its top runs ahead.
        const [from, to] = toRight ? [-lean, width + MARGIN] : [width + lean, -MARGIN]
        const region = (x: number) => (toRight
            ? `polygon(-100px 0, ${x + lean}px 0, ${x}px 100%, -100px 100%)`
            : `polygon(${x - lean}px 0, ${width + 100}px 0, ${width + 100}px 100%, ${x}px 100%)`)
        const place = (x: number) => `translateX(${toRight ? x - MARGIN - 4 : x - MARGIN - lean + 4}px)`
        root.animate({ clipPath: [region(from), region(to)] }, { ...timing, pseudoElement: '::view-transition-new(root)' })
        root.animate({ transform: [place(from), place(to)] }, { ...timing, pseudoElement: '::view-transition-new(theme-thread)' })
        await transition.finished
    } catch {
        // Skipped (hidden tab, resize): the browser still applied the new theme.
    } finally {
        thread.remove()
        root.classList.remove('theme-wipe')
        running = false
    }
}
