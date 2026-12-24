// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { createElement, useLayoutEffect, useRef } from 'react'
import type { ElementType, ReactNode } from 'react'
import { prefersReducedMotion } from '../../lib/motion'
import { revealIsInstant } from '../../lib/revealGate'
import './layout.css'

type RevealProps = {
    /** Place in a group that arrives together: 80ms apart, 320ms at most. */
    order?: number
    as?: ElementType
    className?: string
    children: ReactNode
}

const FAIL_SAFE_MS = 1200
const MAX_ORDER = 4
const INSIDE_PX = 50

/**
 * Rises once when it scrolls into view. Content is visible by default: it is
 * hidden only here, after mount, and only when it is still below the screen. So
 * without JavaScript, with reduced motion, or when already on screen, nothing
 * is hidden. If the observer never answers, the fail-safe shows it.
 *
 * The state is an attribute, because React rewrites className on re-render.
 */
export default function Reveal({ order = 0, as = 'div', className, children }: RevealProps) {
    const ref = useRef<HTMLElement>(null)

    useLayoutEffect(() => {
        const el = ref.current
        if (!el || !('IntersectionObserver' in window) || prefersReducedMotion()) return
        if (el.getBoundingClientRect().top < window.innerHeight - INSIDE_PX) return

        const settle = () => el.removeAttribute('data-rise')
        const onEnd = (event: TransitionEvent) => {
            if (event.target === el && event.propertyName === 'transform') settle()
        }
        el.setAttribute('data-rise', 'wait')
        el.addEventListener('transitionend', onEnd)

        const failSafe = window.setTimeout(settle, FAIL_SAFE_MS)
        const observer = new IntersectionObserver((entries) => {
            window.clearTimeout(failSafe)
            if (!entries.some((entry) => entry.isIntersecting)) return
            observer.disconnect()
            // Back and Forward restore the scroll position: show that screen whole.
            if (revealIsInstant()) settle()
            else el.setAttribute('data-rise', 'in')
        }, { rootMargin: `-${INSIDE_PX}px` })
        observer.observe(el)

        return () => {
            window.clearTimeout(failSafe)
            observer.disconnect()
            el.removeEventListener('transitionend', onEnd)
            settle()
        }
    }, [])

    return createElement(as, { ref, className, style: { '--order': Math.min(order, MAX_ORDER) } }, children)
}
