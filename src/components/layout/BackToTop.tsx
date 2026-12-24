// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { Suspense, lazy, useCallback, useState } from 'react'
import type { MouseEvent } from 'react'
import { prefersReducedMotion } from '../../lib/motion'
import Optional from '../Optional'

const loadFlight = () => import('./BackToTopFlight')
const Flight = lazy(loadFlight)
const prepare = () => { loadFlight().catch(() => {}) }

/** Scrolls up while the thread flies to the header (D-246). */
export default function BackToTop() {
    const [from, setFrom] = useState<HTMLElement | null>(null)
    const end = useCallback((arrived: boolean) => {
        setFrom(null)
        // Keyboard focus follows, so the next Tab starts from the top too.
        if (arrived) document.getElementById('main-content')?.focus({ preventScroll: true })
    }, [])
    const jump = () => {
        window.scrollTo({ top: 0, behavior: 'instant' })
        end(true)
    }
    const go = (event: MouseEvent<HTMLButtonElement>) => {
        if (prefersReducedMotion()) jump()
        else setFrom(event.currentTarget)
    }
    return (
        <>
            <button type="button" onClick={go} onPointerEnter={prepare} onPointerDown={prepare} onFocus={prepare}>Back to top<span aria-hidden="true"> ↑</span></button>
            {from ? <Optional onFail={jump}><Suspense fallback={null}><Flight from={from} onEnd={end} /></Suspense></Optional> : null}
        </>
    )
}
