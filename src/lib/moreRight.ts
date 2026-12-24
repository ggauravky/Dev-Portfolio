// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

import { useEffect } from 'react'
import type { RefObject } from 'react'

/** Marks a sideways scroller with data-more while part of it is hidden on the right. */
export function useMoreRight(ref: RefObject<HTMLElement>) {
    useEffect(() => {
        const el = ref.current
        if (!el) return
        const mark = () => el.toggleAttribute('data-more', el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
        const resized = new ResizeObserver(mark)
        mark()
        resized.observe(el)
        // The content can widen later, when an image arrives.
        if (el.firstElementChild) resized.observe(el.firstElementChild)
        el.addEventListener('scroll', mark, { passive: true })
        return () => {
            resized.disconnect()
            el.removeEventListener('scroll', mark)
        }
    }, [ref])
}
