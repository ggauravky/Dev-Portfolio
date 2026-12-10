// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useEffect, useRef, useState } from 'react'
import CheckDraw from '../ui/CheckDraw'

/**
 * The end of the text (D-168): a hairline and a quiet "End", whose check
 * draws once, the first time the reader actually arrives here by scrolling.
 * Decorative: the article's structure already tells assistive tech it ended.
 */
export default function ArticleEnd() {
    const ref = useRef(null)
    const [reached, setReached] = useState(false)

    useEffect(() => {
        const el = ref.current
        if (!el || typeof IntersectionObserver === 'undefined') return undefined
        // Visible on arrival (a short page) is not "finished reading".
        let armed = el.getBoundingClientRect().top > window.innerHeight
        const onScroll = () => { armed = true }
        window.addEventListener('scroll', onScroll, { passive: true, once: true })
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting || !armed) return
            setReached(true)
            observer.disconnect()
        }, { rootMargin: '0px 0px -15% 0px' })
        observer.observe(el)
        return () => {
            observer.disconnect()
            window.removeEventListener('scroll', onScroll)
        }
    }, [])

    return (
        <p ref={ref} className="ar-finish" aria-hidden="true">
            <CheckDraw on={reached} size={14} />
            <span>End</span>
        </p>
    )
}
