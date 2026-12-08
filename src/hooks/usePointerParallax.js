// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useEffect } from 'react'
import { SPRING, createSpring2D, hasFinePointer, prefersReducedMotion } from '../lib/motion'

/**
 * Depth, not light (D-148): while the pointer moves over `areaRef`, the
 * element at `ref` drifts a few pixels against it, on the soft spring, and
 * settles home when the pointer leaves. Writes the CSS `translate` property
 * only. Fine pointers only; off under reduced motion. No work at all while
 * the pointer is elsewhere, so nothing runs offscreen.
 */
export function usePointerParallax(ref, areaRef, { max = 4 } = {}) {
    useEffect(() => {
        const el = ref.current
        const area = areaRef.current
        if (!el || !area || !hasFinePointer() || prefersReducedMotion()) return undefined

        const spring = createSpring2D((x, y) => {
            el.style.translate = x || y ? `${x.toFixed(2)}px ${y.toFixed(2)}px` : ''
        }, SPRING.soft)

        let rect = null
        const onEnter = () => { rect = area.getBoundingClientRect() }
        const onMove = (event) => {
            if (event.pointerType !== 'mouse') return
            if (!rect) rect = area.getBoundingClientRect()
            // -1..1 across the area, against the pointer (it reads as depth).
            const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
            const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1
            spring.set(-nx * max, -ny * max)
        }
        const onLeave = () => {
            rect = null
            spring.set(0, 0)
        }
        const onScroll = () => { rect = null }

        area.addEventListener('pointerenter', onEnter)
        area.addEventListener('pointermove', onMove)
        area.addEventListener('pointerleave', onLeave)
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => {
            area.removeEventListener('pointerenter', onEnter)
            area.removeEventListener('pointermove', onMove)
            area.removeEventListener('pointerleave', onLeave)
            window.removeEventListener('scroll', onScroll)
            spring.stop()
            el.style.translate = ''
        }
    }, [ref, areaRef, max])
}

export default usePointerParallax
