// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The thread that joins the header, the phone menu and the footer (D-246).
// Plain functions on elements: React draws them once, these move them.

export type Point = { x: number; y: number }
export type Tip = Point & { angle: number }

export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2)

/**
 * One animation loop. `step` gets the real seconds since the last frame, so a slow
 * phone drops frames instead of slowing down. It ends when `step` returns false.
 */
export function createLoop(step: (now: number, seconds: number) => boolean) {
    let frame = 0
    let last = 0
    const tick = (now: number) => {
        const seconds = clamp((now - last) / 1000, 0.001, 0.25)
        last = now
        frame = step(now, seconds) ? requestAnimationFrame(tick) : 0
    }
    return {
        start() {
            if (frame) return
            last = performance.now()
            frame = requestAnimationFrame(tick)
        },
        stop() {
            cancelAnimationFrame(frame)
            frame = 0
        },
        running: () => frame !== 0,
    }
}

export type Spring = { at: number; speed: number }

/** Moves a spring by `seconds`, in slices short enough to stay stable. */
export function moveSpring(spring: Spring, to: number, { stiffness, damping }: { stiffness: number; damping: number }, seconds: number, push = 0) {
    const slices = Math.ceil(seconds / 0.006)
    const h = seconds / slices
    for (let i = 0; i < slices; i += 1) {
        spring.speed += (push + stiffness * (to - spring.at) - damping * spring.speed) * h
        spring.at += spring.speed * h
    }
}

/**
 * Drives a StitchCursor: the thread's last stitch. It lies along the thread and
 * stretches while it runs, and stands up as a text cursor when it stops.
 */
export function createCursor(el: HTMLElement) {
    const bar = el.firstElementChild as HTMLElement
    let stretch = 1
    const place = (x: number, y: number) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` }
    const show = (state: 'run' | 'rest' | 'in') => { if (el.dataset.state !== state) el.dataset.state = state }
    return {
        /** `speed` in pixels a second; `dip` from 0 to 1 is how far a knot pulls it in. */
        run({ x, y, angle }: Tip, speed: number, dip = 0) {
            stretch += (1 + Math.min(Math.abs(speed) / 900, 1) - stretch) * 0.35
            show('run')
            place(x, y)
            bar.style.transform = `rotate(${(angle + 90).toFixed(1)}deg) scaleY(${(stretch * (1 - dip)).toFixed(3)})`
        },
        /** Stands up, blinks a few times and stays. */
        rest(x: number, y: number) {
            stretch = 1
            show('rest')
            place(x, y)
            bar.style.transform = 'none'
        },
        /** Pulled into a knot. */
        tuck() {
            stretch = 1
            show('in')
            bar.style.transform = `${bar.style.transform.replace(/ ?scaleY\([^)]*\)/, '').replace('none', '')} scaleY(0)`
        },
    }
}
