// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Site-wide scroll progress (D-152): a 2px accent line on the top edge of the
// window that fills as the page scrolls. The accent's "current position" job,
// like the article bar (ReadingProgress), which keeps that job on blog posts
// and case studies: this line steps aside whenever one is on the page (CSS).
//
// Where the browser has scroll timelines the line is pure CSS: it follows the
// root scroller on the compositor, so route changes, refreshes and pages that
// grow while loading are all handled with no listeners. Elsewhere a small
// fallback follows scroll and resize with the article bar's glide (D-148).
// Decorative (aria-hidden): position is carried by the scrollbar and headings.

import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { prefersReducedMotion } from '../../lib/motion'
import './ScrollProgress.css'

const supportsTimeline = () => typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
    && CSS.supports('animation-timeline: scroll()')

function ScrollProgress() {
    const barRef = useRef(null)
    const { pathname } = useLocation()

    useEffect(() => {
        const bar = barRef.current
        if (!bar || supportsTimeline()) return undefined

        const TAU = 90
        const smooth = !prefersReducedMotion()
        let frame = 0
        let shown = 0
        let target = 0
        let last = 0
        const read = () => {
            const root = document.documentElement
            const max = root.scrollHeight - window.innerHeight
            return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
        }
        const paint = (value) => { bar.style.transform = `scaleX(${value})` }
        const step = (now) => {
            const dt = last ? Math.min(64, now - last) : 16
            last = now
            shown += (target - shown) * (1 - Math.exp(-dt / TAU))
            if (Math.abs(target - shown) < 0.0005) {
                shown = target
                frame = 0
                last = 0
                paint(shown)
                return
            }
            paint(shown)
            frame = requestAnimationFrame(step)
        }
        const update = () => {
            target = read()
            if (!smooth) { shown = target; paint(shown); return }
            if (!frame) frame = requestAnimationFrame(step)
        }
        update()
        window.addEventListener('scroll', update, { passive: true })
        window.addEventListener('resize', update)
        // Pages that grow after load (images, lazy sections) change the range.
        const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null
        ro?.observe(document.body)
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('scroll', update)
            window.removeEventListener('resize', update)
            ro?.disconnect()
        }
    }, [pathname])

    return (
        <div className="scroll-progress" aria-hidden="true">
            <div ref={barRef} className="scroll-progress__bar" />
        </div>
    )
}

export default ScrollProgress
