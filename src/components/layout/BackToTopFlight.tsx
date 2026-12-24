// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import StitchCursor from './StitchCursor'
import { clamp, createCursor, createLoop, easeInOut } from './thread'

const STEPS = 16
/** The visitor's own scroll, touch or key ends the ride at once. */
const TAKE_OVER = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

/** The page scrolls up while the thread flies from the button to the header. */
export default function BackToTopFlight({ from, onEnd }: { from: HTMLElement; onEnd: (arrived: boolean) => void }) {
    const thread = useRef<SVGPathElement>(null)
    const cursor = useRef<HTMLElement>(null)

    useEffect(() => {
        const box = from.getBoundingClientRect()
        const name = document.querySelector('#site-header a')!.getBoundingClientRect()
        const start = { x: box.right - 6, y: Math.min(box.top + 22, window.innerHeight + 40) }
        const by = { x: window.innerWidth * 0.92, y: window.innerHeight * 0.45 }
        const to = { x: name.left + 4, y: 60 }
        const on = (k: number, axis: 'x' | 'y') => (1 - k) ** 2 * start[axis] + 2 * (1 - k) * k * by[axis] + k * k * to[axis]
        const tip = createCursor(cursor.current!)
        const layer = thread.current!.ownerSVGElement!.parentElement!
        const startY = window.scrollY
        const ms = clamp(700 + startY * 0.3, 850, 1300)
        const began = performance.now()
        let last = start
        let stopped = false
        const loop = createLoop((now, seconds) => {
            if (stopped || document.documentElement.classList.contains('menu-open')) {
                onEnd(false)
                return false
            }
            const k = clamp((now - began) / ms)
            const head = easeInOut(k)
            const tail = Math.max(0, head - 0.34 * Math.sin(k * Math.PI))
            window.scrollTo({ top: startY * (1 - head), behavior: 'instant' })
            let d = ''
            for (let i = 0; i <= STEPS; i += 1) {
                const at = tail + ((head - tail) * i) / STEPS
                d += `${i ? 'L' : 'M'}${on(at, 'x').toFixed(1)} ${on(at, 'y').toFixed(1)}`
            }
            thread.current!.setAttribute('d', d)
            const ahead = Math.min(1, head + 0.01)
            const behind = Math.max(0, head - 0.01)
            const x = on(head, 'x')
            const y = on(head, 'y')
            const angle = (Math.atan2(on(ahead, 'y') - on(behind, 'y'), on(ahead, 'x') - on(behind, 'x')) * 180) / Math.PI
            tip.run({ x, y, angle }, Math.hypot(x - last.x, y - last.y) / seconds)
            last = { x, y }
            layer.style.opacity = String(k > 0.9 ? (1 - k) / 0.1 : 1)
            if (k < 1) return true
            onEnd(true)
            return false
        })
        const stop = () => { stopped = true }
        TAKE_OVER.forEach((type) => window.addEventListener(type, stop, { passive: true }))
        loop.start()
        return () => {
            loop.stop()
            TAKE_OVER.forEach((type) => window.removeEventListener(type, stop))
        }
    }, [from, onEnd])

    return createPortal(
        <div className="st-fly" aria-hidden="true"><svg><path ref={thread} /></svg><StitchCursor ref={cursor} /></div>,
        document.body,
    )
}
