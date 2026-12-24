// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

export type Heading = { id: string; text: string }

/** How far the reader is through the text, from 0 to 1. */
export function readFraction(body: HTMLElement) {
    const { top, height } = body.getBoundingClientRect()
    const total = height - window.innerHeight
    return total > 0 ? Math.min(1, Math.max(0, -top / total)) : 1
}

/** Calls back once per frame while the page scrolls or resizes, and once at the start. */
export function useOnScroll(callback: () => void) {
    const latest = useRef(callback)
    latest.current = callback
    useEffect(() => {
        let frame = 0
        const run = () => { frame = 0; latest.current() }
        const queue = () => { if (!frame) frame = requestAnimationFrame(run) }
        run()
        window.addEventListener('scroll', queue, { passive: true })
        window.addEventListener('resize', queue)
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('scroll', queue)
            window.removeEventListener('resize', queue)
        }
    }, [])
}

/** The 2px line at the top of the screen. Decorative: the contents list says where you are. */
export default function ReadingProgress({ body }: { body: RefObject<HTMLElement> }) {
    const bar = useRef<HTMLDivElement>(null)
    useOnScroll(() => {
        if (body.current && bar.current) bar.current.style.transform = `scaleX(${readFraction(body.current).toFixed(4)})`
    })
    return <div ref={bar} className="po-progress" aria-hidden="true" />
}
