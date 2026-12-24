// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// The two threads that follow the page's scroll: along the header, and in the hem
// over the footer (D-246). Loaded once the page is idle: neither is needed to read it.
import { useEffect, useRef } from 'react'
import { STITCH_MOTION, prefersReducedMotion } from '../../lib/motion'
import StitchCursor from './StitchCursor'
import { clamp, createCursor, createLoop, moveSpring } from './thread'

/** The thread along the bar's edge: as much of it is sewn as the page is read. */
export function ScrollThread() {
    const root = useRef<HTMLDivElement>(null)
    const cursor = useRef<HTMLElement>(null)
    useEffect(() => {
        const el = root.current!
        const end = createCursor(cursor.current!)
        let width = 0
        let room = 0
        let last = { x: 0, time: 0 }
        let frame = 0
        let resting = 0
        const draw = () => {
            frame = 0
            const read = room > 0 ? clamp(window.scrollY / room) : 0
            const x = Math.min(read * width, width - 3)
            const now = performance.now()
            const speed = ((x - last.x) / Math.max(1, now - last.time)) * 1000
            last = { x, time: now }
            el.style.setProperty('--read', read.toFixed(4))
            el.toggleAttribute('data-started', x > 4)
            window.clearTimeout(resting)
            if (prefersReducedMotion()) end.rest(x, 0)
            else {
                end.run({ x: Math.max(0, Math.min(x, width - 12)), y: 0, angle: 0 }, speed)
                resting = window.setTimeout(() => end.rest(x, 0), 140)
            }
        }
        const onScroll = () => { frame ||= requestAnimationFrame(draw) }
        // Reading the page's height on every scroll would lay it out again.
        const sizes = new ResizeObserver(() => {
            width = el.clientWidth
            room = document.documentElement.scrollHeight - window.innerHeight
            onScroll()
        })
        sizes.observe(document.body)
        sizes.observe(el)
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', onScroll)
        return () => {
            sizes.disconnect()
            window.removeEventListener('scroll', onScroll)
            window.removeEventListener('resize', onScroll)
            window.clearTimeout(resting)
            cancelAnimationFrame(frame)
        }
    }, [])
    return (
        <div ref={root} className="st-sew__thread">
            <i><b /></i>
            <StitchCursor ref={cursor} />
        </div>
    )
}

const EDGE = 26

/** The page is a sheet that ends in a stitched hem over the footer. It swings a little as you scroll. */
export function FooterHem() {
    const root = useRef<SVGSVGElement>(null)
    const sheet = useRef<SVGPathElement>(null)
    const hem = useRef<SVGPathElement>(null)
    useEffect(() => {
        const el = root.current!
        const spring = { at: 0, speed: 0 }
        let width = 0
        let top = 0
        const draw = () => {
            const sag = spring.at * 2 + 14
            sheet.current!.setAttribute('d', `M0 0H${width}V${EDGE}Q${width / 2} ${(EDGE + sag).toFixed(1)} 0 ${EDGE}Z`)
            hem.current!.setAttribute('d', `M0 ${EDGE - 9}Q${width / 2} ${(EDGE - 9 + sag).toFixed(1)} ${width} ${EDGE - 9}`)
        }
        const loop = createLoop((_, seconds) => {
            const y = window.scrollY
            const push = clamp((top - y) * 22, -2600, 2600)
            top = y
            moveSpring(spring, 0, STITCH_MOTION.swing, seconds, push)
            spring.at = clamp(spring.at, -24, 24)
            const moving = Boolean(push) || Math.abs(spring.at) >= 0.15 || Math.abs(spring.speed) >= 1
            if (!moving) spring.at = spring.speed = 0
            draw()
            return moving
        })
        const onScroll = () => { if (!prefersReducedMotion()) loop.start() }
        // Only while the hem can be seen.
        const seen = new IntersectionObserver(([entry]) => {
            window.removeEventListener('scroll', onScroll)
            if (!entry.isIntersecting) return
            top = window.scrollY
            window.addEventListener('scroll', onScroll, { passive: true })
        })
        const sizes = new ResizeObserver(() => {
            width = el.clientWidth
            draw()
        })
        seen.observe(el)
        sizes.observe(el)
        return () => {
            seen.disconnect()
            sizes.disconnect()
            window.removeEventListener('scroll', onScroll)
            loop.stop()
        }
    }, [])
    return (
        <svg ref={root} className="st-hem" aria-hidden="true">
            <path ref={sheet} className="st-hem__sheet" />
            <path ref={hem} className="st-hem__thread" />
        </svg>
    )
}
