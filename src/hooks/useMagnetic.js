// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useEffect } from 'react'
import { SPRING, createSpring2D, hasFinePointer, prefersReducedMotion } from '../lib/motion'

/**
 * Magnetic pull (DESIGN.md buttons: 8–12px, spring). Moves the element toward the
 * pointer while it is over it and springs back on leave. Writes the CSS
 * `translate` property, so it composes with `transform` and `scale` (press).
 * Fine pointers only; off under reduced motion. D-148: restrained pull, and
 * the way back uses the softer spring so the release settles rather than snaps.
 *
 * D-168 `target`: for links, the pointer is read on `ref` (the link, whose hit
 * box never moves) and only `target` (an inner span) is translated. The offset
 * is also written as --mag-x / --mag-y on `ref`, so an arrow can lead the text.
 */
export function useMagnetic(ref, { max = 8, strength = 0.25, enabled = true, target = null } = {}) {
    useEffect(() => {
        const el = ref.current
        if (!el || !enabled || !hasFinePointer() || prefersReducedMotion()) return undefined

        const moved = target?.current || el
        const spring = createSpring2D((x, y) => {
            moved.style.translate = x || y ? `${x.toFixed(2)}px ${y.toFixed(2)}px` : ''
            if (moved !== el) {
                el.style.setProperty('--mag-x', `${x.toFixed(2)}px`)
                el.style.setProperty('--mag-y', `${y.toFixed(2)}px`)
            }
        }, SPRING.magnetic)

        const clamp = (v) => Math.max(-max, Math.min(max, v))
        const onMove = (event) => {
            if (event.pointerType !== 'mouse') return
            spring.configure(SPRING.magnetic)
            const r = el.getBoundingClientRect()
            spring.set(
                clamp((event.clientX - (r.left + r.width / 2)) * strength),
                clamp((event.clientY - (r.top + r.height / 2)) * strength),
            )
        }
        const onLeave = () => {
            spring.configure(SPRING.soft)
            spring.set(0, 0)
        }

        el.addEventListener('pointermove', onMove)
        el.addEventListener('pointerleave', onLeave)
        return () => {
            el.removeEventListener('pointermove', onMove)
            el.removeEventListener('pointerleave', onLeave)
            spring.stop()
            moved.style.translate = ''
            el.style.removeProperty('--mag-x')
            el.style.removeProperty('--mag-y')
        }
    }, [ref, max, strength, enabled, target])
}

export default useMagnetic
