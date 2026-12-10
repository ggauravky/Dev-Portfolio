// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Reading progress (P5): a 1px line under the top chrome that fills with the
// article. Scroll-linked, not an animation: transform only, one rAF per scroll
// burst, nothing at idle. Decorative (aria-hidden); the dock's ring and the TOC
// carry position for assistive tech.

import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { prefersReducedMotion } from '../../lib/motion'
import './ReadingProgress.css'

function ReadingProgress({ targetRef }) {
    const barRef = useRef(null)

    useEffect(() => {
        // D-148: the bar glides toward the reading position (an exponential
        // follow, ~90 ms time constant) instead of stepping with each wheel
        // notch; the loop stops itself once it has arrived. Reduced motion:
        // it tracks the position directly.
        const TAU = 90
        const smooth = !prefersReducedMotion()
        let frame = 0
        let shown = -1
        let target = 0
        let last = 0
        const read = () => {
            const el = targetRef.current
            if (!el) return target
            const rect = el.getBoundingClientRect()
            const total = rect.height - window.innerHeight
            return total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1
        }
        const draw = (value) => {
            const bar = barRef.current
            if (!bar) return
            bar.style.transform = `scaleX(${value.toFixed(4)})`
            // D-168: read to the end, the full line steps back; scrolling up
            // brings it back.
            bar.parentElement?.toggleAttribute('data-done', value >= 0.999)
        }
        const step = (now) => {
            frame = 0
            target = read()
            if (!smooth || shown < 0) {
                shown = target
                draw(shown)
                last = 0
                return
            }
            const dt = last ? Math.min(64, now - last) : 16
            last = now
            shown += (target - shown) * (1 - Math.exp(-dt / TAU))
            if (Math.abs(target - shown) < 0.0005) {
                shown = target
                last = 0
            } else {
                frame = requestAnimationFrame(step)
            }
            draw(shown)
        }
        const update = () => step(performance.now())
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(step) }
        update()
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', onScroll)
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('scroll', onScroll)
            window.removeEventListener('resize', onScroll)
        }
    }, [targetRef])

    return <div className="ar-progress" aria-hidden="true"><div ref={barRef} className="ar-progress__bar" /></div>
}

ReadingProgress.propTypes = {
    targetRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
}

export default ReadingProgress
